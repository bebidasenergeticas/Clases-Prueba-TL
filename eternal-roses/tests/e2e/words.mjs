import { assert, equal } from './kit.mjs';

const WORDS = { recipient: 'Renata', dedication: 'Gracias por cada mañana, cada risa y cada silencio.', sender: 'Mateo', signature: 'Con todo mi amor', date: '2027-02-14' };

/** Dedicatoria y música. */
export default async function wordsAndMusic(s) {
  for (const animation of ['typewriter', 'fade', 'letters', 'light']) {
    await s.test(`dedicatoria: animación ${animation}`, async () => {
      const p = await s.studio({ width: 500, height: 420, config: { flowerCount: 3, ...WORDS, textAnimation: animation } });
      equal((await p.evaluate(() => window.eternalRoses.config.textAnimation)), animation);
      const ink = await p.evaluate(() => {
        const x = window.eternalRoses.stage;
        x.engine.pause();
        const canvas = document.querySelector('.words');
        const small = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const at = (t) => {
          x.engine.seek(t);
          x.engine.render();
          x.frame();
          small.canvas.width = canvas.width;
          small.canvas.height = canvas.height;
          small.drawImage(canvas, 0, 0);
          const d = small.getImageData(0, 0, canvas.width, canvas.height).data;
          let n = 0;
          // Sólo letras: la sombra que las respalda es oscura.
          for (let i = 0; i < d.length; i += 4) if (d[i] > 120) n += d[i + 3];
          return Math.round(n / 255);
        };
        const t0 = x.engine.duration * 0.9;
        return [t0 - 0.5, t0 + 0.8, t0 + x.wordsSeconds * 0.5, t0 + x.wordsSeconds + 1].map(at);
      });
      equal(ink[0], 0, 'antes de tiempo no hay texto;');
      assert(ink[1] > 0 && ink[1] < ink[2] && ink[2] < ink[3], `no aparece poco a poco: ${ink}`);
      await p.context().close();
      return `píxeles de texto ${ink.join(' → ')}`;
    });
  }

  await s.test('música: suena con un toque y se puede silenciar', async () => {
    const p = await s.studio({ width: 420, height: 640, config: { flowerCount: 3, showMusic: true, musicSync: true } });
    await p.evaluate(() => window.eternalRoses.previewGift());
    await p.waitForSelector('.gift-cover.is-ready', { timeout: 40000 });
    await p.click('.gift-cover');
    await p.waitForTimeout(2500);
    const sound = p.locator('.gift [aria-label="Silenciar la música"]');
    assert(await sound.isVisible(), 'falta el botón de sonido');
    // La barra se esconde sola; reaparece al mover el puntero.
    await p.mouse.move(200, 300);
    await p.mouse.move(210, 320);
    await sound.click();
    assert(await p.locator('.gift [aria-label="Activar la música"]').count(), 'no se silencia');
    await p.context().close();
  });
}
