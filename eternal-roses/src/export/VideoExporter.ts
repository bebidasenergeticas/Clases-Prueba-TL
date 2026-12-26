import {
  AudioBufferSource, BufferTarget, CanvasSource, canEncodeVideo, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec,
  Mp4OutputFormat, Output, QUALITY_HIGH, QUALITY_VERY_HIGH, WebMOutputFormat, type AudioCodec, type VideoCodec,
} from 'mediabunny';
import type { MusicTrack } from '../audio/MusicTrack';
import type { FlowerEngine } from '../engine/FlowerEngine';
import { layoutWords, loadFonts, paintWords } from '../ui/Dedication';

export type VideoFormat = 'mp4' | 'webm';

export interface VideoOptions {
  width: number;
  height: number;
  fps: number;
  format: VideoFormat;
  /** Duración total en segundos de video. */
  seconds: number;
  music?: { track: MusicTrack; volume: number } | null;
  onProgress?: (done: number) => void;
  signal?: AbortSignal;
}

export interface VideoResult {
  blob: Blob;
  extension: string;
  codec: string;
  /** Códec del sonido, o null si el video quedó sin pista. */
  audio: string | null;
  /** 'exact' = cuadro por cuadro; 'live' = grabado en tiempo real. */
  method: 'exact' | 'live';
}

const VIDEO_CODECS: Record<VideoFormat, VideoCodec[]> = { mp4: ['avc'], webm: ['vp9', 'vp8', 'av1'] };
const AUDIO_CODECS: Record<VideoFormat, AudioCodec[]> = { mp4: ['aac', 'opus'], webm: ['opus', 'vorbis'] };
const RECORDER_TYPES: Record<VideoFormat, string[]> = {
  mp4: ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E', 'video/mp4'],
  webm: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
};

const recorderType = (f: VideoFormat): string | undefined =>
  typeof MediaRecorder === 'undefined' ? undefined : RECORDER_TYPES[f].find((t) => MediaRecorder.isTypeSupported(t));

/** Qué método puede usar este navegador para un formato y tamaño. */
export async function videoSupport(format: VideoFormat, width: number, height: number): Promise<VideoResult['method'] | null> {
  if (typeof VideoEncoder !== 'undefined') {
    for (const c of VIDEO_CODECS[format]) if (await canEncodeVideo(c, { width, height, quality: QUALITY_HIGH })) return 'exact';
  }
  return recorderType(format) && 'captureStream' in HTMLCanvasElement.prototype ? 'live' : null;
}

/** Exporta la secuencia completa: primero intenta el método exacto. */
export async function renderVideo(engine: FlowerEngine, o: VideoOptions): Promise<VideoResult> {
  await loadFonts();
  const method = await videoSupport(o.format, o.width, o.height);
  if (!method) throw new Error(`Este navegador no puede crear ${o.format.toUpperCase()} a ese tamaño. Prueba WebM o una resolución menor.`);
  const before = { time: engine.time, playing: engine.playing, pulse: engine.pulse };
  engine.pause();
  engine.rig.resetUser();
  try {
    return await (method === 'exact' ? encodeFrames(engine, o) : recordLive(engine, o));
  } finally {
    engine.pulse = before.pulse;
    engine.seek(before.time);
    if (before.playing) engine.play();
  }
}

class Cancelled extends Error {
  override name = 'AbortError';
}
const check = (s?: AbortSignal): void => {
  if (s?.aborted) throw new Cancelled('Exportación cancelada');
};

/** Lienzo donde se reúnen el ramo y la dedicatoria de cada cuadro. */
function compositor(engine: FlowerEngine, o: VideoOptions): { canvas: HTMLCanvasElement; region: ReturnType<typeof layoutWords>['region']; draw: (gl: HTMLCanvasElement, render: () => void, t: number) => void } {
  const canvas = document.createElement('canvas');
  canvas.width = o.width;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const c = engine.config;
  let layout = layoutWords(c, o.width, o.height);
  let second = 0;
  const start = Date.now();
  return {
    canvas,
    region: layout.region,
    draw(gl, render, t) {
      engine.seek(t * c.animationSpeed);
      engine.pulse = o.music && c.musicSync ? o.music.track.energyAt(t) : 0;
      render();
      ctx.drawImage(gl, 0, 0);
      if (c.showCounter && Math.floor(t) !== second) {
        second = Math.floor(t);
        layout = layoutWords(c, o.width, o.height, new Date(start + t * 1000));
      }
      paintWords(ctx, c, layout, { time: engine.wordsTime });
    },
  };
}

