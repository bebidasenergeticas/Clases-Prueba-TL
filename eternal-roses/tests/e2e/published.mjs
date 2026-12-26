import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { assert, download, equal, root } from './kit.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

/** La carpeta dist/ servida como en GitHub Pages: dentro de una subcarpeta. */
export default async function published(s) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/^\/rosas\//, '') || 'index.html';
    const file = `${root}dist/${path}`;
    if (!req.url.startsWith('/rosas/') || path.includes('..') || !existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, ok));
  const base = `http://localhost:${server.address().port}/rosas/`;
  try {
    const page = await s.studio({ url: base, offline: false, config: { flowerCount: 5, recipient: 'Renata', dedication: 'Desde la web.' } });
    await s.test('el estudio publicado abre dentro de una subcarpeta', async () => {
      assert(await page.locator('.panel').isVisible(), 'no aparece el panel');
      await page.waitForTimeout(600);
    });

    await s.test('un enlace creado ahí abre el regalo, y el regalo no trae editor', async () => {
      await page.evaluate(() => {
        // "localhost" cuenta como local; aquí se escribe la dirección a mano.
        window.eternalRoses.exporter.open('enlace');
      });
      await page.fill('#ex-base', `${base}gift.html`);
      const link = await page.locator('.link').inputValue();
      const g = await s.page({ width: 390, height: 700, offline: false });
      await g.goto(link);
      equal(await g.title(), 'Para Renata');
      equal(await g.locator('.gift-message').textContent(), 'He creado algo especial para ti.');
      equal(await g.locator('.panel, input').count(), 0);
      await g.context().close();
    });

    await s.test('exporta el regalo HTML también desde la web', async () => {
      await page.evaluate(() => window.eternalRoses.exporter.open('regalo'));
      const path = await download(page, () => page.getByRole('button', { name: 'Descargar regalo' }).click());
      assert(readFileSync(path, 'utf8').includes('Desde la web.'), 'no lleva la dedicatoria');
    });
    await page.context().close();
  } finally {
    server.close();
  }
}
