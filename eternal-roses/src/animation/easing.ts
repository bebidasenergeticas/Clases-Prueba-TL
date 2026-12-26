import { clamp01 } from '../utils/math';

export const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const easeOutCubic = (x: number): number => 1 - (1 - x) ** 3;
export const easeInOutSine = (x: number): number => 0.5 - 0.5 * Math.cos(Math.PI * x);

/** Progreso 0..1 dentro de una ventana [a, b], con suavizado. */
export const windowed = (t: number, a: number, b: number, ease: (x: number) => number = easeInOutSine): number =>
  ease(clamp01((t - a) / (b - a)));
