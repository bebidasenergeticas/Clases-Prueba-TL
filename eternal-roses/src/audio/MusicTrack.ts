/**
 * Música. La pista incluida es una caja de música original compuesta y
 * sintetizada aquí mismo, nota por nota: no usa grabaciones de terceros.
 */
export class MusicTrack {
  private readonly envelope: Float32Array;

  constructor(readonly buffer: AudioBuffer) {
    this.envelope = envelopeOf(buffer);
  }

  /** Energía (0..1) en un instante; la pista se repite en bucle. */
  energyAt(seconds: number): number {
    const t = ((seconds % this.buffer.duration) + this.buffer.duration) % this.buffer.duration;
    const x = t * ENV_RATE;
    const i = Math.floor(x);
    const n = this.envelope.length;
    const a = this.envelope[i % n]!;
    return a + (this.envelope[(i + 1) % n]! - a) * (x - i);
  }
}

const ENV_RATE = 30;
const RATE = 44100;

/** Cuánto sobresale cada instante respecto a su entorno: marca los golpes. */
function envelopeOf(b: AudioBuffer): Float32Array {
  const data = b.getChannelData(0);
  const hop = Math.floor(b.sampleRate / ENV_RATE);
  const n = Math.max(1, Math.floor(data.length / hop));
  const rms = new Float32Array(n);
  let peak = 1e-4;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < hop; k += 4) s += data[i * hop + k]! ** 2;
    rms[i] = Math.sqrt((s * 4) / hop);
    peak = Math.max(peak, rms[i]!);
  }
  const out = new Float32Array(n);
  let slow = 0;
  let level = 0;
  for (let i = 0; i < n; i++) {
    const x = rms[i]! / peak;
    slow += (x - slow) * 0.08;
    const hit = Math.min(1, Math.max(0, (x - slow) * 2.2) + x * 0.35);
    level = Math.max(hit, level * 0.88);
    out[i] = level;
  }
  return out;
}

const NOTE = (n: number): number => 440 * 2 ** ((n - 69) / 12);

/** Compás de 3/4 en Re mayor. [tiempo en corcheas, nota MIDI, fuerza]. */
const MELODY: readonly (readonly [number, number, number])[] = [
  [0, 78, 1], [2, 81, 0.8], [4, 85, 0.75], [6, 83, 0.95], [9, 81, 0.6], [10, 78, 0.7],
  [12, 76, 1], [14, 78, 0.7], [16, 81, 0.8], [18, 74, 0.95],
  [24, 79, 1], [26, 83, 0.8], [28, 86, 0.85], [30, 85, 1], [33, 83, 0.6], [34, 81, 0.7],
  [36, 78, 0.95], [38, 76, 0.7], [40, 73, 0.7], [42, 74, 1],
  [48, 86, 1], [50, 85, 0.75], [52, 81, 0.8], [54, 83, 0.95], [57, 79, 0.6], [58, 83, 0.7],
  [60, 81, 1], [62, 78, 0.75], [64, 74, 0.7], [66, 76, 0.95],
  [72, 79, 0.95], [74, 78, 0.7], [76, 76, 0.75], [78, 78, 1], [81, 74, 0.6], [82, 71, 0.65],
  [84, 73, 0.9], [86, 76, 0.7], [88, 81, 0.75], [90, 74, 1],
];
/** Un acorde arpegiado por compás (6 corcheas). */
const CHORDS: readonly (readonly number[])[] = [
  [50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [47, 54, 59, 62],
  [55, 59, 62, 67], [57, 61, 64, 69], [54, 57, 61, 66], [47, 54, 59, 62],
  [50, 57, 62, 66], [55, 59, 62, 67], [50, 57, 62, 66], [57, 61, 64, 69],
  [52, 55, 59, 64], [47, 54, 59, 62], [57, 61, 64, 67], [50, 57, 62, 66],
];
const EIGHTH = 0.33;

/** Sintetiza la caja de música en un búfer listo para reproducir o exportar. */
export function composeMusicBox(make: (channels: number, length: number, rate: number) => AudioBuffer): AudioBuffer {
  const length = Math.round(CHORDS.length * 6 * EIGHTH * RATE);
  const buffer = make(2, length, RATE);
  const dry = [new Float32Array(length), new Float32Array(length)] as const;

  const pluck = (at: number, note: number, gain: number, pan: number, decay: number): void => {
    const f = NOTE(note);
    const n = Math.min(length, Math.round(decay * 5 * RATE));
    const start = Math.round(at * RATE);
    // Lengüeta metálica: parciales inarmónicos que se apagan cada uno a su ritmo.
    const partials: [number, number, number][] = [[1, 1, 1], [2.005, 0.28, 0.55], [3.01, 0.12, 0.32], [5.42, 0.1, 0.12], [8.9, 0.04, 0.05]];
    for (const [ratio, amp, life] of partials) {
      const w = (2 * Math.PI * f * ratio) / RATE;
      if (w > 2.6) continue;
      const k = Math.exp(-1 / (decay * life * RATE));
      let a = gain * amp;
      for (let i = 0; i < n; i++) {
        const s = Math.sin(w * i) * a * Math.min(1, i / 60);
        const j = (start + i) % length; // la cola envuelve: el bucle no se corta
        dry[0][j]! += s * (1 - pan);
        dry[1][j]! += s * pan;
        a *= k;
      }
    }
  };
  // Rubato mínimo y determinista: una caja de música real nunca es exacta.
  const human = (i: number): number => 0.006 * Math.sin(i * 12.9898);
  MELODY.forEach(([t, note, g], i) => pluck(t * EIGHTH + 0.02 + human(i), note, 0.15 * g, 0.42 + 0.16 * Math.sin(i * 2.4), 0.85));
  CHORDS.forEach((ch, bar) => {
    const order = [0, 1, 2, 3, 2, 1];
    order.forEach((k, i) => pluck((bar * 6 + i) * EIGHTH + 0.02 + human(bar * 7 + i), ch[k]!, i === 0 ? 0.13 : 0.06, 0.35 + 0.1 * k, i === 0 ? 1.4 : 0.8));
  });

  // Sala pequeña: ecos cruzados entre canales.
  for (let c = 0; c < 2; c++) {
    const out = buffer.getChannelData(c);
    const own = dry[c as 0 | 1];
    const other = dry[(1 - c) as 0 | 1];
    const taps: [number, number, Float32Array][] = [[0.031, 0.22, other], [0.053, 0.18, own], [0.089, 0.14, other], [0.137, 0.11, own], [0.211, 0.08, other], [0.317, 0.055, own]];
    for (let i = 0; i < length; i++) {
      let s = own[i]!;
      for (const [d, g, src] of taps) s += g * src[(i - Math.round(d * RATE) + length) % length]!;
      out[i] = Math.tanh(s * 1.25);
    }
  }
  return buffer;
}
