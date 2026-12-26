import type { BouquetConfig } from '../config/bouquetConfig';
import { clamp, GOLDEN_ANGLE, lerp, v3, type V3 } from '../utils/math';
import { Rng } from '../utils/rng';
import type { FlowerSpecies } from './FlowerSpecies';
import type { StemPath } from './StemGenerator';

export type Quat = [number, number, number, number];

export interface Placement {
  pos: V3;
  quat: Quat;
  scale: number;
  variant: number;
  /** Fase de balanceo, cuantizada a 8 bits para coincidir con el tallo. */
  phase: number;
  /** Turno de aparición: 0 = primero. */
  order: number;
}

export interface FlowerPlacement extends Placement {
  /** Centro visual y radio, para colisiones, selección y encuadre. */
  center: V3;
  radius: number;
  openOffset: number;
}

export interface BouquetLayout {
  flowers: FlowerPlacement[];
  stems: (StemPath & { phase: number })[];
  leaves: Placement[];
  florets: Placement[];
  floretStems: (StemPath & { phase: number })[];
  /** Cúpula de flores: altura del centro, radio y semiángulo que ocupa. */
  dome: { y: number; radius: number; spread: number };
  neck: number;
  wrapper: { height: number; angle: number; skirt: number };
  /** Encuadre: radio y altura del conjunto. */
  bounds: { top: number; bottom: number; radius: number };
}

const phaseOf = (rng: Rng): number => Math.round(rng.next() * 255) / 255;

/** Cuaternión que lleva +Y a `up` y orienta +Z hacia `face`. */
export function orient(up: V3, face: V3): Quat {
  const y = v3.norm(up);
  let z = v3.sub(face, v3.scale(y, v3.dot(face, y)));
  if (v3.len(z) < 1e-4) z = Math.abs(y[0]) < 0.9 ? v3.cross([1, 0, 0], y) : v3.cross([0, 0, 1], y);
  z = v3.norm(z);
  const x = v3.cross(y, z);
  const m00 = x[0], m10 = x[1], m20 = x[2];
  const m01 = y[0], m11 = y[1], m21 = y[2];
  const m02 = z[0], m12 = z[1], m22 = z[2];
  const tr = m00 + m11 + m22;
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
}

const onCap = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.cos(theta),
  Math.sin(theta) * Math.sin(phi),
];

/**
 * Reparte flores sobre una cúpula cuyos tallos convergen en el amarre.
 *
 * 1. Siembra por filotaxis (espiral de ángulo áureo).
 * 2. Relajación: cada flor empuja a sus vecinas hasta respetar sus radios.
 * 3. Relieve: alturas alternadas para que las cabezas se encajen sin cortarse.
 */
