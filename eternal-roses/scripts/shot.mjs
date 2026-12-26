// Captura estados del motor para revisión visual.
// Uso: node scripts/shot.mjs salida.png '{"w":900,"h":1200,"q":"high","t":30,"c":{...}, "az":0}' [más pares]
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const server = await createServer({ configFile: new URL('../vite.config.ts', import.meta.url).pathname, logLevel: 'error', server: { port: 5311, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const args = process.argv.slice(2);
async function shoot(i) {
  const o = { w: 900, h: 1200, q: 'high', t: 30, c: {}, ...JSON.parse(args[i + 1] ?? '{}') };
  const page = await browser.newPage({ viewport: { width: 320, height: 420 } });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(`[${m.type()}]`, m.text().slice(0, 1800)));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`${base}dev/engine.html?q=${o.q}&t=${o.t}&c=${encodeURIComponent(JSON.stringify(o.c))}${o.p ? `&p=${o.p}` : ''}`);
  await page.waitForFunction('window.ready', null, { timeout: 60000 });
  const t0 = Date.now();
  const res = await page.evaluate(async (p) => {
    if (p.region) engine.setRegion(p.region);
    if (p.focus) {
      engine.render();
      const f = engine.layout.flowers[p.focus - 1];
      const r = f.radius * 1.12;
      engine.rig.bounds = { top: f.center[1] + r, bottom: f.center[1] - r, radius: r };
    }
    if (p.js) new Function('engine', p.js)(engine);
    const url = await shot(p.w, p.h, { transparent: !!p.transparent });
    return { url, stats: engine.stats };
  }, o);
  writeFileSync(args[i], Buffer.from(res.url.split(',')[1], 'base64'));
  console.log(args[i], `${Date.now() - t0} ms`, JSON.stringify(res.stats));
  await page.close();
}
// Tres páginas a la vez: el tiempo se va en compilar sombreadores por CPU.
const queue = Array.from({ length: args.length / 2 }, (_, i) => i * 2);
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await shoot(queue.shift()); }));
await browser.close();
await server.close();
