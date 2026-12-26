/** Ruido de valor 1D suave y barato, suficiente para ondular bordes y tallos. */
function hash(i: number, seed: number): number {
  let h = Math.imul(i ^ seed, 0x27d4eb2d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Devuelve un valor en [-1, 1]. */
export function noise1(x: number, seed = 1): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i, seed * 7919);
  const b = hash(i + 1, seed * 7919);
  return (a + (b - a) * u) * 2 - 1;
}

export function fbm1(x: number, seed = 1, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise1(x * 2 ** o + o * 17.3, seed + o);
    amp *= 0.5;
  }
  return sum;
}
