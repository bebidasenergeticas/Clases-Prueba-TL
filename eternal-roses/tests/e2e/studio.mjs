import { assert, config, equal, out } from './kit.mjs';

const TABS = ['flores', 'envoltorio', 'escena', 'dedicatoria', 'efectos'];

/** Mueve cada control visible de una pestaña y comprueba que cambia la configuración. */
async function exercise(page, tab, done) {
  return page.evaluate(async ([t, seen]) => {
    const app = window.eternalRoses;
    app.showTab(t);
    const panel = document.getElementById(`panel-${t}`);
    const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
    const bad = [];
    const touched = [];
    for (const f of [...panel.querySelectorAll('.field')]) {
      if (f.hidden || f.closest('[hidden]:not(.group)')) continue;
      const label = f.querySelector('label, legend')?.textContent.trim();
      const id = `${t}/${label}`;
      const before = JSON.stringify(app.config);
      const range = f.querySelector('input[type=range]');
      const color = f.querySelector('input[type=color]');
      const sw = f.querySelector('input[role=switch]');
      const radios = [...f.querySelectorAll('input[type=radio]')];
      const date = f.querySelector('input[type=date]');
      const text = f.querySelector('input[type=text]:not(.hex), textarea');
      if (!(range || color || sw || radios.length || date || text) || seen.includes(id)) continue;
      let moved = false;
      const change = (el, v, type = 'input') => { el.value = v; fire(el, type); moved ||= JSON.stringify(app.config) !== before; };
      if (range) {
        for (const v of [range.min, range.max]) change(range, v);
        // Vuelve a un valor medio para no dejar el ramo en un extremo.
        change(range, String((Number(range.min) + Number(range.max)) / 2));
      } else if (color) change(color, '#3366cc');
      else if (sw) sw.click();
      else if (radios.length) for (const r of radios) if (!r.checked) { r.click(); break; }
      if (date) change(date, '2024-02-14', 'change');
      else if (text) change(text, `Prueba de ${label}`);
      if (!moved && JSON.stringify(app.config) === before) bad.push(id);
      // Sin GPU, una calidad alta sólo haría lenta la prueba.
      if (app.config.quality !== 'low') app.change({ quality: 'low' });
      touched.push(id);
    }
    return { bad, touched };
  }, [tab, done]);
}

