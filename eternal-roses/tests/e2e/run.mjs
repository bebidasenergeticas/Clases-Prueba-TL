// npm run test:e2e [-- grupo ...] → pruebas en un navegador real, en paralelo.
import { existsSync, writeFileSync } from 'node:fs';
import { GL_ARGS, out, playwright, root, Suite } from './kit.mjs';

const GROUPS = ['studio', 'presets', 'exports', 'gift', 'words', 'devices', 'video', 'published'];
const wanted = process.argv.slice(2).filter((a) => GROUPS.includes(a));
const names = wanted.length ? wanted : GROUPS;
if (!existsSync(`${root}eternal-roses.html`) || !existsSync(`${root}dist/gift.html`)) {
  console.error('Primero ejecuta: npm run build');
  process.exit(1);
}

const { chromium } = playwright();
const t0 = Date.now();
const queue = [...names];
const suites = [];
// Tres a la vez: dibujar sin GPU ocupa varios núcleos por navegador.
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 3) }, async () => {
  for (let n = queue.shift(); n; n = queue.shift()) {
    const browser = await chromium.launch({ args: GL_ARGS });
    const suite = new Suite(n, browser);
    suites.push(suite);
    try {
      await (await import(`./${n}.mjs`)).default(suite);
    } catch (e) {
      suite.results.push({ name: 'el grupo se interrumpió', ok: false, ms: 0, detail: e.message });
      console.log(`  ✗ ${n}: se interrumpió\n      ${e.stack?.split('\n').slice(0, 5).join('\n      ')}`);
    }
    await browser.close();
  }
}));

const all = suites.flatMap((s) => s.results.map((r) => ({ group: s.name, ...r })));
const failed = all.filter((r) => !r.ok);
writeFileSync(`${out}resultados.json`, JSON.stringify({ seconds: (Date.now() - t0) / 1000, results: all }, null, 2));
console.log(`\n${all.length - failed.length} de ${all.length} pruebas correctas en ${Math.round((Date.now() - t0) / 1000)} s`);
process.exitCode = failed.length ? 1 : 0;
