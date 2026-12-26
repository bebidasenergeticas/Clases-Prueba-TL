import { assert, equal, out } from './kit.mjs';

const SIZES = [['iphone-se', 375, 667], ['iphone', 393, 852], ['android', 360, 800], ['tablet', 820, 1180], ['telefono-acostado', 844, 390], ['laptop', 1366, 768], ['escritorio', 1920, 1080]];

export default async function devices(s) {
  for (const [name, width, height] of SIZES) {
    await s.test(`${name} ${width} × ${height}`, async () => {
      const p = await s.studio({ width, height, hasTouch: width < 900, config: { flowerCount: 7, recipient: 'Renata' } });
      await p.waitForTimeout(1200);
      const issues = await p.evaluate(() => {
        const bad = [];
        if (document.documentElement.scrollWidth > innerWidth) bad.push('desborda a lo ancho');
        const stage = document.querySelector('.stage').getBoundingClientRect();
        if (stage.height < innerHeight * 0.28) bad.push(`escenario de sólo ${Math.round(stage.height)} px`);
        for (const b of document.querySelectorAll('.top button, .timeline button, .tabs button, .modes label')) {
          const r = b.getBoundingClientRect();
          if (!r.width || getComputedStyle(b).display === 'none') continue;
          if (r.left < -1 || r.right > innerWidth + 1) if (!b.closest('.modes')) bad.push(`fuera de pantalla: ${b.textContent || b.ariaLabel}`);
        }
        const tabs = [...document.querySelectorAll('.tabs button')].map((b) => b.getBoundingClientRect());
        for (let i = 1; i < tabs.length; i++) if (tabs[i].left < tabs[i - 1].right - 1) bad.push('pestañas encimadas');
        return bad;
      });
      await p.screenshot({ path: `${out}pantalla-${name}.png` });
      await p.evaluate(() => window.eternalRoses.exporter.open('imagen'));
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}exportar-${name}.png` });
      const wide = await p.evaluate(() => { const b = document.querySelector('.ex-body'); return b.scrollWidth > b.clientWidth + 1; });
      if (wide) issues.push('el diálogo de exportar desborda');
      assert(!issues.length, issues.join('; '));
      await p.context().close();
    });
  }

  await s.test('sin WebGL: ilustración, dedicatoria y regalo exportable', async () => {
    const p = await s.studio({
      width: 1000, height: 640, config: { recipient: 'Renata' },
      init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; },
    });
    equal(await p.evaluate(() => window.eternalRoses.stage.engine), null);
    await p.waitForSelector('.flat-art svg');
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}sin-webgl.png` });
    await p.evaluate(() => window.eternalRoses.previewGift());
    await p.waitForSelector('.gift-cover.is-ready');
    await p.click('.gift-cover');
    await p.waitForTimeout(1900);
    await p.screenshot({ path: `${out}sin-webgl-regalo.png` });
    await p.context().close();
  });

  await s.test('respeta "reducir movimiento"', async () => {
    const p = await s.studio({ width: 390, height: 700, reducedMotion: 'reduce', config: { flowerCount: 3 } });
    await p.evaluate(() => window.eternalRoses.previewGift());
    await p.waitForSelector('.gift-cover.is-ready', { timeout: 30000 });
    await p.click('.gift-cover');
    await p.waitForFunction(() => document.querySelector('.gift .experience [role=status]').textContent.length > 0, null, { timeout: 15000 });
    await p.context().close();
  });

  await s.test('teclado: pestañas con flechas y foco visible', async () => {
    const p = await s.studio({ width: 1100, height: 700, config: { flowerCount: 3 } });
    await p.focus('#tab-flores');
    await p.keyboard.press('ArrowRight');
    equal(await p.evaluate(() => document.activeElement.id), 'tab-envoltorio');
    assert(await p.locator('#panel-envoltorio').isVisible(), 'no cambia el panel');
    const outline = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    assert(outline !== 'none', 'el foco no se ve');
    await p.context().close();
  });
}
