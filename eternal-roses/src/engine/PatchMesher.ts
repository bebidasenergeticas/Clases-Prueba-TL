import { BufferAttribute, BufferGeometry } from 'three';
import { clamp, clamp01 } from '../utils/math';
import { Rng } from '../utils/rng';
import { DensityField } from './AmbientOcclusion';
import type { SurfacePatch } from './SurfacePatch';

export interface MeshOptions {
  /** Separación entre gemas en unidades de la pieza (0 = sin gemas). */
  gemSpacing: number;
  /** Hornea oclusión entre las superficies de esta pieza. */
  bakeAO: boolean;
  /** Fase de balanceo compartida (0..1), p. ej. la de la flor de un tallo. */
  phase?: (patchIndex: number) => number;
  seed?: number;
  /** Escala de cuantización común para variantes que comparten material. */
  quant?: number;
}

/** Mayor coordenada absoluta de un conjunto de superficies. */
export function patchBound(patches: SurfacePatch[]): number {
  let b = 0.001;
  for (const p of patches) for (const key of p.keys) for (const x of key) b = Math.max(b, Math.abs(x));
  return b;
}

export interface BotanicalGeometry {
  mesh: BufferGeometry;
  gems: BufferGeometry | null;
  /** Escala de cuantización: posición real = atributo × quant. */
  quant: number;
  gemCount: number;
  dispose(): void;
}

/**
 * Empaqueta superficies en búferes compactos (44 bytes por vértice).
 *
 *   position, p1, p2 : int16×4  posición en apertura 0, 0.5 y 1 + (u, v, orden)
 *   n0, n1, n2       : int8×4   normales + luz ambiental (anverso, reverso, botón)
 *   data             : uint8×4  aleatorio, canto, parte, fase
 */
class Packer {
  private readonly pos: [Int16Array, Int16Array, Int16Array];
  private readonly nor: [Int8Array, Int8Array, Int8Array];
  private readonly data: Uint8Array;
  n = 0;

  constructor(
    count: number,
    private readonly quant: number,
  ) {
    const p = (): Int16Array => new Int16Array(count * 4);
    const q = (): Int8Array => new Int8Array(count * 4);
    this.pos = [p(), p(), p()];
    this.nor = [q(), q(), q()];
    this.data = new Uint8Array(count * 4);
  }

  push(s: Sample, u: number, v: number, order: number, rand: number, edge: number, part: number, phase: number): void {
    const o = this.n++ * 4;
    const k = 32767 / this.quant;
    const extraP = [u, v, order];
    const extraN = [s.aoFront, s.aoBack, s.aoBud];
    for (let i = 0; i < 3; i++) {
      const P = this.pos[i]!;
      const N = this.nor[i]!;
      for (let c = 0; c < 3; c++) {
        P[o + c] = Math.round(clamp(s.p[i * 3 + c]! * k, -32767, 32767));
        N[o + c] = Math.round(clamp(s.n[i * 3 + c]!, -1, 1) * 127);
      }
      P[o + 3] = Math.round(clamp(extraP[i]!, -1, 1) * 32767);
      N[o + 3] = Math.round(clamp01(extraN[i]!) * 127);
    }
    this.data[o] = Math.round(rand * 255);
    this.data[o + 1] = Math.round(clamp01(edge) * 255);
    this.data[o + 2] = Math.round((part / 4) * 255);
    this.data[o + 3] = Math.round(phase * 255);
  }

  build(index?: Uint32Array): BufferGeometry {
    const g = new BufferGeometry();
    const cut = <T extends Int16Array | Int8Array | Uint8Array>(a: T): T => a.slice(0, this.n * 4) as T;
    ['position', 'p1', 'p2'].forEach((name, i) => g.setAttribute(name, new BufferAttribute(cut(this.pos[i]!), 4, true)));
    ['n0', 'n1', 'n2'].forEach((name, i) => g.setAttribute(name, new BufferAttribute(cut(this.nor[i]!), 4, true)));
    g.setAttribute('data', new BufferAttribute(cut(this.data), 4, true));
    if (index) g.setIndex(new BufferAttribute(index, 1));
    return g;
  }
}

