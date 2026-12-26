/**
 * CONFIGURACIÓN CENTRAL
 *
 * Todo lo que define un regalo vive en este objeto. Puedes editarlo aquí, desde
 * la interfaz, desde un preset, desde un JSON o desde un enlace compartido:
 * todos pasan por la misma validación (`schema.ts`).
 */
export interface BouquetConfig {
  // Flores
  seed: number;
  flowerType: string;
  flowerCount: number;
  petalsPerFlower: number;
  primaryColor: string;
  secondaryColor: string;
  petalEdgeColor: string;
  /** Color propio de flores concretas: { "3": "#FFFFFF" }. */
  flowerColors: Record<string, string>;
  colorVariation: number;
  flowerSize: number;
  openness: number;
  stemHeight: number;
  flowerTilt: number;
  density: number;
  leafAmount: number;
  leafColor: string;
  stemColor: string;
  fillerAmount: number;
  fillerColor: string;

  // Envoltorio y moño
  showWrapper: boolean;
  wrapperColor: string;
  wrapperMaterial: string;
  wrapperTexture: string;
  wrapperLayers: number;
  wrapperOpenness: number;
  wrapperSize: number;
  wrapperTransparency: number;
  wrapperTrim: number;
  wrapperTrimColor: string;
  showRibbon: boolean;
  ribbonColor: string;
  ribbonMaterial: string;
  ribbonSize: number;

  // Escena
  renderMode: string;
  diamondStyle: string;
  gemDensity: number;
  sparkle: number;
  sculptureMetal: string;
  backgroundColor: string;
  backgroundGlow: string;
  backgroundGradient: number;
  lightIntensity: number;
  lightColor: string;
  rimColor: string;
  lightRays: number;
  bloomIntensity: number;
  particleCount: number;
  particleSize: number;
  particleColor: string;
  animationSpeed: number;
  animationDuration: number;
  rotationMode: string;
  rotationSpeed: number;
  cameraAngle: number;
  cameraElevation: number;
  zoom: number;
  quality: string;

  // Dedicatoria
  openingMessage: string;
  recipient: string;
  dedication: string;
  sender: string;
  signature: string;
  date: string;
  textFont: string;
  textColor: string;
  textSize: number;
  textPosition: string;
  textAnimation: string;

  // Efectos
  showParticles: boolean;
  showFloatingPetals: boolean;
  showHearts: boolean;
  showConstellations: boolean;
  showStars: boolean;
  showGlints: boolean;
  showCounter: boolean;
  counterDate: string;
  counterLabel: string;
  showMusic: boolean;
  musicSource: string;
  musicSync: boolean;
  musicVolume: number;
  showBrand: boolean;
}

export const bouquetConfig: BouquetConfig = {
  seed: 2027,
  flowerType: 'rose',
  flowerCount: 24,
  petalsPerFlower: 42,
  primaryColor: '#C1121F',
  secondaryColor: '#780000',
  petalEdgeColor: '#F08080',
  flowerColors: {},
  colorVariation: 0.25,
  flowerSize: 1,
  openness: 0.62,
  stemHeight: 1,
  flowerTilt: 0.85,
  density: 1,
  leafAmount: 0.55,
  leafColor: '#294936',
  stemColor: '#183D25',
  fillerAmount: 0,
  fillerColor: '#F3E3B8',

  showWrapper: true,
  wrapperColor: '#151515',
  wrapperMaterial: 'silk',
  wrapperTexture: 'none',
  wrapperLayers: 3,
  wrapperOpenness: 0.5,
  wrapperSize: 1,
  wrapperTransparency: 0,
  wrapperTrim: 0.8,
  wrapperTrimColor: '#D4AF37',
  showRibbon: true,
  ribbonColor: '#D4AF37',
  ribbonMaterial: 'satin',
  ribbonSize: 1,

  renderMode: 'diamond',
  diamondStyle: 'gems',
  gemDensity: 1,
  sparkle: 0.8,
  sculptureMetal: 'gold',
  backgroundColor: '#050505',
  backgroundGlow: '#1E140B',
  backgroundGradient: 0.6,
  lightIntensity: 1,
  lightColor: '#FFF1E4',
  rimColor: '#FFD3A6',
  lightRays: 0.5,
  bloomIntensity: 0.65,
  particleCount: 2500,
  particleSize: 1,
  particleColor: '#E9C46A',
  animationSpeed: 1,
  animationDuration: 18,
  rotationMode: 'turn',
  rotationSpeed: 0.15,
  cameraAngle: 0,
  cameraElevation: 20,
  zoom: 1,
  quality: 'auto',

  openingMessage: 'He creado algo especial para ti.',
  recipient: '',
  dedication: 'Para alguien extraordinario.',
  sender: '',
  signature: '',
  date: '',
  textFont: 'bodoni',
  textColor: '#F4EDE0',
  textSize: 1,
  textPosition: 'bottom',
  textAnimation: 'letters',

  showParticles: true,
  showFloatingPetals: true,
  showHearts: false,
  showConstellations: false,
  showStars: false,
  showGlints: true,
  showCounter: false,
  counterDate: '',
  counterLabel: 'Juntos desde hace',
  showMusic: false,
  musicSource: 'musicbox',
  musicSync: true,
  musicVolume: 0.7,
  showBrand: false,
};
