import type { BouquetConfig } from '../config/bouquetConfig';
import type { FrameRegion } from '../engine/CameraRig';
import { clockText, elapsedSince, elapsedText, longDate } from '../utils/dates';
import { rgba } from '../utils/color';
import { clamp01 } from '../utils/math';

/** Fuente, cuánto escala respecto a Bodoni y su interlineado. */
export const FONTS: Record<string, { family: string; weight: number; scale: number; leading: number }> = {
  bodoni: { family: "'Bodoni Moda', 'Didot', serif", weight: 400, scale: 1, leading: 1.24 },
  cormorant: { family: "'Cormorant Infant', 'Garamond', serif", weight: 500, scale: 1.14, leading: 1.16 },
  pinyon: { family: "'Pinyon Script', 'Snell Roundhand', cursive", weight: 400, scale: 1.34, leading: 1.1 },
  jost: { family: "'Jost', 'Helvetica Neue', sans-serif", weight: 400, scale: 0.88, leading: 1.34 },
};

type Role = 'to' | 'body' | 'sign' | 'small' | 'clock' | 'brand';
interface Line {
  text: string;
  role: Role;
  size: number;
  font: string;
  /** Centro óptico de la línea, en píxeles. */
  y: number;
  /** Letras previas en la secuencia de aparición. */
  from: number;
}

export interface WordsLayout {
  lines: Line[];
  /** Caja del bloque de texto. */
  box: { x: number; y: number; w: number; h: number };
  align: 'left' | 'center';
  anchorX: number;
  position: Position;
  glyphs: number;
  /** Zona libre para el ramo. */
  region: FrameRegion;
}
type Position = 'bottom' | 'top' | 'left' | 'right' | 'center';

const FULL: FrameRegion = { x0: 0, x1: 1, y0: 0, y1: 1 };

let probe: CanvasRenderingContext2D | null = null;
const measurer = (): CanvasRenderingContext2D => (probe ??= document.createElement('canvas').getContext('2d')!);

export function hasWords(c: BouquetConfig): boolean {
  return !!(c.recipient || c.dedication || c.sender || c.signature || c.date || (c.showCounter && c.counterDate));
}

/** Texto plano de la dedicatoria, para lectores de pantalla y la versión sin 3D. */
export function plainWords(c: BouquetConfig, now = new Date()): string[] {
  const out: string[] = [];
  if (c.recipient) out.push(`Para ${c.recipient}`);
  if (c.dedication) out.push(c.dedication);
  if (c.signature) out.push(c.signature);
  if (c.sender) out.push(c.sender);
  if (c.date) out.push(longDate(c.date));
  if (c.showCounter && c.counterDate) {
    const e = elapsedSince(c.counterDate, now);
    if (e) out.push(`${c.counterLabel} ${elapsedText(e)}`.trim());
  }
  return out;
}

interface Wrapped {
  lines: string[];
  /** true si hubo que partir una palabra: conviene reducir la letra. */
  broken: boolean;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): Wrapped {
  const out: string[] = [];
  let broken = false;
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/ +/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        out.push(line);
        line = word;
      } else line = next;
      // Una palabra más ancha que la columna se parte.
      while (ctx.measureText(line).width > width && [...line].length > 1) {
        broken = true;
        let cut = [...line].length - 1;
        while (cut > 1 && ctx.measureText([...line].slice(0, cut).join('')).width > width) cut--;
        out.push([...line].slice(0, cut).join(''));
        line = [...line].slice(cut).join('');
      }
    }
    out.push(line);
  }
  return { lines: balance(ctx, out, width), broken };
}

/** Evita la palabra huérfana al final de un párrafo de varias líneas. */
function balance(ctx: CanvasRenderingContext2D, lines: string[], width: number): string[] {
  const n = lines.length;
  if (n < 2) return lines;
  const last = lines[n - 1]!;
  const prev = lines[n - 2]!.split(' ');
  if (last.includes(' ') || prev.length < 3 || !last) return lines;
  const moved = `${prev.at(-1)} ${last}`;
  if (ctx.measureText(moved).width > width) return lines;
  return [...lines.slice(0, n - 2), prev.slice(0, -1).join(' '), moved];
}

/**
 * Compone la dedicatoria para un lienzo de w×h y reserva la zona libre del
 * ramo. La misma función sirve en pantalla, en imágenes y en video.
 */
