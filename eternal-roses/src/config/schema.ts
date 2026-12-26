import { speciesLabels } from '../engine/species';
import { METALS, RIBBON_FINISHES, WEAVES, WRAPPER_FINISHES } from '../materials/finishes';
import { bouquetConfig, type BouquetConfig } from './bouquetConfig';

/** Qué debe rehacer el motor cuando cambia un campo (de más caro a más barato). */
export type Affects =
  | 'flowers' // geometría de cada flor
  | 'layout' // distribución, tallos, hojas, papel
  | 'wrapper'
  | 'ribbon'
  | 'colors' // colores por instancia
  | 'particles'
  | 'uniforms'
  | 'camera'
  | 'text'
  | 'quality'
  | 'none';

export type Group = 'flores' | 'envoltorio' | 'escena' | 'dedicatoria' | 'efectos';

interface Base {
  label: string;
  group: Group;
  section: string;
  affects: Affects;
  /** El control sólo se muestra cuando tiene efecto. */
  when?: (c: BouquetConfig) => boolean;
  hint?: string;
}
export type Field = Base &
  (
    | { kind: 'number'; min: number; max: number; step: number; unit?: string }
    | { kind: 'color' }
    | { kind: 'choice'; options: Record<string, string> }
    | { kind: 'toggle' }
    | { kind: 'text'; max: number; multiline?: boolean; placeholder?: string }
    | { kind: 'date' }
    | { kind: 'colorMap' }
  );

export type ConfigKey = keyof BouquetConfig;

const labels = (o: Record<string, { label: string }>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.label]));

const num = (min: number, max: number, step: number, unit?: string) => ({ kind: 'number' as const, min, max, step, unit });
const color = { kind: 'color' as const };
const toggle = { kind: 'toggle' as const };
const choice = (options: Record<string, string>) => ({ kind: 'choice' as const, options });
const text = (max: number, placeholder?: string, multiline = false) => ({ kind: 'text' as const, max, placeholder, multiline });

const F = (group: Group, section: string) => (label: string, affects: Affects, spec: object, extra: Partial<Base> = {}): Field =>
  ({ label, group, section, affects, ...spec, ...extra }) as Field;

const flower = F('flores', 'La flor');
const hue = F('flores', 'Color');
const comp = F('flores', 'Composición');
const green = F('flores', 'Follaje');
const paper = F('envoltorio', 'Papel');
const bow = F('envoltorio', 'Moño');
const style = F('escena', 'Estilo');
const light = F('escena', 'Luz y fondo');
const motes = F('escena', 'Partículas');
const motion = F('escena', 'Movimiento y cámara');
const words = F('dedicatoria', 'Palabras');
const type = F('dedicatoria', 'Tipografía');
const fx = F('efectos', 'Atmósfera');
const time = F('efectos', 'Tiempo juntos');
const music = F('efectos', 'Música');

const wrapped = (c: BouquetConfig): boolean => c.showWrapper;
const tied = (c: BouquetConfig): boolean => c.showRibbon;
const gems = (c: BouquetConfig): boolean => c.renderMode === 'diamond' || c.renderMode === 'stardust';

/**
 * Descripción declarativa de cada parámetro. De aquí salen la validación, los
 * controles de la interfaz, el diff de los enlaces y la invalidación del motor.
 */
