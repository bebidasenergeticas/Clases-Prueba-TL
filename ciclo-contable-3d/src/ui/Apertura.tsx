import { useCallback, useEffect, useRef, useState } from 'react'
import { useTienda } from '../estado/tienda'
import { encenderSonido, sonar } from '../kit/sonido'
import video from '../../modelos/apertura.webm?inline'
import { Icono } from './iconos'

const FUNDIDO = 900        // ms del fundido hacia la escena 1
const PACIENCIA = 2500     // ms de espera a que el video arranque antes de omitirlo

/** Se omite al grabar, con movimiento reducido, en calidad ligera o si no hay video. */
export function hayApertura() {
  const s = useTienda.getState(), w = window as unknown as { __captura?: boolean }
  const ligera = s.calidad === 'ligera' || (s.calidad === 'auto' && s.calidadReal === 'ligera')
  return !w.__captura && !s.movimientoReducido && !ligera && video.length > 2000
}

/** De data: a blob: Safari no reproduce video desde data:, y fetch() está bloqueado dentro del Artifact. */
const aBlob = () => {
  const b = atob(video.slice(video.indexOf(',') + 1)), a = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
  return URL.createObjectURL(new Blob([a], { type: 'video/webm' }))
}

/** Secuencia de apertura. El reloj arranca con iniciar('cine') justo al empezar el fundido final. */
export function Apertura({ onFin }: { onFin: () => void }) {
  const ref = useRef<HTMLVideoElement>(null), boton = useRef<HTMLButtonElement>(null), yendo = useRef(false)
  const [fase, setFase] = useState<'espera' | 'corre' | 'sale'>('espera'), [dur, setDur] = useState(5)

  const salir = useCallback(() => {
    if (yendo.current) return
    yendo.current = true
    useTienda.getState().iniciar('cine')
    setFase('sale')
    setTimeout(() => { ref.current?.pause(); onFin() }, FUNDIDO)
  }, [onFin])

  useEffect(() => {
    const v = ref.current!
    let url = '', cuadro = 0
    try { url = aBlob() } catch { salir(); return }
    v.muted = true; v.src = url
    v.play().catch((e: DOMException) => { if (e.name !== 'AbortError') salir() })
    const vigia = setTimeout(() => { if (v.currentTime === 0) salir() }, PACIENCIA)
    let inicio = 0
    const mira = (ahora: number) => {
      if (v.currentTime > 0 && !inicio) { inicio = ahora; setDur(v.duration || 5); setFase((f) => (f === 'espera' ? 'corre' : f)) }
      // Empieza a salir antes del último cuadro; si el equipo se atrasa, tampoco se alarga.
      if (inicio && (v.currentTime > (v.duration || 5) - FUNDIDO / 1000 || ahora - inicio > (v.duration || 5) * 1000 + 1500)) return salir()
      cuadro = requestAnimationFrame(mira)
    }
    cuadro = requestAnimationFrame(mira)
    // La música corre desde el clic: con un tramo de duración cero solo se programan compases, sin efectos.
    const musica = setInterval(() => { if (useTienda.getState().sonido && !yendo.current) sonar(0, 0, 0, 1) }, 150)
    return () => { clearTimeout(vigia); clearInterval(musica); cancelAnimationFrame(cuadro); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url) }
  }, [salir])

  useEffect(() => {
    boton.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      if (yendo.current || e.ctrlKey || e.metaKey || e.altKey) return
      e.stopPropagation()
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); salir() }
    }
    addEventListener('keydown', tecla, true)
    return () => removeEventListener('keydown', tecla, true)
  }, [salir])

  return (
    <div className="apertura" role="dialog" aria-label="Secuencia de apertura" data-fase={fase} style={{ '--dur': `${dur}s` } as React.CSSProperties} onClick={salir}>
      <video ref={ref} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" onError={() => { if (ref.current?.getAttribute('src')) salir() }} />
      <p className="apertura-titulo" aria-hidden="true">El ciclo contable</p>
      <button ref={boton} type="button" className="apertura-saltar">Saltar<Icono n="etapaSiguiente" t={20} /></button>
    </div>
  )
}

/** Con el clic se enciende la música y se decide si hay apertura. Devuelve false si se entra directo. */
export function empezarPelicula(mostrar: () => void) {
  const s = useTienda.getState()
  if (!hayApertura()) { s.iniciar('cine'); return }
  if (s.sonido) encenderSonido(true)
  mostrar()
}
