import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import type { BouquetConfig } from './bouquetConfig';
import { diffConfig, validateConfig, type ValidationResult } from './schema';

/** Versión del formato del enlace. Subirla sólo si deja de ser compatible. */
const PREFIX = 'g=1.';
/** Un ramo completo ocupa <4 KB: más que esto no es un regalo nuestro. */
const MAX_ENCODED = 12_000;
const MAX_DECODED = 64_000;

const toBase64Url = (b: Uint8Array): string =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromBase64Url = (s: string): Uint8Array =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/**
 * Convierte la configuración en un fragmento de URL corto: sólo lo que difiere
 * de lo predeterminado, comprimido. El fragmento (`#…`) nunca viaja al
 * servidor, pero NO está cifrado: quien tenga el enlace puede leerlo.
 */
export function encodeShare(config: BouquetConfig): string {
  const c = { ...config };
  // Un archivo de música local no cabe en un enlace.
  if (c.musicSource === 'file') c.musicSource = 'musicbox';
  return PREFIX + toBase64Url(deflateSync(strToU8(JSON.stringify(diffConfig(c))), { level: 9 }));
}

/** Lee un fragmento compartido; `null` si no es válido. */
export function decodeShare(hash: string): ValidationResult | null {
  const h = hash.replace(/^#/, '');
  if (!h.startsWith(PREFIX) || h.length > MAX_ENCODED) return null;
  try {
    const out = new Uint8Array(MAX_DECODED);
    const raw = inflateSync(fromBase64Url(h.slice(PREFIX.length)), { out });
    return validateConfig(JSON.parse(strFromU8(raw)));
  } catch {
    return null;
  }
}