export function layoutWords(c: BouquetConfig, w: number, h: number, now = new Date()): WordsLayout {
  const portrait = w / h < 1.05;
  const position: Position = c.textPosition === 'auto' ? (portrait ? 'bottom' : 'left') : (c.textPosition as Position);
  const side = position === 'left' || position === 'right';
  // En pantallas angostas no hay costados: el texto baja.
  const pos: Position = side && w / h < 0.9 ? 'bottom' : position;
  const lateral = pos === 'left' || pos === 'right';
  const unit = Math.min(w, h * (portrait ? 0.62 : 1.05));
  const margin = Math.min(w, h) * 0.065;
  const width = lateral ? w * 0.36 - margin * 0.4 : Math.min(w - margin * 2, unit * 1.12);
  const maxH = lateral ? h * 0.78 : h * (pos === 'center' ? 0.7 : portrait ? 0.34 : 0.32);

  const f = FONTS[c.textFont] ?? FONTS.bodoni!;
  const ctx = measurer();
  const elapsed = c.showCounter && c.counterDate ? elapsedSince(c.counterDate, now) : null;

  let k = 1;
  let lines: Line[] = [];
  let total = 0;
  let broken = false;
  for (let attempt = 0; attempt < 14; attempt++, k *= 0.92) {
    const base = unit * 0.062 * c.textSize * k;
    lines = [];
    broken = false;
    let y = 0;
    let from = 0;
    const put = (text: string, role: Role, size: number, leading: number, before: number, sans = false): void => {
      if (!text) return;
      const face = sans ? FONTS.jost! : f;
      const px = size * face.scale;
      const font = `${face.weight} ${px}px ${face.family}`;
      ctx.font = font;
      if (lines.length) y += before;
      const w2 = wrap(ctx, text, width);
      broken ||= w2.broken;
      for (const t of w2.lines) {
        const lh = px * leading;
        lines.push({ text: t, role, size: px, font, y: y + lh / 2, from });
        from += [...t].length + 2;
        y += t ? lh : lh * 0.55;
      }
    };
    put(c.recipient ? `Para ${c.recipient}` : '', 'to', base * 0.68, f.leading, 0);
    put(c.dedication, 'body', base * (c.dedication.length > 170 ? 0.62 : c.dedication.length > 80 ? 0.78 : 1), f.leading, base * 0.36);
    put(c.signature, 'sign', base * 0.6, f.leading, base * 0.5);
    put(c.sender, 'sign', base * 0.68, f.leading, c.signature ? base * 0.02 : base * 0.5);
    put(longDate(c.date), 'small', base * 0.4, 1.4, base * 0.34, true);
    if (elapsed) {
      put(`${c.counterLabel} ${elapsedText(elapsed)}`.trim(), 'small', base * 0.42, 1.4, base * 0.4, true);
      put(clockText(elapsed), 'clock', base * 0.42, 1.4, 0, true);
    }
    total = y;
    if ((total <= maxH && !broken) || base * 0.4 < Math.min(w, h) * 0.013) break;
  }

  const align = lateral ? 'left' : 'center';
  const brand = c.showBrand ? unit * 0.05 : 0;
  const y0 =
    pos === 'bottom' ? h - margin - brand - total
    : pos === 'top' ? margin
    : (h - total) / 2;
  const x0 = pos === 'left' ? margin * 1.1 : pos === 'right' ? w - margin - width : (w - width) / 2;
  lines.forEach((l) => (l.y += y0));
  const last = lines.at(-1);
  const glyphs = last ? last.from + [...last.text].length : 0;

  const region: FrameRegion = { ...FULL };
  if (lines.length) {
    const used = (total + margin * 1.25 + brand) / h;
    if (pos === 'bottom') region.y0 = Math.min(0.5, used);
    if (pos === 'top') region.y1 = Math.max(0.5, 1 - used);
    if (pos === 'left') region.x0 = (x0 + width) / w;
    if (pos === 'right') region.x1 = x0 / w;
  }
  if (c.showBrand) {
    const size = unit * 0.021;
    lines.push({ text: 'Eternal Roses', role: 'brand', size, font: `400 ${size}px ${FONTS.bodoni!.family}`, y: h - margin * 0.62, from: glyphs });
  }
  return { lines, box: { x: x0, y: y0, w: width, h: total }, align, anchorX: lateral ? x0 : w / 2, position: pos, glyphs, region };
}

const STAGGER: Record<string, number> = { letters: 0.042, typewriter: 0.062, fade: 0.03, light: 0.03 };

/** Segundos que tarda en aparecer todo el texto. */
export function wordsDuration(c: BouquetConfig, l: WordsLayout): number {
  return l.glyphs * pace(c, l) + 1.4;
}
/** Un mensaje largo no debe hacer esperar: se acelera a partir de ~6 s. */
const pace = (c: BouquetConfig, l: WordsLayout): number => Math.min(STAGGER[c.textAnimation] ?? 0.04, 6.5 / Math.max(1, l.glyphs));

