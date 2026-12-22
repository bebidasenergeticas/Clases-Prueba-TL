import { useEffect, useState } from 'react'
import { GUION, DURACION_TOTAL } from '../contenido/guion'

/** Segundo en que empieza cada escena dentro de la película completa. */
export const INICIO = GUION.map((_, i) => GUION.slice(0, i).reduce((s, e) => s + e.duracion, 0))

export const indicePaso = (escena: number, t: number) => {
  const p = GUION[escena].pasos
  let i = 0
  while (i + 1 < p.length && p[i + 1].t <= t + 0.005) i++   // el modo profesor se detiene 0.01 s antes del siguiente paso
  return i
}

/** Convierte un segundo de la película completa en escena y tiempo local. */
export const ubicar = (global: number) => {
  const g = Math.max(0, Math.min(DURACION_TOTAL, global))
  let i = GUION.length - 1
  while (i > 0 && INICIO[i] > g) i--
  return { escena: i, t: g - INICIO[i] }
}

export const reloj2 = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function useMedia(q: string) {
  const [si, setSi] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q), f = () => setSi(m.matches)
    f(); m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [q])
  return si
}
/** Por debajo de este ancho los paneles son una hoja inferior. */
export const ANGOSTO = '(max-width: 760px)'

export const guardar = (k: string, v: string) => { try { localStorage.setItem('ciclo.' + k, v) } catch { /* sin almacenamiento: no pasa nada */ } }
export const leer = (k: string) => { try { return localStorage.getItem('ciclo.' + k) } catch { return null } }
