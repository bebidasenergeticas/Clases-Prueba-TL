import { describe, expect, it } from 'vitest';
import { cinematicAt, SCENES, sceneAt, spinTime, type CinematicState } from '../../src/animation/Timeline';
import { composeMusicBox, MusicTrack } from '../../src/audio/MusicTrack';
import { FrameGovernor } from '../../src/engine/QualityManager';
import { clockText, elapsedSince, elapsedText, longDate } from '../../src/utils/dates';

describe('cinemática', () => {
  it('tiene seis escenas en orden', () => {
    expect(SCENES).toHaveLength(6);
    expect(SCENES.map((s) => sceneAt(s.start))).toEqual(SCENES.map((s) => s.id));
    expect(sceneAt(1)).toBe('words');
  });

  it('empieza en negro y termina con el ramo completo', () => {
    const a = cinematicAt(0);
    expect([a.fade, a.stems, a.flowers, a.wrapper, a.ribbon]).toEqual([0, 0, 0, 0, 0]);
    const z = cinematicAt(1);
    for (const k of ['fade', 'stems', 'leaves', 'flowers', 'bloom', 'wrapper', 'unfold', 'ribbon', 'dolly', 'spin'] as const) expect(z[k], k).toBeCloseTo(1);
  });

  it('nada retrocede ni salta: cada movimiento es continuo', () => {
    const keys = Object.keys(cinematicAt(0)).filter((k) => k !== 'swirl') as (keyof CinematicState)[];
    let prev = cinematicAt(0);
    for (let i = 1; i <= 600; i++) {
      const now = cinematicAt(i / 600);
      for (const k of keys) {
        expect(now[k], `${k} en ${i / 600}`).toBeGreaterThanOrEqual(prev[k] - 1e-9);
        expect(now[k] - prev[k], `${k} en ${i / 600}`).toBeLessThan(0.06);
      }
      prev = now;
    }
  });

  it('la rotación arranca sin tirón y sigue a velocidad constante', () => {
    expect(spinTime(5, 18)).toBe(0);
    expect(spinTime(18.01, 18) - spinTime(17.99, 18)).toBeCloseTo(0.02, 3);
    expect(spinTime(40, 18) - spinTime(39, 18)).toBeCloseTo(1);
  });
});

describe('fechas', () => {
  it('escribe la fecha en español', () => {
    expect(longDate('2027-02-14')).toBe('14 de febrero de 2027');
    expect(longDate('')).toBe('');
  });

  it('cuenta años, meses y días de calendario', () => {
    const e = elapsedSince('2023-10-31', new Date(2026, 11, 26, 9, 5, 7))!;
    expect([e.years, e.months, e.days]).toEqual([3, 1, 26]);
    expect(elapsedText(e)).toBe('3 años, 1 mes y 26 días');
    expect(clockText(e)).toBe('09:05:07');
  });

  it('maneja el 29 de febrero, el mismo día y las fechas futuras', () => {
    expect(elapsedText(elapsedSince('2024-02-29', new Date(2025, 1, 28))!)).toBe('1 año');
    expect(elapsedText(elapsedSince('2026-12-26', new Date(2026, 11, 26, 10))!)).toBe('hoy');
    const f = elapsedSince('2027-01-05', new Date(2026, 11, 26))!;
    expect([f.future, f.days]).toEqual([true, 10]);
    expect(elapsedSince('', new Date())).toBeNull();
  });
});

describe('caja de música', () => {
  const fake = (channels: number, length: number, rate: number): AudioBuffer => {
    const d = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, length, sampleRate: rate, duration: length / rate, getChannelData: (c: number) => d[c]! } as unknown as AudioBuffer;
  };
  const b = composeMusicBox(fake);

  it('suena sin saturar, dura unos 30 s y el bucle no hace clic', () => {
    expect(b.duration).toBeGreaterThan(25);
    for (const c of [0, 1]) {
      const d = b.getChannelData(c);
      let peak = 0;
      let sum = 0;
      for (const x of d) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
      expect(peak).toBeLessThan(0.97);
      expect(Math.sqrt(sum / d.length)).toBeGreaterThan(0.02);
      expect(Math.abs(d[0]! - d.at(-1)!)).toBeLessThan(0.05);
    }
  });

  it('su energía va de 0 a 1 y sigue los golpes', () => {
    const t = new MusicTrack(b);
    const e = Array.from({ length: 900 }, (_, i) => t.energyAt(i / 30));
    expect(Math.min(...e)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...e)).toBeLessThanOrEqual(1);
    expect(Math.max(...e) - Math.min(...e)).toBeGreaterThan(0.4);
    expect(t.energyAt(1)).toBeCloseTo(t.energyAt(1 + b.duration), 5);
  });
});

describe('gobernador de rendimiento', () => {
  const run = (ms: number, seconds: number): string[] => {
    const g = new FrameGovernor();
    const out: string[] = [];
    for (let t = 0; t < seconds * 1000; t += ms) { const a = g.sample(ms); if (a) out.push(a); }
    return out;
  };
  it('no toca nada cuando todo va fluido', () => expect(run(16, 20)).toEqual([]));
  it('baja primero la resolución y luego la calidad', () => {
    const acts = run(60, 40);
    expect(acts[0]).toBe('resize');
    expect(acts).toContain('downgrade');
    expect(acts.indexOf('downgrade')).toBeGreaterThan(acts.indexOf('resize'));
  });
  it('ignora la pausa de una pestaña oculta', () => expect(run(5000, 60)).toEqual([]));
});
