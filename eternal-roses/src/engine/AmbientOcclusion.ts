import { clamp } from '../utils/math';

/**
 * Oclusión ambiental horneada con un campo de densidad.
 *
 * Los pliegues oscuros entre pétalos son lo que hace que una rosa se lea como
 * rosa. En vez de trazar rayos contra triángulos se acumula el área de los
 * pétalos en una rejilla de vóxeles y se mide cuánta materia atraviesa la luz
 * en varias direcciones. Es rápido (milisegundos por flor) y suave.
 */
export class DensityField {
  private readonly cells: Float32Array;
  private readonly inv: number;

  constructor(
    private readonly bound: number,
    private readonly res = 30,
  ) {
    this.cells = new Float32Array(res * res * res);
    this.inv = res / (2 * bound);
  }

  /** Reparte `area` entre los 8 vóxeles vecinos. */
  splat(x: number, y: number, z: number, area: number): void {
    const { res } = this;
    const fx = (x + this.bound) * this.inv - 0.5;
    const fy = (y + this.bound) * this.inv - 0.5;
    const fz = (z + this.bound) * this.inv - 0.5;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const iz = Math.floor(fz);
    if (ix < 0 || iy < 0 || iz < 0 || ix >= res - 1 || iy >= res - 1 || iz >= res - 1) return;
    const tx = fx - ix;
    const ty = fy - iy;
    const tz = fz - iz;
    const c = this.cells;
    const w = area * this.inv * this.inv;
    const at = ix + res * (iy + res * iz);
    const sy = res;
    const sz = res * res;
    c[at] = c[at]! + w * (1 - tx) * (1 - ty) * (1 - tz);
    c[at + 1] = c[at + 1]! + w * tx * (1 - ty) * (1 - tz);
    c[at + sy] = c[at + sy]! + w * (1 - tx) * ty * (1 - tz);
    c[at + sy + 1] = c[at + sy + 1]! + w * tx * ty * (1 - tz);
    c[at + sz] = c[at + sz]! + w * (1 - tx) * (1 - ty) * tz;
    c[at + sz + 1] = c[at + sz + 1]! + w * tx * (1 - ty) * tz;
    c[at + sz + sy] = c[at + sz + sy]! + w * (1 - tx) * ty * tz;
    c[at + sz + sy + 1] = c[at + sz + sy + 1]! + w * tx * ty * tz;
  }

  private read(x: number, y: number, z: number): number {
    const { res } = this;
    const ix = Math.floor((x + this.bound) * this.inv);
    const iy = Math.floor((y + this.bound) * this.inv);
    const iz = Math.floor((z + this.bound) * this.inv);
    if (ix < 0 || iy < 0 || iz < 0 || ix >= res || iy >= res || iz >= res) return -1;
    return this.cells[ix + res * (iy + res * iz)]!;
  }

  /** Luz ambiental que llega a un punto con normal (nx, ny, nz): 0 = oculto. */
  visibility(px: number, py: number, pz: number, nx: number, ny: number, nz: number): number {
    const cell = 1 / this.inv;
    let light = 0;
    let total = 0;
    for (let d = 0; d < DIRS.length; d += 3) {
      const dx = DIRS[d]!;
      const dy = DIRS[d + 1]!;
      const dz = DIRS[d + 2]!;
      const cos = dx * nx + dy * ny + dz * nz;
      if (cos < 0.04) continue;
      // La luz ambiental del estudio viene sobre todo de arriba.
      const w = cos * (0.62 + 0.38 * dy);
      total += w;
      let depth = 0;
      let s = cell * 1.55;
      for (let k = 0; k < 9; k++) {
        const v = this.read(px + dx * s, py + dy * s, pz + dz * s);
        if (v < 0) break;
        depth += v;
        s += cell * (1.05 + k * 0.16);
      }
      light += w * Math.exp(-depth * 0.5);
    }
    return total > 0 ? clamp(light / total, 0, 1) : 0;
  }
}

/** 26 direcciones: caras, aristas y vértices de un cubo, normalizadas. */
const DIRS: Float32Array = (() => {
  const out: number[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const l = Math.hypot(x, y, z);
        if (l > 0) out.push(x / l, y / l, z / l);
      }
    }
  }
  return new Float32Array(out);
})();
