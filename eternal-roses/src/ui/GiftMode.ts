import type { BouquetConfig } from '../config/bouquetConfig';
import { Experience } from './Experience';
import { h, icon, reducedMotion } from './dom';
import { roseGlyph } from './flowerGlyph';

export interface GiftOptions {
  /** Música propia incrustada en el regalo. */
  music?: { name: string; dataUri: string } | null;
  /** Sólo en la vista previa del estudio: permite volver a editar. */
  onExit?: () => void;
}

/**
 * Lo que ve quien recibe el regalo: un mensaje, un toque, y la función.
 * No hay nada que configurar ni rastro del editor.
 */
export class GiftMode {
  readonly el: HTMLElement;
  private readonly stage: Experience;
  private readonly cover: HTMLButtonElement;
  private readonly bar: HTMLElement;
  private readonly sound: HTMLButtonElement;
  private hideTimer = 0;
  private opened = false;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.opt.onExit && !document.fullscreenElement) this.opt.onExit();
  };

  constructor(host: HTMLElement, private readonly config: BouquetConfig, private readonly opt: GiftOptions = {}) {
    this.el = h('main', { class: 'gift', style: `--bg:${config.backgroundColor};--glow:${config.backgroundGlow};--ink:${config.textColor};--accent:${config.particleColor}` });
    host.append(this.el);
    this.stage = new Experience(this.el, config);

    this.cover = h(
      'button',
      { class: 'gift-cover', type: 'button', onclick: () => void this.open() },
      h('span', { class: 'gift-bud', html: roseGlyph(config, 13) }),
      h('span', { class: `gift-message font-${config.textFont}` }, config.openingMessage || 'Hay algo aquí para ti.'),
      h('span', { class: 'gift-hint' }, 'Toca para abrir'),
    );
    this.sound = h('button', { type: 'button', class: 'round', 'aria-label': 'Silenciar la música', onclick: () => this.toggleSound() }, icon('sound'));
    this.sound.hidden = !config.showMusic;
    this.bar = h(
      'div',
      { class: 'gift-bar' },
      h('button', { type: 'button', class: 'round', 'aria-label': 'Ver de nuevo', onclick: () => void this.replay() }, icon('restart')),
      this.sound,
      document.fullscreenEnabled &&
        h('button', { type: 'button', class: 'round', 'aria-label': 'Pantalla completa', onclick: () => void this.fullscreen() }, icon('full')),
    );
    this.el.append(this.bar, this.cover);
    if (opt.onExit) this.el.append(h('button', { type: 'button', class: 'gift-exit', onclick: () => opt.onExit!() }, 'Volver al estudio'));

    this.el.addEventListener('pointermove', () => this.showBar());
    this.el.addEventListener('pointerdown', () => this.showBar());
    this.el.addEventListener('focusin', () => this.showBar());
    addEventListener('keydown', this.onKey);
    this.ready = this.prepare();
  }

  /** Se cumple cuando el ramo está compilado y listo para abrirse. */
  readonly ready: Promise<void>;

  private async prepare(): Promise<void> {
    if (this.opt.music) await this.stage.music.load(this.opt.music.name, this.opt.music.dataUri).catch(() => undefined);
    // Deja que la portada se pinte antes de compilar sombreadores.
    await new Promise((r) => setTimeout(r, 80));
    this.stage.warmup();
    this.stage.engine?.start();
    this.stage.engine?.pause();
    if (!this.opened) this.cover.classList.add('is-ready');
  }

  async open(): Promise<void> {
    if (this.opened) return;
    this.opened = true;
    this.cover.classList.add('is-open');
    this.cover.disabled = true;
    // Este toque es el gesto que el navegador exige para permitir sonido.
    if (this.config.showMusic) this.stage.music.muted = false;
    await this.ready;
    setTimeout(() => this.cover.remove(), 1700);
    if (reducedMotion()) {
      this.stage.engine?.setConfig({ rotationMode: 'still', showFloatingPetals: false });
      this.stage.settle();
      await this.stage.play();
      return;
    }
    await this.stage.play(0);
  }

  private async replay(): Promise<void> {
    this.stage.engine?.rig.resetUser();
    await this.stage.play(0);
  }

  private toggleSound(): void {
    const m = !this.stage.music.muted;
    this.stage.music.setMuted(m);
    this.sound.replaceChildren(icon(m ? 'mute' : 'sound'));
    this.sound.setAttribute('aria-label', m ? 'Activar la música' : 'Silenciar la música');
  }

  private async fullscreen(): Promise<void> {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await this.el.requestFullscreen().catch(() => undefined);
  }

  private showBar(): void {
    if (!this.opened) return;
    this.el.classList.add('show-bar');
    clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => this.el.classList.remove('show-bar'), 2800);
  }

  dispose(): void {
    clearTimeout(this.hideTimer);
    removeEventListener('keydown', this.onKey);
    this.stage.dispose();
    this.el.remove();
  }
}

export const giftTitle = (c: BouquetConfig): string => (c.recipient ? `Para ${c.recipient}` : 'Un regalo para ti');
