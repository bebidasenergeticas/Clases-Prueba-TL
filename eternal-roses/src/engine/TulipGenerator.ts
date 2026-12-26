import { DEG, lerp } from '../utils/math';
import type { Rng } from '../utils/rng';
import { registerSpecies, type FlowerBuildParams, type FlowerSpecies } from './FlowerSpecies';
import { buildPetal, type PetalOutline, type PetalShape } from './PetalGeometry';
import { buildCalyx } from './RoseGenerator';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

/**
 * Tulipán de copa ovalada, como los del video de referencia: dos verticilos de
 * pétalos (interior y exterior) que forman un huevo cerrado y se entreabren.
 */
const OPENNESS = [0, 0.5, 1] as const;

function tulipShape(t: number, open: number, rng: { lean: number; curl: number; len: number; wide: number }): PetalShape {
  const outer = t;
  return {
    length: lerp(1.27, 1.2, outer) * rng.len,
    halfWidth: lerp(0.5, 0.56, outer) * rng.wide,
    baseRadius: lerp(0.05, 0.075, outer),
    baseHeight: 0,
    baseAngle: 88 * DEG,
    midAngle: (lerp(-9, 15, open) + lerp(-2.5, 1, outer) + rng.lean * open) * DEG,
    tipAngle: (lerp(-50, 24, open ** 0.9) + rng.curl * open) * DEG,
    baseEnd: 0.42,
    curlStart: 0.44,
    curlPower: 1.25,
    sideCurl: lerp(-5, 7, open) * DEG,
    tuck: 0.6,
    flatness: lerp(0.05, 0.2, open),
    spiral: 0.028,
    twist: rng.lean * 0.3 * DEG,
    waveAmp: (1.5 + 5 * open) * DEG,
    waveFreq: 1.7,
    maxWrap: 78 * DEG,
  };
}

function buildHeart(rng: Rng): SurfacePatch[] {
  const patches: SurfacePatch[] = [];
  const rod = (x: number, z: number, h: number, r: number, rand: number): SurfacePatch =>
    samplePatch(
      6,
      6,
      (u, v) => {
        const a = u * Math.PI;
        const bulge = r * (v > 0.55 ? 1.9 * Math.sin(Math.PI * Math.min(1, (v - 0.5) * 1.9)) ** 0.7 + 0.1 : 0.55);
        return [x * (0.4 + v) + Math.cos(a) * bulge, 0.03 + h * v, z * (0.4 + v) + Math.sin(a) * bulge];
      },
      { part: PatchPart.Sepal, order: 0, rand, closed: true },
      false,
    );
  patches.push(rod(0, 0, 0.5, 0.045, 0.9));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng.spread(0.1);
    patches.push(rod(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.42 + rng.spread(0.04), 0.022, 0.1));
  }
  return patches;
}

export function buildTulip({ petals, nu, nv, rng }: FlowerBuildParams): SurfacePatch[] {
  // 6 es lo natural; las variedades dobles agregan verticilos hacia adentro.
  const count = Math.max(5, Math.min(petals, 18));
  const whorls = Math.ceil(count / 3);
  const spin = rng.range(0, Math.PI * 2);
  const patches: SurfacePatch[] = [];
  const cusp = rng.range(0.03, 0.07);
  const outline: PetalOutline = {
    width: (v) => Math.max(0.12, Math.sin(Math.PI * (0.16 + 0.63 * v)) ** 0.7 * (1 - v ** 5.5) ** 0.42),
    length: (u) => 1 - 0.13 * Math.abs(u) ** 2.2 + cusp * Math.exp(-((u / 0.2) ** 2)),
  };
  for (let i = 0; i < count; i++) {
    const whorl = Math.floor(i / 3);
    const t = whorls > 1 ? whorl / (whorls - 1) : 1;
    const j = { lean: rng.spread(7), curl: rng.spread(16), len: 1 + rng.spread(0.035), wide: 1 + rng.spread(0.05) };
    const shapes = OPENNESS.map((o) => tulipShape(t, o, j)) as [PetalShape, PetalShape, PetalShape];
    patches.push(
      buildPetal({
        azimuth: spin + (i % 3) * ((Math.PI * 2) / 3) + (whorl % 2) * (Math.PI / 3) + rng.spread(0.07),
        shapes,
        outline,
        nu: Math.round(nu * 1.5) | 1,
        nv: Math.round(nv * 1.5) | 1,
        seed: rng.int(1e6),
        part: PatchPart.Petal,
        order: t,
        rand: rng.next(),
      }),
    );
  }
  patches.push(...buildHeart(rng), buildCalyx(0.075, 0.09, rng.next(), nv));
  return patches;
}

export const tulip: FlowerSpecies = {
  id: 'tulip',
  label: 'Tulipán',
  petalRange: [6, 18],
  defaultPetals: 6,
  footprint: 0.6,
  center: 0.58,
  pattern: 1,
  leaf: 'tulip',
  build: buildTulip,
};

registerSpecies(tulip);