class Sample {
  p = new Float32Array(9);
  n = new Float32Array(9);
  aoFront = 1;
  aoBack = 1;
  aoBud = 1;
}

/** Normales por diferencias centradas: cruz(∂u, ∂v). */
export function gridNormals(pos: Float32Array, nu: number, nv: number, closed = false): Float32Array {
  const out = new Float32Array(pos.length);
  for (let j = 0; j < nv; j++) {
    const j0 = Math.max(j - 1, 0);
    const j1 = Math.min(j + 1, nv - 1);
    for (let i = 0; i < nu; i++) {
      const i0 = closed && i === 0 ? nu - 2 : Math.max(i - 1, 0);
      const i1 = closed && i === nu - 1 ? 1 : Math.min(i + 1, nu - 1);
      const a = (j * nu + i0) * 3;
      const b = (j * nu + i1) * 3;
      const c = (j0 * nu + i) * 3;
      const d = (j1 * nu + i) * 3;
      const ux = pos[b]! - pos[a]!;
      const uy = pos[b + 1]! - pos[a + 1]!;
      const uz = pos[b + 2]! - pos[a + 2]!;
      const vx = pos[d]! - pos[c]!;
      const vy = pos[d + 1]! - pos[c + 1]!;
      const vz = pos[d + 2]! - pos[c + 2]!;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      const q = (j * nu + i) * 3;
      out[q] = nx / l;
      out[q + 1] = ny / l;
      out[q + 2] = nz / l;
    }
  }
  return out;
}

interface Prepared {
  patch: SurfacePatch;
  normals: [Float32Array, Float32Array, Float32Array];
  /** nu*nv*3: anverso abierto, reverso abierto, botón. */
  ao: Float32Array;
  /** Ancho por fila y longitud por columna en estado abierto. */
  rowWidth: Float32Array;
  colLength: Float32Array;
}

function prepare(patch: SurfacePatch): Prepared {
  const { nu, nv, keys, closed } = patch;
  const same = keys[0] === keys[2];
  const n2 = gridNormals(keys[2], nu, nv, closed);
  const normals: Prepared['normals'] = same
    ? [n2, n2, n2]
    : [gridNormals(keys[0], nu, nv, closed), gridNormals(keys[1], nu, nv, closed), n2];
  const open = keys[2];
  const dist = (a: number, b: number): number =>
    Math.hypot(open[a * 3]! - open[b * 3]!, open[a * 3 + 1]! - open[b * 3 + 1]!, open[a * 3 + 2]! - open[b * 3 + 2]!);
  const rowWidth = new Float32Array(nv);
  const colLength = new Float32Array(nu);
  for (let j = 0; j < nv; j++) for (let i = 1; i < nu; i++) rowWidth[j] = rowWidth[j]! + dist(j * nu + i, j * nu + i - 1);
  for (let i = 0; i < nu; i++) for (let j = 1; j < nv; j++) colLength[i] = colLength[i]! + dist(j * nu + i, (j - 1) * nu + i);
  return { patch, normals, ao: new Float32Array(nu * nv * 3).fill(1), rowWidth, colLength };
}