export const schema: { [K in ConfigKey]: Field } = {
  flowerType: flower('Tipo de flor', 'flowers', choice(speciesLabels)),
  flowerCount: flower('Cantidad', 'layout', num(1, 100, 1)),
  petalsPerFlower: flower('Pétalos por flor', 'flowers', num(5, 60, 1), {
    hint: 'Rosas: de 30 a 60. Tulipanes: de 6 a 18.',
  }),
  flowerSize: flower('Tamaño', 'layout', num(0.6, 1.5, 0.01)),
  openness: flower('Apertura', 'uniforms', num(0, 1, 0.01)),
  primaryColor: hue('Principal', 'colors', color),
  secondaryColor: hue('Profundo', 'colors', color),
  petalEdgeColor: hue('Borde de los pétalos', 'colors', color),
  colorVariation: hue('Variación entre flores', 'colors', num(0, 1, 0.01)),
  flowerColors: hue('Color de cada flor', 'colors', { kind: 'colorMap' }),
  stemHeight: comp('Altura', 'layout', num(0.7, 1.4, 0.01)),
  flowerTilt: comp('Orientación hacia afuera', 'layout', num(0, 1.2, 0.01)),
  density: comp('Densidad', 'layout', num(0.6, 1.5, 0.01)),
  seed: comp('Semilla', 'flowers', num(1, 9999, 1), { hint: 'La misma semilla crea siempre el mismo ramo.' }),
  leafAmount: green('Hojas', 'layout', num(0, 1, 0.01)),
  leafColor: green('Color de las hojas', 'uniforms', color),
  stemColor: green('Color de los tallos', 'uniforms', color),
  fillerAmount: green('Florecitas de relleno', 'layout', num(0, 1, 0.01)),
  fillerColor: green('Color del relleno', 'uniforms', color, { when: (c) => c.fillerAmount > 0 }),

  showWrapper: paper('Mostrar envoltorio', 'uniforms', toggle),
  wrapperColor: paper('Color', 'uniforms', color, { when: wrapped }),
  wrapperMaterial: paper('Material', 'uniforms', choice(labels(WRAPPER_FINISHES)), { when: wrapped }),
  wrapperTexture: paper('Textura', 'uniforms', choice(labels(WEAVES)), { when: wrapped }),
  wrapperLayers: paper('Capas', 'wrapper', num(1, 5, 1), { when: wrapped }),
  wrapperOpenness: paper('Apertura', 'uniforms', num(0, 1, 0.01), { when: wrapped }),
  wrapperSize: paper('Tamaño', 'wrapper', num(0.7, 1.3, 0.01), { when: wrapped }),
  wrapperTransparency: paper('Transparencia', 'uniforms', num(0, 0.85, 0.01), { when: wrapped }),
  wrapperTrim: paper('Filo metálico', 'uniforms', num(0, 1, 0.01), { when: wrapped }),
  wrapperTrimColor: paper('Color del filo', 'uniforms', color, { when: (c) => c.showWrapper && c.wrapperTrim > 0 }),
  showRibbon: bow('Mostrar moño', 'uniforms', toggle),
  ribbonColor: bow('Color', 'uniforms', color, { when: tied }),
  ribbonMaterial: bow('Material', 'uniforms', choice(labels(RIBBON_FINISHES)), { when: tied }),
  ribbonSize: bow('Tamaño', 'ribbon', num(0.6, 1.6, 0.01), { when: tied }),

  renderMode: style('Acabado', 'uniforms', choice({
    diamond: 'Diamantes',
    realistic: 'Realista',
    sculpture: 'Escultura',
    stardust: 'Polvo de estrellas',
  })),
  diamondStyle: style('Engaste', 'uniforms', choice({ gems: 'Gemas en 3D', mosaic: 'Lienzo de diamantes' }), {
    when: (c) => c.renderMode === 'diamond',
    hint: 'El lienzo reproduce la cuadrícula del video de referencia.',
  }),
  gemDensity: style('Finura de las gemas', 'flowers', num(0.5, 1.6, 0.05), { when: gems }),
  sparkle: style('Destellos', 'uniforms', num(0, 1.5, 0.01), { when: gems }),
  sculptureMetal: style('Metal', 'uniforms', choice(labels(METALS)), { when: (c) => c.renderMode === 'sculpture' }),
  bloomIntensity: style('Resplandor', 'uniforms', num(0, 1.5, 0.01)),
  backgroundColor: light('Fondo', 'uniforms', color),
  backgroundGlow: light('Resplandor del fondo', 'uniforms', color),
  backgroundGradient: light('Gradiente', 'uniforms', num(0, 1, 0.01)),
  lightIntensity: light('Intensidad de la luz', 'uniforms', num(0.3, 2, 0.01)),
  lightColor: light('Luz principal', 'uniforms', color),
  rimColor: light('Contraluz', 'uniforms', color),
  lightRays: light('Haces de luz', 'uniforms', num(0, 1.5, 0.01)),
  particleCount: motes('Densidad', 'uniforms', num(0, 8000, 50)),
  particleSize: motes('Tamaño', 'uniforms', num(0.4, 2.5, 0.01)),
  particleColor: motes('Color', 'uniforms', color),
  rotationMode: motion('Movimiento', 'uniforms', choice({ turn: 'Vuelta completa', sway: 'Vaivén', still: 'Quieto' })),
  rotationSpeed: motion('Velocidad de rotación', 'uniforms', num(0, 1, 0.01), { when: (c) => c.rotationMode !== 'still' }),
  animationSpeed: motion('Velocidad de la animación', 'uniforms', num(0.25, 2, 0.05)),
  animationDuration: motion('Duración de la secuencia', 'uniforms', num(8, 40, 1, 's')),
  cameraAngle: motion('Ángulo de cámara', 'camera', num(-180, 180, 1, '°')),
  cameraElevation: motion('Altura de cámara', 'camera', num(-10, 70, 1, '°')),
  zoom: motion('Zoom', 'camera', num(0.6, 2.6, 0.01)),
  quality: motion('Calidad', 'quality', choice({ auto: 'Automática', low: 'Baja', medium: 'Media', high: 'Alta', ultra: 'Ultra' })),

  openingMessage: words('Mensaje de apertura', 'text', text(90)),
  recipient: words('Para', 'text', text(60, 'Nombre de quien lo recibe')),
  dedication: words('Dedicatoria', 'text', text(420, 'Escribe lo que quieres decirle', true)),
  sender: words('De', 'text', text(60, 'Tu nombre')),
  signature: words('Firma', 'text', text(60, 'Con todo mi amor')),
  date: words('Fecha', 'text', { kind: 'date' }),
  textFont: type('Letra', 'text', choice({
    bodoni: 'Bodoni',
    cormorant: 'Cormorant',
    pinyon: 'Caligrafía',
    jost: 'Moderna',
  })),
  textColor: type('Color', 'text', color),
  textSize: type('Tamaño', 'text', num(0.6, 1.8, 0.01)),
  textPosition: type('Posición', 'text', choice({ auto: 'Automática', bottom: 'Abajo', top: 'Arriba', left: 'Izquierda', right: 'Derecha', center: 'Centro' })),
  textAnimation: type('Entrada', 'text', choice({ letters: 'Letra por letra', typewriter: 'Escritura', fade: 'Desvanecido', light: 'Barrido de luz' })),

  showParticles: fx('Polvo de luz', 'uniforms', toggle),
  showFloatingPetals: fx('Pétalos flotando', 'uniforms', toggle),
  showGlints: fx('Destellos dorados', 'uniforms', toggle),
  showHearts: fx('Corazones de luz', 'uniforms', toggle),
  showStars: fx('Estrellas', 'uniforms', toggle),
  showConstellations: fx('Constelaciones', 'uniforms', toggle),
  showCounter: time('Mostrar contador', 'text', toggle),
  counterDate: time('Fecha especial', 'text', { kind: 'date' }, { when: (c) => c.showCounter }),
  counterLabel: time('Texto del contador', 'text', text(60), { when: (c) => c.showCounter }),
  showMusic: music('Música', 'none', toggle),
  musicSource: music('Pista', 'none', choice({ musicbox: 'Caja de música', file: 'Mi archivo' }), { when: (c) => c.showMusic }),
  musicVolume: music('Volumen', 'none', num(0, 1, 0.01), { when: (c) => c.showMusic }),
  musicSync: music('La luz sigue la música', 'none', toggle, { when: (c) => c.showMusic }),
  showBrand: fx('Firma “Eternal Roses” en el regalo', 'text', toggle),
};

