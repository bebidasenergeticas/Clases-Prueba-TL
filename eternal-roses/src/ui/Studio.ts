import { SCENES, type SceneId } from '../animation/Timeline';
import { bouquetConfig, type BouquetConfig } from '../config/bouquetConfig';
import { configKeys, schema, validateConfig, type ConfigKey, type Group } from '../config/schema';
import { applyPreset, PRESETS, type Preset } from '../presets/presets';
import { PresetStore } from '../presets/PresetStore';
import type { KeyValue } from '../utils/storage';
import { buildGroup, colorInput, textButton, type ControlHost } from './controls';
import { h, icon } from './dom';
import { Experience } from './Experience';
import { ExportDialog } from './ExportDialog';
import { bouquetGlyph, roseGlyph } from './flowerGlyph';
import { GiftMode } from './GiftMode';

const TABS: Record<Group, string> = { flores: 'Flores', envoltorio: 'Envoltorio', escena: 'Escena', dedicatoria: 'Dedicatoria', efectos: 'Efectos' };
const DRAFT = 'eternal-roses:draft';
const HEAVY = new Set(['flowers', 'layout', 'wrapper', 'ribbon', 'quality']);

/** El estudio: edición con vista previa en vivo sobre el mismo motor del regalo. */
export class Studio implements ControlHost {
  config: BouquetConfig;
  readonly store: PresetStore;
  readonly stage: Experience;
  readonly el: HTMLElement;

  private readonly groups: Record<Group, { el: HTMLElement; sync(): void }>;
  private readonly tabs = {} as Record<Group, HTMLButtonElement>;
  private tab: Group = 'flores';
  private readonly shelf = h('div', { class: 'shelf-row', role: 'group', 'aria-label': 'Estilos' });
  private readonly toastBox = h('div', { class: 'toast', role: 'status' });
  private readonly exporter: ExportDialog;
  private activePreset = '';

  // Historial
  private past: BouquetConfig[] = [];
  private future: BouquetConfig[] = [];
  private pending: BouquetConfig | null = null;
  private commitTimer = 0;
  private heavyTimer = 0;
  private waiting = false;
  private toastTimer = 0;
  private readonly undoBtn: HTMLButtonElement;
  private readonly redoBtn: HTMLButtonElement;

  // Reproducción
  private readonly playBtn: HTMLButtonElement;
  private readonly scrub: HTMLInputElement;
  private readonly clock = h('output', { class: 'clock' });
  private readonly sceneName = h('span', { class: 'scene-name' });
  private readonly buds: HTMLElement[] = [];

  // Flor seleccionada
  private selected = -1;
  private readonly picker: HTMLElement;
  private readonly pickerColor: ReturnType<typeof colorInput>;
  private readonly pickerName = h('strong');
  private readonly dots = h('div', { class: 'dots' });

