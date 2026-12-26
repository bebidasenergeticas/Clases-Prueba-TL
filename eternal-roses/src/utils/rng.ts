/**
 * Aleatoriedad determinista. La misma semilla produce siempre la misma
 * secuencia, por lo que un ramo puede reproducirse exactamente.
 */
export class Rng {
  private s: number;

  constructor(seed: number) {
    this.s = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ 0x2545f491) >>> 0;
    this.next();
  }

  /** mulberry32: uniforme en [0, 1). */
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(a: number, b: number): number {
    return a + (b - a) * this.next();
  }

  /** Simétrico alrededor de 0: útil para "±x". */
  spread(x: number): number {
    return (this.next() * 2 - 1) * x;
  }

  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  /** Deriva un generador independiente sin alterar la secuencia de este. */
  fork(label: number): Rng {
    return new Rng((this.s ^ Math.imul(label + 1, 0x9e3779b1)) >>> 0);
  }
}
