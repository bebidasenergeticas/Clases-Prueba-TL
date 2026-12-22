import { memo, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useTienda, type Calidad } from '../estado/tienda'
import { GUION, DURACION_TOTAL } from '../contenido/guion'
import { BotonIcono, Menu } from './controles'
import { Icono } from './iconos'
import { INICIO, guardar, indicePaso, reloj2, ubicar } from './util'

/** Nueve segmentos proporcionales a la duración. Se pinta por referencia: no re-renderiza con el reloj. */
export const Riel = memo(function Riel({ marcas = true }: { marcas?: boolean }) {
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tramos = [...caja.current!.children] as HTMLElement[]
    const pintar = (s: { escena: number; tVisible: number }) => tramos.forEach((el, i) => {
      const f = i < s.escena ? 1 : i > s.escena ? 0 : Math.min(1, s.tVisible / GUION[i].duracion)
      el.style.setProperty('--avance', f.toFixed(4))
      el.toggleAttribute('data-actual', i === s.escena)
    })
    pintar(useTienda.getState())
    return useTienda.subscribe(pintar)
  }, [])
  return (
    <div className="riel" ref={caja} aria-hidden="true">
      {GUION.map((e) => (
        <div className="tramo" key={e.id} style={{ flexGrow: e.duracion }}>
          <i className="tramo-lleno" />
          {marcas && e.pasos.slice(1).map((p) => <b key={p.id} style={{ left: `${(p.t / e.duracion) * 100}%` }} />)}
        </div>
      ))}
    </div>
  )
})

function LineaTiempo() {
  const pista = useRef<HTMLDivElement>(null), perilla = useRef<HTMLElement>(null)
  const arrastre = useRef<null | { seguia: boolean }>(null)
  const [previa, setPrevia] = useState<null | { x: number; texto: string; t: string }>(null)
  const escena = useTienda((s) => s.escena), irEscena = useTienda((s) => s.irEscena)

  useEffect(() => {
    let seg = -1
    const pintar = (s: { escena: number; tVisible: number }) => {
      const g = INICIO[s.escena] + s.tVisible, el = pista.current!
      perilla.current!.style.left = `${(g / DURACION_TOTAL) * 100}%`
      const n = Math.floor(g)
      if (n === seg) return
      seg = n
      const e = GUION[s.escena]
      el.setAttribute('aria-valuenow', String(n))
      el.setAttribute('aria-valuetext', `Etapa ${s.escena + 1} de 9, ${e.titulo}, paso ${indicePaso(s.escena, s.tVisible) + 1} de ${e.pasos.length}, ${reloj2(g)} de ${reloj2(DURACION_TOTAL)}`)
    }
    pintar(useTienda.getState())
    return useTienda.subscribe(pintar)
  }, [])

  const ir = (g: number) => {
    const d = ubicar(g), s = useTienda.getState()
    if (d.escena === s.escena) s.buscar(d.t); else s.irEscena(d.escena, d.t)
  }
  const leer = (e: PointerEvent) => {
    const r = pista.current!.getBoundingClientRect(), x = Math.max(0, Math.min(r.width, e.clientX - r.left))
    return { x, g: (x / r.width) * DURACION_TOTAL }
  }
  const asomar = (x: number, g: number) => { const d = ubicar(g); setPrevia({ x, texto: GUION[d.escena].titulo, t: reloj2(g) }) }
  const soltar = () => {
    if (arrastre.current?.seguia) useTienda.getState().reproducir()
    arrastre.current = null; setPrevia(null)
  }
  const tecla = (e: KeyboardEvent) => {
    const s = useTienda.getState(), g = INICIO[s.escena] + s.tVisible
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
    const a = { ArrowRight: g + 1, ArrowUp: g + 1, ArrowLeft: g - 1, ArrowDown: g - 1, Home: 0, End: DURACION_TOTAL,
      PageUp: INICIO[Math.min(8, s.escena + 1)], PageDown: INICIO[Math.max(0, s.escena - 1)] }[e.key]
    if (a === undefined) return
    e.preventDefault(); ir(a)
  }
  return (
    <div className="tiempo">
      <div ref={pista} className="pista" role="slider" tabIndex={0} aria-label="Línea de tiempo" aria-valuemin={0} aria-valuemax={DURACION_TOTAL} aria-valuenow={0}
        onKeyDown={tecla}
        onPointerDown={(e) => {
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const s = useTienda.getState(); arrastre.current = { seguia: s.reproduciendo }; s.pausar()
          const { x, g } = leer(e); asomar(x, g); ir(g)
        }}
        onPointerMove={(e) => {
          const { x, g } = leer(e)
          if (arrastre.current) ir(g)
          if (arrastre.current || e.pointerType === 'mouse') asomar(x, g)
        }}
        onPointerUp={soltar} onPointerCancel={soltar}
        onPointerLeave={() => { if (!arrastre.current) setPrevia(null) }}>
        <Riel />
        <i className="perilla" ref={perilla} />
        {previa && <span className="previa" style={{ left: `clamp(70px, ${previa.x}px, calc(100% - 70px))` }}>{previa.texto} <span>{previa.t}</span></span>}
      </div>
      <div className="nombres">
        {GUION.map((e, i) => (
          <button key={e.id} type="button" tabIndex={-1} style={{ flexGrow: e.duracion }} aria-current={i === escena ? 'step' : undefined} data-pasada={i < escena || undefined}
            aria-label={`Ir a la etapa ${i + 1}, ${e.titulo}`} onClick={() => irEscena(i)}>{e.corto}</button>
        ))}
      </div>
    </div>
  )
}

