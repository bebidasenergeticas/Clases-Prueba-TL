import { MusicPlayer } from '../audio/MusicPlayer';
import type { BouquetConfig } from '../config/bouquetConfig';
import { FlowerEngine } from '../engine/FlowerEngine';
import type { QualityTier } from '../engine/QualityManager';
import { hasWords, layoutWords, loadFonts, paintWords, plainWords, wordsDuration, type WordsLayout } from './Dedication';
import { h, reducedMotion } from './dom';
import { flatBouquet } from './flowerGlyph';

export interface ExperienceOptions {
  /** Píxeles que la interfaz ocupa arriba: el ramo los evita. */
  insetTop?: number;
  onPick?: (flower: number) => void;
  quality?: QualityTier;
}

const webgl2 = (): boolean => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

/**
 * El regalo en pantalla: motor, dedicatoria, música y gestos. Lo usan por
 * igual el estudio y el modo regalo, así que lo que se edita es lo que se ve.
 */
export class Experience {
  readonly el: HTMLElement;
  readonly music = new MusicPlayer();
  /** null cuando el equipo no tiene WebGL 2. */
  readonly engine: FlowerEngine | null = null;
  config: BouquetConfig;
  private readonly words = h('canvas', { class: 'words', 'aria-hidden': 'true' });
  private readonly reader = h('div', { class: 'sr-only', role: 'status' });
  private layout: WordsLayout | null = null;
  private painted = '';
  private readonly observer: ResizeObserver;
  private readonly cleanup: (() => void)[] = [];

