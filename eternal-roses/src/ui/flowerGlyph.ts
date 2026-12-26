import type { BouquetConfig } from '../config/bouquetConfig';
import { METALS } from '../materials/finishes';
import { mixHex } from '../utils/color';
import { GOLDEN_ANGLE, lerp } from '../utils/math';

type Look = Pick<BouquetConfig, 'flowerType' | 'primaryColor' | 'secondaryColor' | 'petalEdgeColor' | 'wrapperColor' | 'wrapperTrimColor' | 'leafColor' | 'renderMode' | 'sculptureMetal' | 'ribbonColor'>;

const f = (n: number): string => n.toFixed(1);

/** Rosa vista desde arriba: los mismos ángulos áureos del motor, en SVG. */
function rosePetals(a: string, b: string, e: string, R: number, n = 19): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const r = lerp(R, R * 0.12, t ** 0.82);
    const w = r * lerp(0.86, 1.05, t);
    const deg = ((i * GOLDEN_ANGLE * 180) / Math.PI) % 360;
    const shade = 0.12 + 0.62 * t + (i % 3) * 0.09;
    const d = `M0 0C${f(-w)} ${f(-r * 0.12)} ${f(-w * 0.95)} ${f(-r * 1.02)} 0 ${f(-r)}C${f(w * 0.95)} ${f(-r * 1.02)} ${f(w)} ${f(-r * 0.12)} 0 0Z`;
    out += `<path d="${d}" transform="rotate(${f(deg)})" fill="${mixHex(a, b, Math.min(1, shade))}" stroke="${mixHex(a, e, 0.55)}" stroke-width="${f(R * 0.022 + 0.12)}"/>`;
  }
  return out;
}

function tulip(a: string, b: string, e: string, R: number): string {
  const r = R;
  const petal = (w: number, rot: number, fill: string): string =>
    `<path d="M0 ${f(r * 0.8)}C${f(-w)} ${f(r * 0.7)} ${f(-w * 1.1)} ${f(-r * 0.4)} 0 ${f(-r * 0.95)}C${f(w * 1.1)} ${f(-r * 0.4)} ${f(w)} ${f(r * 0.7)} 0 ${f(r * 0.8)}Z" transform="rotate(${rot} 0 ${f(r * 0.8)})" fill="${fill}" stroke="${mixHex(a, e, 0.7)}" stroke-width="${f(r * 0.05)}"/>`;
  return petal(r * 0.55, -17, mixHex(a, b, 0.45)) + petal(r * 0.55, 17, mixHex(a, b, 0.55)) + petal(r * 0.62, 0, mixHex(a, e, 0.12));
}

/** Miniatura del ramo: flor, papel y filo con los colores del estilo. */
export function bouquetGlyph(c: Look): string {
  const metal = c.renderMode === 'sculpture' && c.sculptureMetal !== 'tinted' ? METALS[c.sculptureMetal]!.color : null;
  const a = metal ?? c.primaryColor;
  const b = metal ? mixHex(metal, '#1A0E08', 0.75) : c.secondaryColor;
  const e = metal ? '#FFFFFF' : c.petalEdgeColor;
  let paper = '';
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    const r = 29.5 + 1.5 * Math.sin(t * 9);
    paper += `${i ? 'L' : 'M'}${f(Math.cos(t) * r)} ${f(Math.sin(t) * r)}`;
  }
  const leaves = [20, 140, 262].map((d) => `<path d="M0 -14C-8 -20 -5 -28 0 -31C5 -28 8 -20 0 -14Z" transform="rotate(${d})" fill="${mixHex(c.leafColor, '#000000', 0.15)}"/>`).join('');
  const flower = c.flowerType === 'tulip' ? tulip(a, b, e, 21) : rosePetals(a, b, e, 22);
  return `<svg viewBox="-34 -34 68 68" aria-hidden="true"><path d="${paper}Z" fill="${c.wrapperColor}" stroke="${c.wrapperTrimColor}" stroke-width="1"/>${leaves}${flower}</svg>`;
}

/** Capullo sencillo para la portada del regalo y la línea de tiempo. */
export const roseGlyph = (c: Pick<Look, 'primaryColor' | 'secondaryColor' | 'petalEdgeColor'>, petals = 19): string =>
  `<svg viewBox="-24 -24 48 48" aria-hidden="true">${rosePetals(c.primaryColor, c.secondaryColor, c.petalEdgeColor, 22, petals)}</svg>`;

/** Ramo completo en SVG para equipos sin WebGL. */
export function flatBouquet(c: BouquetConfig): string {
  const a = c.primaryColor;
  let flowers = '';
  const n = Math.min(c.flowerCount, 24);
  const spots: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const r = 62 * Math.sqrt((i + 0.5) / n);
    const t = i * GOLDEN_ANGLE;
    spots.push([Math.cos(t) * r * 1.15, Math.sin(t) * r * 0.72 - 62, 1]);
  }
  spots.sort((p, q) => p[1] - q[1]);
  const R = Math.min(30, 96 / Math.sqrt(n + 1));
  spots.forEach(([x, y], i) => {
    const own = c.flowerColors[String(i)] ?? mixHex(a, c.secondaryColor, 0.25 * ((i * 7) % 3) * 0.5);
    const g = c.flowerType === 'tulip' ? tulip(own, c.secondaryColor, c.petalEdgeColor, R) : rosePetals(own, c.secondaryColor, c.petalEdgeColor, R, 15);
    flowers += `<g transform="translate(${f(x)} ${f(y)})">${g}</g>`;
  });
  const p = c.wrapperColor;
  const paper = c.showWrapper
    ? `<path d="M-98 -78L98 -78L16 70L-16 70Z" fill="${mixHex(p, '#FFFFFF', 0.08)}"/>`
    : '';
  const front = c.showWrapper
    ? `<path d="M-100 -74C-60 -26 -20 -14 22 2L14 72L-16 72Z" fill="${p}" stroke="${c.wrapperTrimColor}" stroke-width="1.4"/><path d="M100 -74C60 -26 20 -14 -22 6L-14 72L16 72Z" fill="${mixHex(p, '#000000', 0.25)}" stroke="${c.wrapperTrimColor}" stroke-width="1.4"/><path d="M-16 74C-40 90 -40 112 -32 122C-12 116 12 126 32 120C40 108 36 90 16 74Z" fill="${p}" stroke="${c.wrapperTrimColor}" stroke-width="1"/>`
    : '';
  const bow = c.showRibbon
    ? `<g fill="${c.ribbonColor}" stroke="${mixHex(c.ribbonColor, '#000000', 0.35)}" stroke-width="1"><path d="M0 73C-22 50 -48 58 -44 74C-40 88 -18 82 0 73Z"/><path d="M0 73C22 50 48 58 44 74C40 88 18 82 0 73Z"/><path d="M-2 75L-26 128L-15 122L-9 131L3 78Z"/><path d="M2 75L26 128L15 122L9 131L-3 78Z"/><circle cy="73" r="7"/></g>`
    : '';
  return `<svg viewBox="-115 -150 230 290" role="img" aria-label="Ramo de flores">${paper}${flowers}${front}${bow}</svg>`;
}
