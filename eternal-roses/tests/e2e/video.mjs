import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { assert, equal, out, root } from './kit.mjs';

/** El exportador de video se prueba como módulo, con clips cortos. */
export default async function video(s) {
  const server = await createServer({ root, logLevel: 'error', server: { port: 5288, strictPort: false } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  try {
    const page = await s.studio({ url, offline: false, width: 700, height: 460, config: { flowerCount: 5, recipient: 'Renata', showMusic: true } });
    const clip = (o) =>
      page.evaluate(async (opt) => {
        const { renderVideo, videoSupport } = await import('/src/export/VideoExporter.ts');
        const app = window.eternalRoses;
        if (opt.live) window.VideoEncoder = undefined;
        const support = await videoSupport(opt.format, opt.width, opt.height);
        if (!support) return { support };
        const track = opt.music ? await app.stage.music.track('musicbox') : null;
        app.stage.engine.pause();
        const before = app.stage.engine.time;
        let calls = 0;
        const r = await renderVideo(app.stage.engine, { ...opt, music: track ? { track, volume: 0.6 } : null, onProgress: () => calls++ });
        const v = document.createElement('video');
        v.muted = true;
        v.src = URL.createObjectURL(r.blob);
        await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(`no se puede leer: ${v.error?.message}`)); });
        const actx = new AudioContext();
        let audio = 0;
        try { audio = (await actx.decodeAudioData(await r.blob.arrayBuffer())).duration; } catch { /* sin pista */ }
        const bytes = new Uint8Array(await r.blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { support, method: r.method, codec: r.codec, sound: r.audio, w: v.videoWidth, h: v.videoHeight, d: v.duration, audio, size: r.blob.size, calls, back: app.stage.engine.time === before, b64: btoa(bin) };
      }, o);

    await s.test('WebM cuadro por cuadro, con música', async () => {
      const r = await clip({ format: 'webm', width: 360, height: 640, fps: 12, seconds: 2, music: true });
      equal([r.method, r.w, r.h, r.calls], ['exact', 360, 640, 24]);
      assert(Math.abs(r.d - 2) < 0.15, `dura ${r.d} s`);
      assert(Math.abs(r.audio - 2) < 0.15, `audio de ${r.audio} s`);
      assert(r.back, 'no devuelve la secuencia a donde estaba');
      writeFileSync(`${out}clip.webm`, Buffer.from(r.b64, 'base64'));
      return `${r.codec}, ${Math.round(r.size / 1024)} KB`;
    });

    await s.test('MP4 (H.264)', async () => {
      const r = await clip({ format: 'mp4', width: 360, height: 640, fps: 12, seconds: 1, music: true });
      if (!r.support) return 'NO PROBADO: este Chromium no incluye codificador H.264; la interfaz ofrece WebM';
      equal([r.w, r.h], [360, 640]);
      writeFileSync(`${out}clip.mp4`, Buffer.from(r.b64, 'base64'));
      assert(r.sound === 'aac' || r.sound === 'opus', `sonido: ${r.sound}`);
      return `${r.codec} con ${r.sound}, método ${r.method}, ${Math.round(r.size / 1024)} KB`;
    });

    await s.test('cancelar detiene la exportación', async () => {
      const name = await page.evaluate(async () => {
        const { renderVideo } = await import('/src/export/VideoExporter.ts');
        const a = new AbortController();
        try {
          await renderVideo(window.eternalRoses.stage.engine, { format: 'webm', width: 180, height: 320, fps: 12, seconds: 20, signal: a.signal, onProgress: (p) => p > 0.02 && a.abort() });
          return 'terminó';
        } catch (e) { return e.name; }
      });
      equal(name, 'AbortError');
    });

    await s.test('respaldo con MediaRecorder', async () => {
      const r = await clip({ format: 'webm', width: 180, height: 320, fps: 12, seconds: 2, live: true });
      equal([r.method, r.w, r.h], ['live', 180, 320]);
      return `${r.codec}, ${Math.round(r.size / 1024)} KB`;
    });
    await page.context().close();
  } finally {
    await server.close();
  }
}
