import { bouquetConfig, type BouquetConfig } from '../config/bouquetConfig';
import { validateConfig, type ConfigKey } from '../config/schema';

export interface Preset {
  id: string;
  label: string;
  /** Qué se va a ver, en una línea. */
  note: string;
  config: Partial<BouquetConfig>;
}

/**
 * Lo que pertenece a la persona y no al estilo. Un preset nunca lo pisa:
 * cambiar de ramo no debe borrar una carta ya escrita.
 */
export const PERSONAL_KEYS: readonly ConfigKey[] = [
  'openingMessage', 'recipient', 'dedication', 'sender', 'signature', 'date',
  'showCounter', 'counterDate', 'counterLabel',
  'showMusic', 'musicSource', 'musicSync', 'musicVolume',
  'showBrand', 'quality',
];

export const PRESETS: readonly Preset[] = [
  {
    id: 'eternal-love',
    label: 'Eternal Love',
    note: 'Rosas carmesí, papel negro y moño de oro',
    config: { dedication: 'Para alguien extraordinario.' },
  },
  {
    id: 'pink-romance',
    label: 'Pink Romance',
    note: 'Rosa pastel, papel marfil y seda rosa',
    config: {
      seed: 814, flowerCount: 26, openness: 0.7, petalsPerFlower: 46,
      primaryColor: '#F2A7B8', secondaryColor: '#D9708C', petalEdgeColor: '#FFE3E8', colorVariation: 0.3,
      leafColor: '#4F6B4E', stemColor: '#3B5A3E', leafAmount: 0.4, fillerAmount: 0.35, fillerColor: '#FFF6EE',
      wrapperColor: '#E9DCC9', wrapperMaterial: 'matte', wrapperTrim: 0.5, wrapperTrimColor: '#E8B7A6',
      ribbonColor: '#EE9DB2', ribbonMaterial: 'silk',
      backgroundColor: '#0D0608', backgroundGlow: '#3A1722', backgroundGradient: 0.6,
      lightColor: '#FFF0EA', rimColor: '#FFC4CF', lightIntensity: 0.92, lightRays: 0.45, bloomIntensity: 0.5,
      particleColor: '#FFC9D3', particleCount: 1900, textColor: '#FFEDEF',
      dedication: 'Contigo todo es más suave.',
    },
  },
  {
    id: 'white-elegance',
    label: 'White Elegance',
    note: 'Rosas blancas, champaña y filos dorados',
    config: {
      seed: 512, flowerCount: 22, openness: 0.58, petalsPerFlower: 48,
      primaryColor: '#F1EBDD', secondaryColor: '#CDBE9B', petalEdgeColor: '#FFFFFF', colorVariation: 0.12,
      leafColor: '#5C7258', stemColor: '#44604A', leafAmount: 0.45, fillerAmount: 0.4, fillerColor: '#FFFDF6',
      wrapperColor: '#CDB58E', wrapperMaterial: 'satin', wrapperTrim: 1, wrapperTrimColor: '#D9B45B',
      ribbonColor: '#E6D3A8', ribbonMaterial: 'satin',
      backgroundColor: '#090806', backgroundGlow: '#3A2F20', backgroundGradient: 0.7,
      lightColor: '#FFF6E8', rimColor: '#FFE2B4', lightIntensity: 0.8, lightRays: 0.4, bloomIntensity: 0.4,
      particleColor: '#EBD6A0', particleCount: 1700, textFont: 'cormorant', textColor: '#FBF5E8',
      dedication: 'Por todo lo que empieza hoy.',
    },
  },
  {
    id: 'midnight-luxury',
    label: 'Midnight Luxury',
    note: 'Rosas negras con reflejos de oro',
    config: {
      seed: 1207, flowerCount: 20, openness: 0.55, petalsPerFlower: 44,
      primaryColor: '#17131A', secondaryColor: '#050406', petalEdgeColor: '#6E5227', colorVariation: 0.06,
      leafColor: '#1C2421', stemColor: '#141C18', leafAmount: 0.4,
      wrapperColor: '#0E0D10', wrapperMaterial: 'satin', wrapperTexture: 'damask', wrapperTrim: 1, wrapperTrimColor: '#D8A846',
      ribbonColor: '#C9973A', ribbonMaterial: 'metallic',
      backgroundColor: '#040405', backgroundGlow: '#1B150C', backgroundGradient: 0.55,
      lightColor: '#FFE9C8', rimColor: '#FFC263', lightIntensity: 1.35, lightRays: 0.55, bloomIntensity: 0.75, sparkle: 1.1,
      particleColor: '#E2B04A', particleCount: 2800, textColor: '#F0DDB4',
      dedication: 'La noche también florece.',
    },
  },
  {
    id: 'blue-infinity',
    label: 'Blue Infinity',
    note: 'Azul profundo, plata y papel negro',
    config: {
      seed: 365, flowerCount: 24, openness: 0.6,
      primaryColor: '#1B3FB8', secondaryColor: '#071346', petalEdgeColor: '#8FB2FF', colorVariation: 0.28,
      leafColor: '#24473F', stemColor: '#183A33',
      wrapperColor: '#0F1116', wrapperMaterial: 'silk', wrapperTrim: 0.9, wrapperTrimColor: '#C4CCDA',
      ribbonColor: '#C6CEDC', ribbonMaterial: 'metallic',
      backgroundColor: '#03050B', backgroundGlow: '#0B1838', backgroundGradient: 0.6,
      lightColor: '#EEF3FF', rimColor: '#A9C4FF', lightIntensity: 1.12, lightRays: 0.5, bloomIntensity: 0.7,
      particleColor: '#D5DEEE', particleCount: 2700, showStars: true, textColor: '#E9EFFC',
      dedication: 'Hasta el infinito, y un poco más.',
    },
  },
  {
    id: 'royal-purple',
    label: 'Royal Purple',
    note: 'Violeta real con moño de oro',
    config: {
      seed: 733, flowerCount: 24, openness: 0.66,
      primaryColor: '#6B2AA8', secondaryColor: '#2A0B4F', petalEdgeColor: '#D3A8F2', colorVariation: 0.32,
      leafColor: '#33513D', stemColor: '#21422D', fillerAmount: 0.2, fillerColor: '#EBDDF7',
      wrapperColor: '#1A0F25', wrapperMaterial: 'velvet', wrapperTrim: 0.9, wrapperTrimColor: '#D4AF37',
      ribbonColor: '#D4AF37', ribbonMaterial: 'satin',
      backgroundColor: '#07040B', backgroundGlow: '#200D33', backgroundGradient: 0.6,
      lightColor: '#FFF0F2', rimColor: '#F2C6FF', lightRays: 0.45, bloomIntensity: 0.65,
      particleColor: '#E6C56B', particleCount: 2300, textColor: '#F5EAFB',
      dedication: 'Para quien reina en mi vida.',
    },
  },
  {
    id: 'rose-gold',
    label: 'Rose Gold',
    note: 'Escultura de oro rosa sobre champaña',
    config: {
      seed: 1888, flowerCount: 20, openness: 0.62, renderMode: 'sculpture', sculptureMetal: 'roseGold',
      primaryColor: '#D99A8B', secondaryColor: '#8E4F47', petalEdgeColor: '#F7D9CD',
      leafColor: '#8A6A58', stemColor: '#6D4F42', leafAmount: 0.4,
      wrapperColor: '#BFA07C', wrapperMaterial: 'satin', wrapperTrim: 1, wrapperTrimColor: '#EBC0A8',
      ribbonColor: '#E2AE9B', ribbonMaterial: 'satin',
      backgroundColor: '#0B0706', backgroundGlow: '#2C1A15', backgroundGradient: 0.6,
      lightColor: '#FFF0E6', rimColor: '#FFCDB4', lightIntensity: 1, lightRays: 0.4, bloomIntensity: 0.45,
      particleColor: '#F0C3AE', particleCount: 2000, textColor: '#FBE9DF',
      dedication: 'Un instante que no se marchita.',
    },
  },
  {
    id: 'christmas-love',
    label: 'Christmas Love',
    note: 'Rojo, verde de pino y luz de fiesta',
    config: {
      seed: 2412, flowerCount: 24, openness: 0.62,
      primaryColor: '#B80F1C', secondaryColor: '#5E050C', petalEdgeColor: '#F5A29A', colorVariation: 0.18,
      leafColor: '#1F5B3A', stemColor: '#184A2E', leafAmount: 0.95, fillerAmount: 0.45, fillerColor: '#F6EBCB',
      wrapperColor: '#0F3A28', wrapperMaterial: 'velvet', wrapperTrim: 1, wrapperTrimColor: '#E0B84E',
      ribbonColor: '#C4161F', ribbonMaterial: 'velvet', ribbonSize: 1.15,
      backgroundColor: '#050806', backgroundGlow: '#1E190D', backgroundGradient: 0.65,
      lightColor: '#FFF0D8', rimColor: '#FFCF7A', lightIntensity: 1.08, lightRays: 0.65, bloomIntensity: 0.8,
      particleColor: '#F6CB62', particleCount: 3800, particleSize: 1.15, showFloatingPetals: false, showStars: true, textColor: '#FBF0D8',
      dedication: 'Mi mejor regalo eres tú.',
    },
  },
  {
    id: 'diamond-garden',
    label: 'Diamond Garden',
    note: 'Un jardín completo de diamantes con luz propia',
    config: {
      seed: 4096, flowerCount: 36, openness: 0.6, gemDensity: 1.05, sparkle: 1.5,
      primaryColor: '#A9BEDF', secondaryColor: '#4A6296', petalEdgeColor: '#F2F7FF', colorVariation: 0.3,
      leafColor: '#7FA5A0', stemColor: '#5D7F7C', leafAmount: 0.4, fillerAmount: 0.4, fillerColor: '#FFFFFF',
      wrapperColor: '#20242E', wrapperMaterial: 'satin', wrapperTrim: 1, wrapperTrimColor: '#D9E2F2',
      ribbonColor: '#C9D6EC', ribbonMaterial: 'metallic',
      backgroundColor: '#04060A', backgroundGlow: '#141E33', backgroundGradient: 0.65,
      lightColor: '#F6FAFF', rimColor: '#CFE0FF', lightIntensity: 0.9, lightRays: 0.5, bloomIntensity: 0.5,
      particleColor: '#EAF2FF', particleCount: 4200, showStars: true, textColor: '#F3F8FF',
      dedication: 'Brillas incluso cuando no te das cuenta.',
    },
  },
  {
    id: 'original-tulips',
    label: 'Original Tulips',
    note: 'Los tulipanes del video, sobre lienzo de diamantes',
    config: {
      seed: 77, flowerType: 'tulip', flowerCount: 21, petalsPerFlower: 6, openness: 0.32, flowerTilt: 0.8,
      primaryColor: '#E0457B', secondaryColor: '#A3174F', petalEdgeColor: '#FBE4E4', colorVariation: 0.22,
      leafColor: '#3E7A44', stemColor: '#4B8A4C', leafAmount: 0.6, fillerAmount: 0.45, fillerColor: '#FFF7EC',
      diamondStyle: 'mosaic',
      wrapperColor: '#B98A5A', wrapperMaterial: 'kraft', wrapperTrim: 0.35, wrapperTrimColor: '#F1DCB8',
      ribbonColor: '#EE8FB0', ribbonMaterial: 'satin',
      backgroundColor: '#0B0709', backgroundGlow: '#3B2430', backgroundGradient: 0.8,
      lightColor: '#FFF2E2', rimColor: '#FFD9B0', lightIntensity: 1.1, lightRays: 1, bloomIntensity: 0.4,
      particleColor: '#FFE3C2', particleCount: 1300, rotationMode: 'sway', textColor: '#FFF0EC',
      dedication: 'Hay flores que no necesitan primavera.',
    },
  },
  {
    id: 'valentines-day',
    label: "Valentine's Day",
    note: 'Rosas rojas y rosadas con corazones de luz',
    config: {
      seed: 1402, flowerCount: 28, openness: 0.68,
      primaryColor: '#D0142E', secondaryColor: '#7A0619', petalEdgeColor: '#FF9FB0', colorVariation: 0.42,
      flowerColors: Object.fromEntries([1, 4, 6, 9, 12, 15, 18, 20, 23, 26].map((i) => [i, i % 2 ? '#F07C98' : '#F6B3C2'])),
      leafColor: '#355A40', stemColor: '#24472F', leafAmount: 0.45, fillerAmount: 0.3, fillerColor: '#FFEFF0',
      wrapperColor: '#2A0B14', wrapperMaterial: 'silk', wrapperTrim: 0.8, wrapperTrimColor: '#F0A7B0',
      ribbonColor: '#E3506F', ribbonMaterial: 'satin',
      backgroundColor: '#090305', backgroundGlow: '#300B17', backgroundGradient: 0.6,
      lightColor: '#FFF0EC', rimColor: '#FFB9BE', lightRays: 0.4, bloomIntensity: 0.6,
      particleColor: '#FFB6BF', particleCount: 1700, particleSize: 0.85, showHearts: true, textColor: '#FFEDEE',
      dedication: 'Te elijo hoy, y cada día que viene.',
    },
  },
];

const suggested = new Set(PRESETS.map((p) => p.config.dedication));

/** Aplica un estilo completo conservando lo que la persona escribió. */
export function applyPreset(current: BouquetConfig, style: Partial<BouquetConfig>): BouquetConfig {
  const next = validateConfig(style, bouquetConfig).config as unknown as Record<string, unknown>;
  for (const k of PERSONAL_KEYS) {
    // La dedicatoria sugerida sí cambia mientras nadie haya escrito la suya.
    if (k === 'dedication' && style.dedication !== undefined && (suggested.has(current.dedication) || !current.dedication)) continue;
    next[k] = current[k];
  }
  return next as unknown as BouquetConfig;
}

export const presetConfig = (id: string): BouquetConfig | undefined => {
  const p = PRESETS.find((x) => x.id === id);
  return p && applyPreset(bouquetConfig, p.config);
};