export function layoutBouquet(c: BouquetConfig, species: FlowerSpecies, variants: number, leafVariants: number): BouquetLayout {
  const rng = new Rng(c.seed);
  const n = c.flowerCount;
  const unit = 0.5 * c.flowerSize;
  const radius = species.footprint * unit;
  const spacing = (radius * 1.37) / Math.sqrt(c.density);
  const area = n * spacing * spacing * 0.866;

  // Con pocas flores la cúpula es un casquete; con muchas, casi media esfera.
  const spread = n > 1 ? 1.32 * (1 - Math.exp(-(n + 1) / 8)) : 0;
  const domeR = n > 1 ? Math.sqrt(area / (2 * Math.PI * (1 - Math.cos(spread)))) : radius;
  // Altura de la hilera más baja sobre el amarre.
  const skirtRow = (1.72 + 0.006 * n + 0.32 * unit) * c.stemHeight * (n === 1 ? 1.35 : 1);
  const domeY = skirtRow - domeR * Math.cos(spread);

  const sizes: number[] = [];
  const dirs: V3[] = [];
  const spin = rng.range(0, Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const theta = Math.acos(1 - k * (1 - Math.cos(spread)));
    dirs.push(onCap(n === 1 ? 0 : theta, spin + i * GOLDEN_ANGLE + rng.spread(0.12)));
    sizes.push(1 + rng.spread(0.11) - 0.05 * k);
  }
  relax(dirs, sizes, spacing / domeR, spread);

  const flowers: FlowerPlacement[] = dirs.map((dir, i) => {
    const theta = Math.acos(clamp(dir[1], -1, 1));
    const rel = spread > 0 ? theta / spread : 0;
    const scale = unit * sizes[i]!;
    // Alterna planos de profundidad para que las cabezas se encajen.
    const relief = ((i % 3) - 1) * 0.1 * radius + rng.spread(0.05) * radius * 2;
    const wild: V3 = [rng.spread(0.11), 0, rng.spread(0.11)];
    const out = v3.norm(v3.add(v3.lerp([0, 1, 0], dir, c.flowerTilt), wild));
    const center: V3 = v3.add([0, domeY, 0], v3.scale(dir, domeR + relief));
    const pos = v3.sub(center, v3.scale(out, species.center * scale));
    return {
      pos,
      quat: orient(out, [rng.spread(1), rng.spread(1), rng.spread(1)]),
      scale,
      variant: i % variants,
      phase: phaseOf(rng),
      order: rel,
      center,
      radius: species.footprint * scale,
      openOffset: rng.spread(0.13) - 0.05 * rel,
    };
  });

  const neck = clamp(0.16 + 0.022 * Math.sqrt(n), 0.17, 0.36);
  const skirt = 0.92 * Math.sqrt(c.wrapperSize);
  const stemRadius = (species.id === 'tulip' ? 0.032 : 0.026) * Math.sqrt(c.flowerSize);
  const stems = flowers.map((f, i) => {
    const k = Math.sqrt((i + 0.5) / n);
    const a = i * GOLDEN_ANGLE + spin;
    const tie: V3 = [Math.cos(a) * neck * 0.72 * k, 0, Math.sin(a) * neck * 0.72 * k];
    const axis = axisOf(f.quat);
    const under = v3.sub(f.pos, v3.scale(axis, 0.12 * f.scale));
    // Los tallos se cruzan en espiral por debajo del amarre.
    const foot: V3 = [-tie[0] * 1.5 + rng.spread(0.05), -skirt * rng.range(0.9, 1.06), -tie[2] * 1.5 + rng.spread(0.05)];
    const drop = v3.sub(under, v3.scale(axis, 0.42 * f.scale));
    // Sube recto desde el amarre y se inclina al llegar a su flor.
    const bow: V3 = [lerp(tie[0], drop[0], 0.55) + rng.spread(0.05), drop[1] * 0.56, lerp(tie[2], drop[2], 0.55) + rng.spread(0.05)];
    return {
      points: [foot, tie, bow, drop, under],
      radius: stemRadius * rng.range(0.9, 1.12),
      order: f.order,
      phase: f.phase,
      thorns: species.id === 'rose' ? (n <= 12 ? 5 : 2) : 0,
    };
  });

  const frame: Frame = { y: domeY, dome: domeR, spread, neck, radius, rim: skirtRow };
  const leaves = placeLeaves(c, species, flowers, rng.fork(7), frame, leafVariants);
  const { florets, floretStems } = placeFiller(c, rng.fork(9), frame);

  // El cono del papel abraza a las flores de la orilla.
  const reach = Math.max(...flowers.map((f) => Math.hypot(f.center[0], f.center[2]) + f.radius * 0.93));
  const height = Math.max(0.9, skirtRow - 0.06 * radius) * c.wrapperSize;
  const wrapper = { height, angle: Math.atan((reach - neck) / Math.max(0.6, skirtRow * 1.04)), skirt };

  const top = Math.max(...flowers.map((f) => f.center[1] + f.radius * 0.95));
  return {
    flowers,
    stems,
    leaves,
    florets,
    floretStems,
    dome: { y: domeY, radius: domeR, spread },
    neck,
    wrapper,
    bounds: { top, bottom: -Math.max(skirt, 1.36 * (c.showRibbon ? c.ribbonSize : 0)), radius: Math.max(reach, Math.tan(wrapper.angle) * height) * 1.06 },
  };
}

/** Gira un vector por un cuaternión. */
function rotate([x, y, z, w]: Quat, v: V3): V3 {
  const t = v3.scale(v3.cross([x, y, z], v), 2);
  return v3.add(v3.add(v, v3.scale(t, w)), v3.cross([x, y, z], t));
}

/** Eje +Y girado por el cuaternión. */
export function axisOf([x, y, z, w]: Quat): V3 {
  return [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
}

/** Empuja las direcciones entre sí hasta que cada pareja respeta su distancia. */
function relax(dirs: V3[], sizes: number[], minAngle: number, spread: number): void {
  const n = dirs.length;
  if (n < 2) return;
  for (let it = 0; it < 70; it++) {
    const heat = 1 - it / 90;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = dirs[i]!;
        const b = dirs[j]!;
        const d = v3.sub(b, a);
        const len = v3.len(d) || 1e-5;
        const want = minAngle * 0.5 * (sizes[i]! + sizes[j]!);
        if (len >= want) continue;
        const push = ((want - len) / len) * 0.5 * heat;
        dirs[i] = v3.norm(v3.sub(a, v3.scale(d, push)));
        dirs[j] = v3.norm(v3.add(b, v3.scale(d, push)));
      }
    }
    // La orilla cede un poco, pero mantiene la forma del ramo.
    for (let i = 0; i < n; i++) {
      const d = dirs[i]!;
      const theta = Math.acos(clamp(d[1], -1, 1));
      const limit = spread * 1.04;
      if (theta > limit) {
        const phi = Math.atan2(d[2], d[0]);
        dirs[i] = onCap(lerp(theta, limit, 0.6), phi);
      }
    }
  }
}