/** Recorta la pista a la duración del video, con entrada y salida suaves. */
function soundtrack(m: NonNullable<VideoOptions['music']>, seconds: number): AudioBuffer {
  const src = m.track.buffer;
  const n = Math.round(seconds * src.sampleRate);
  const out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: src.sampleRate });
  for (let ch = 0; ch < 2; ch++) {
    const a = src.getChannelData(Math.min(ch, src.numberOfChannels - 1));
    const b = out.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const t = i / src.sampleRate;
      b[i] = a[i % a.length]! * m.volume * Math.min(1, t / 1.2, (seconds - t) / 2.2);
    }
  }
  return out;
}

async function encodeFrames(engine: FlowerEngine, o: VideoOptions): Promise<VideoResult> {
  const quality = o.width * o.height > 2_500_000 ? QUALITY_HIGH : QUALITY_VERY_HIGH;
  const codec = await getFirstEncodableVideoCodec(VIDEO_CODECS[o.format], { width: o.width, height: o.height, quality });
  if (!codec) throw new Error('El codificador de video no está disponible.');
  const target = new BufferTarget();
  const format = o.format === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat();
  const output = new Output({ format, target });
  const comp = compositor(engine, o);
  const video = new CanvasSource(comp.canvas, { codec, quality, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: o.fps });
  let audio: AudioBufferSource | null = null;
  let audioCodec: string | null = null;
  if (o.music) {
    const ac = await getFirstEncodableAudioCodec(AUDIO_CODECS[o.format], { numberOfChannels: 2, sampleRate: o.music.track.buffer.sampleRate, quality: QUALITY_HIGH });
    if (ac) {
      audioCodec = ac;
      audio = new AudioBufferSource({ codec: ac, quality: QUALITY_HIGH });
      output.addAudioTrack(audio);
    }
  }
  const total = Math.round(o.seconds * o.fps);
  try {
    await output.start();
    if (audio) {
      await audio.add(soundtrack(o.music!, o.seconds));
      audio.close();
    }
    await engine.capture({ width: o.width, height: o.height, region: comp.region }, async (gl, render) => {
      let breath = performance.now();
      for (let i = 0; i < total; i++) {
        check(o.signal);
        comp.draw(gl, render, i / o.fps);
        await video.add(i / o.fps, 1 / o.fps);
        o.onProgress?.((i + 1) / total);
        // Cede el hilo para que la barra avance y "Cancelar" responda.
        if (performance.now() - breath > 60) {
          await new Promise((r) => setTimeout(r));
          breath = performance.now();
        }
      }
    });
    video.close();
    await output.finalize();
  } catch (e) {
    await output.cancel().catch(() => undefined);
    throw e;
  }
  return { blob: new Blob([target.buffer!], { type: format.mimeType }), extension: o.format, codec, audio: audioCodec, method: 'exact' };
}

/** Respaldo para navegadores sin WebCodecs: graba en tiempo real. */
async function recordLive(engine: FlowerEngine, o: VideoOptions): Promise<VideoResult> {
  const type = recorderType(o.format)!;
  const comp = compositor(engine, o);
  const stream = comp.canvas.captureStream(o.fps);
  let ac: AudioContext | null = null;
  if (o.music) {
    ac = new AudioContext();
    const node = ac.createBufferSource();
    node.buffer = soundtrack(o.music, o.seconds);
    const dest = ac.createMediaStreamDestination();
    node.connect(dest);
    node.start();
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.min(40e6, o.width * o.height * o.fps * 0.16) });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const stopped = new Promise<void>((r) => { rec.onstop = () => r(); });
  try {
    await engine.capture({ width: o.width, height: o.height, region: comp.region }, async (gl, render) => {
      comp.draw(gl, render, 0);
      rec.start(1000);
      const t0 = performance.now();
      for (;;) {
        check(o.signal);
        const now = await new Promise<number>((r) => requestAnimationFrame(r));
        const t = (now - t0) / 1000;
        if (t >= o.seconds) break;
        comp.draw(gl, render, Math.max(0, t));
        o.onProgress?.(t / o.seconds);
      }
    });
  } finally {
    if (rec.state !== 'inactive') rec.stop();
    void ac?.close();
  }
  await stopped;
  stream.getTracks().forEach((t) => t.stop());
  return { blob: new Blob(parts, { type: type.split(';')[0] }), extension: o.format, codec: type, audio: o.music ? type : null, method: 'live' };
}
