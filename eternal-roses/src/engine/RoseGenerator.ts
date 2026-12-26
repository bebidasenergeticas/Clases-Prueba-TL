import { DEG, GOLDEN_ANGLE, lerp, smoothstep } from '../utils/math';
import type { Rng } from '../utils/rng';
import { registerSpecies, type FlowerBuildParams, type FlowerSpecies } from './FlowerSpecies';
import { buildPetal, type PetalOutline, type PetalShape } from './PetalGeometry';
import { PatchPart, type SurfacePatch } from './SurfacePatch';

/**
 * Rosa híbrida de té: corazón alto enrollado en espiral, copa de pétalos
 * medios y falda exterior con los cantos vueltos hacia atrás.
 *
 * La posición angular sigue el ángulo áureo (filotaxis); la edad del pétalo
 * `t` (0 = corazón, 1 = exterior) gobierna longitud, ancho, apertura y rizo.
 */

const OPENNESS = [0, 0.5, 1] as const;

function rosePetalShape(t: number, open: number, j: Jitter): PetalShape {
  // El corazón casi no se abre; los exteriores responden primero y más.
  const response = smoothstep(0.02, 1, t) ** 0.72;
  const o = open * response;
  const heart = 1 - smoothstep(0, 0.3, t);

  return {
    length: lerp(0.8, 1.02, t ** 0.8) * j.length,
    halfWidth: lerp(0.3, 0.56, t ** 0.7) * j.width,
    baseRadius: lerp(0.012, 0.085, t),
    baseHeight: lerp(0.06, -0.02, t),
    baseAngle: lerp(40, 84, t ** 0.6) * DEG,
    midAngle: (lerp(-3.5, 57, o ** 1.35) + j.lean * (0.3 + o)) * DEG,
    tipAngle: (lerp(lerp(-9, 4, t), 142, o ** 1.05) + j.curl * o) * DEG,
    baseEnd: lerp(0.1, 0.34, t),
    curlStart: lerp(0.68, 0.54, o),
    curlPower: lerp(1.9, 1.2, o),
    sideCurl: 36 * o ** 0.9 * smoothstep(0.5, 1, t) * DEG,
    tuck: 0.3,
    flatness: 0.5 * o * smoothstep(0.35, 1, t),
    spiral: lerp(0.034, 0.062, t) * lerp(1, 1.15, heart),
    twist: j.twist * o,
    waveAmp: (2 + 15 * o) * DEG,
    waveFreq: lerp(1.4, 2.6, t),
    maxWrap: lerp(205, 118, smoothstep(0, 0.5, t)) * DEG,
  };
}

interface Jitter {
  length: number;
  width: number;
  lean: number;
  curl: number;
  twist: number;
}

const roseOutline = (t: number, cusp: number): PetalOutline => ({
  width: (v) => {
    const claw = lerp(0.42, 1, smoothstep(0, 0.52, v));
    const top = Math.max(0, (v - 0.55) / 0.45);
    return claw * Math.sqrt(1 - 0.6 * top ** 3.2);
  },
  length: (u) => {
    const a = Math.abs(u);
    return 1 - 0.3 * a ** 3 + cusp * t * Math.exp(-((u / 0.24) ** 2));
  },
});

function buildSepals(rng: Rng, nu: number, nv: number): SurfacePatch[] {
  const outline: PetalOutline = {
    width: (v) => Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * v)) ** 0.8 * (1 - v) ** 0.35 + 0.02,
    length: () => 1,
  };
  const patches: SurfacePatch[] = [];
  for (let i = 0; i < 5; i++) {
    const len = rng.range(0.52, 0.72);
    const curl = rng.spread(16);
    const shapes = OPENNESS.map(
      (o): PetalShape => ({
        length: len,
        halfWidth: 0.12,
        baseRadius: 0.07,
        baseHeight: -0.045,
        baseAngle: 96 * DEG,
        midAngle: lerp(12, 104, o) * DEG,
        tipAngle: (lerp(22, 150, o) + curl) * DEG,
        baseEnd: 0.24,
        curlStart: 0.5,
        curlPower: 1.4,
        sideCurl: -16 * DEG,
        tuck: 1,
        flatness: 0.4,
        spiral: 0,
        twist: curl * 0.4 * DEG,
        waveAmp: 6 * DEG,
        waveFreq: 1.5,
        maxWrap: 70 * DEG,
      }),
    ) as [PetalShape, PetalShape, PetalShape];
    patches.push(
      buildPetal({
        azimuth: (i / 5) * Math.PI * 2 + rng.spread(0.12),
        shapes,
        outline,
        nu: Math.max(5, nu >> 1),
        nv: Math.max(7, nv >> 1),
        seed: rng.int(1e6),
        part: PatchPart.Sepal,
        order: 1,
        rand: rng.next(),
      }),
    );
  }
  return patches;
}

/** Hipantio: el pequeño bulbo verde donde el tallo se vuelve flor. */
export function buildCalyx(radius: number, depth: number, rand: number, nv: number): SurfacePatch {
  const nu = 11;
  const n = Math.max(5, nv >> 1);
  const pos = new Float32Array(nu * n * 3);
  for (let j = 0; j < n; j++) {
    const v = j / (n - 1);
    const r = radius * (0.3 + 0.78 * Math.sin(Math.PI * (0.06 + 0.64 * v)) ** 1.2);
    for (let i = 0; i < nu; i++) {
      const a = (i / (nu - 1)) * Math.PI * 2;
      const q = (j * nu + i) * 3;
      pos[q] = Math.cos(a) * r;
      pos[q + 1] = -depth * (1 - v) + 0.012;
      pos[q + 2] = Math.sin(a) * r;
    }
  }
  return { nu, nv: n, keys: [pos, pos, pos], part: PatchPart.Sepal, order: 1, rand, closed: true };
}

export function buildRose({ petals, nu, nv, rng }: FlowerBuildParams): SurfacePatch[] {
  const patches: SurfacePatch[] = [];
  const spin = rng.range(0, Math.PI * 2);
  for (let i = 0; i < petals; i++) {
    const t = petals > 1 ? i / (petals - 1) : 0;
    const wild = smoothstep(0.15, 0.8, t);
    const jitter: Jitter = {
      length: 1 + rng.spread(0.05),
      width: 1 + rng.spread(0.09),
      lean: rng.spread(6) * wild,
      curl: rng.spread(26) * wild,
      twist: rng.spread(0.14) * wild,
    };
    const shapes = OPENNESS.map((o) => rosePetalShape(t, o, jitter)) as [PetalShape, PetalShape, PetalShape];
    patches.push(
      buildPetal({
        azimuth: spin + i * GOLDEN_ANGLE + rng.spread(0.16) * wild,
        shapes,
        outline: roseOutline(t, rng.range(0.01, 0.045)),
        nu,
        nv,
        seed: rng.int(1e6),
        part: PatchPart.Petal,
        order: t,
        rand: rng.next(),
      }),
    );
  }
  patches.push(...buildSepals(rng, nu, nv), buildCalyx(0.13, 0.2, rng.next(), nv));
  return patches;
}

export const rose: FlowerSpecies = {
  id: 'rose',
  label: 'Rosa',
  petalRange: [30, 60],
  defaultPetals: 42,
  footprint: 0.86,
  center: 0.42,
  pattern: 0,
  leaf: 'rose',
  build: buildRose,
};

registerSpecies(rose);