interface Frame {
  /** Centro y radio de la cúpula. */
  y: number;
  dome: number;
  spread: number;
  neck: number;
  /** Radio de una flor. */
  radius: number;
  /** Altura de la hilera inferior de flores. */
  rim: number;
}

function placeLeaves(
  c: BouquetConfig,
  species: FlowerSpecies,
  flowers: FlowerPlacement[],
  rng: Rng,
  f: Frame,
  variants: number,
): Placement[] {
  const out: Placement[] = [];
  if (c.leafAmount <= 0) return out;
  const n = flowers.length;
  const waist = f.neck + f.dome * Math.sin(f.spread);

  if (species.leaf === 'tulip') {
    // Hojas largas que suben desde el amarre junto a los tallos.
    const count = Math.round((3 + n * 0.95) * c.leafAmount * 1.6);
    for (let i = 0; i < count; i++) {
      const phi = i * GOLDEN_ANGLE + rng.spread(0.2);
      const lean = Math.atan(waist / f.rim) * rng.range(0.25, 0.7);
      const dir = onCap(lean, phi);
      const base = v3.scale(dir, f.rim * rng.range(0.12, 0.26));
      out.push({
        pos: base,
        quat: orient(dir, [-dir[0], 0.25, -dir[2]]),
        scale: f.rim * rng.range(0.72, 1.02),
        variant: rng.int(variants),
        phase: phaseOf(rng),
        order: rng.next() * 0.6,
      });
    }
    return out;
  }

  // Ramitas de tres foliolos que asoman entre las rosas y sobre el papel.
  const sprigs = Math.round((7 + n * 0.95) * c.leafAmount * 1.9);
  const taken = flowers.map((o) => ({ dir: v3.norm(v3.sub(o.center, [0, f.y, 0])), weight: 1 }));
  for (let i = 0; i < sprigs; i++) {
    const phi = i * GOLDEN_ANGLE * 1.31 + rng.spread(0.25);
    const phase = phaseOf(rng);
    const order = 0.25 + rng.next() * 0.6;
    let base: V3;
    let outward: V3;
    let size = f.radius * rng.range(0.95, 1.3);
    if (n === 1) {
      // Una sola rosa: las hojas nacen a lo largo del tallo.
      const y = f.rim * rng.range(0.34, 0.78);
      outward = v3.norm([Math.cos(phi), rng.range(0.25, 0.8), Math.sin(phi)]);
      base = [0, y, 0];
      size *= 1.35;
    } else {
      const collar = i % 5 < 3;
      // Se proponen varios sitios y gana el más despejado: así el follaje
      // tapa los huecos entre rosas y los tallos bajo la última hilera.
      let dir: V3 = [0, 1, 0];
      let best = -1;
      for (let k = 0; k < 10; k++) {
        const theta = collar ? f.spread * rng.range(0.96, 1.2) : f.spread * Math.sqrt(rng.range(0.03, 0.8));
        const d = onCap(theta, phi + (k ? rng.range(0, Math.PI * 2) : 0));
        let room = 9;
        for (const o of taken) room = Math.min(room, v3.len(v3.sub(o.dir, d)) * o.weight);
        if (room > best) {
          best = room;
          dir = d;
        }
      }
      taken.push({ dir, weight: 1.35 });
      base = v3.add([0, f.y, 0], v3.scale(dir, f.dome * (collar ? 0.84 : 0.93)));
      // En la orilla apuntan hacia arriba para no atravesar el papel.
      outward = v3.norm(v3.add(dir, [0, collar ? 0.75 : 0.2, 0]));
    }
    const face = v3.norm(v3.add([0, 0.6, 0], v3.scale(outward, -0.2)));
    const side = v3.norm(v3.cross(outward, face));
    const push = (d: V3, at: V3, s: number): void => {
      const variant = rng.int(variants);
      const fit = n === 1 ? { quat: orient(d, face), scale: size * s } : settleLeaf(at, d, face, size * s, flowers);
      if (fit) out.push({ pos: at, ...fit, variant, phase, order });
    };
    push(outward, v3.add(base, v3.scale(outward, size * 0.34)), 1);
    for (const sgn of [-1, 1]) {
      const d = v3.norm(v3.add(v3.scale(outward, 0.62), v3.scale(side, sgn * rng.range(0.75, 1))));
      push(d, v3.add(base, v3.scale(outward, size * 0.2)), rng.range(0.68, 0.84));
    }
  }
  return out;
}

