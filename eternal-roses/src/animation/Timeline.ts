import { lerp } from '../utils/math';
import { easeInOutCubic, easeOutCubic, windowed } from './easing';

/** Las seis escenas, como fracción de la duración total. */
export const SCENES = [
  { id: 'void', label: 'El vacío', start: 0 },
  { id: 'birth', label: 'El nacimiento', start: 0.1 },
  { id: 'bloom', label: 'El florecimiento', start: 0.3 },
  { id: 'build', label: 'La construcción', start: 0.52 },
  { id: 'reveal', label: 'La revelación', start: 0.74 },
  { id: 'words', label: 'La dedicatoria', start: 0.9 },
] as const;
export type SceneId = (typeof SCENES)[number]['id'];

export interface CinematicState {
  fade: number;
  motes: number;
  converge: number;
  stems: number;
  leaves: number;
  flowers: number;
  bloom: number;
  wrapper: number;
  unfold: number;
  ribbon: number;
  swirl: number;
  drift: number;
  rays: number;
  figures: number;
  /** Cámara: 1 = encuadre final. */
  dolly: number;
  orbit: number;
  rise: number;
  /** Cuánto se recompone el encuadre para dejar sitio al texto. */
  compose: number;
  /** Momento (0..1) en que empieza el texto. */
  words: number;
  /** Rampa de la rotación del ramo. */
  spin: number;
}

export const WORDS_AT = 0.9;

/**
 * Coreografía como función pura del tiempo: el mismo instante produce siempre
 * la misma imagen. Gracias a eso se puede pausar, saltar entre escenas y
 * exportar video cuadro por cuadro sin depender de la velocidad del equipo.
 */
export function cinematicAt(t: number): CinematicState {
  const w = windowed;
  return {
    fade: w(t, 0, 0.055),
    motes: w(t, 0.0, 0.1),
    converge: w(t, 0.09, 0.46, (x) => x),
    stems: w(t, 0.13, 0.36),
    leaves: w(t, 0.24, 0.47),
    flowers: w(t, 0.29, 0.55, (x) => x),
    bloom: w(t, 0.37, 0.8),
    wrapper: w(t, 0.5, 0.74),
    unfold: w(t, 0.55, 0.82),
    ribbon: w(t, 0.68, 0.86),
    swirl: 1 - w(t, 0.6, 1.0),
    drift: w(t, 0.32, 0.5),
    rays: w(t, 0.45, 0.9),
    figures: w(t, 0.8, 1.0),
    dolly: w(t, 0.06, 0.94, easeInOutCubic),
    orbit: w(t, 0.0, 0.97, easeOutCubic),
    rise: w(t, 0.12, 0.88),
    compose: w(t, 0.78, 0.95),
    words: t,
    spin: w(t, 0.66, 1.0),
  };
}

/** Desplazamientos de cámara respecto al encuadre final. */
export function cameraMove(s: CinematicState): { distance: number; azimuth: number; elevation: number; lift: number } {
  return {
    distance: lerp(0.52, 1, s.dolly),
    azimuth: lerp(-1.25, 0, s.orbit),
    elevation: lerp(-0.2, 0, s.rise),
    lift: lerp(-0.2, 0, s.rise),
  };
}

/** Integral de la rampa `spin`: ángulo recorrido por unidad de velocidad. */
export function spinTime(seconds: number, duration: number): number {
  const a = 0.66 * duration;
  const b = duration;
  if (seconds <= a) return 0;
  const L = b - a;
  const x = Math.min(1, (seconds - a) / L);
  // ∫(0.5 - 0.5·cos πx) dx
  const ramp = L * (0.5 * x - Math.sin(Math.PI * x) / (2 * Math.PI));
  return ramp + Math.max(0, seconds - b);
}

export function sceneAt(t: number): SceneId {
  let id: SceneId = SCENES[0].id;
  for (const s of SCENES) if (t >= s.start) id = s.id;
  return id;
}
