import { DEG, lerp, smoothstep, type V3 } from '../utils/math';
import { fbm1 } from '../utils/noise';
import { Rng } from '../utils/rng';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

export interface WrapperOptions {
  seed: number;
  /** Radio del cuello, donde se ata el moño. */
  neck: number;
  /** Altura del borde lateral sobre el cuello. */
  height: number;
  /** Semiángulo del cono que abraza a las flores (radianes). */
  angle: number;
  layers: number;
  /** Longitud de la falda por debajo del moño. */
  skirt: number;
  nu: number;
  nv: number;
}

/**
 * Envoltorio de florista: hojas de papel enrolladas en cono que se cruzan al
 * frente en "V", con pliegues que nacen del amarre, esquinas altas a los lados
 * y una falda plisada por debajo.
 *
 * Tres estados de apertura: ceñido (0), natural (~0.7) y desplegado (1).
 */
export function buildWrapper(o: WrapperOptions): SurfacePatch[] {
  const rng = new Rng(o.seed ^ 0x5a17);
  const patches: SurfacePatch[] = [];
  for (let layer = 0; layer < o.layers; layer++) patches.push(buildSheet(o, layer, rng.fork(layer)));
  const skirts = Math.min(o.layers, 2);
  for (let layer = 0; layer < skirts; layer++) patches.push(buildSkirt(o, layer, rng.fork(40 + layer)));
  return patches;
}

const OPENING = [0.34, 1.0, 1.42] as const;

function buildSheet(o: WrapperOptions, layer: number, rng: Rng): SurfacePatch {
  const inner = o.layers > 1 ? layer / (o.layers - 1) : 0;
  const seed = rng.int(1e6);
  // Cada hoja gira un poco respecto a la anterior: los bordes no coinciden.
  const turn = layer === 0 ? 0 : (layer % 2 ? 1 : -1) * (0.2 + 0.13 * layer) + rng.spread(0.05);
  const span = (layer === 0 ? 203 : 192 - 9 * layer) * DEG;
  const height = o.height * (1 + 0.075 * layer + rng.spread(0.012));
  const front = (layer === 0 ? 0.46 : 0.52 + 0.035 * layer) + rng.spread(0.015);
  const corner = 0.5 + rng.spread(0.03);
  const gap = layer * 0.032;
  const pleats = 19 + rng.int(6);
  const cross = layer % 2 ? -1 : 1;

  const rim = (s: number): number => {
    // s: 0 = espalda, 1 = cruce frontal. Sube a las esquinas y cae en diagonal.
    const up = lerp(0.95, 1.06, smoothstep(0, corner, s));
    const down = lerp(1.06, front, smoothstep(0, 1, ((s - corner) / (1 - corner)) ** 0.92));
    return s < corner ? up : down;
  };

  return samplePatch(
    o.nu,
    o.nv,
    (u, v, key) => {
      const az = -Math.PI / 2 + turn + u * span;
      const s = Math.abs(u);
      const ripple = fbm1(u * 4.2 + 3, seed, 2);
      const h = height * rim(s) * (1 + 0.035 * ripple);
      const y = v * h;
      const open = OPENING[key];
      const slope = Math.tan(o.angle * open);
      // Perfil: sale casi vertical del amarre y se abre con una curva de copa.
      const t = y / o.height;
      const flare = o.neck + slope * o.height * (0.98 * t - 0.12 * t * (1 - t));
      const pleat = Math.abs(Math.sin(u * pleats + ripple * 2.2)) ** 1.4 - 0.5;
      const fold = pleat * smoothstep(0, 0.16, v) * (0.085 * (1 - smoothstep(0.1, 0.95, v)) + 0.014);
      const wave = 0.085 * open * smoothstep(0.35, 1, v) * fbm1(u * 6.4 + 20, seed + 5, 2) * 2;
      const lip = 0.085 * open * smoothstep(0.86, 1, v) ** 1.5;
      const overlap = cross * u * 0.024;
      const r = Math.max(0.05, flare + fold + wave + lip - gap + overlap);
      const p: V3 = [Math.cos(az) * r, y - 0.03 * lip * 8, Math.sin(az) * r];
      return p;
    },
    { part: PatchPart.Petal, order: inner, rand: rng.next(), edges: { v1: true, u: true } },
  );
}

/** Perfil de campana de la falda; el moño lo usa para caer por encima. */
export function skirtRadius(neck: number, v: number, open = 1): number {
  return neck + 0.34 * open * Math.sin(Math.min(1, v * 0.62) * Math.PI) ** 0.9;
}

function buildSkirt(o: WrapperOptions, layer: number, rng: Rng): SurfacePatch {
  const seed = rng.int(1e6);
  const len = o.skirt * (1 - 0.1 * layer);
  const pleats = 13 + layer * 3;
  const nu = Math.max(65, o.nu);
  return samplePatch(
    nu,
    Math.max(9, o.nv >> 1),
    (u, v, key) => {
      const az = u * Math.PI + 0.3;
      const open = [0.45, 0.9, 1.15][key]!;
      const ripple = fbm1(Math.cos(az) * 2.3 + 5, seed, 2) + fbm1(Math.sin(az) * 2.3 + 9, seed + 3, 2);
      const h = len * (1 + 0.06 * ripple);
      const base = skirtRadius(o.neck, v, open) * (1 - 0.04 * layer);
      const pleat = Math.abs(Math.sin((az * pleats) / 2)) ** 1.2 - 0.5;
      const r = base + pleat * (0.008 + 0.15 * Math.min(v, 0.62)) + 0.03 * ripple * v;
      return [Math.cos(az) * r, -v * h, Math.sin(az) * r];
    },
    { part: PatchPart.Petal, order: layer * 0.4, rand: rng.next(), closed: false, edges: { v1: true } },
  );
}