/** Puntos de la lámina de una hoja de largo 1: nervio central y orillas. */
const BLADE: V3[] = [[0, 0.35, -0.03], [0, 0.65, -0.12], [0, 0.98, -0.26], [-0.32, 0.42, -0.02], [0.32, 0.42, -0.02], [-0.24, 0.72, -0.13], [0.24, 0.72, -0.13]];

/** Cuánto se mete una hoja dentro de las flores (0 = nada). */
export function leafClash(pos: V3, quat: Quat, scale: number, flowers: FlowerPlacement[]): number {
  let clash = 0;
  for (const b of BLADE) {
    const p = v3.add(pos, rotate(quat, v3.scale(b, scale)));
    for (const o of flowers) clash += Math.max(0, 1 - v3.len(v3.sub(p, o.center)) / (o.radius * 0.84));
  }
  return clash;
}

/**
 * Levanta, gira o acorta una hoja hasta que libra los pétalos vecinos.
 * Devuelve null si no hay forma de acomodarla: mejor un hueco que un cruce.
 */
function settleLeaf(pos: V3, dir: V3, face: V3, scale: number, flowers: FlowerPlacement[]): Pick<Placement, 'quat' | 'scale'> | null {
  // Hacia afuera de la flor más cercana es hacia donde hay lugar.
  let away: V3 = dir;
  let near = Infinity;
  for (const o of flowers) {
    const d = v3.sub(pos, o.center);
    if (v3.len(d) < near) {
      near = v3.len(d);
      away = v3.norm(d);
    }
  }
  let best: Pick<Placement, 'quat' | 'scale'> | null = null;
  let least = 0.42;
  for (const shrink of [1, 0.82, 0.66]) {
    for (const lift of [0, 0.35, 0.8, 1.6]) {
      for (const up of lift ? [0, 0.7] : [0]) {
        const d = v3.norm(v3.add(v3.add(dir, v3.scale(away, lift)), [0, up, 0]));
        const quat = orient(d, face);
        const clash = leafClash(pos, quat, scale * shrink, flowers) + lift * 0.02 + (1 - shrink) * 0.12;
        if (clash < least) {
          least = clash;
          best = { quat, scale: scale * shrink };
        }
      }
    }
  }
  return best;
}

function placeFiller(c: BouquetConfig, rng: Rng, f: Frame): Pick<BouquetLayout, 'florets' | 'floretStems'> {
  const florets: Placement[] = [];
  const floretStems: BouquetLayout['floretStems'] = [];
  const sprays = Math.round((6 + c.flowerCount * 0.75) * c.fillerAmount * 1.5);
  for (let i = 0; i < sprays; i++) {
    const theta = Math.max(0.12, f.spread * Math.sqrt((i + 0.5) / sprays) * 1.02);
    const phi = i * GOLDEN_ANGLE * 1.17 + 0.7;
    const dir = onCap(theta, phi);
    const phase = phaseOf(rng);
    const order = rng.next();
    const node = v3.add([0, f.y, 0], v3.scale(dir, f.dome * rng.range(0.84, 0.95)));
    const tie: V3 = [Math.cos(phi) * f.neck * 0.5, 0, Math.sin(phi) * f.neck * 0.5];
    floretStems.push({
      points: [tie, [lerp(tie[0], node[0], 0.55), node[1] * 0.55, lerp(tie[2], node[2], 0.55)], node],
      radius: 0.009, order, phase, thorns: 0,
    });
    const heads = 7 + rng.int(6);
    for (let k = 0; k < heads; k++) {
      const jitter: V3 = [rng.spread(1), rng.range(0.1, 1), rng.spread(1)];
      const tip = v3.add(node, v3.add(v3.scale(dir, f.radius * rng.range(0.45, 1.3)), v3.scale(jitter, f.radius * 0.42)));
      const up = v3.norm(v3.add(dir, v3.scale(jitter, 0.5)));
      florets.push({ pos: tip, quat: orient(up, jitter), scale: rng.range(0.05, 0.082), variant: 0, phase, order });
      floretStems.push({ points: [node, v3.add(v3.lerp(node, tip, 0.55), [rng.spread(0.02), 0.03, rng.spread(0.02)]), tip], radius: 0.0055, order, phase, thorns: 0 });
    }
  }
  return { florets, floretStems };
}

/** Peor solape entre dos flores, en fracción de la suma de radios (0 = ninguno). */
export function worstOverlap(flowers: FlowerPlacement[]): number {
  let worst = 0;
  for (let i = 0; i < flowers.length; i++) {
    for (let j = i + 1; j < flowers.length; j++) {
      const a = flowers[i]!;
      const b = flowers[j]!;
      const gap = v3.len(v3.sub(a.center, b.center)) / (a.radius + b.radius);
      worst = Math.max(worst, 1 - gap);
    }
  }
  return worst;
}