  constructor(host: HTMLElement, config: BouquetConfig, private readonly opt: ExperienceOptions = {}) {
    this.config = config;
    const canvas = h('canvas', { class: 'scene', tabIndex: 0, role: 'img', 'aria-label': 'Ramo en 3D. Arrastra o usa las flechas para girarlo.' });
    this.el = h('div', { class: 'experience' }, canvas, this.words, this.reader);
    host.append(this.el);

    if (webgl2()) {
      try {
        this.engine = new FlowerEngine({ canvas, config, quality: opt.quality });
      } catch (e) {
        console.warn('No se pudo iniciar WebGL; se muestra la versión ilustrada.', e);
      }
    }
    if (!this.engine) this.showFlat();
    else {
      this.cleanup.push(this.engine.on('frame', () => this.frame()));
      this.gestures(canvas);
    }
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.el);
    this.resize();
    void loadFonts().then(() => this.relayout());
    const hidden = (): void => this.music.suspend(document.hidden);
    document.addEventListener('visibilitychange', hidden);
    this.cleanup.push(() => document.removeEventListener('visibilitychange', hidden));
  }

  setConfig(next: BouquetConfig): void {
    const before = this.config;
    this.config = next;
    this.engine?.setConfig(next);
    if (!this.engine) this.showFlat();
    this.relayout();
    if (next.musicVolume !== before.musicVolume) this.music.setVolume(next.musicVolume);
  }

  /** Compila todos los sombreadores antes de que empiece la función. */
  warmup(): void {
    const e = this.engine;
    if (!e) return;
    e.pause();
    e.seek(e.duration);
    e.render();
    e.seek(0);
    e.render();
  }

  async play(from?: number): Promise<void> {
    const e = this.engine;
    if (e) {
      if (from !== undefined) e.seek(from);
      e.play();
    }
    if (this.config.showMusic) await this.startMusic();
  }

  async startMusic(): Promise<void> {
    try {
      await this.music.play(this.config.musicSource, this.config.musicVolume, this.engine?.time ?? 0);
    } catch (e) {
      console.warn('La música no pudo empezar.', e);
    }
  }

  pause(): void {
    this.engine?.pause();
    this.music.stop();
  }

  /** Libera la GPU mientras otra vista ocupa la pantalla. */
  sleep(): void {
    this.engine?.stop();
    this.music.stop();
  }

  /** Muestra el final directamente, sin animación. */
  settle(): void {
    if (!this.engine) return;
    this.engine.seek(this.engine.duration + 30);
    this.painted = '';
  }

  /** Segundos de secuencia que tarda la dedicatoria en completarse. */
  get wordsSeconds(): number {
    return this.layout && hasWords(this.config) ? wordsDuration(this.config, this.layout) : 0;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: hh } = this.el;
    if (!w || !hh) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.words.width = Math.round(w * dpr);
    this.words.height = Math.round(hh * dpr);
    this.engine?.resize(w, hh);
    this.relayout();
  }

  private relayout(): void {
    if (!this.words.width) return;
    this.layout = layoutWords(this.config, this.words.width, this.words.height);
    const y1 = Math.min(this.layout.region.y1, 1 - (this.opt.insetTop ?? 0) / Math.max(1, this.el.clientHeight));
    const { x0, x1, y0 } = this.layout.region;
    this.engine?.setRegion({ x0, x1, y0, y1 });
    const art = this.el.querySelector<HTMLElement>('.flat-art');
    if (art) art.style.inset = `${(1 - y1) * 100}% ${(1 - x1) * 100}% ${y0 * 100}% ${x0 * 100}%`;
    this.painted = '';
    if (!this.engine) this.paint(Infinity);
    else this.engine.setConfig({});
  }

  private frame(): void {
    const e = this.engine!;
    e.pulse = this.config.musicSync && this.config.showMusic ? this.music.energy() : 0;
    this.paint(e.wordsTime);
  }

  private paint(time: number): void {
    if (!this.layout) return;
    const c = this.config;
    // El contador obliga a recomponer una vez por segundo.
    const tick = c.showCounter && c.counterDate ? Math.floor(Date.now() / 1000) : 0;
    const done = time > this.wordsSeconds + 0.5;
    const key = time <= 0 ? 'off' : done ? `done${tick}` : `${time}`;
    if (key === this.painted) return;
    if (tick && done) this.layout = layoutWords(c, this.words.width, this.words.height);
    const ctx = this.words.getContext('2d')!;
    ctx.clearRect(0, 0, this.words.width, this.words.height);
    paintWords(ctx, c, this.layout, { time: done ? Infinity : time });
    if (done !== this.painted.startsWith('done')) this.reader.textContent = done ? plainWords(c).join('. ') : '';
    this.painted = key;
  }

  private showFlat(): void {
    this.el.classList.add('is-flat');
    this.el.style.background = `radial-gradient(circle at 50% 42%, ${this.config.backgroundGlow}, ${this.config.backgroundColor} 70%)`;
    let art = this.el.querySelector<HTMLElement>('.flat-art');
    if (!art) {
      art = h('div', { class: 'flat-art' });
      this.el.prepend(art);
    }
    art.innerHTML = flatBouquet(this.config);
    this.reader.textContent = plainWords(this.config).join('. ');
  }

  private gestures(canvas: HTMLCanvasElement): void {
    const rig = this.engine!.rig;
    const points = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let gap = 0;
    const spread = (): number => {
      const [a, b] = [...points.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const redraw = (): void => this.engine!.setConfig({});
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      gap = spread();
      rig.dragging = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = points.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved += Math.abs(dx) + Math.abs(dy);
      if (points.size === 1) rig.drag(dx * 0.0062, dy * 0.0045);
      else if (gap > 0) {
        const now = spread();
        rig.zoomBy(now / gap);
        gap = now;
      }
      redraw();
    });
    const up = (e: PointerEvent): void => {
      if (!points.delete(e.pointerId)) return;
      gap = spread();
      rig.dragging = points.size > 0;
      if (e.type === 'pointerup' && moved < 6 && this.opt.onPick) {
        const r = canvas.getBoundingClientRect();
        this.opt.onPick(this.engine!.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
      }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('dblclick', () => { rig.resetUser(); redraw(); });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      rig.zoomBy(Math.exp(-e.deltaY * 0.0012));
      redraw();
    }, { passive: false });
    canvas.addEventListener('keydown', (e) => {
      const step = 0.09;
      const act: Record<string, () => void> = {
        ArrowLeft: () => rig.drag(-step, 0),
        ArrowRight: () => rig.drag(step, 0),
        ArrowUp: () => rig.drag(0, step * 0.6),
        ArrowDown: () => rig.drag(0, -step * 0.6),
        '+': () => rig.zoomBy(1.08),
        '-': () => rig.zoomBy(1 / 1.08),
        '0': () => rig.resetUser(),
      };
      const run = act[e.key];
      if (!run) return;
      e.preventDefault();
      run();
      redraw();
    });
  }

  dispose(): void {
    this.observer.disconnect();
    this.cleanup.forEach((fn) => fn());
    this.music.stop();
    this.engine?.dispose();
    this.el.remove();
  }
}

export { reducedMotion };
