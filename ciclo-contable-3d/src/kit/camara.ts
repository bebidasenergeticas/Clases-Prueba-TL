import { gsap } from 'gsap'
import { R, angulo, PASO } from './ciudad'

/** Toma: a partir de `t`, la cámara llega en `d` segundos a `pos` mirando a `mira` (coordenadas locales de la estación). */
export interface Toma { t: number; d: number; pos: [number, number, number]; mira: [number, number, number]; fov?: number; ease?: string }
export interface Cil { a: number; r: number; y: number; ma: number; mr: number; my: number; fov: number }

export function aCil(i: number, x: number, z: number): [number, number] {
  const base = i === 8 ? angulo(8) + PASO / 2 : angulo(i), rr = i === 8 ? 0 : R, zz = rr + z
  return [base + (Math.abs(x) + Math.abs(zz) < 0.01 ? 0 : Math.atan2(x, zz)), Math.hypot(x, zz)]
}
export function pose(i: number, s: Toma): Cil {
  const [a, r] = aCil(i, s.pos[0], s.pos[2]), [ma, mr] = aCil(i, s.mira[0], s.mira[2])
  return { a, r, y: s.pos[1], ma, mr, my: s.mira[1], fov: s.fov ?? 28 }
}
/** Interpolar en cilíndricas hace que la cámara rodee la ciudad en lugar de atravesarla. */
export function pistaCamara(i: number, tomas: Toma[], inicial: Cil) {
  const c: Cil = { ...inicial }, tl = gsap.timeline({ paused: true })
  let antes = inicial
  for (const s of tomas) { const fin = pose(i, s); tl.fromTo(c, { ...antes }, { ...fin, duration: s.d, ease: s.ease ?? 'power2.inOut', immediateRender: false }, s.t); antes = fin }
  return { en(t: number) { tl.time(Math.min(t, tl.duration())); return c }, final: antes }
}
