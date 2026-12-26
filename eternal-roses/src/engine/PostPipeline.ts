import {
  AddEquation,
  Color,
  CustomBlending,
  DepthTexture,
  GLSL3,
  HalfFloatType,
  NearestFilter,
  OneFactor,
  RawShaderMaterial,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
  ZeroFactor,
  type Camera,
  type Scene,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { shaders } from '../shaders';

const raw = (src: { vert: string; frag: string }, uniforms: Record<string, { value: unknown }>): RawShaderMaterial =>
  new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: src.vert, fragmentShader: src.frag, uniforms, depthTest: false, depthWrite: false });

/**
 * Cadena de imagen: escena → (lienzo de diamantes) → bloom → composición.
 * La escena se dibuja con alfa 0 y el fondo se añade al final, por lo que el
 * PNG transparente sale del mismo camino que la vista normal.
 */
export class PostPipeline {
  readonly final = raw(shaders.final, {
    tDiffuse: { value: null },
    uBgA: { value: new Color() },
    uBgB: { value: new Color() },
    uBgGradient: { value: 0.6 },
    uLightTint: { value: new Color() },
    uRays: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uFocus: { value: new Vector2(0.5, 0.5) },
    uExposure: { value: 1 },
    uGrain: { value: 0.022 },
    uVignette: { value: 0.5 },
    uFade: { value: 1 },
    uTransparent: { value: 0 },
    uTextShade: { value: 0 },
    uTextShadeY: { value: new Vector2(0.4, 0) },
  });
  readonly mosaic = raw(shaders.mosaic, {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uGrid: { value: new Vector2(120, 200) },
    uNearFar: { value: new Vector2(1, 50) },
    uTime: { value: 0 },
  });
  private composer!: EffectComposer;
  private bloom!: UnrealBloomPass;
  private mosaicPass!: ShaderPass;
  private read!: WebGLRenderTarget;
  private write!: WebGLRenderTarget;
  private samples = -1;
  private width = 1;
  private height = 1;
  private bloomScale = 1;
  mosaicOn = false;

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly camera: Camera,
  ) {}

  configure(samples: number, bloomScale: number): void {
    const s = this.mosaicOn ? 0 : samples;
    if (this.samples === s && this.bloomScale === bloomScale) return;
    this.samples = s;
    this.bloomScale = bloomScale;
    this.rebuild();
  }

  setMosaic(on: boolean, samples: number, bloomScale: number): void {
    if (on === this.mosaicOn && this.samples >= 0) return;
    this.mosaicOn = on;
    this.samples = -1;
    this.configure(samples, bloomScale);
  }

  private rebuild(): void {
    this.releaseTargets();
    const { width: w, height: h } = this;
    const read = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: this.samples });
    if (this.mosaicOn) {
      read.depthTexture = new DepthTexture(w, h, UnsignedIntType);
      read.depthTexture.minFilter = read.depthTexture.magFilter = NearestFilter;
    }
    const composer = new EffectComposer(this.renderer, read);
    // El compositor clona el destino; el segundo búfer no necesita MSAA ni profundidad.
    composer.renderTarget2.dispose();
    this.write = new WebGLRenderTarget(w, h, { type: HalfFloatType, depthBuffer: false });
    this.read = read;
    composer.renderTarget1 = read;
    composer.renderTarget2 = this.write;
    composer.setPixelRatio(1);

    const render = new RenderPass(this.scene, this.camera);
    render.clearAlpha = 0;
    render.clearColor = new Color(0, 0, 0);
    this.mosaicPass = new ShaderPass(this.mosaic as unknown as ShaderMaterial, 'tDiffuse');
    this.mosaicPass.enabled = this.mosaicOn;
    this.mosaic.uniforms.tDepth!.value = read.depthTexture;
    this.bloom = new UnrealBloomPass(new Vector2(w * this.bloomScale, h * this.bloomScale), 0.5, 0.5, 0.78);
    // El resplandor suma luz pero no opacidad.
    const blend = (this.bloom as unknown as { blendMaterial: ShaderMaterial }).blendMaterial;
    blend.blending = CustomBlending;
    blend.blendEquation = AddEquation;
    blend.blendSrc = OneFactor;
    blend.blendDst = OneFactor;
    blend.blendSrcAlpha = ZeroFactor;
    blend.blendDstAlpha = OneFactor;
    const final = new ShaderPass(this.final as unknown as ShaderMaterial, 'tDiffuse');
    final.needsSwap = false;
    composer.addPass(render);
    composer.addPass(this.mosaicPass);
    composer.addPass(this.bloom);
    composer.addPass(final);
    this.composer = composer;
    this.resizeBloom();
  }

  private resizeBloom(): void {
    this.bloom.setSize(Math.max(64, this.width * this.bloomScale), Math.max(64, this.height * this.bloomScale));
  }

  setSize(w: number, h: number): void {
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    if (!this.composer) return;
    this.read.setSize(w, h);
    this.write.setSize(w, h);
    this.resizeBloom();
  }

  render(bloomIntensity: number): void {
    // Orden fijo: la escena siempre cae en el búfer con MSAA.
    this.composer.readBuffer = this.read;
    this.composer.writeBuffer = this.write;
    this.bloom.strength = bloomIntensity * 0.36;
    this.bloom.enabled = bloomIntensity > 0.001;
    this.composer.render(0);
  }

  private releaseTargets(): void {
    this.bloom?.dispose();
    this.read?.depthTexture?.dispose();
    this.read?.dispose();
    this.write?.dispose();
    this.composer?.dispose();
  }

  dispose(): void {
    this.releaseTargets();
    this.final.dispose();
    this.mosaic.dispose();
  }
}
