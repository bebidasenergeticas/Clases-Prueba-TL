import { bezier, catmullRom, v3, type V3 } from '../utils/math';
import type { Rng } from '../utils/rng';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

export interface StemPath {
  /** Puntos por los que pasa, de la base al cáliz. */
  points: V3[];
  radius: number;
  order: number;
  thorns: number;
}

/** Tubo a lo largo de una curva, con un marco estable (sin torsión visible). */
export function buildTube(
  path: (t: number) => V3,
  radius: (t: number) => number,
  nv: number,
  nu: number,
  order: number,
  rand: number,
): SurfacePatch {
  return samplePatch(
    nu,
    nv,
    (u, v) => {
      const p = path(v);
      const dir = v3.norm(v3.sub(path(Math.min(1, v + 0.01)), path(Math.max(0, v - 0.01))));
      const ref: V3 = Math.abs(dir[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0];
      const x = v3.norm(v3.cross(dir, ref));
      const y = v3.cross(dir, x);
      const a = -u * Math.PI;
      const r = radius(v);
      return v3.add(p, v3.add(v3.scale(x, Math.cos(a) * r), v3.scale(y, Math.sin(a) * r)));
    },
    { part: PatchPart.Petal, order, rand, closed: true },
    false,
  );
}

export function buildStem(stem: StemPath, rng: Rng, detail: number): SurfacePatch[] {
  const path = (t: number): V3 => catmullRom(stem.points, t);
  // Se ensancha apenas en la base y bajo la flor.
  const radius = (t: number): number => stem.radius * (1.12 - 0.3 * Math.sin(Math.PI * t) + 0.12 * t ** 8);
  const out = [buildTube(path, radius, detail, 7, stem.order, rng.next())];
  for (let i = 0; i < stem.thorns; i++) {
    const t = rng.range(0.32, 0.86);
    const p = path(t);
    const dir = v3.norm(v3.sub(path(t + 0.01), path(t - 0.01)));
    const side = v3.norm(v3.cross(dir, [rng.spread(1), 0.2, rng.spread(1)]));
    const len = stem.radius * rng.range(2.2, 3.1);
    const tip = v3.add(v3.add(p, v3.scale(side, len + stem.radius)), v3.scale(dir, -len * 0.4));
    const base = v3.add(p, v3.scale(side, stem.radius * 0.6));
    // La espina usa la v del tallo en su punto de anclaje para crecer con él.
    const thorn = buildTube((s) => v3.lerp(base, tip, s), (s) => stem.radius * 0.75 * (1 - s) ** 1.3 + 1e-4, 4, 6, stem.order, 0.2);
    out.push(thorn);
  }
  return out;
}

export const arc = (a: V3, b: V3, c: V3, d: V3) => (t: number): V3 => bezier(a, b, c, d, t);
