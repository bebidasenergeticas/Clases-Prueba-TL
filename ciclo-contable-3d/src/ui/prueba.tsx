// Arnés de desarrollo: fondo que simula la ciudad y un reloj mínimo. No forma parte de la experiencia final.
import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { reloj, useTienda } from '../estado/tienda'
import { GUION } from '../contenido/guion'
import { Interfaz } from './Interfaz'

const q = new URLSearchParams(location.search)
document.documentElement.dataset.luz = q.get('luz') ?? 'dia'
;(window as unknown as Record<string, unknown>).T = useTienda

function Fondo() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, pintar = () => {
      const n = document.documentElement.dataset.luz === 'noche', w = (c.width = innerWidth), h = (c.height = innerHeight), x = c.getContext('2d')!
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, n ? '#141a24' : '#f3f6fa'); g.addColorStop(1, n ? '#0c1016' : '#c9d5e3'); x.fillStyle = g; x.fillRect(0, 0, w, h)
      const cx = w * 0.56, cy = h * 0.54, R = Math.min(w, h * 1.5) * 0.45
      x.fillStyle = n ? '#1d232c' : '#2a3038'; x.beginPath(); x.ellipse(cx, cy, R, R * 0.5, 0, 0, 7); x.fill()
      x.strokeStyle = '#3a7bff'; x.lineWidth = 4; x.beginPath(); x.ellipse(cx, cy, R * 0.82, R * 0.41, 0, 0, 7); x.stroke()
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 - 1.5, bx = cx + Math.cos(a) * R * 0.66, by = cy + Math.sin(a) * R * 0.33, s = R * 0.13; x.fillStyle = n ? '#8e9bab' : '#fff'; x.fillRect(bx - s / 2, by - s * 1.5, s, s * 1.5); x.fillStyle = n ? '#5d6978' : '#d5dee8'; x.fillRect(bx + s / 2, by - s * 1.4, s * 0.4, s * 1.4) }
    }
    pintar(); addEventListener('resize', pintar)
    const o = new MutationObserver(pintar); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-luz'] })
    return () => { removeEventListener('resize', pintar); o.disconnect() }
  }, [])
  return <canvas ref={ref} />
}

let antes = performance.now()
setInterval(() => {
  const ahora = performance.now(), dt = (ahora - antes) / 1000, s = useTienda.getState(); antes = ahora
  if (!s.reproduciendo || !s.iniciado) return
  const g = GUION[s.escena], t = reloj.t + dt * s.velocidad
  if (s.modo === 'profesor') {
    const fin = g.pasos.find((p) => p.t > reloj.t + 0.004)?.t ?? g.duracion
    if (t >= fin - 0.01) { reloj.t = fin - 0.01; useTienda.setState({ tVisible: reloj.t, reproduciendo: false }); return }
  }
  if (t >= g.duracion) { if (s.escena < 8) s.irEscena(s.escena + 1); else { reloj.t = g.duracion; s.pausar() } return }
  reloj.t = t; useTienda.setState({ tVisible: t })
}, 100)

createRoot(document.getElementById('raiz')!).render(<StrictMode><Fondo /><Interfaz /></StrictMode>)