export interface WordsPaint {
  /** Segundos desde que empezó la dedicatoria; Infinity = completa. */
  time: number;
  /** Sin velo de fondo, para imágenes transparentes. */
  bare?: boolean;
  /** Energía musical 0..1. */
  pulse?: number;
}

const ease = (x: number): number => 1 - (1 - clamp01(x)) ** 3;

export function paintWords(ctx: CanvasRenderingContext2D, c: BouquetConfig, l: WordsLayout, o: WordsPaint): void {
  if (!l.lines.length || o.time <= 0) return;
  const { width: w, height: h } = ctx.canvas;
  const step = pace(c, l);
  ctx.save();
  if (!o.bare) veil(ctx, c, l, ease(o.time / 1.6), w, h);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  for (const line of l.lines) {
    ctx.font = line.font;
    const full = ctx.measureText(line.text).width;
    const quiet = line.role === 'small' || line.role === 'clock' || line.role === 'brand';
    const alpha = line.role === 'brand' ? 0.5 : quiet ? 0.78 : line.role === 'to' ? 0.86 : 1;
    const center = l.align === 'center' || line.role === 'brand';
    const x = (line.role === 'brand' ? w / 2 : l.anchorX) - (center ? full / 2 : 0);
    ctx.fillStyle = c.textColor;
    ctx.shadowColor = o.bare ? 'transparent' : rgba(c.backgroundColor, 0.85);
    ctx.shadowBlur = o.bare ? 0 : line.size * 0.5;
    const t = o.time - line.from * step;

    // El reloj cambia cada segundo: siempre aparece entero.
    if (quiet || c.textAnimation === 'fade' || !Number.isFinite(o.time)) {
      ctx.globalAlpha = alpha * ease(t / 1.3);
      ctx.fillText(line.text, x, line.y + (1 - ease(t / 1.3)) * line.size * 0.25);
      continue;
    }
    if (c.textAnimation === 'light') {
      const p = clamp01(t / (0.7 + [...line.text].length * step * 1.4));
      if (p <= 0) continue;
      const g = ctx.createLinearGradient(x - full * 0.25, 0, x + full * 1.25, 0);
      const at = p * 1.25;
      const stop = (s: number, color: string): void => g.addColorStop(clamp01(s), color);
      stop(at - 0.16, c.textColor);
      stop(at - 0.05, '#FFFFFF');
      stop(at, rgba(c.textColor, 0));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p >= 1 ? c.textColor : g;
      ctx.fillText(line.text, x, line.y);
      continue;
    }
    const chars = [...line.text];
    let prefix = '';
    let cursor = x;
    for (let i = 0; i < chars.length; i++) {
      const local = t - i * step;
      const k = c.textAnimation === 'typewriter' ? (local > 0 ? 1 : 0) : ease(local / 0.95);
      if (k <= 0) break;
      ctx.globalAlpha = alpha * k;
      // Medir el prefijo conserva el interletraje real de la fuente.
      cursor = x + ctx.measureText(prefix).width;
      ctx.fillText(chars[i]!, cursor, line.y + (1 - k) * line.size * 0.16);
      prefix += chars[i];
    }
    if (c.textAnimation === 'typewriter' && t > 0 && t < (chars.length + 2) * step) {
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillRect(x + ctx.measureText(prefix).width + line.size * 0.08, line.y - line.size * 0.46, Math.max(1, line.size * 0.045), line.size * 0.86);
    }
  }
  ctx.restore();
}

/** Velo suave del color del fondo: el texto se lee aunque pase un pétalo. */
function veil(ctx: CanvasRenderingContext2D, c: BouquetConfig, l: WordsLayout, k: number, w: number, h: number): void {
  const b = l.box;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const rx = b.w * 0.78;
  const ry = Math.max(b.h * 0.95, h * 0.09);
  ctx.save();
  ctx.globalAlpha = k * (l.position === 'center' ? 0.72 : 0.6);
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(c.backgroundColor, 1));
  g.addColorStop(0.55, rgba(c.backgroundColor, 0.72));
  g.addColorStop(1, rgba(c.backgroundColor, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-w, (-h * rx) / ry, w * 2, (h * 2 * rx) / ry);
  ctx.restore();
}

/** Las fuentes deben estar cargadas antes de medir o dibujar en un lienzo. */
export async function loadFonts(): Promise<void> {
  if (!document.fonts) return;
  await Promise.all(Object.values(FONTS).map((f) => document.fonts.load(`${f.weight} 40px ${f.family.split(',')[0]}`, 'Áñ').catch(() => [])));
}
