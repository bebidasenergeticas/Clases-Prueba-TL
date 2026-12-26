import {
  AddEquation,
  Color,
  CustomBlending,
  DoubleSide,
  GLSL3,
  OneFactor,
  OneMinusSrcAlphaFactor,
  RawShaderMaterial,
  Vector3,
  Vector4,
  type IUniform,
} from 'three';
import { shaders, type Kind } from '../shaders';

export type Uniforms = Record<string, IUniform>;

/** Valores propios de una pieza (flores, papel, moño...). */
export interface PartUniforms extends Uniforms {
  uQuant: IUniform<number>;
  uGrow: IUniform<number>;
  uOpen: IUniform<number>;
  uBloom: IUniform<number>;
  uColorA: IUniform<Color>;
  uColorB: IUniform<Color>;
  uColorC: IUniform<Color>;
  uCloth: IUniform<Vector4>;
  uWeave: IUniform<number>;
  uTrimColor: IUniform<Color>;
  uTrim: IUniform<number>;
  uAlpha: IUniform<number>;
  uAssemble: IUniform<number>;
  uDriftBox: IUniform<Vector4>;
  uSwirl: IUniform<number>;
}

export function createPartUniforms(): PartUniforms {
  return {
    uQuant: { value: 1 },
    uGrow: { value: 1 },
    uOpen: { value: 1 },
    uBloom: { value: 1 },
    uColorA: { value: new Color(1, 1, 1) },
    uColorB: { value: new Color(1, 1, 1) },
    uColorC: { value: new Color(1, 1, 1) },
    uCloth: { value: new Vector4(0.5, 0, 0, 0) },
    uWeave: { value: 0 },
    uTrimColor: { value: new Color(1, 1, 1) },
    uTrim: { value: 0 },
    uAlpha: { value: 1 },
    uAssemble: { value: 1 },
    uDriftBox: { value: new Vector4(1.6, 4, 7, -3) },
    uSwirl: { value: 0 },
  };
}

/** Uniformes compartidos por toda la escena: tiempo, luces, sombra, estilo. */
export interface SceneUniforms extends Uniforms {
  uTime: IUniform<number>;
  uSway: IUniform<number>;
  uDome: IUniform<Vector4>;
  uPattern: IUniform<number>;
  uMetalMode: IUniform<number>;
  uMetalColor: IUniform<Color>;
  uKeyDir: IUniform<Vector3>;
  uRimDirA: IUniform<Vector3>;
  uRimDirB: IUniform<Vector3>;
  uKeyColor: IUniform<Color>;
  uFillColor: IUniform<Color>;
  uRimColor: IUniform<Color>;
  uGemSize: IUniform<number>;
  uPixelScale: IUniform<number>;
  uSparkle: IUniform<number>;
  uPulse: IUniform<number>;
}

export interface PartMaterials {
  surface: RawShaderMaterial;
  backing: RawShaderMaterial;
  gem: RawShaderMaterial;
  stardust: RawShaderMaterial;
  shadow: RawShaderMaterial;
  dispose(): void;
}

export interface MaterialFlags {
  instanced: boolean;
  softShadow: boolean;
  /** Bordes suavizados de gema por cobertura (requiere MSAA). */
  coverage: boolean;
}

/**
 * Crea los cinco materiales de una pieza. Comparten objetos de uniformes, de
 * modo que cambiar un color o el tiempo cuesta una sola escritura.
 */
export function createPartMaterials(
  kind: Kind,
  scene: SceneUniforms,
  part: PartUniforms,
  flags: MaterialFlags,
): PartMaterials {
  const defines: Record<string, string | number> = { KIND: kind };
  if (flags.instanced) defines.INSTANCED = 1;
  if (flags.softShadow) defines.SHADOW_SOFT = 1;
  const base = { ...scene, ...part };
  const make = (
    src: { vert: string; frag: string },
    extra: Uniforms = {},
    opts: Partial<ConstructorParameters<typeof RawShaderMaterial>[0]> = {},
  ): RawShaderMaterial =>
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: src.vert,
      fragmentShader: src.frag,
      defines,
      uniforms: { ...base, ...extra },
      side: DoubleSide,
      ...opts,
    });

  const premultiplied = {
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    premultipliedAlpha: true,
  } as const;

  const set = {
    surface: make(shaders.surface, { uBacking: { value: 0 } }, premultiplied),
    backing: make(shaders.surface, { uBacking: { value: 1 } }, premultiplied),
    gem: make(shaders.gem, { uStardust: { value: 0 } }),
    stardust: make(
      shaders.gem,
      { uStardust: { value: 1 } },
      {
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        transparent: true,
        depthWrite: false,
      },
    ),
    shadow: make(shaders.shadow),
  };
  set.surface.name = 'botanical-surface';
  set.gem.name = 'botanical-gem';
  return {
    ...set,
    dispose() {
      for (const m of Object.values(set)) m.dispose();
    },
  };
}
