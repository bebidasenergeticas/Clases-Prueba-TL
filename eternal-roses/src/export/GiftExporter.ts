import type { BouquetConfig } from '../config/bouquetConfig';
import { diffConfig } from '../config/schema';
import { giftTitle } from '../ui/GiftMode';

export interface EmbeddedMusic {
  name: string;
  dataUri: string;
}

/** JSON seguro dentro de un <script>: nada en el texto puede cerrar la etiqueta. */
export const safeJson = (v: unknown): string =>
  JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const GIFT_SLOT = '<script id="gift-data" type="application/json">null</script>';
export const TITLE_SLOT = '<title>Un regalo para ti</title>';

/**
 * Crea el HTML autónomo del regalo: un solo archivo con el motor, las
 * fuentes, los sombreadores y la configuración. Sin internet y sin editor.
 */
export function buildGiftHtml(template: string, config: BouquetConfig, music: EmbeddedMusic | null = null): string {
  if (!template.includes(GIFT_SLOT) || !template.includes(TITLE_SLOT)) throw new Error('La plantilla del regalo está incompleta.');
  const withMusic = music && config.showMusic && config.musicSource === 'file' ? music : null;
  const data = { config: diffConfig(config), music: withMusic };
  // Reemplazos con función: el texto de la persona puede contener "$&".
  return template
    .replace(TITLE_SLOT, () => `<title>${escapeHtml(giftTitle(config))}</title>`)
    .replace(GIFT_SLOT, () => `<script id="gift-data" type="application/json">${safeJson(data)}</script>`);
}

/** La plantilla se carga sólo cuando hace falta. */
export async function loadGiftTemplate(): Promise<string> {
  const { default: packed } = await import('virtual:gift-template');
  if (!packed) throw new Error('Esta versión no incluye la plantilla del regalo. Ejecuta "npm run build".');
  const { gunzipSync, strFromU8 } = await import('fflate');
  return strFromU8(gunzipSync(Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))));
}
