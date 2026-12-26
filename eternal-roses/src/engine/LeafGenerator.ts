import { clamp01, smoothstep } from '../utils/math';
import { fbm1 } from '../utils/noise';
import type { Rng } from '../utils/rng';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

/**
 * Hojas. Nacen en el origen, crecen hacia +Y y muestran el haz hacia +Z.
 * El color de las nervaduras se resuelve en el shader a partir de (u, v);
 * aquí se modela su relieve, el pliegue central y el borde aserrado.
 */
export function buildRoseLeaf(rng: Rng, nv: number): SurfacePatch {
  const seed = rng.int(1e6);
  const bend = rng.range(0.25, 0.75);
  const fold = rng.range(0.16, 0.34);
  const teeth = 11;
  const width = rng.range(0.36, 0.43);
  const twist = rng.spread(0.35);
  return samplePatch(
    11,
    Math.max(26, nv * 2),
    (u, v) => {
      const a = Math.abs(u);
      const outline = Math.sin(Math.PI * clamp01(v) ** 0.78) ** 0.85 * (1 - 0.16 * v);
      const saw = 1 - ((v * teeth) % 1);
      const w = width * outline * (1 + 0.065 * saw * smoothstep(0.7, 1, a) * smoothstep(0, 0.12, v)) + 0.006;
      const x = u * w;
      const y = v * (1 + 0.02 * saw * a);
      // Pliegue en V, caída hacia la punta y ondulación entre nervios.
      const vein = 0.012 * Math.cos((v * 8.5 - a * 1.25) * Math.PI * 2) * a * (1 - a) * 4;
      let z = fold * a * w - bend * v * v * 0.55 + vein + 0.05 * fbm1(v * 3 + u, seed) * a;
      const ang = twist * v;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const xx = x * c - z * s * 0.3;
      z = z * c + x * s;
      return [xx, y - bend * 0.18 * v * v, z];
    },
    { part: PatchPart.Petal, order: 0, rand: rng.next() },
    false,
  );
}

export function buildTulipLeaf(rng: Rng, nv: number): SurfacePatch {
  const seed = rng.int(1e6);
  const bend = rng.range(0.2, 0.6);
  const width = rng.range(0.095, 0.125);
  const twist = rng.spread(0.9);
  return samplePatch(
    9,
    Math.max(24, nv * 2),
    (u, v) => {
      const w = width * (0.42 + 0.95 * Math.sin(Math.PI * clamp01(0.1 + 0.8 * v)) ** 0.8) * (1 - v ** 6) ** 0.6 + 0.002;
      const ang = twist * v * v;
      const x = u * w;
      const z = 0.9 * u * u * w + 0.025 * fbm1(v * 5 + u * 0.6, seed) * Math.abs(u);
      return [
        x * Math.cos(ang) - z * Math.sin(ang),
        v - bend * 0.12 * v ** 3,
        z * Math.cos(ang) + x * Math.sin(ang) - bend * 0.42 * v ** 2.6,
      ];
    },
    { part: PatchPart.Petal, order: 0, rand: rng.next() },
    false,
  );
}

/** Flor diminuta de cinco pétalos para el follaje de relleno (paniculata). */
export function buildFillerFloret(rng: Rng): SurfacePatch[] {
  const out: SurfacePatch[] = [];
  for (let i = 0; i < 5; i++) {
    const az = (i / 5) * Math.PI * 2;
    const lift = rng.range(0.45, 0.95);
    out.push(
      samplePatch(
        4,
        4,
        (u, v) => {
          const w = 0.36 * Math.sin(Math.PI * (0.12 + 0.76 * v));
          const r = 0.08 + v * 0.62;
          const x = u * w;
          const y = lift * v * v * 0.6 + 0.14 * u * u;
          return [r * Math.cos(az) - x * Math.sin(az), y, r * Math.sin(az) + x * Math.cos(az)];
        },
        { part: PatchPart.Petal, order: 0, rand: rng.next() },
        false,
      ),
    );
  }
  out.push(
    samplePatch(
      5,
      3,
      (u, v) => {
        const a = u * Math.PI;
        const r = 0.17 * Math.cos((v * Math.PI) / 2);
        return [Math.cos(a) * r, 0.05 + 0.16 * Math.sin((v * Math.PI) / 2), Math.sin(a) * r];
      },
      { part: PatchPart.Core, order: 0, rand: rng.next(), closed: true },
      false,
    ),
  );
  return out;
}