export function usePantallaCompleta(avisar: (m: string) => void) {
  const [llena, setLlena] = useState(false)
  useEffect(() => {
    const f = () => setLlena(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const alternar = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { avisar('Este visor no permite la pantalla completa. Abre la página en su propia pestaña.') }
  }
  return { llena, alternar }
}

const VELOCIDADES = [0.5, 1, 1.5, 2].map((v) => ({ v, texto: `${v}×` })).reverse()
const CALIDADES: { v: Calidad | 'auto'; texto: string; nota: string }[] = [
  { v: 'auto', texto: 'Auto', nota: 'Se adapta a tu equipo' }, { v: 'alta', texto: 'Alta', nota: 'Con tarjeta gráfica dedicada' },
  { v: 'media', texto: 'Equilibrada', nota: 'La mayoría de las computadoras' }, { v: 'ligera', texto: 'Ligera', nota: 'Equipos modestos o celulares' },
]

export function Barra({ pantalla }: { pantalla: { llena: boolean; alternar: () => void } }) {
  const s = useTienda.getState()
  const reproduciendo = useTienda((e) => e.reproduciendo), escena = useTienda((e) => e.escena)
  const velocidad = useTienda((e) => e.velocidad), calidad = useTienda((e) => e.calidad), sonido = useTienda((e) => e.sonido)
  return (
    <nav className="barra superficie" aria-label="Reproducción">
      <div className="barra-izq">
        <BotonIcono n="etapaAnterior" nombre="Etapa anterior" atajo="Mayús ←" onClick={s.anterior} />
        <BotonIcono n={reproduciendo ? 'pausar' : 'reproducir'} nombre={reproduciendo ? 'Pausar' : 'Reproducir'} atajo="espacio" clase="lleno" onClick={s.alternar} t={24} />
        <BotonIcono n="etapaSiguiente" nombre="Etapa siguiente" atajo="Mayús →" onClick={s.siguiente} disabled={escena === GUION.length - 1} />
        <BotonIcono n="reiniciar" nombre="Reiniciar el ciclo" onClick={s.reiniciar} />
      </div>
      <LineaTiempo />
      <div className="barra-der">
        <BotonIcono n={sonido ? 'sonido' : 'silencio'} nombre={sonido ? 'Silenciar' : 'Activar sonido'} atajo="M" onClick={s.alternarSonido} />
        <Menu nombre="Velocidad" valor={velocidad} opciones={VELOCIDADES} onCambio={(v) => { s.fijar({ velocidad: v }); guardar('velocidad', String(v)) }}>
          <span className="velocidad">{velocidad}×</span>
        </Menu>
        <Menu nombre="Calidad de imagen" valor={calidad} opciones={CALIDADES} onCambio={(v) => { s.fijar({ calidad: v }); guardar('calidad', v) }}>
          <Icono n="calidad" />
        </Menu>
        <BotonIcono n={pantalla.llena ? 'reducir' : 'ampliar'} nombre={pantalla.llena ? 'Salir de pantalla completa' : 'Pantalla completa'} atajo="F" clase="ayuda-der b-pantalla" onClick={pantalla.alternar} />
      </div>
    </nav>
  )
}
