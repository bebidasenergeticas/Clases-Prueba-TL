import type { BouquetConfig } from '../config/bouquetConfig';
import { encodeShare } from '../config/codec';

declare const __GIFT_PAGE__: boolean;

export const PRIVACY_NOTE =
  'Quien tenga este enlace podrá leer la dedicatoria completa: va escrita dentro del propio enlace, sin cifrar. Compártelo sólo con la persona indicada.';

/** ¿Un enlace creado aquí le servirá a otra persona? */
export const isLocal = (): boolean => location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

/** Dirección de la página que abrirá el regalo. */
export function defaultBase(): string {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  // La versión publicada tiene una página de regalo ligera, sin editor.
  if (__GIFT_PAGE__ && url.protocol !== 'file:') return new URL('gift.html', url).href;
  return url.href;
}

export function shareUrl(config: BouquetConfig, base = defaultBase()): string {
  const url = new URL(base);
  url.hash = encodeShare(config);
  return url.href;
}

const invite = (c: BouquetConfig): string => (c.recipient ? `${c.recipient}, preparé esto para ti:` : 'Preparé esto para ti:');

export const whatsappUrl = (c: BouquetConfig, link: string): string => `https://wa.me/?text=${encodeURIComponent(`${invite(c)} ${link}`)}`;

export const emailUrl = (c: BouquetConfig, link: string): string =>
  `mailto:?subject=${encodeURIComponent('Un regalo para ti')}&body=${encodeURIComponent(`${invite(c)}\n\n${link}\n`)}`;

export const canShareNatively = (): boolean => typeof navigator.share === 'function';

/** Menú del sistema: Instagram, Facebook, Mensajes… lo que haya instalado. */
export async function shareNative(c: BouquetConfig, content: { link?: string; file?: File }): Promise<boolean> {
  const data: ShareData = { title: 'Un regalo para ti', text: invite(c) };
  if (content.link) data.url = content.link;
  if (content.file) data.files = [content.file];
  if (content.file && !navigator.canShare?.(data)) return false;
  try {
    await navigator.share(data);
    return true;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return true;
    throw e;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Contextos sin portapapeles moderno (file://, navegadores antiguos).
    const t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
