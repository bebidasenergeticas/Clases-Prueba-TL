/** Acabados de tela y papel: [rugosidad, terciopelo, metal, fibra]. */
export type Finish = readonly [number, number, number, number];

export const WRAPPER_FINISHES: Record<string, { label: string; cloth: Finish }> = {
  silk: { label: 'Seda', cloth: [0.36, 0.55, 0.0, 0.25] },
  satin: { label: 'Satén', cloth: [0.26, 0.35, 0.08, 0.15] },
  matte: { label: 'Papel mate', cloth: [0.78, 0.25, 0.0, 0.5] },
  kraft: { label: 'Kraft', cloth: [0.86, 0.15, 0.0, 1.0] },
  velvet: { label: 'Terciopelo', cloth: [0.92, 1.9, 0.0, 0.35] },
  foil: { label: 'Lámina metálica', cloth: [0.24, 0.0, 0.85, 0.12] },
  organza: { label: 'Organza', cloth: [0.42, 0.9, 0.0, 0.6] },
};

export const RIBBON_FINISHES: Record<string, { label: string; cloth: Finish }> = {
  satin: { label: 'Satén', cloth: [0.27, 0.35, 0.42, 0.2] },
  silk: { label: 'Seda', cloth: [0.4, 0.6, 0.15, 0.3] },
  velvet: { label: 'Terciopelo', cloth: [0.9, 1.7, 0.0, 0.4] },
  metallic: { label: 'Metálico', cloth: [0.2, 0.0, 0.95, 0.1] },
  matte: { label: 'Algodón', cloth: [0.8, 0.3, 0.0, 0.7] },
};

export const WEAVES: Record<string, { label: string; value: number }> = {
  none: { label: 'Lisa', value: 0 },
  linen: { label: 'Lino', value: 1 },
  pinstripe: { label: 'Raya fina', value: 2 },
  dots: { label: 'Lunares', value: 3 },
  damask: { label: 'Damasco', value: 4 },
};

export const METALS: Record<string, { label: string; color: string }> = {
  gold: { label: 'Oro', color: '#E8B65A' },
  silver: { label: 'Plata', color: '#D9DDE4' },
  roseGold: { label: 'Oro rosa', color: '#E3A08C' },
  tinted: { label: 'Color de la flor', color: '#FFFFFF' },
};
