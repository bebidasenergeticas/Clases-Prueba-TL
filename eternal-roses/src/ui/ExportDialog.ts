import type { BouquetConfig } from '../config/bouquetConfig';
import { diffConfig, validateConfig } from '../config/schema';
import { ASPECTS, download, fileName, frameSize, RESOLUTIONS, type Aspect, type Resolution } from '../export/formats';
import { buildGiftHtml, loadGiftTemplate } from '../export/GiftExporter';
import { renderImage } from '../export/ImageExporter';
import { canShareNatively, copyText, defaultBase, emailUrl, isLocal, PRIVACY_NOTE, shareNative, shareUrl, whatsappUrl } from '../export/share';
import type { VideoFormat } from '../export/VideoExporter';
import { chips, textButton, toggle } from './controls';
import { h, icon } from './dom';
import type { Studio } from './Studio';

const PAGES = { imagen: 'Imagen', video: 'Video', regalo: 'Regalo HTML', enlace: 'Enlace', proyecto: 'Proyecto' } as const;
type Page = keyof typeof PAGES;
const BASE_KEY = 'eternal-roses:base-url';

const labelsOf = (o: Record<string, { label: string }>): Record<string, string> => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.label]));
const same = (o: Record<string, unknown>): Record<string, string> => Object.fromEntries(Object.keys(o).map((k) => [k, k]));
const mb = (n: number): string => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);

/** Exportar y compartir. Mientras trabaja, el estudio queda en pausa. */
export class ExportDialog {
  readonly el: HTMLDialogElement;
  private readonly tabs = {} as Record<Page, HTMLButtonElement>;
  private readonly pages = {} as Record<Page, HTMLElement>;
  private page: Page = 'imagen';
  private readonly refresh: Partial<Record<Page, () => void>> = {};
  private resume = false;
  private abort: AbortController | null = null;

