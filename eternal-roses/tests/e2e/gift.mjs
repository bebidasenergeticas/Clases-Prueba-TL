import { readFileSync, writeFileSync } from 'node:fs';
import { assert, dataUrl, equal, fileUrl, inspect, out, root } from './kit.mjs';

const WORDS = { recipient: 'Renata', dedication: 'Gracias por cada mañana, cada risa y cada silencio.', sender: 'Mateo', signature: 'Con todo mi amor', date: '2027-02-14' };

export default async function gift(s) {
  const open = async (config, size = {}) => {
    const p = await s.studio({ width: 390, height: 780, ...size, config: { flowerCount: 7, ...WORDS, ...config } });
    await p.evaluate(() => window.eternalRoses.previewGift());
    await p.waitForSelector('.gift-cover.is-ready', { timeout: 40000 });
    return p;
  };

  /** La página real del regalo, con la configuración incrustada como al exportar. */
  const template = readFileSync(`${root}dist/gift.html`, 'utf8');
  const giftPage = async (config, size) => {
    const slot = '<script id="gift-data" type="application/json">null</script>';
    assert(template.includes(slot), 'la plantilla no tiene su espacio');
    const path = `${out}regalo-prueba-${size.width}.html`;
    writeFileSync(path, template.replace(slot, () => slot.replace('null', JSON.stringify({ config: { quality: 'low', ...config } }))));
    const g = await s.page(size);
    await g.goto(fileUrl(path));
    await g.waitForSelector('.gift-cover.is-ready', { timeout: 40000 });
    return g;
  };

  await s.test('la secuencia corre completa en tiempo real', async () => {
    const p = await giftPage({ flowerCount: 7, ...WORDS }, { width: 150, height: 260 });
    await p.click('.gift-cover');
    await p.waitForFunction(() => window.eternalRoses.stage.engine.progress >= 1, null, { timeout: 90000 });
    await p.context().close();
  });

  await s.test('vista previa del regalo en vertical, con contador y firma', async () => {
    const p = await open({ showCounter: true, counterDate: '2023-06-10', showBrand: true });
    await p.screenshot({ path: `${out}regalo-portada.png` });
    await p.click('.gift-cover');
    await p.waitForTimeout(400);
    await p.waitForTimeout(1500);
    await p.click('.gift-exit');
    equal(await p.locator('.gift').count(), 0);
    assert(await p.evaluate(() => !document.querySelector('.studio').inert), 'el estudio no se reactiva');
    await p.context().close();
  });

  for (const [name, w, h] of [['vertical', 390, 780], ['horizontal', 960, 540]]) {
    await s.test(`regalo ${name}: el texto y el ramo no se estorban`, async () => {
      const g = await giftPage({ flowerCount: 12, ...WORDS, showCounter: true, counterDate: '2023-06-10' }, { width: w, height: h });
      await g.click('.gift-cover');
      await g.waitForFunction(() => window.eternalRoses.stage.engine.playing);
      await g.evaluate(() => window.eternalRoses.stage.settle());
      await g.waitForTimeout(2200);
      const buf = await g.screenshot({ path: `${out}regalo-${name}.png` });
      const look = await inspect(g, dataUrl(buf));
      assert(look.lit > 0.05, 'no se ve');
      const clash = await g.evaluate(() => {
        const { box, region } = window.eternalRoses.stage.layout;
        const c = document.querySelector('.words');
        const t = [box.x / c.width, (box.x + box.w) / c.width, 1 - (box.y + box.h) / c.height, 1 - box.y / c.height];
        const w = Math.min(t[1], region.x1) - Math.max(t[0], region.x0);
        const hh = Math.min(t[3], region.y1) - Math.max(t[2], region.y0);
        return w > 0.02 && hh > 0.02;
      });
      assert(!clash, 'el texto invade la zona del ramo');
      await g.context().close();
    });
  }

}
