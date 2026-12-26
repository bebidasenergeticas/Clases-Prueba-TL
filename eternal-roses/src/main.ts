import './ui/gift.css';
import './ui/studio.css';
import { decodeShare } from './config/codec';
import { GiftMode, giftTitle } from './ui/GiftMode';
import { Studio } from './ui/Studio';
import { openStorage } from './utils/storage';

/** El estudio. Si la dirección trae un regalo, muestra sólo el regalo. */
async function start(): Promise<void> {
  addEventListener('hashchange', () => location.reload());
  const shared = decodeShare(location.hash);
  if (shared) {
    document.title = giftTitle(shared.config);
    Object.assign(window, { eternalRoses: new GiftMode(document.body, shared.config) });
    return;
  }
  const studio = new Studio(document.body, await openStorage());
  // Para la consola y las pruebas: eternalRoses.change({ flowerCount: 50 })
  Object.assign(window, { eternalRoses: studio });
  if (location.hash.startsWith('#g=')) studio.toast('Al enlace le falta una parte. Ábrelo completo, sin cortar el final.', 8000);
}

void start();
