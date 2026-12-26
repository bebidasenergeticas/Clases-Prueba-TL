import './ui/gift.css';
import { bouquetConfig } from './config/bouquetConfig';
import { decodeShare } from './config/codec';
import { validateConfig } from './config/schema';
import type { EmbeddedMusic } from './export/GiftExporter';
import { h } from './ui/dom';
import { roseGlyph } from './ui/flowerGlyph';
import { GiftMode, giftTitle } from './ui/GiftMode';

interface GiftData {
  config?: unknown;
  music?: EmbeddedMusic | null;
}

function embedded(): GiftData | null {
  try {
    return JSON.parse(document.getElementById('gift-data')?.textContent ?? 'null') as GiftData | null;
  } catch {
    return null;
  }
}

/** Página del regalo: lee su configuración incrustada o la del enlace. */
function start(): void {
  const data = embedded();
  const config = data?.config ? validateConfig(data.config).config : decodeShare(location.hash)?.config;
  if (!config) {
    document.body.append(
      h('main', { class: 'gift-empty' },
        h('span', { html: roseGlyph(bouquetConfig, 13) }),
        h('h1', {}, 'A este enlace le falta una parte'),
        h('p', {}, 'Pide que te lo envíen otra vez y ábrelo completo, sin cortar el final.')),
    );
    return;
  }
  document.title = giftTitle(config);
  const music = data?.music && typeof data.music.dataUri === 'string' && data.music.dataUri.startsWith('data:audio/') ? data.music : null;
  Object.assign(window, { eternalRoses: new GiftMode(document.body, config, { music }) });
  addEventListener('hashchange', () => location.reload());
}

start();
