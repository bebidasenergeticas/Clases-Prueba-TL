import { assert, config, dataUrl, inspect, out } from './kit.mjs';

/** Los once presets con un clic, y cantidades y calidades extremas. */
export default async function presets(s) {
  const page = await s.studio({ width: 940, height: 560 });
  const shot = async (name) => {
    const buf = await page.locator('.stage').screenshot({ path: `${out}${name}.png` });
    return inspect(page, dataUrl(buf));
  };
  const seen = new Set();
  const buttons = await page.locator('.preset[data-id]').count();
  await s.test('la repisa muestra los once presets', () => assert(buttons === 11, `hay ${buttons}`));

  for (let i = 0; i < buttons; i++) {
    const b = page.locator('.preset[data-id]').nth(i);
    const id = await b.getAttribute('data-id');
    await s.test(`preset ${id}`, async () => {
      await b.click();
      await page.evaluate(() => { window.eternalRoses.stage.settle(); });
      await page.waitForFunction(() => window.eternalRoses.stage.config === window.eternalRoses.config);
      await page.waitForTimeout(900);
      const look = await shot(`preset-${id}`);
      assert(look.lit > 0.03, `casi no se ve nada (${look.lit.toFixed(3)})`);
      assert(look.lit < 0.75, `demasiado brillante (${look.lit.toFixed(3)})`);
      seen.add(look.rgb.join());
      assert((await b.getAttribute('aria-pressed')) === 'true', 'no queda marcado');
    });
  }
  await s.test('todos se ven distintos', () => assert(seen.size === 11, `sólo ${seen.size} distintos`));

  for (const n of [1, 2, 5, 50, 100]) {
    await s.test(`${n} ${n === 1 ? 'flor' : 'flores'}`, async () => {
      await page.evaluate((c) => { const a = window.eternalRoses; a.usePreset({ id: 'x', label: 'x', config: {} }); a.change({ flowerCount: c, quality: 'low' }); }, n);
      await page.waitForTimeout(700);
      const look = await shot(`flores-${n}`);
      assert(look.lit > 0.03, 'no se ve el ramo');
      const st = await page.evaluate(() => window.eternalRoses.stage.engine.stats);
      return `${st.gems.toLocaleString('es-MX')} gemas, ${st.calls} llamadas de dibujo`;
    });
  }

  await s.test('cambiar 40 veces de ramo no acumula memoria gráfica', async () => {
    const mem = () => page.evaluate(() => ({ ...window.eternalRoses.stage.engine.renderer.info.memory }));
    const set = (n) => page.evaluate((k) => { const e = window.eternalRoses.stage.engine; e.setConfig({ flowerCount: 3 + (k % 5), seed: k + 1, wrapperLayers: 1 + (k % 3) }); e.render(); }, n);
    await set(0);
    const a = await mem();
    for (let i = 1; i <= 40; i++) await set(i);
    await set(0);
    const b = await mem();
    assert(b.geometries <= a.geometries + 2 && b.textures <= a.textures + 1, `geometrías ${a.geometries}→${b.geometries}, texturas ${a.textures}→${b.textures}`);
    return `geometrías ${a.geometries}→${b.geometries}, texturas ${a.textures}→${b.textures}`;
  });
  assert((await config(page)) !== null, '');
  await page.context().close();
}