  constructor(host: HTMLElement, readonly storage: KeyValue | null) {
    this.store = new PresetStore(storage);
    this.config = this.loadDraft();
    const stageBox = h('section', { class: 'stage', 'aria-label': 'Vista previa' });

    this.undoBtn = this.iconButton('undo', 'Deshacer', () => this.undo());
    this.redoBtn = this.iconButton('redo', 'Rehacer', () => this.redo());
    const header = h(
      'header',
      { class: 'top' },
      h('h1', {}, h('span', { class: 'mark', html: roseGlyph(bouquetConfig, 11) }), 'Eternal Roses'),
      h('div', { class: 'top-actions' }, this.undoBtn, this.redoBtn,
        h('button', { type: 'button', class: 'btn', onclick: () => this.previewGift() }, 'Ver como regalo'),
        h('button', { type: 'button', class: 'btn btn-gold', onclick: () => this.exporter.open() }, 'Exportar')),
    );

    this.playBtn = this.iconButton('pause', 'Pausar', () => this.togglePlay());
    this.scrub = h('input', { type: 'range', class: 'scrub', min: '0', max: '1000', step: '1', 'aria-label': 'Momento de la secuencia' });
    const rail = h('div', { class: 'rail' }, this.scrub);
    for (const s of SCENES) {
      const bud = h('button', { type: 'button', class: 'bud', title: s.label, 'aria-label': `Ir a ${s.label}`, style: `left:${s.start * 100}%`, onclick: () => this.goTo(s.start), html: roseGlyph(bouquetConfig, 7) });
      this.buds.push(bud);
      rail.append(bud);
    }
    const timeline = h('div', { class: 'timeline' }, this.playBtn, this.iconButton('restart', 'Reiniciar la secuencia', () => this.restart()), rail, h('span', { class: 'now' }, this.sceneName, this.clock));

    this.pickerColor = colorInput('Color', (v) => this.paintFlower(this.selected, v));
    this.picker = h(
      'div',
      { class: 'picker', hidden: true },
      h('div', { class: 'picker-head' }, this.pickerName, this.iconButton('close', 'Cerrar', () => this.select(-1))),
      this.pickerColor.el,
      textButton('Usar el color del ramo', () => this.paintFlower(this.selected, null)),
    );

    const tablist = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Ajustes' });
    const body = h('div', { class: 'panel-body' });
    const extras = this.extras();
    this.groups = Object.fromEntries((Object.keys(TABS) as Group[]).map((g) => [g, buildGroup(g, this, extras)])) as Studio['groups'];
    for (const g of Object.keys(TABS) as Group[]) {
      const b = h('button', { type: 'button', role: 'tab', id: `tab-${g}`, 'aria-controls': `panel-${g}`, onclick: () => this.showTab(g, true) }, TABS[g]);
      this.tabs[g] = b;
      tablist.append(b);
      Object.assign(this.groups[g].el, { id: `panel-${g}` });
      this.groups[g].el.setAttribute('role', 'tabpanel');
      this.groups[g].el.setAttribute('aria-labelledby', `tab-${g}`);
      body.append(this.groups[g].el);
    }
    tablist.addEventListener('keydown', (e) => {
      const keys = Object.keys(TABS) as Group[];
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const next = keys[(keys.indexOf(this.tab) + d + keys.length) % keys.length]!;
      this.showTab(next);
      this.tabs[next].focus();
    });

    this.el = h('div', { class: 'studio' }, header, stageBox, timeline, h('div', { class: 'shelf' }, this.shelf), h('aside', { class: 'panel', 'aria-label': 'Personalización' }, tablist, body), this.toastBox);
    host.append(this.el);

    this.stage = new Experience(stageBox, this.config, { insetTop: 52, onPick: (i) => this.select(i) });
    stageBox.append(this.modes(), this.picker);
    this.exporter = new ExportDialog(this);
    this.el.append(this.exporter.el);

    this.wirePlayback();
    this.wireKeys();
    this.showTab('flores');
    this.renderShelf();
    this.sync();
    this.stage.settle();
    void this.stage.engine?.start();
    this.el.classList.toggle('no-3d', !this.stage.engine);
    if (!this.stage.engine) this.toast('Este equipo no permite ver el ramo en 3D. Puedes editar y crear el regalo; se verá completo en otro dispositivo.', 9000);
  }

  // ───────────────────────── cambios ─────────────────────────

  /** Único punto de entrada de los cambios que vienen de la interfaz. */
  change(patch: Partial<BouquetConfig>): void {
    this.pending ??= this.config;
    this.config = validateConfig(patch, this.config).config;
    this.activePreset = '';
    this.apply(Object.keys(patch) as ConfigKey[]);
    // Se guarda en el acto: cerrar la pestaña no pierde el último cambio.
    this.save();
    clearTimeout(this.commitTimer);
    this.commitTimer = window.setTimeout(() => this.commit(), 450);
  }

  /** Sustituye todo (preset, archivo, deshacer) con un fundido breve. */
  replace(next: BouquetConfig, record = true): void {
    this.commit();
    if (record) {
      this.past.push(this.config);
      this.future = [];
    }
    this.config = next;
    this.sync();
    this.save();
    this.stage.el.classList.add('is-changing');
    this.present(190);
  }

  private apply(keys: ConfigKey[]): void {
    this.sync();
    // Rehacer geometría cuesta: se espera a que el control se asiente un instante.
    const heavy = keys.some((k) => HEAVY.has(schema[k].affects));
    this.present(heavy || this.waiting ? 90 : 0);
  }

