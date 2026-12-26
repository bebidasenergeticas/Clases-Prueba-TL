// Utilidades de las pruebas en navegador.
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const out = `${root}tests/e2e/output/`;
mkdirSync(out, { recursive: true });
export const fileUrl = (p) => pathToFileURL(p).href;

/** Usa el Playwright del proyecto o, si no está, el instalado globalmente. */
export function playwright() {
  const req = createRequire(import.meta.url);
  for (const base of ['playwright', () => `${execSync('npm root -g').toString().trim()}/playwright`]) {
    try {
      return req(typeof base === 'function' ? base() : base);
    } catch { /* siguiente */ }
  }
  throw new Error('Falta Playwright: npm i -D playwright && npx playwright install chromium');
}

export const GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
// Avisos propios de dibujar sin tarjeta gráfica.
const NOISE = /GPU stall|GL_CLOSE_PATH|ReadPixels|swiftshader|software WebGL/i;

/** Un conjunto de comprobaciones que comparten navegador y reporte. */
export class Suite {
  results = [];
  problems = [];
  constructor(name, browser) {
    this.name = name;
    this.browser = browser;
  }

  async test(name, fn) {
    const t = Date.now();
    const seen = this.problems.length;
    try {
      const detail = await fn();
      if (this.problems.length > seen) throw new Error(`Consola: ${this.problems.slice(seen).join(' | ')}`);
      this.results.push({ name, ok: true, ms: Date.now() - t, detail: typeof detail === 'string' ? detail : '' });
      console.log(`  ✓ ${this.name}: ${name}${typeof detail === 'string' ? ` — ${detail}` : ''} (${Date.now() - t} ms)`);
    } catch (e) {
      this.results.push({ name, ok: false, ms: Date.now() - t, detail: String(e.message).slice(0, 600) });
      console.log(`  ✗ ${this.name}: ${name}\n      ${String(e.message).split('\n').slice(0, 6).join('\n      ')}`);
    }
  }

  /** Página nueva que registra cualquier error de consola o de red. */
  async page({ width = 1000, height = 640, offline = true, config = {}, init, ...ctx } = {}) {
    const context = await this.browser.newContext({ viewport: { width, height }, acceptDownloads: true, locale: 'es-MX', ...ctx });
    if (offline) await context.setOffline(true);
    const page = await context.newPage();
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !NOISE.test(m.text()) && this.problems.push(m.text().slice(0, 300)));
    page.on('pageerror', (e) => this.problems.push(`${e.message}`.slice(0, 300)));
    page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().includes('localhost') && this.problems.push(`Petición externa: ${r.url()}`));
    await page.addInitScript((c) => {
      try {
        if (!localStorage.getItem('eternal-roses:draft')) localStorage.setItem('eternal-roses:draft', JSON.stringify(c));
      } catch { /* sin almacenamiento */ }
    }, { quality: 'low', ...config });
    if (init) await page.addInitScript(init);
    return page;
  }

  async studio(opt = {}) {
    const page = await this.page(opt);
    await page.goto(opt.url ?? fileUrl(`${root}eternal-roses.html`));
    await page.waitForFunction(() => window.eternalRoses?.stage, null, { timeout: 30000 });
    return page;
  }
}

export const assert = (ok, msg) => {
  if (!ok) throw new Error(msg);
};
export const equal = (a, b, msg = '') => assert(JSON.stringify(a) === JSON.stringify(b), `${msg} esperaba ${JSON.stringify(b)}, llegó ${JSON.stringify(a)}`);

export const config = (page) => page.evaluate(() => window.eternalRoses.config);

/** Descarga lo que produzca una acción y devuelve su ruta. */
export async function download(page, action, timeout = 60000) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout }), action()]);
  const path = `${out}${d.suggestedFilename()}`;
  await d.saveAs(path);
  return path;
}

/** Color medio, variación y alfa de una imagen o del escenario actual. */
export const inspect = (page, src, box = [0, 0, 1, 1]) =>
  page.evaluate(async ([s, b]) => {
    const img = new Image();
    img.src = s;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = Math.round((96 * img.naturalHeight * (b[3] - b[1])) / (img.naturalWidth * (b[2] - b[0])));
    const x = c.getContext('2d');
    x.drawImage(img, b[0] * img.naturalWidth, b[1] * img.naturalHeight, (b[2] - b[0]) * img.naturalWidth, (b[3] - b[1]) * img.naturalHeight, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const n = d.length / 4;
    let r = 0, g = 0, bl = 0, clear = 0, solid = 0, lit = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1]; bl += d[i + 2];
      if (d[i + 3] < 8) clear++;
      if (d[i + 3] > 247) solid++;
      if (Math.max(d[i], d[i + 1], d[i + 2]) > 60) lit++;
    }
    return { width: img.naturalWidth, height: img.naturalHeight, rgb: [r / n, g / n, bl / n].map(Math.round), clear: clear / n, solid: solid / n, lit: lit / n };
  }, [src, box]);

export const dataUrl = (buf, type = 'image/png') => `data:${type};base64,${buf.toString('base64')}`;