export const configKeys = Object.keys(schema) as ConfigKey[];

const HEX = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;

function parseColor(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  if (HEX.test(s)) return s.toUpperCase();
  if (HEX3.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join('')}`.toUpperCase();
  return undefined;
}

/** Quita caracteres de control (salvo saltos de línea) y recorta. */
function parseText(v: unknown, max: number, multiline: boolean): string | undefined {
  if (typeof v !== 'string') return undefined;
  // eslint-disable-next-line no-control-regex
  let s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '');
  if (!multiline) s = s.replace(/\n+/g, ' ');
  return [...s].slice(0, max).join('');
}

function parseDate(v: unknown): string | undefined {
  if (v === '') return '';
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? undefined : v;
}

/** Valida un valor suelto; `undefined` significa "no válido, ignóralo". */
export function parseValue(key: ConfigKey, value: unknown): BouquetConfig[ConfigKey] | undefined {
  const f = schema[key];
  switch (f.kind) {
    case 'number': {
      const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
      if (typeof n !== 'number' || !Number.isFinite(n)) return undefined;
      const snapped = Math.round(n / f.step) * f.step;
      return Number(Math.min(f.max, Math.max(f.min, snapped)).toFixed(4));
    }
    case 'color':
      return parseColor(value);
    case 'choice':
      return typeof value === 'string' && Object.hasOwn(f.options, value) ? value : undefined;
    case 'toggle':
      return typeof value === 'boolean' ? value : undefined;
    case 'text':
      return parseText(value, f.max, !!f.multiline);
    case 'date':
      return parseDate(value);
    case 'colorMap': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(value)) {
        const c = parseColor(v);
        if (/^\d{1,2}$/.test(k) && c) out[Number(k)] = c;
      }
      return out;
    }
  }
}

export interface ValidationResult {
  config: BouquetConfig;
  /** Campos descartados por no ser válidos, para avisar a quien importa. */
  rejected: string[];
}

/**
 * Convierte cualquier entrada (JSON, enlace, código) en una configuración
 * completa y segura: valores fuera de rango se ajustan, los inválidos o
 * desconocidos se ignoran y lo que falte toma el valor de `base`.
 */
export function validateConfig(input: unknown, base: BouquetConfig = bouquetConfig): ValidationResult {
  const out = structuredClone(base) as unknown as Record<string, unknown>;
  const rejected: string[] = [];
  if (typeof input === 'object' && input !== null) {
    for (const [key, value] of Object.entries(input)) {
      if (!Object.hasOwn(schema, key)) {
        rejected.push(key);
        continue;
      }
      const parsed = parseValue(key as ConfigKey, value);
      if (parsed === undefined) rejected.push(key);
      else out[key] = parsed;
    }
  }
  return { config: out as unknown as BouquetConfig, rejected };
}

/** Sólo los campos que difieren de los valores predeterminados. */
export function diffConfig(c: BouquetConfig, base: BouquetConfig = bouquetConfig): Partial<BouquetConfig> {
  const out: Record<string, unknown> = {};
  for (const k of configKeys) {
    if (JSON.stringify(c[k]) !== JSON.stringify(base[k])) out[k] = c[k];
  }
  return out as Partial<BouquetConfig>;
}