function bakeOcclusion(items: Prepared[], bound: number): void {
  const field = (key: 0 | 2): DensityField => {
    const f = new DensityField(bound * 1.04);
    for (const { patch, rowWidth, colLength } of items) {
      const { nu, nv } = patch;
      const P = patch.keys[key];
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const q = (j * nu + i) * 3;
          const area = (rowWidth[j]! / (nu - 1)) * (colLength[i]! / (nv - 1));
          f.splat(P[q]!, P[q + 1]!, P[q + 2]!, area);
        }
      }
    }
    return f;
  };
  const open = field(2);
  const bud = field(0);
  for (const { patch, normals, ao } of items) {
    const count = patch.nu * patch.nv;
    const [K0, , K2] = patch.keys;
    const [N0, , N2] = normals;
    for (let i = 0; i < count; i++) {
      const q = i * 3;
      const nx = N2[q]!, ny = N2[q + 1]!, nz = N2[q + 2]!;
      ao[q] = open.visibility(K2[q]!, K2[q + 1]!, K2[q + 2]!, nx, ny, nz);
      ao[q + 1] = open.visibility(K2[q]!, K2[q + 1]!, K2[q + 2]!, -nx, -ny, -nz);
      // En el botón sólo se ve el reverso (la cara exterior) de cada pétalo.
      const bx = N0[q]!, by = N0[q + 1]!, bz = N0[q + 2]!;
      const out = K0[q]! * bx + K0[q + 2]! * bz >= 0 ? 1 : -1;
      ao[q + 2] = bud.visibility(K0[q]!, K0[q + 1]!, K0[q + 2]!, bx * out, by * out, bz * out);
    }
  }
}

/** Cercanía al canto en [0, 1], con un ribete de ancho físico constante. */
function edgeAt(p: Prepared, u: number, v: number, width: number, len: number, rim: number): number {
  const e = p.patch.edges;
  if (!e) return 0;
  let d = Infinity;
  if (e.u) d = Math.min(d, (1 - Math.abs(u)) * width * 0.5);
  if (e.v1) d = Math.min(d, (1 - v) * len);
  if (e.v0) d = Math.min(d, v * len);
  return clamp01(1 - d / rim);
}

export function meshPatches(patches: SurfacePatch[], opt: MeshOptions): BotanicalGeometry {
  const items = patches.map(prepare);

  const bound = patchBound(patches);
  const quant = opt.quant ?? bound;
  if (opt.bakeAO) bakeOcclusion(items, bound);

  const rimWidth = Math.min(0.12, bound * 0.075);
  let verts = 0;
  let tris = 0;
  for (const { patch } of items) {
    verts += patch.nu * patch.nv;
    tris += (patch.nu - 1) * (patch.nv - 1) * 2;
  }

  const pack = new Packer(verts, quant);
  const index = new Uint32Array(tris * 3);
  const s = new Sample();
  let io = 0;
  items.forEach((it, pi) => {
    const { nu, nv, keys, order, rand, part } = it.patch;
    const phase = opt.phase?.(pi) ?? 0;
    const base = pack.n;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const q = (j * nu + i) * 3;
        for (let k = 0; k < 3; k++) {
          for (let c = 0; c < 3; c++) {
            s.p[k * 3 + c] = keys[k as 0 | 1 | 2][q + c]!;
            s.n[k * 3 + c] = it.normals[k as 0 | 1 | 2][q + c]!;
          }
        }
        s.aoFront = it.ao[q]!;
        s.aoBack = it.ao[q + 1]!;
        s.aoBud = it.ao[q + 2]!;
        const u = (i / (nu - 1)) * 2 - 1;
        const v = j / (nv - 1);
        pack.push(s, u, v, order, rand, edgeAt(it, u, v, it.rowWidth[j]!, it.colLength[i]!, rimWidth), part, phase);
        if (i < nu - 1 && j < nv - 1) {
          const a = base + j * nu + i;
          index[io++] = a;
          index[io++] = a + 1;
          index[io++] = a + nu;
          index[io++] = a + 1;
          index[io++] = a + nu + 1;
          index[io++] = a + nu;
        }
      }
    }
  });
  const mesh = pack.build(index);

  const gems = opt.gemSpacing > 0 ? sampleGems(items, quant, rimWidth, opt) : null;
  return {
    mesh,
    gems,
    quant,
    gemCount: gems ? gems.getAttribute('position').count : 0,
    dispose() {
      mesh.dispose();
      gems?.dispose();
    },
  };
}

