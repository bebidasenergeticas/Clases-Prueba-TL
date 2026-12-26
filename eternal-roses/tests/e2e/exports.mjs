import { readFileSync, statSync } from 'node:fs';
import { assert, config, dataUrl, download, equal, fileUrl, inspect, out, root } from './kit.mjs';

export default async function exports_(s) {
  const page = await s.studio({ config: { flowerCount: 7, recipient: 'Renata', dedication: 'Para que florezca <siempre> & contigo.', sender: 'Íñigo' } });
  const open = async (tab) => {
    await page.evaluate((t) => window.eternalRoses.exporter.open(t), tab);
    await page.waitForTimeout(300);
  };
  const pick = (sel, label) => page.locator(`${sel} .chip`, { hasText: new RegExp(`^${label}$`) }).click();
  const png = async (aspect, res) => {
    await pick('#ex-imagen', aspect);
    await pick('#ex-imagen', res);
    const path = await download(page, () => page.getByRole('button', { name: 'Descargar PNG' }).click());
    const info = await inspect(page, dataUrl(readFileSync(path)));
    return { path, ...info };
  };

  await open('imagen');
  for (const [aspect, res, w, h] of [['Vertical 9:16', '1080p', 1080, 1920], ['Horizontal 16:9', '720p', 1280, 720], ['Cuadrado 1:1', '1440p', 1440, 1440], ['Vertical 9:16', '4K', 2160, 3840]]) {
    await s.test(`PNG ${aspect} ${res}`, async () => {
      const i = await png(aspect, res);
      equal([i.width, i.height], [w, h]);
      assert(i.lit > 0.05 && i.solid === 1, `imagen vacía o con transparencia (${JSON.stringify(i)})`);
      return `${w} × ${h}, ${Math.round(statSync(i.path).size / 1e5) / 10} MB`;
    });
  }

  await s.test('PNG transparente', async () => {
    await page.locator('#ex-imagen .field-toggle', { hasText: 'Fondo transparente' }).click();
    const i = await png('Vertical 9:16', '720p');
    assert(i.clear > 0.35, `el fondo no es transparente (${i.clear.toFixed(2)})`);
    assert(i.solid > 0.08, `el ramo no es sólido (${i.solid.toFixed(2)})`);
    return `${Math.round(i.clear * 100)} % transparente, ${Math.round(i.solid * 100)} % sólido`;
  });

  let saved;
  await s.test('configuración JSON: descargar, cambiar y volver a abrir', async () => {
    await open('proyecto');
    saved = await config(page);
    const path = await download(page, () => page.getByRole('button', { name: 'Descargar configuración' }).click());
    equal(JSON.parse(readFileSync(path, 'utf8')).config, saved);
    await page.evaluate(() => window.eternalRoses.change({ flowerCount: 2, recipient: 'Otra persona' }));
    await page.setInputFiles('#ex-json', path);
    await page.waitForFunction(() => window.eternalRoses.config.recipient === 'Renata');
    equal(await config(page), saved);
  });

  await s.test('JSON dañado o ajeno: lo explica y no toca el ramo', async () => {
    for (const [name, body] of [['roto.json', '{nada'], ['ajeno.json', '{"hola":1,"adios":2}']]) {
      await page.setInputFiles('#ex-json', { name, mimeType: 'application/json', buffer: Buffer.from(body) });
      await page.waitForFunction(() => document.querySelector('#ex-proyecto .status').classList.contains('is-error'));
      s.problems = s.problems.filter((p) => !/JSON/.test(p));
    }
    equal(await config(page), saved);
  });

  await s.test('guardar un estilo propio, exportarlo e importarlo', async () => {
    await page.fill('#ex-name', 'Aniversario');
    await page.getByRole('button', { name: 'Guardar estilo' }).click();
    equal(await page.locator('.preset-own').count(), 1);
    const path = await download(page, () => page.getByRole('button', { name: 'Descargar mis estilos' }).click());
    const text = readFileSync(path, 'utf8');
    assert(!text.includes('Renata') && !text.includes('Íñigo'), 'el estilo incluye datos personales');
    await page.evaluate(() => { const a = window.eternalRoses; a.store.list().forEach((p) => a.store.remove(p.id)); a.renderShelf(); });
    equal(await page.locator('.preset-own').count(), 0);
    await page.setInputFiles('#ex-json', path);
    await page.waitForFunction(() => document.querySelectorAll('.preset-own').length === 1);
  });

  let giftPath;
  await s.test('regalo HTML: se descarga y no contiene el editor', async () => {
    await open('regalo');
    giftPath = await download(page, () => page.getByRole('button', { name: 'Descargar regalo' }).click());
    const html = readFileSync(giftPath, 'utf8');
    assert(!/Ver como regalo|Exportar y compartir|class:"panel"/.test(html), 'contiene partes del editor');
    assert(!/<script[^>]+src=|<link[^>]+stylesheet|https?:\/\/(?!www\.w3\.org|github\.com|mediabunny)[a-z0-9.-]+\/[^"'\s]*\.(js|css|woff2)/.test(html), 'depende de archivos externos');
    return `${Math.round(html.length / 1024)} KB`;
  });

  await s.test('el regalo se abre sin internet y muestra la dedicatoria', async () => {
    const g = await s.page({ width: 390, height: 700 });
    await g.goto(fileUrl(giftPath));
    equal(await g.title(), 'Para Renata');
    await g.waitForSelector('.gift-cover');
    equal(await g.locator('input, .panel, .tabs, select').count(), 0, 'controles técnicos;');
    await g.click('.gift-cover');
    await g.waitForFunction(() => window.eternalRoses.stage.engine.playing);
    await g.evaluate(() => window.eternalRoses.stage.settle());
    await g.waitForFunction(() => document.querySelector('.experience [role=status]').textContent.includes('Renata'));
    const said = await g.locator('.experience [role=status]').textContent();
    assert(said.includes('Para que florezca <siempre> & contigo.') && said.includes('Íñigo'), said);
    await g.waitForTimeout(1900);
    await g.screenshot({ path: `${out}regalo-exportado.png` });
    await g.context().close();
  });

  await s.test('enlace: advierte sobre la privacidad y abre el mismo regalo', async () => {
    await open('enlace');
    assert((await page.locator('#ex-enlace .warning').textContent()).includes('podrá leer la dedicatoria'), 'falta la advertencia');
    await page.fill('#ex-base', 'https://ejemplo.com/ramo/gift.html');
    const link = await page.locator('.link').inputValue();
    assert(link.startsWith('https://ejemplo.com/ramo/gift.html#g=1.'), link);
    const g = await s.page({ width: 390, height: 700 });
    await g.goto(`${fileUrl(`${root}dist/gift.html`)}#${link.split('#')[1]}`);
    equal(await g.title(), 'Para Renata');
    equal(await g.evaluate(() => window.eternalRoses.config.dedication), saved.dedication);
    await g.context().close();
    return `${link.length} caracteres`;
  });

  await s.test('enlace cortado: el estudio lo explica en lugar de fallar', async () => {
    const g = await s.studio({ url: `${fileUrl(`${root}eternal-roses.html`)}#g=1.abc` });
    await g.waitForSelector('.toast.is-on');
    assert((await g.locator('.toast').textContent()).includes('le falta una parte'), 'sin explicación');
    await g.context().close();
  });
  await page.context().close();
}