  constructor(private readonly studio: Studio) {
    const nav = h('div', { class: 'ex-nav', role: 'tablist', 'aria-label': 'Qué exportar' });
    const body = h('div', { class: 'ex-body' });
    const make: Record<Page, () => HTMLElement> = {
      imagen: () => this.imagePage(),
      video: () => this.videoPage(),
      regalo: () => this.giftPage(),
      enlace: () => this.linkPage(),
      proyecto: () => this.projectPage(),
    };
    for (const p of Object.keys(PAGES) as Page[]) {
      this.tabs[p] = h('button', { type: 'button', role: 'tab', id: `ex-tab-${p}`, 'aria-controls': `ex-${p}`, onclick: () => this.show(p) }, PAGES[p]);
      nav.append(this.tabs[p]);
      this.pages[p] = make[p]();
      Object.assign(this.pages[p], { id: `ex-${p}` });
      this.pages[p].setAttribute('role', 'tabpanel');
      body.append(this.pages[p]);
    }
    this.el = h('dialog', { class: 'export', 'aria-label': 'Exportar y compartir' }, h('button', { type: 'button', class: 'icon-btn ex-close', 'aria-label': 'Cerrar', onclick: () => this.el.close() }, icon('close')), nav, body);
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.el.close(); });
    // Con un video a medias, Escape primero cancela el video.
    this.el.addEventListener('cancel', (e) => { if (this.abort) { e.preventDefault(); this.abort.abort(); } });
    this.el.addEventListener('close', () => {
      this.abort?.abort();
      if (this.resume) this.studio.stage.engine?.play();
    });
  }

  private get config(): BouquetConfig {
    return this.studio.config;
  }
  private get title(): string {
    return this.config.recipient ? `Para ${this.config.recipient}` : 'Eternal Roses';
  }

  open(page: Page = this.page): void {
    const e = this.studio.stage.engine;
    this.resume = e?.playing ?? false;
    e?.pause();
    this.studio.stage.music.stop();
    if (!this.el.open) this.el.showModal();
    this.show(page);
  }

  private show(page: Page): void {
    this.page = page;
    for (const p of Object.keys(PAGES) as Page[]) {
      this.pages[p].hidden = p !== page;
      this.tabs[p].setAttribute('aria-selected', String(p === page));
    }
    this.refresh[page]?.();
  }

  /** Ejecuta una tarea mostrando su estado y sus errores en la misma página. */
  private async run(status: HTMLElement, button: HTMLButtonElement | null, busy: string, job: () => Promise<string>): Promise<void> {
    if (button) button.disabled = true;
    status.classList.remove('is-error');
    status.textContent = busy;
    try {
      // Deja que el estado se pinte antes de ocupar el hilo.
      await new Promise((r) => setTimeout(r, 40));
      status.textContent = await job();
    } catch (e) {
      const cancelled = (e as Error).name === 'AbortError';
      status.textContent = cancelled ? 'Cancelado. No se guardó nada.' : (e as Error).message;
      status.classList.toggle('is-error', !cancelled);
      if (!cancelled) console.warn(e);
    } finally {
      if (button) button.disabled = false;
    }
  }

  // ───────────────────────── imagen ─────────────────────────

  private imagePage(): HTMLElement {
    let aspect: Aspect = '9:16';
    let res: Resolution = '1080p';
    let transparent = false;
    let words = true;
    const status = h('p', { class: 'status', role: 'status' });
    const photo = h('div', { class: 'ex-photo' });
    let ticket = 0;
    const preview = (): void => {
      const e = this.studio.stage.engine;
      const s = frameSize(aspect, '720p');
      photo.style.aspectRatio = `${s.width} / ${s.height}`;
      photo.classList.toggle('is-clear', transparent);
      if (!e || !this.el.open) return;
      const mine = ++ticket;
      setTimeout(() => {
        if (mine !== ticket || !this.el.open) return;
        void renderImage(e, { width: s.width / 2, height: s.height / 2, transparent, words }).then((b) => {
          if (mine !== ticket) return;
          const img = h('img', { alt: 'Vista previa de la imagen', src: URL.createObjectURL(b) });
          img.onload = () => URL.revokeObjectURL(img.src);
          photo.replaceChildren(img);
        }).catch(() => undefined);
      }, 60);
    };
    const aspects = chips('Formato', labelsOf(ASPECTS), (v) => { aspect = v as Aspect; update(); });
    const sizes = chips('Resolución', same(RESOLUTIONS), (v) => { res = v as Resolution; update(); });
    const clear = toggle('Fondo transparente', (v) => { transparent = v; update(); });
    const text = toggle('Incluir la dedicatoria', (v) => { words = v; update(); });
    const note = h('p', { class: 'hint' });
    const make = async (): Promise<File> => {
      const e = this.studio.stage.engine;
      if (!e) throw new Error('Este equipo no puede dibujar el ramo en 3D. Exporta la imagen desde otro dispositivo.');
      const s = frameSize(aspect, res);
      const blob = await renderImage(e, { ...s, transparent, words });
      return new File([blob], fileName(`${this.title} ${aspect.replace(':', 'x')} ${res}`, 'png'), { type: 'image/png' });
    };
    const save = textButton('Descargar PNG', () => void this.run(status, save, 'Fotografiando el ramo…', async () => {
      const f = await make();
      download(f, f.name);
      const s = frameSize(aspect, res);
      return `Listo: ${s.width} × ${s.height}, ${mb(f.size)}.`;
    }));
    save.classList.add('btn-gold');
    const send = textButton('Compartir', () => void this.run(status, send, 'Preparando la imagen…', async () => ((await shareNative(this.config, { file: await make() })) ? '' : 'Este navegador no puede compartir imágenes. Descárgala y envíala desde tu galería.')));
    send.hidden = !canShareNatively();
    const update = (): void => {
      const s = frameSize(aspect, res);
      const max = this.studio.stage.engine?.maxSize ?? 0;
      const tooBig = Math.max(s.width, s.height) > max;
      save.disabled = send.disabled = tooBig;
      note.textContent = tooBig && max ? `Este equipo llega hasta ${max} píxeles por lado. Elige una resolución menor.` : `${s.width} × ${s.height} píxeles. ${ASPECTS[aspect].hint}.`;
      preview();
    };
    this.refresh.imagen = () => {
      aspects.set(aspect); sizes.set(res); clear.set(transparent); text.set(words);
      status.textContent = '';
      update();
    };
    return h('div', { class: 'ex-page ex-split' }, h('div', { class: 'ex-stand' }, photo), h('div', {}, h('h2', {}, 'Una foto del ramo'), aspects.el, sizes.el, note, text.el, clear.el, h('div', { class: 'row' }, save, send), status));
  }

  // ───────────────────────── video ─────────────────────────

  private videoPage(): HTMLElement {
    let aspect: Aspect = '9:16';
    let res: Resolution = '1080p';
    let format: VideoFormat = 'mp4';
    let fps = 30;
    let hold = 6;
    let music = true;
    let checked = 0;
    const status = h('p', { class: 'status', role: 'status' });
    const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Avance del video' });
    const stop = textButton('Cancelar', () => this.abort?.abort());
    const work = h('div', { class: 'ex-work', hidden: true }, bar, stop);
    const note = h('p', { class: 'hint' });
    const seconds = (): number => {
      const c = this.config;
      return Math.round(((c.animationDuration * 0.9 + Math.max(this.studio.stage.wordsSeconds, c.animationDuration * 0.1)) / c.animationSpeed + hold) * 10) / 10;
    };
    const aspects = chips('Formato', labelsOf(ASPECTS), (v) => { aspect = v as Aspect; update(); });
    const sizes = chips('Resolución', same(RESOLUTIONS), (v) => { res = v as Resolution; update(); });
    const files = chips('Archivo', { mp4: 'MP4', webm: 'WebM' }, (v) => { format = v as VideoFormat; update(); });
    const rates = chips('Cuadros por segundo', { 30: '30', 60: '60' }, (v) => { fps = Number(v); update(); });
    const holds = chips('Al terminar, dejar el ramo girando', { 3: '3 s', 6: '6 s', 10: '10 s', 20: '20 s' }, (v) => { hold = Number(v); update(); });
    const sound = toggle('Incluir la música', (v) => { music = v; });
    const make = textButton('Crear video', () => void this.run(status, make, 'Preparando…', async () => {
      const e = this.studio.stage.engine;
      if (!e) throw new Error('Este equipo no puede dibujar el ramo en 3D.');
      const { renderVideo } = await import('../export/VideoExporter');
      const c = this.config;
      this.abort = new AbortController();
      work.hidden = false;
      bar.value = 0;
      const t0 = performance.now();
      try {
        const out = await renderVideo(e, {
          ...frameSize(aspect, res), fps, format, seconds: seconds(), signal: this.abort.signal,
          music: c.showMusic && music ? { track: await this.studio.stage.music.track(c.musicSource), volume: c.musicVolume } : null,
          onProgress: (p) => {
            bar.value = p;
            const left = ((performance.now() - t0) / p) * (1 - p) / 1000;
            status.textContent = `Creando el video: ${Math.floor(p * 100)} %. ${p > 0.03 ? `Faltan ${left > 90 ? `${Math.ceil(left / 60)} minutos` : `${Math.ceil(left)} segundos`}.` : ''}`;
          },
        });
        download(out.blob, fileName(`${this.title} ${aspect.replace(':', 'x')} ${res}`, out.extension));
        const wantsSound = c.showMusic && music;
        const notes = [
          `Listo: ${seconds()} segundos, ${mb(out.blob.size)}.`,
          out.method === 'live' && 'Se grabó en tiempo real; si se ve entrecortado, baja la resolución.',
          wantsSound && !out.audio && 'Este navegador no pudo codificar el sonido: el video quedó en silencio.',
          // El MP4 con Opus es válido, pero no todos los teléfonos lo reproducen con sonido.
          out.extension === 'mp4' && out.audio === 'opus' && 'Este navegador no crea sonido AAC: en algunos teléfonos el video podría escucharse sin música. Con Chrome o Edge en Windows o Mac suele resolverse.',
        ];
        return notes.filter(Boolean).join(' ');
      } finally {
        this.abort = null;
        work.hidden = true;
      }
    }));
    make.classList.add('btn-gold');
    const update = (): void => {
      const s = frameSize(aspect, res);
      note.textContent = `${s.width} × ${s.height}, ${seconds()} segundos. Se dibuja cuadro por cuadro: puede tardar varios minutos y la pestaña debe seguir abierta.`;
      const mine = ++checked;
      void import('../export/VideoExporter').then(async ({ videoSupport }) => {
        const [mp4, webm] = await Promise.all([videoSupport('mp4', s.width, s.height), videoSupport('webm', s.width, s.height)]);
        if (mine !== checked) return;
        files.inputs.mp4!.disabled = !mp4;
        files.inputs.webm!.disabled = !webm;
        if (!(format === 'mp4' ? mp4 : webm) && (mp4 || webm)) {
          format = mp4 ? 'mp4' : 'webm';
          files.set(format);
        }
        make.disabled = !mp4 && !webm;
        if (!mp4 && webm) note.textContent += ' Este navegador no puede crear MP4, así que saldrá en WebM.';
        if (!mp4 && !webm) note.textContent = 'Este navegador no puede crear video a ese tamaño. Baja la resolución o usa Chrome, Edge o Safari recientes.';
      });
    };
    this.refresh.video = () => {
      aspects.set(aspect); sizes.set(res); files.set(format); rates.set(String(fps)); holds.set(String(hold)); sound.set(music);
      sound.el.hidden = !this.config.showMusic;
      if (!this.abort) status.textContent = '';
      update();
    };
    return h('div', { class: 'ex-page' }, h('h2', {}, 'La secuencia completa en video'), aspects.el, sizes.el, files.el, rates.el, holds.el, sound.el, note, make, work, status);
  }

  // ───────────────────────── regalo HTML ─────────────────────────

  private giftPage(): HTMLElement {
    const status = h('p', { class: 'status', role: 'status' });
    const make = async (): Promise<File> => {
      const html = buildGiftHtml(await loadGiftTemplate(), this.config, this.studio.stage.music.file);
      return new File([html], fileName(this.title, 'html'), { type: 'text/html' });
    };
    const save = textButton('Descargar regalo', () => void this.run(status, save, 'Envolviendo el regalo…', async () => {
      const f = await make();
      download(f, f.name);
      return `Listo: ${f.name}, ${mb(f.size)}. Ábrelo para comprobarlo antes de enviarlo.`;
    }));
    save.classList.add('btn-gold');
    const send = textButton('Compartir archivo', () => void this.run(status, send, 'Envolviendo el regalo…', async () => ((await shareNative(this.config, { file: await make() })) ? '' : 'Este navegador no permite compartir el archivo directamente. Descárgalo y adjúntalo.')));
    send.hidden = !canShareNatively();
    const brand = toggle('Mostrar la firma “Eternal Roses”', (v) => this.studio.change({ showBrand: v }));
    const about = h('p', { class: 'hint' });
    this.refresh.regalo = () => {
      brand.set(this.config.showBrand);
      status.textContent = '';
      const c = this.config;
      const file = this.studio.stage.music.file;
      about.textContent = c.showMusic && c.musicSource === 'file'
        ? file ? `Tu música (${file.name}) irá dentro del archivo.` : 'Elegiste música propia pero no hay archivo cargado: sonará la caja de música.'
        : '';
    };
    return h('div', { class: 'ex-page' },
      h('h2', {}, 'El regalo en un solo archivo'),
      h('p', { class: 'lead' }, 'Crea una página que se abre con doble clic, sin internet y sin instalar nada. Sólo contiene la experiencia: quien la reciba no verá el editor.'),
      h('p', { class: 'hint' }, 'En computadora se abre directamente. Algunos teléfonos, sobre todo iPhone, sólo muestran una vista previa de los archivos HTML: para ellos es mejor el enlace o el video.'),
      about, brand.el, h('div', { class: 'row' }, save, send), status);
  }

  // ───────────────────────── enlace ─────────────────────────

  private linkPage(): HTMLElement {
    const { storage } = this.studio;
    const status = h('p', { class: 'status', role: 'status' });
    const out = h('textarea', { readOnly: true, rows: 3, class: 'link', 'aria-label': 'Enlace del regalo', onfocus: () => out.select() });
    const base = h('input', { type: 'url', id: 'ex-base', placeholder: 'https://tu-pagina.com/gift.html', value: storage?.getItem(BASE_KEY) ?? '' });
    const baseRow = h('div', { class: 'field field-text' }, h('label', { htmlFor: 'ex-base' }, 'Dirección donde publicaste la página'), base,
      h('p', { class: 'hint' }, 'Estás usando la versión local. Un enlace sólo le servirá a otra persona si la página está publicada en internet; el README explica cómo hacerlo gratis. Si no la has publicado, usa el regalo HTML.'));
    const valid = (): string | null => {
      if (!isLocal() && !base.value.trim()) return defaultBase();
      try {
        const u = new URL(base.value.trim());
        return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
      } catch {
        return null;
      }
    };
    const act = (fn: (link: string) => void | Promise<void>) => (): void => {
      if (out.value) void Promise.resolve(fn(out.value)).catch((e: Error) => { status.textContent = e.message; });
    };
    const openTab = (url: string): void => void window.open(url, '_blank', 'noopener,noreferrer');
    const copy = textButton('Copiar enlace', act(async (l) => { status.textContent = (await copyText(l)) ? 'Enlace copiado.' : 'No pude copiarlo. Selecciónalo y cópialo a mano.'; }));
    copy.classList.add('btn-gold');
    const buttons = [
      copy,
      textButton('WhatsApp', act((l) => openTab(whatsappUrl(this.config, l)))),
      textButton('Correo', act((l) => { location.href = emailUrl(this.config, l); })),
      textButton('Más aplicaciones', act(async (l) => { await shareNative(this.config, { link: l }); })),
    ];
    buttons[3]!.hidden = !canShareNatively();
    const music = h('p', { class: 'hint' }, 'Tu archivo de música no cabe en un enlace: en su lugar sonará la caja de música. Para incluirlo, usa el regalo HTML.');
    const update = (): void => {
      const b = valid();
      out.value = b ? shareUrl(this.config, b) : '';
      out.placeholder = 'Escribe arriba la dirección de tu página para crear el enlace.';
      buttons.forEach((x) => (x.disabled = !b));
      if (b && base.value) storage?.setItem(BASE_KEY, base.value.trim());
    };
    base.addEventListener('input', update);
    this.refresh.enlace = () => {
      baseRow.hidden = !isLocal();
      music.hidden = !(this.config.showMusic && this.config.musicSource === 'file');
      status.textContent = '';
      update();
    };
    return h('div', { class: 'ex-page' }, h('h2', {}, 'Un enlace para compartir'), h('p', { class: 'warning', role: 'note' }, PRIVACY_NOTE), baseRow, out, music, h('div', { class: 'row' }, ...buttons), status);
  }

  // ───────────────────────── proyecto ─────────────────────────

  private projectPage(): HTMLElement {
    const status = h('p', { class: 'status', role: 'status' });
    const name = h('input', { type: 'text', id: 'ex-name', maxLength: 40, placeholder: 'Aniversario' });
    const save = textButton('Guardar estilo', () => {
      this.studio.savePreset(name.value);
      status.textContent = 'Guardado. Lo verás al final de la repisa de estilos.';
      name.value = '';
    });
    const json = (data: unknown, file: string): void => download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), file);
    const file = h('input', { type: 'file', accept: '.json,application/json', class: 'sr-only', id: 'ex-json', onchange: () => void this.run(status, null, 'Leyendo…', async () => {
      const f = file.files?.[0];
      file.value = '';
      if (!f) return '';
      return this.importJson(await f.text());
    }) });
    return h('div', { class: 'ex-page' },
      h('h2', {}, 'Guarda tu trabajo'),
      h('div', { class: 'field field-text' }, h('label', { htmlFor: 'ex-name' }, 'Nombre del estilo'), h('div', { class: 'row' }, name, save),
        h('p', { class: 'hint' }, 'Guarda flores, colores, envoltorio y escena. La dedicatoria no forma parte del estilo.')),
      h('h2', {}, 'Archivos'),
      h('p', { class: 'hint' }, 'El archivo de configuración conserva todo, incluida la dedicatoria. Sirve para seguir después o en otro equipo.'),
      h('div', { class: 'row' },
        textButton('Descargar configuración', () => {
          json({ type: 'eternal-roses/config', version: 1, config: this.config }, fileName(`${this.title} configuracion`, 'json'));
          status.textContent = 'Configuración descargada.';
        }),
        textButton('Descargar mis estilos', () => {
          const all = this.studio.store.export();
          if (!all.presets.length) status.textContent = 'Todavía no has guardado estilos propios.';
          else {
            json(all, 'eternal-roses-estilos.json');
            status.textContent = `Se descargaron ${all.presets.length} estilos.`;
          }
        }),
        h('label', { class: 'btn', htmlFor: 'ex-json' }, 'Abrir archivo JSON'), file),
      status);
  }

  /** Acepta una configuración o un paquete de estilos, y dice qué se ignoró. */
  importJson(text: string): string {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Ese archivo no es un JSON válido.');
    }
    if (Array.isArray((data as { presets?: unknown })?.presets)) {
      const n = this.studio.importPresets(data);
      return n ? `Se agregaron ${n} estilos a la repisa.` : 'El archivo no contiene estilos.';
    }
    const raw = (data as { config?: unknown })?.config ?? data;
    const { config, rejected } = validateConfig(raw);
    if (!Object.keys(diffConfig(config)).length && rejected.length) throw new Error('Ese JSON no es una configuración de Eternal Roses.');
    this.studio.replace(config);
    return rejected.length ? `Ramo abierto. Se ignoraron campos no válidos: ${rejected.slice(0, 6).join(', ')}.` : 'Ramo abierto.';
  }
}