  /** Lleva la configuración al escenario, ahora o tras una pausa breve, y lo vuelve a mostrar. */
  private present(delay: number): void {
    clearTimeout(this.heavyTimer);
    const show = (): void => {
      this.waiting = false;
      this.stage.setConfig(this.config);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!this.waiting) this.stage.el.classList.remove('is-changing');
      }));
    };
    this.waiting = delay > 0;
    if (delay) this.heavyTimer = window.setTimeout(show, delay);
    else show();
  }

  private commit(): void {
    clearTimeout(this.commitTimer);
    if (!this.pending) return;
    this.past.push(this.pending);
    if (this.past.length > 80) this.past.shift();
    this.future = [];
    this.pending = null;
    this.syncHistory();
  }

  undo(): void {
    this.commit();
    const prev = this.past.pop();
    if (!prev) return;
    this.future.push(this.config);
    this.replace(prev, false);
  }

  redo(): void {
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.config);
    this.replace(next, false);
  }

  private save(): void {
    try {
      this.storage?.setItem(DRAFT, JSON.stringify(this.config));
    } catch {
      /* Sin espacio o bloqueado: el proyecto se puede guardar como JSON. */
    }
  }

  private loadDraft(): BouquetConfig {
    try {
      const raw = this.storage?.getItem(DRAFT);
      if (raw) return validateConfig(JSON.parse(raw)).config;
    } catch {
      /* Borrador dañado: se empieza de nuevo. */
    }
    return structuredClone(bouquetConfig);
  }

  // ───────────────────────── sincronía de la interfaz ─────────────────────────

  private sync(): void {
    this.groups[this.tab].sync();
    this.syncModes();
    this.syncHistory();
    this.syncPicker();
    this.syncShelf();
  }

  private syncHistory(): void {
    this.undoBtn.disabled = !this.past.length && !this.pending;
    this.redoBtn.disabled = !this.future.length;
  }

  showTab(g: Group, fromUser = false): void {
    // En el teléfono, tocar la pestaña abierta la recoge para ver más ramo.
    if (fromUser && g === this.tab) this.el.classList.toggle('is-folded');
    else this.el.classList.remove('is-folded');
    this.tab = g;
    for (const k of Object.keys(TABS) as Group[]) {
      const on = k === g;
      this.groups[k].el.hidden = !on;
      this.tabs[k].setAttribute('aria-selected', String(on));
      this.tabs[k].tabIndex = on ? 0 : -1;
    }
    this.groups[g].sync();
    // Quien va a escribir necesita ver el texto, aunque la secuencia no haya llegado.
    if (g === 'dedicatoria' && fromUser && this.stage.engine && this.stage.engine.progress < 1) this.stage.settle();
  }

  private modeInputs: Record<string, HTMLInputElement> = {};
  private modes(): HTMLElement {
    const f = schema.renderMode;
    const box = h('fieldset', { class: 'modes' }, h('legend', { class: 'sr-only' }, 'Estilo visual'));
    if (f.kind === 'choice') {
      for (const [id, label] of Object.entries(f.options)) {
        const input = h('input', { type: 'radio', name: 'render-mode', value: id, onchange: () => this.change({ renderMode: id }) });
        this.modeInputs[id] = input;
        box.append(h('label', {}, input, h('span', {}, label)));
      }
    }
    return box;
  }
  private syncModes(): void {
    const i = this.modeInputs[this.config.renderMode];
    if (i) i.checked = true;
  }

  /** Bloques a medida dentro de las secciones generadas por el esquema. */
  private extras(): Parameters<typeof buildGroup>[2] {
    const file = h('input', { type: 'file', accept: 'audio/*', class: 'sr-only', id: 'music-file', onchange: () => void this.loadMusic(file) });
    const name = h('p', { class: 'hint' });
    const fileRow = h('div', { class: 'field' }, h('label', { class: 'btn', htmlFor: 'music-file' }, 'Elegir archivo de audio'), file, name,
      h('p', { class: 'hint' }, 'Usa música tuya o con licencia. El archivo no sale de este equipo: sólo se incluye en el regalo HTML y en el video.'));
    const listen = textButton('Escuchar', () => void this.toggleMusic(), 'sound');
    return {
      'Color': [{ el: h('div', { class: 'field' }, h('p', { class: 'lead' }, 'Color de cada flor'), h('p', { class: 'hint' }, 'Toca una flor del ramo, o elígela aquí.'), this.dots), sync: () => this.syncDots() }],
      'Composición': [{ el: h('div', { class: 'field' }, textButton('Armar otro ramo', () => this.change({ seed: 1 + Math.floor(Math.random() * 9999) }), 'dice')) }],
      'Movimiento y cámara': [{ el: h('div', { class: 'field row' }, textButton('Fijar esta vista', () => this.keepView()), textButton('Vista original', () => this.resetView())) }],
      'Música': [{
        el: h('div', {}, fileRow, listen),
        sync: (c) => {
          listen.hidden = !c.showMusic;
          listen.lastElementChild!.textContent = this.stage.music.playing ? 'Detener' : 'Escuchar';
          fileRow.hidden = !(c.showMusic && c.musicSource === 'file');
          name.textContent = this.stage.music.file ? this.stage.music.file.name : 'Todavía no hay archivo: sonará la caja de música.';
        },
      }],
    };
  }

  private async loadMusic(input: HTMLInputElement): Promise<void> {
    const f = input.files?.[0];
    if (!f) return;
    if (f.size > 12e6) return this.toast('Ese archivo pesa más de 12 MB. Recórtalo o usa un MP3.');
    const uri = await new Promise<string>((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => no(r.error);
      r.readAsDataURL(f);
    });
    try {
      await this.stage.music.load(f.name, uri);
      await this.stage.startMusic();
    } catch {
      this.toast('No pude leer ese audio. Prueba con MP3, M4A o WAV.');
    }
    this.sync();
  }

  private async toggleMusic(): Promise<void> {
    if (this.stage.music.playing) this.stage.music.stop();
    else await this.stage.startMusic();
    this.sync();
  }

  private keepView(): void {
    const rig = this.stage.engine?.rig;
    if (!rig) return;
    const v = rig.userView;
    const wrap = (a: number): number => ((((a + 180) % 360) + 360) % 360) - 180;
    const c = this.config;
    rig.resetUser();
    this.change({ cameraAngle: wrap(c.cameraAngle + v.angle), cameraElevation: c.cameraElevation + v.elevation, zoom: c.zoom * v.zoom });
    this.toast('Listo: el regalo se verá desde aquí.');
  }

  private resetView(): void {
    this.stage.engine?.rig.resetUser();
    const { cameraAngle, cameraElevation, zoom } = bouquetConfig;
    this.change({ cameraAngle, cameraElevation, zoom });
  }

  // ───────────────────────── flores individuales ─────────────────────────

  select(i: number): void {
    this.selected = i;
    this.syncPicker();
    if (this.tab === 'flores') this.syncDots();
  }

  private paintFlower(i: number, hex: string | null): void {
    if (i < 0) return;
    const next = { ...this.config.flowerColors };
    if (hex) next[String(i)] = hex;
    else delete next[String(i)];
    this.change({ flowerColors: next });
  }

  private syncPicker(): void {
    if (this.selected >= this.config.flowerCount) this.selected = -1;
    this.picker.hidden = this.selected < 0;
    if (this.selected < 0) return;
    this.pickerName.textContent = `${this.config.flowerType === 'tulip' ? 'Tulipán' : 'Rosa'} ${this.selected + 1}`;
    this.pickerColor.set(this.config.flowerColors[String(this.selected)] ?? this.config.primaryColor);
  }

  private syncDots(): void {
    const c = this.config;
    while (this.dots.childElementCount > c.flowerCount) this.dots.lastElementChild!.remove();
    while (this.dots.childElementCount < c.flowerCount) {
      const i = this.dots.childElementCount;
      this.dots.append(h('button', { type: 'button', class: 'dot', 'aria-label': `Flor ${i + 1}`, onclick: () => this.select(i) }));
    }
    [...this.dots.children].forEach((d, i) => {
      const own = c.flowerColors[String(i)];
      (d as HTMLElement).style.setProperty('--c', own ?? c.primaryColor);
      d.classList.toggle('is-own', !!own);
      d.setAttribute('aria-pressed', String(i === this.selected));
    });
  }

  // ───────────────────────── presets ─────────────────────────

  private renderShelf(): void {
    const item = (p: Preset, own: boolean): HTMLElement => {
      const look = applyPreset(bouquetConfig, p.config);
      const b = h('button', { type: 'button', class: 'preset', title: p.note, 'data-id': p.id, onclick: () => this.usePreset(p) }, h('span', { class: 'glyph', html: bouquetGlyph(look) }), h('span', { class: 'preset-name' }, p.label));
      if (!own) return b;
      return h('div', { class: 'preset-own' }, b, h('button', { type: 'button', class: 'preset-del', 'aria-label': `Borrar ${p.label}`, onclick: () => { this.store.remove(p.id); this.renderShelf(); this.toast(`“${p.label}” se borró de este navegador.`); } }, icon('close')));
    };
    this.shelf.replaceChildren(
      ...PRESETS.map((p) => item(p, false)),
      ...this.store.list().map((p) => item(p, true)),
      h('button', { type: 'button', class: 'preset preset-new', onclick: () => this.exporter.open('proyecto') }, h('span', { class: 'glyph' }, '+'), h('span', { class: 'preset-name' }, 'Guardar el mío')),
    );
    this.syncShelf();
  }

  usePreset(p: Preset): void {
    this.replace(applyPreset(this.config, p.config));
    this.activePreset = p.id;
    this.select(-1);
    this.syncShelf();
  }

  savePreset(label: string): void {
    const p = this.store.save(label, this.config);
    this.activePreset = p.id;
    this.renderShelf();
    this.toast(this.store.persistent ? `“${p.label}” quedó guardado en este navegador.` : `“${p.label}” durará hasta que cierres la página. Expórtalo para conservarlo.`);
  }

  importPresets(data: unknown): number {
    const n = this.store.import(data);
    this.renderShelf();
    return n;
  }

  private syncShelf(): void {
    for (const b of this.shelf.querySelectorAll<HTMLElement>('.preset')) b.setAttribute('aria-pressed', String(b.dataset.id === this.activePreset));
  }

  // ───────────────────────── reproducción ─────────────────────────

  private wirePlayback(): void {
    const e = this.stage.engine;
    this.scrub.addEventListener('input', () => {
      if (!e) return;
      e.pause();
      this.stage.music.stop();
      e.seek((Number(this.scrub.value) / 1000) * e.duration);
      this.syncPlayback(true);
    });
    if (!e) return;
    let last = 0;
    e.on('frame', () => {
      const now = performance.now();
      if (now - last < 90) return;
      last = now;
      this.syncPlayback();
    });
  }
  private shown = '';

  private syncPlayback(force = false): void {
    const e = this.stage.engine;
    if (!e) return;
    const p = e.progress;
    const scene = [...SCENES].reverse().find((s) => p >= s.start)!;
    const sec = Math.min(e.time, e.duration);
    const key = `${e.playing}|${Math.round(p * 1000)}`;
    if (key === this.shown && !force) return;
    this.shown = key;
    if (document.activeElement !== this.scrub || e.playing) this.scrub.value = String(Math.round(p * 1000));
    this.scrub.style.setProperty('--p', `${p * 100}%`);
    this.scrub.setAttribute('aria-valuetext', `${scene.label}, segundo ${Math.round(sec)}`);
    this.clock.textContent = p >= 1 ? '' : `${Math.floor(sec)} s`;
    this.sceneName.textContent = p >= 1 ? 'Exhibición' : scene.label;
    this.buds.forEach((b, i) => b.classList.toggle('is-open', p >= SCENES[i]!.start));
    this.playBtn.replaceChildren(icon(e.playing ? 'pause' : 'play'));
    this.playBtn.setAttribute('aria-label', e.playing ? 'Pausar' : 'Reproducir');
  }

  private togglePlay(): void {
    const e = this.stage.engine;
    if (!e) return;
    if (e.playing) e.pause();
    else e.play();
    this.syncPlayback(true);
  }

  restart(): void {
    this.stage.engine?.rig.resetUser();
    void this.stage.play(0);
  }

  goTo(start: number): void {
    const e = this.stage.engine;
    if (!e) return;
    e.seek(start * e.duration + 0.001);
    e.play();
  }

  /** Para uso programático: salta a una escena por su nombre. */
  goToScene(id: SceneId): void {
    this.goTo(SCENES.find((s) => s.id === id)!.start);
  }

  private wireKeys(): void {
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('input:not([type=range]):not([type=radio]):not([type=checkbox]), textarea, dialog')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        this.redo();
      } else if (e.code === 'Space' && !t.closest('button, input, label')) {
        e.preventDefault();
        this.togglePlay();
      }
    });
  }

  // ───────────────────────── modos y avisos ─────────────────────────

  previewGift(): void {
    this.commit();
    const music = this.stage.music.file;
    const playing = this.stage.engine?.playing ?? false;
    this.stage.sleep();
    this.el.inert = true;
    const gift = new GiftMode(document.body, this.config, {
      music: this.config.musicSource === 'file' ? music : null,
      onExit: () => {
        gift.dispose();
        this.el.inert = false;
        this.stage.engine?.start();
        if (!playing) this.stage.engine?.pause();
      },
    });
  }

  toast(text: string, ms = 4200): void {
    this.toastBox.textContent = text;
    this.toastBox.classList.add('is-on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastBox.classList.remove('is-on'), ms);
  }

  private iconButton(name: string, label: string, onClick: () => void): HTMLButtonElement {
    return h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onclick: onClick }, icon(name));
  }
}

/** Claves que la interfaz debe exponer; lo comprueban las pruebas. */
export const editableKeys = configKeys;
