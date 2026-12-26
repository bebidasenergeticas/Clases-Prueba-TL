import type { V3 } from '../utils/math';

/**
 * Superficie paramétrica (u, v) muestreada en una rejilla nu × nv.
 *
 * Es la pieza universal del motor: pétalos, sépalos, hojas, tallos, papel y
 * listones son todos `SurfacePatch`. De ella se derivan tanto la malla sólida
 * como la nube de gemas, de modo que cualquier especie nueva obtiene los
 * cuatro estilos de render sin trabajo adicional.
 *
 * `keys` guarda las posiciones en tres estados de apertura (0, 0.5 y 1). El
 * shader interpola entre ellas con una parábola, lo que permite abrir una flor
 * en tiempo real sin regenerar geometría.
 */
export interface SurfacePatch {
  nu: number;
  nv: number;
  keys: [Float32Array, Float32Array, Float32Array];
  part: PatchPart;
  /** 0 = pétalo interior, 1 = pétalo exterior (o capa, según la pieza). */
  order: number;
  /** Aleatorio estable en [0, 1) para variaciones de color. */
  rand: number;
  /** Tubos: la columna u = 1 coincide con u = 0. */
  closed?: boolean;
  /** Bordes que cuentan como canto visible (para el ribete de color). */
  edges?: { u?: boolean; v0?: boolean; v1?: boolean };
}

export const PatchPart = { Petal: 0, Sepal: 1, Core: 2 } as const;
export type PatchPart = (typeof PatchPart)[keyof typeof PatchPart];

export type SurfaceFn = (u: number, v: number, key: 0 | 1 | 2) => V3;

/** Muestrea una función de superficie. u ∈ [-1, 1], v ∈ [0, 1]. */
export function samplePatch(
  nu: number,
  nv: number,
  fn: SurfaceFn,
  meta: Omit<SurfacePatch, 'nu' | 'nv' | 'keys'>,
  morphs = true,
): SurfacePatch {
  const sample = (key: 0 | 1 | 2): Float32Array => {
    const out = new Float32Array(nu * nv * 3);
    let o = 0;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const p = fn((i / (nu - 1)) * 2 - 1, j / (nv - 1), key);
        out[o++] = p[0];
        out[o++] = p[1];
        out[o++] = p[2];
      }
    }
    return out;
  };
  const k2 = sample(2);
  return { nu, nv, keys: morphs ? [sample(0), sample(1), k2] : [k2, k2, k2], ...meta };
}
