export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';

export interface QualitySettings {
  tier: QualityTier;
  /** Rejilla de cada pétalo. */
  nu: number;
  nv: number;
  /** Geometrías distintas entre las que se reparten las flores. */
  variants: number;
  /** Paso entre gemas, en unidades del mundo. */
  gemSpacing: number;
  shadowSize: number;
  shadowEvery: number;
  softShadow: boolean;
  maxPixelRatio: number;
  samples: number;
  particles: number;
  bloomScale: number;
}

export const QUALITY: Record<QualityTier, QualitySettings> = {
  low: { tier: 'low', nu: 9, nv: 10, variants: 3, gemSpacing: 0.046, shadowSize: 768, shadowEvery: 3, softShadow: false, maxPixelRatio: 1.25, samples: 0, particles: 0.4, bloomScale: 0.5 },
  medium: { tier: 'medium', nu: 11, nv: 13, variants: 5, gemSpacing: 0.034, shadowSize: 1024, shadowEvery: 2, softShadow: false, maxPixelRatio: 1.75, samples: 2, particles: 0.7, bloomScale: 0.75 },
  high: { tier: 'high', nu: 17, nv: 19, variants: 8, gemSpacing: 0.026, shadowSize: 2048, shadowEvery: 1, softShadow: true, maxPixelRatio: 2, samples: 4, particles: 1, bloomScale: 1 },
  ultra: { tier: 'ultra', nu: 23, nv: 25, variants: 10, gemSpacing: 0.0205, shadowSize: 2048, shadowEvery: 1, softShadow: true, maxPixelRatio: 2.5, samples: 4, particles: 1.4, bloomScale: 1 },
};

const ORDER: QualityTier[] = ['low', 'medium', 'high', 'ultra'];

/** Punto de partida según el dispositivo; el gobernador lo ajusta después. */
export function detectTier(): QualityTier {
  if (typeof navigator === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|iPod/i.test(nav.userAgent) || (nav.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 8;
  if (mobile) return cores <= 4 || memory <= 3 ? 'low' : 'medium';
  return cores <= 4 || memory <= 4 ? 'medium' : 'high';
}

/**
 * Gobernador de rendimiento. Observa el tiempo entre cuadros y ajusta primero
 * la resolución (invisible) y sólo si no alcanza, baja un nivel de calidad.
 */
export class FrameGovernor {
  scale = 1;
  private avg = 16;
  private cooldown = 2000;
  private struggling = 0;

  reset(): void {
    this.avg = 16;
    this.cooldown = 2500;
    this.struggling = 0;
  }

  /** Devuelve 'resize', 'downgrade' o null. */
  sample(ms: number): 'resize' | 'downgrade' | null {
    // Una pausa larga (cambio de pestaña, compilación) no es lentitud.
    if (ms > 400) return null;
    this.avg += (ms - this.avg) * 0.06;
    this.cooldown -= ms;
    if (this.cooldown > 0) return null;
    this.cooldown = 1400;
    if (this.avg > 25 && this.scale > 0.56) {
      this.scale = Math.max(0.55, this.scale * (this.avg > 40 ? 0.75 : 0.87));
      return 'resize';
    }
    if (this.avg > 34) {
      if (++this.struggling >= 2) {
        this.struggling = 0;
        return 'downgrade';
      }
      return null;
    }
    if (this.avg < 13.5 && this.scale < 1) {
      this.scale = Math.min(1, this.scale * 1.08);
      return 'resize';
    }
    return null;
  }
}

export const lowerTier = (t: QualityTier): QualityTier | null => ORDER[ORDER.indexOf(t) - 1] ?? null;