/**
 * Coloca gemas en hileras que siguen la curvatura de cada superficie, con
 * paso físico constante y medio desfase entre hileras, como un engaste.
 * Descarta las que quedarían enterradas entre pétalos.
 */
function sampleGems(items: Prepared[], quant: number, rim: number, opt: MeshOptions): BufferGeometry {
  const step = opt.gemSpacing;
  const rng = new Rng(opt.seed ?? 1);
  let total = 0;
  const plan = items.map((it) => {
    const { nv, nu } = it.patch;
    const len = it.colLength.reduce((a, b) => Math.max(a, b), 0);
    const rows = Math.max(1, Math.round(len / step));
    const cols: number[] = [];
    for (let r = 0; r < rows; r++) {
      const y = ((r + 0.5) / rows) * (nv - 1);
      const j = Math.min(Math.floor(y), nv - 2);
      const w = it.rowWidth[j]! + (it.rowWidth[j + 1]! - it.rowWidth[j]!) * (y - j);
      const n = Math.max(1, Math.round(w / step));
      cols.push(n);
      total += n;
    }
    return { rows, cols, nu };
  });

  const pack = new Packer(total, quant);
  const s = new Sample();
  items.forEach((it, pi) => {
    const { nu, nv, keys, order, rand, part } = it.patch;
    const { rows, cols } = plan[pi]!;
    const phase = opt.phase?.(pi) ?? 0;
    for (let r = 0; r < rows; r++) {
      const v = (r + 0.5) / rows;
      const n = cols[r]!;
      const shift = n > 2 && r % 2 ? 0.25 : -0.25;
      for (let c = 0; c < n; c++) {
        const cx = clamp01((c + 0.5 + shift) / n);
        const gx = cx * (nu - 1);
        const gy = v * (nv - 1);
        const i = Math.min(Math.floor(gx), nu - 2);
        const j = Math.min(Math.floor(gy), nv - 2);
        const fx = gx - i;
        const fy = gy - j;
        const a = (j * nu + i) * 3;
        const b = a + 3;
        const d = a + nu * 3;
        const e = d + 3;
        const wa = (1 - fx) * (1 - fy);
        const wb = fx * (1 - fy);
        const wd = (1 - fx) * fy;
        const we = fx * fy;
        const ao = it.ao;
        s.aoFront = ao[a]! * wa + ao[b]! * wb + ao[d]! * wd + ao[e]! * we;
        s.aoBack = ao[a + 1]! * wa + ao[b + 1]! * wb + ao[d + 1]! * wd + ao[e + 1]! * we;
        s.aoBud = ao[a + 2]! * wa + ao[b + 2]! * wb + ao[d + 2]! * wd + ao[e + 2]! * we;
        if (opt.bakeAO && Math.max(s.aoFront, s.aoBack, s.aoBud) < 0.07) continue;
        for (let k = 0; k < 3; k++) {
          const P = keys[k as 0 | 1 | 2];
          const N = it.normals[k as 0 | 1 | 2];
          for (let m = 0; m < 3; m++) {
            s.p[k * 3 + m] = P[a + m]! * wa + P[b + m]! * wb + P[d + m]! * wd + P[e + m]! * we;
            s.n[k * 3 + m] = N[a + m]! * wa + N[b + m]! * wb + N[d + m]! * wd + N[e + m]! * we;
          }
        }
        const u = cx * 2 - 1;
        const edge = edgeAt(it, u, v, it.rowWidth[j]!, it.colLength[i]!, rim);
        // El aleatorio de la gema acompaña al del pétalo para no motear el color.
        pack.push(s, u, v, order, clamp01(rand * 0.72 + rng.next() * 0.28), edge, part, phase);
      }
    }
  });
  return pack.build();
}
