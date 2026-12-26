import type { BouquetConfig } from '../config/bouquetConfig';
import { diffConfig, validateConfig } from '../config/schema';
import { PERSONAL_KEYS, type Preset } from './presets';

const KEY = 'eternal-roses:presets';
const MAX = 60;

export interface PresetFile {
  type: 'eternal-roses/presets';
  version: 1;
  presets: { label: string; config: Partial<BouquetConfig> }[];
}

/**
 * Presets propios. Se guardan en este navegador; si el almacenamiento está
 * bloqueado (modo privado, algunos `file://`) viven en memoria y se pueden
 * exportar a un archivo.
 */
export class PresetStore {
  private items: Preset[] = [];
  /** false cuando el navegador no permite guardar. */
  persistent = true;

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()) {
    this.persistent = !!storage;
    try {
      const raw = storage?.getItem(KEY);
      if (raw) this.items = parsePresets(JSON.parse(raw));
    } catch {
      this.items = [];
    }
  }

  list(): readonly Preset[] {
    return this.items;
  }

  save(label: string, config: BouquetConfig): Preset {
    const clean = label.trim().slice(0, 40) || 'Mi ramo';
    const preset: Preset = { id: `own-${Date.now().toString(36)}-${this.items.length}`, label: clean, note: 'Guardado por ti', config: styleOnly(config) };
    this.items = [preset, ...this.items.filter((p) => p.label !== clean)].slice(0, MAX);
    this.persist();
    return preset;
  }

  remove(id: string): void {
    this.items = this.items.filter((p) => p.id !== id);
    this.persist();
  }

  export(): PresetFile {
    return { type: 'eternal-roses/presets', version: 1, presets: this.items.map(({ label, config }) => ({ label, config })) };
  }

  /** Agrega los presets de un archivo y devuelve cuántos entraron. */
  import(data: unknown): number {
    const incoming = parsePresets(data);
    const names = new Set(incoming.map((p) => p.label));
    this.items = [...incoming, ...this.items.filter((p) => !names.has(p.label))].slice(0, MAX);
    this.persist();
    return incoming.length;
  }

  private persist(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.export()));
    } catch {
      this.persistent = false;
    }
  }
}

/** Un estilo se comparte: nunca lleva nombres, mensajes ni fechas. */
function styleOnly(c: BouquetConfig): Partial<BouquetConfig> {
  const d = diffConfig(c);
  for (const k of PERSONAL_KEYS) delete d[k];
  return d;
}

function parsePresets(data: unknown): Preset[] {
  const list = (data as PresetFile | null)?.presets;
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => typeof p?.label === 'string' && typeof p?.config === 'object')
    .slice(0, MAX)
    .map((p, i) => ({
      id: `own-${i}-${Math.abs(hash(p.label)).toString(36)}`,
      label: p.label.trim().slice(0, 40) || 'Mi ramo',
      note: 'Guardado por ti',
      config: styleOnly(validateConfig(p.config).config),
    }));
}

const hash = (s: string): number => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** localStorage puede lanzar un error con sólo mencionarlo. */
export function safeStorage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    s.setItem('eternal-roses:test', '1');
    s.removeItem('eternal-roses:test');
    return s;
  } catch {
    return null;
  }
}
