import { gsap } from 'gsap'

/** Segmento: [inicio, duración, ease?, desde?, hasta?]. Un canal puede tener varios segmentos encadenados. */
export type Seg = [number, number, string?, number?, number?]
export type Def = Record<string, Seg | Seg[]>
export type Canales = Record<string, number>

/**
 * Pista de animación: una línea de tiempo GSAP en pausa que mueve canales numéricos.
 * La escena la posiciona con el reloj, así que pausar, retroceder o grabar cuadro a cuadro siempre da lo mismo.
 */
export function crearPista(def: Def) {
  const c: Canales = {}
  const tl = gsap.timeline({ paused: true })
  for (const [k, v] of Object.entries(def)) {
    const segs = (Array.isArray(v[0]) ? v : [v]) as Seg[]
    c[k] = segs[0][3] ?? 0
    for (const [t, d, ease = 'power3.inOut', de = 0, a = 1] of segs)
      tl.fromTo(c, { [k]: de }, { [k]: a, duration: d, ease, immediateRender: false }, t)
  }
  return { en(t: number) { tl.time(Math.min(t, tl.duration())); return c }, matar() { tl.kill() } }
}
export const facil = (nombre: string) => gsap.parseEase(nombre)
export const acota = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t
/** Ruido determinístico por índice. */
export const azar = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x) }
/** Aparece en t0 (dura d) y desaparece en t1. */
export const ventana = (t: number, t0: number, t1 = 1e9, d = 0.5) => acota((t - t0) / d) * (1 - acota((t - t1) / d))
