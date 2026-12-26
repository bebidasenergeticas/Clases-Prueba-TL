import { catmullRom, lerp, smoothstep, v3, type V3 } from '../utils/math';
import { Rng } from '../utils/rng';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

export interface RibbonOptions {
  seed: number;
  neck: number;
  size: number;
  /** Radio de la falda a una profundidad dada: las colas caen sobre ella. */
  drape: (depth: number) => number;
  nu: number;
  nv: number;
}

/** Cinta barrida: una curva central y una dirección de ancho que varía con t. */
function strip(
  o: RibbonOptions,
  path: (t: number) => V3,
  width: (t: number) => V3,
  gather: (t: number) => number,
  meta: { part: PatchPart; order: number; rand: number },
  notch = 0,
  length = 1,
): SurfacePatch {
  return samplePatch(
    o.nu,
    Math.round(o.nv * length),
    (u, v) => {
      // Corte en cola de golondrina: el centro termina antes que las puntas.
      const t = v * (1 - notch * (1 - Math.abs(u)) * smoothstep(0.55, 1, v));
      const p = path(t);
      const w = width(t);
      const dir = v3.norm(v3.sub(path(Math.min(1, t + 0.01)), path(Math.max(0, t - 0.01))));
      const n = v3.norm(v3.cross(v3.norm(w), dir));
      // Frunces que nacen del nudo y una ligera panza de la tela.
      const g = gather(t);
      const lift = o.size * (0.036 * g * Math.cos(u * Math.PI * 2.5) + 0.02 * (1 - g) * (1 - u * u));
      return v3.add(p, v3.add(v3.scale(w, u), v3.scale(n, lift)));
    },
    { ...meta, edges: { u: true } },
    false,
  );
}

/**
 * Moño de seda: banda alrededor del cuello, dos lazadas, nudo y dos colas.
 * El frente mira hacia +Z y el cuello está en el origen.
 */
export function buildRibbon(o: RibbonOptions): SurfacePatch[] {
  const rng = new Rng(o.seed ^ 0x3c6e);
  const s = o.size;
  const z0 = o.neck + 0.09;
  const half = 0.125 * s;
  const patches: SurfacePatch[] = [];

  // Banda: sigue el cuello, algo inclinada.
  patches.push(
    samplePatch(
      5,
      Math.max(40, o.nv),
      (u, v) => {
        const a = Math.PI / 2 + v * Math.PI * 2;
        const r = o.neck + 0.05 + 0.012 * Math.cos(u * 4) + 0.008 * Math.sin(a * 7);
        return [Math.cos(a) * r, u * 0.075 * s + 0.018 * Math.sin(a), Math.sin(a) * r];
      },
      { part: PatchPart.Core, order: 0, rand: 0.5, edges: { u: true } },
      false,
    ),
  );

  for (const side of [-1, 1]) {
    const reach = (0.74 + rng.spread(0.03)) * s;
    const rise = (0.36 + rng.spread(0.03)) * s;
    const droop = rng.range(0.02, 0.07) * s;
    // Lazada: sale por arriba, da la vuelta y regresa por detrás y abajo.
    const loop: V3[] = [
      [0, 0.015 * s, z0 + 0.02],
      [side * reach * 0.34, rise * 0.62, z0 + 0.15 * s],
      [side * reach * 0.76, rise * 0.98 - droop, z0 + 0.1 * s],
      [side * reach * 1.0, rise * 0.45 - droop, z0 - 0.06 * s],
      [side * reach * 0.8, -rise * 0.2 - droop, z0 - 0.09 * s],
      [side * reach * 0.36, -rise * 0.2, z0 - 0.0 * s],
      [0, -0.015 * s, z0 + 0.0],
    ];
    patches.push(
      strip(
        o,
        (t) => catmullRom(loop, t),
        (t) => {
          // El ancho gira a lo largo de la lazada: se ve el haz y el envés.
          const open = Math.sin(Math.PI * t) ** 0.5;
          const w = half * lerp(0.36, 1.32, open);
          return v3.scale(v3.norm([side * 0.1 * Math.cos(Math.PI * t), 0.86, 0.52 + 0.25 * t]), w);
        },
        (t) => 1 - smoothstep(0, 0.42, Math.min(t, 1 - t)),
        { part: PatchPart.Petal, order: side < 0 ? 0 : 0.12, rand: rng.next() },
        0,
        1.3,
      ),
    );

    // Cola: cae desde el nudo con una onda larga y un giro suave.
    const len = (1.28 + rng.range(-0.08, 0.14)) * s;
    const out = (0.27 + rng.spread(0.04)) * s;
    // Apoya sobre la tela plisada: el radio de la falda más un poco de aire.
    const over = (depth: number, x: number): number => {
      const r = o.drape(depth) + 0.075;
      return Math.sqrt(Math.max(0.01, r * r - x * x)) + 0.02;
    };
    const drop = (k: number, x: number, lift: number): V3 => [side * x, -len * k, over(len * k, x) + lift];
    const tail: V3[] = [
      [side * 0.015 * s, -0.01 * s, z0 + 0.035 * s],
      drop(0.2, out * 0.4, 0.09 * s),
      drop(0.45, out * 0.86, 0.06 * s),
      drop(0.72, out * 1.0, 0.09 * s),
      drop(1, out * 1.42, 0.03 * s),
    ];
    const roll = rng.range(0.25, 0.5) * side;
    patches.push(
      strip(
        o,
        (t) => catmullRom(tail, t),
        (t) => {
          const a = roll * Math.sin(t * Math.PI * 1.35) - side * 0.12;
          const w = half * lerp(0.42, 0.96, smoothstep(0, 0.3, t));
          return v3.scale(v3.norm([Math.cos(a), side * 0.28, -Math.sin(a)]), w);
        },
        (t) => 1 - smoothstep(0, 0.4, t),
        { part: PatchPart.Sepal, order: side < 0 ? 0.18 : 0.26, rand: rng.next() },
        0.085,
        1.3,
      ),
    );
  }

  // Nudo: un pequeño cojín de tela con pliegues verticales.
  patches.push(
    samplePatch(
      17,
      13,
      (u, v) => {
        const a = u * Math.PI * 0.98 + Math.PI / 2;
        const y = (v - 0.5) * 2;
        const body = Math.sqrt(Math.max(0, 1 - (y * 0.82) ** 4));
        const crease = 1 + 0.07 * Math.sin(u * 13 + y * 1.4);
        return [
          Math.cos(a) * 0.092 * s * body * crease,
          y * 0.098 * s,
          z0 + 0.012 * s + Math.sin(a) * 0.086 * s * body * crease,
        ];
      },
      { part: PatchPart.Core, order: 0, rand: 0.6, closed: false },
      false,
    ),
  );
  return patches;
}
