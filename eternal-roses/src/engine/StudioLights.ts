import {
  Color,
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  OrthographicCamera,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { DEG } from '../utils/math';

const at = (azimuth: number, elevation: number, out: Vector3): Vector3 =>
  out.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));

/**
 * Esquema de luz de producto: principal suave arriba a la izquierda, relleno
 * frío y dos contraluces. Acompaña a la cámara para que el ramo esté bien
 * iluminado desde cualquier ángulo.
 */
export class StudioLights {
  readonly uniforms = {
    uKeyDir: { value: new Vector3() } as IUniform<Vector3>,
    uRimDirA: { value: new Vector3() } as IUniform<Vector3>,
    uRimDirB: { value: new Vector3() } as IUniform<Vector3>,
    uKeyDirView: { value: new Vector3() } as IUniform<Vector3>,
    uRimDirView: { value: new Vector3() } as IUniform<Vector3>,
    uKeyColor: { value: new Color() } as IUniform<Color>,
    uFillColor: { value: new Color() } as IUniform<Color>,
    uRimColor: { value: new Color() } as IUniform<Color>,
    uShadowMatrix: { value: new Matrix4() } as IUniform<Matrix4>,
    uShadowMap: { value: null } as IUniform<DepthTexture | null>,
    uShadowParams: { value: new Vector2(1 / 1024, 0.9) } as IUniform<Vector2>,
  };
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  private target: WebGLRenderTarget | null = null;
  private readonly center = new Vector3();
  private radius = 3;
  private frame = 0;
  private readonly bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  setShadowSize(size: number): void {
    if (this.target?.width === size) return;
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
    const depth = new DepthTexture(size, size, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.target = new WebGLRenderTarget(size, size, { depthTexture: depth });
    this.uniforms.uShadowMap.value = depth;
    this.uniforms.uShadowParams.value.x = 1 / size;
    this.frame = 0;
  }

  setBounds(centerY: number, radius: number): void {
    this.center.set(0, centerY, 0);
    this.radius = radius;
    this.frame = 0;
  }

  aim(cameraAzimuth: number, time: number, view: Matrix4): void {
    const u = this.uniforms;
    // La luz principal respira: se desplaza unos grados en ciclos de ~40 s.
    const wander = Math.sin(time * 0.16) * 7 * DEG;
    at(cameraAzimuth - 42 * DEG + wander, (46 + 4 * Math.sin(time * 0.11 + 1)) * DEG, u.uKeyDir.value);
    at(cameraAzimuth + 142 * DEG + wander * 0.5, 34 * DEG, u.uRimDirA.value);
    at(cameraAzimuth - 128 * DEG, 12 * DEG, u.uRimDirB.value);
    u.uKeyDirView.value.copy(u.uKeyDir.value).transformDirection(view);
    u.uRimDirView.value.copy(u.uRimDirA.value).transformDirection(view);
  }

  renderShadow(renderer: WebGLRenderer, scene: Scene, every: number, force: boolean): void {
    if (!this.target || (!force && this.frame++ % every !== 0)) return;
    const c = this.camera;
    const r = this.radius;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.near = 0.1;
    c.far = r * 4;
    c.position.copy(this.uniforms.uKeyDir.value).multiplyScalar(r * 2).add(this.center);
    c.up.set(0, 1, 0);
    c.lookAt(this.center);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    this.uniforms.uShadowMatrix.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // El mapa no puede leerse mientras se escribe.
    const map = this.uniforms.uShadowMap.value;
    this.uniforms.uShadowMap.value = null;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    this.uniforms.uShadowMap.value = map;
  }

  dispose(): void {
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
  }
}
