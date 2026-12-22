import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTienda } from '../estado/tienda'
import type { Calidad } from '../estado/tienda'

const NIVELES: Calidad[] = ['ligera', 'media', 'alta']
const DPR: Record<Calidad, number> = { ligera: 1, media: 1.5, alta: 2 }
const capturando = () => (globalThis as { __captura?: boolean }).__captura === true

function nivelInicial(gl: WebGLRenderingContext | WebGL2RenderingContext): number {
  const e = gl.getExtension('WEBGL_debug_renderer_info')
  const r = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).toLowerCase()
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(r)) return 0
  if (/intel/.test(r) && !/arc/.test(r)) return /iris|xe/.test(r) ? 1 : 0
  if (/mali|adreno|powervr|videocore/.test(r)) return 1
  if (/apple|nvidia|geforce|rtx|radeon rx|radeon pro|arc/.test(r)) return 2
  return 1
}

/**
 * Calidad automática con histéresis: baja si dos ventanas seguidas quedan por debajo de 32 cuadros por segundo; sube solo tras cuatro
 * ventanas holgadas y nunca regresa a un nivel que ya falló. Una calidad elegida a mano se respeta siempre.
 */
export function useCalidadAutomatica() {
  const gl = useThree((s) => s.gl), setDpr = useThree((s) => s.setDpr)
  const calidad = useTienda((s) => s.calidad), real = useTienda((s) => s.calidadReal)
  const m = useRef({ nivel: -1, techo: 2, previo: 0, espera: 0, suma: 0, n: 0, malas: 0, buenas: 0 }).current

  useEffect(() => {
    if (calidad !== 'auto') { if (real !== calidad) useTienda.getState().fijar({ calidadReal: calidad }); return }
    if (capturando()) return
    if (m.nivel < 0) m.nivel = m.techo = nivelInicial(gl.getContext())
    if (m.techo < 2) m.techo = Math.max(m.techo, 1)          // una integrada puede ganarse «media», no «alta»
    useTienda.getState().fijar({ calidadReal: NIVELES[m.nivel] })
  }, [calidad, real, gl, m])

  useEffect(() => {
    m.espera = 3; m.suma = m.n = m.malas = m.buenas = 0       // deja compilar sombreadores antes de medir
    if (!capturando()) setDpr(Math.min(window.devicePixelRatio || 1, DPR[real]))
  }, [real, setDpr, m])

  // Mide tiempo real de cuadro (no interviene en ninguna animación).
  useFrame(() => {
    const t = performance.now(), dt = (t - m.previo) / 1000; m.previo = t
    if (calidad !== 'auto' || capturando() || dt > 0.5 || document.hidden) return
    if (m.espera > 0) { m.espera -= dt; return }
    m.suma += dt; m.n++
    if (m.suma < 2) return
    const fps = m.n / m.suma; m.suma = m.n = 0
    m.malas = fps < 32 ? m.malas + 1 : 0; m.buenas = fps > 55 ? m.buenas + 1 : 0
    if (m.malas >= 2 && m.nivel > 0) { m.techo = m.nivel - 1; m.nivel-- }
    else if (m.buenas >= 4 && m.nivel < m.techo) m.nivel++
    else return
    m.malas = m.buenas = 0
    useTienda.getState().fijar({ calidadReal: NIVELES[m.nivel] })
  })
}
