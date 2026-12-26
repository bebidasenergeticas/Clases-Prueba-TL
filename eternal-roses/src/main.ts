import './ui/gift.css';
import './ui/studio.css';
import { decodeShare } from './config/codec';
import { GiftMode, giftTitle } from './ui/GiftMode';
import { Studio } from './ui/Studio';

/** El estudio. Si la dirección trae un regalo, muestra sólo el regalo. */
function start(): void {
  addEventListener('hashchange', () => location.reload());
  const shared = decodeShare(location.hash);
  if (shared) {
    document.title = giftTitle(shared.config);
    new GiftMode(document.body, shared.config);
    return;
  }
  const studio = new Studio(document.body);
  if (location.hash.startsWith('#g=')) studio.toast('Al enlace le falta una parte. Ábrelo completo, sin cortar el final.', 8000);
}

start();