export default async function studio(s) {
  const page = await s.studio({ width: 1000, height: 600, config: { flowerCount: 7 } });

  await s.test('abre desde un archivo local, sin internet', async () => {
    equal(new URL(page.url()).protocol, 'file:');
    equal(await page.title(), 'Eternal Roses');
    equal((await config(page)).flowerCount, 7, 'recupera el borrador;');
    await page.screenshot({ path: `${out}studio.png` });
  });

  await s.test('cada control del panel cambia el ramo', async () => {
    const done = [];
    for (const tab of TABS) {
      // Repite porque algunos controles aparecen al activar otros.
      for (let pass = 0; pass < 3; pass++) {
        const { bad, touched } = await exercise(page, tab, done);
        assert(!bad.length, `Sin efecto: ${bad.join(', ')}`);
        done.push(...touched);
        await page.waitForTimeout(150);
        if (!touched.length) break;
      }
    }
    assert(done.length >= 60, `Sólo se encontraron ${done.length} controles`);
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const a = window.eternalRoses; a.usePreset({ id: 'x', label: 'x', config: {} }); a.change({ quality: 'low', flowerCount: 7 }); });
    await page.waitForTimeout(900);
    return `${done.length} controles`;
  });

  await s.test('deshacer y rehacer', async () => {
    await page.evaluate(() => window.eternalRoses.change({ flowerCount: 5 }));
    await page.waitForTimeout(600);
    await page.evaluate(() => window.eternalRoses.change({ flowerCount: 9 }));
    await page.waitForTimeout(600);
    await page.click('[aria-label="Deshacer"]');
    equal((await config(page)).flowerCount, 5);
    await page.click('[aria-label="Rehacer"]');
    equal((await config(page)).flowerCount, 9);
    await page.waitForTimeout(500);
  });

  await s.test('tocar una flor permite darle su propio color', async () => {
    await page.evaluate(() => { const a = window.eternalRoses; a.usePreset({ id: 'x', label: 'x', config: {} }); a.change({ quality: 'low', flowerCount: 7, dedication: '', recipient: '', rotationMode: 'still' }); });
    await page.waitForTimeout(1800);
    const box = await page.locator('.stage').boundingBox();
    // Busca en pantalla dónde quedó una flor y la toca con el ratón.
    const at = await page.evaluate(() => {
      for (let y = 0.1; y < 0.8; y += 0.03) for (let x = 0.2; x < 0.8; x += 0.03) if (window.eternalRoses.stage.engine.pick(x, y) >= 0) return [x + 0.015, y + 0.015];
      return null;
    });
    assert(at, 'no hay flores en pantalla');
    await page.mouse.click(box.x + box.width * at[0], box.y + box.height * at[1]);
    assert(await page.locator('.picker').isVisible(), 'el clic no encontró la flor');
    await page.locator('.picker .hex').fill('#ffd700');
    await page.locator('.picker .hex').press('Enter');
    equal(Object.values((await config(page)).flowerColors), ['#FFD700']);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}flor-individual.png` });
    await page.getByRole('button', { name: 'Usar el color del ramo' }).click();
    equal((await config(page)).flowerColors, {});
  });

  await s.test('girar, acercar y fijar la vista', async () => {
    const box = await page.locator('.stage').boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 160, y - 30, { steps: 5 });
    await page.mouse.up();
    await page.mouse.wheel(0, -240);
    await page.waitForTimeout(700);
    const before = await config(page);
    await page.evaluate(() => window.eternalRoses.showTab('escena'));
    await page.getByRole('button', { name: 'Fijar esta vista' }).click();
    const after = await config(page);
    assert(Math.abs(after.cameraAngle - before.cameraAngle) > 5, 'el ángulo no cambió');
    assert(after.zoom > before.zoom, 'el acercamiento no se guardó');
    await page.getByRole('button', { name: 'Vista original' }).click();
    equal((await config(page)).cameraAngle, before.cameraAngle);
  });

  await s.test('reproducir, pausar, reiniciar y saltar de escena', async () => {
    await page.click('[aria-label="Reiniciar la secuencia"]');
    await page.waitForFunction(() => { const e = window.eternalRoses.stage.engine; return e.playing && e.progress < 0.5 && e.time > 0; });
    await page.click('.timeline [aria-label="Pausar"]');
    const t = await page.evaluate(() => window.eternalRoses.stage.engine.time);
    await page.waitForTimeout(400);
    equal(await page.evaluate(() => window.eternalRoses.stage.engine.time), t, 'en pausa el tiempo no avanza;');
    const buds = page.locator('.bud');
    equal(await buds.count(), 6);
    await buds.nth(4).click();
    await page.waitForFunction(() => window.eternalRoses.stage.engine.progress > 0.7);
    await page.locator('.scrub').press('Home');
    await page.waitForFunction(() => window.eternalRoses.stage.engine.time < 0.1);
  });

  await s.test('los cuatro acabados cambian al instante', async () => {
    await page.evaluate(() => window.eternalRoses.stage.settle());
    for (const label of ['Realista', 'Escultura', 'Polvo de estrellas', 'Diamantes']) {
      await page.locator('.modes label', { hasText: label }).click();
      await page.waitForTimeout(500);
    }
    equal((await config(page)).renderMode, 'diamond');
  });

  await s.test('el borrador y los estilos propios sobreviven a recargar la página', async () => {
    // Casi de inmediato y también después de una pausa: Chromium pierde a veces
    // el localStorage de un archivo local, y sólo se nota al esperar.
    for (const [i, wait] of [0, 120, 1500, 1500, 1500].entries()) {
      await page.evaluate((n) => {
        const a = window.eternalRoses;
        a.change({ recipient: `Renata ${n}`, flowerCount: 4 });
        a.store.save(`Estilo ${n}`, a.config);
      }, i);
      await page.waitForTimeout(wait);
      await page.reload();
      await page.waitForFunction(() => window.eternalRoses?.stage);
      equal((await config(page)).recipient, `Renata ${i}`, `tras ${wait} ms;`);
      equal(await page.evaluate(() => window.eternalRoses.store.list().length), i + 1, 'estilos guardados;');
    }
  });

  await s.test('oculta la pestaña y deja de dibujar', async () => {
    const frames = () => page.evaluate(() => new Promise((ok) => { let n = 0; const off = window.eternalRoses.stage.engine.on('frame', () => n++); setTimeout(() => { off(); ok(n); }, 800); }));
    await page.evaluate(() => window.eternalRoses.stage.engine.play());
    assert((await frames()) > 0, 'no dibuja estando visible');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(200);
    equal(await frames(), 0, 'oculta;');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert((await frames()) > 0, 'no se reanuda');
  });

  await s.test('recupera la escena si el sistema quita el contexto gráfico', async () => {
    const ok = await page.evaluate(async () => {
      const e = window.eternalRoses.stage.engine;
      const x = e.renderer.getContext().getExtension('WEBGL_lose_context');
      x.loseContext();
      await new Promise((r) => setTimeout(r, 300));
      x.restoreContext();
      await new Promise((r) => setTimeout(r, 1500));
      return !e.renderer.getContext().isContextLost();
    });
    assert(ok, 'el contexto no volvió');
    s.problems = s.problems.filter((p) => !/Context (Lost|Restored)/i.test(p));
  });
  await page.context().close();
}
