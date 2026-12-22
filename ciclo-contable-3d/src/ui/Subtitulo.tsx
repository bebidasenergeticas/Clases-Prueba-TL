import { useCallback, useEffect, useRef, useState } from 'react'
import { useContabilidad, useTienda } from '../estado/tienda'
import { GUION } from '../contenido/guion'
import { indicePaso } from './util'
import { Icono } from './iconos'
import { BotonIcono } from './controles'
import { ConTerminos, CuerpoFicha, type Ficha } from './terminos'

export const usePaso = () => useTienda((s) => indicePaso(s.escena, s.tVisible))

/** Ficha de un término. Se cierra con Escape, con su botón o tocando la ciudad. */
function FichaTermino({ f, seguia, onCerrar }: { f: Ficha; seguia: boolean; onCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => { caja.current?.focus({ preventScroll: true }); caja.current?.querySelector('.ficha-texto')?.scrollTo(0, 0) }, [f])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCerrar() } }
    const fuera = (e: PointerEvent) => { if ((e.target as HTMLElement).tagName === 'CANVAS') onCerrar() }
    addEventListener('keydown', tecla, true); addEventListener('pointerdown', fuera, true)
    return () => { removeEventListener('keydown', tecla, true); removeEventListener('pointerdown', fuera, true) }
  }, [onCerrar])
  return (
    <div ref={caja} className="ficha superficie" role="dialog" aria-labelledby="ficha-titulo" tabIndex={-1}>
      <BotonIcono n="cerrar" nombre="Cerrar" atajo="Esc" clase="ficha-cerrar ayuda-abajo" onClick={onCerrar} />
      <div className="ficha-texto"><CuerpoFicha f={f} id="ficha-titulo" /></div>
      {seguia && <button type="button" className="boton" onClick={onCerrar}><Icono n="reproducir" t={20} />Seguir viendo</button>}
    </div>
  )
}

export function Subtitulo() {
  const escena = useTienda((s) => s.escena), paso = usePaso(), c = useContabilidad()
  const espera = useTienda((s) => s.modo === 'profesor' && !s.reproduciendo && s.panel !== 'guia')
  const siguientePaso = useTienda((s) => s.siguientePaso), reproduciendo = useTienda((s) => s.reproduciendo)
  const [ficha, setFicha] = useState<{ f: Ficha; seguia: boolean; boton: HTMLElement } | null>(null)
  const g = GUION[escena], ultimo = escena === GUION.length - 1 && paso === g.pasos.length - 1

  const abrir = (f: Ficha, boton: HTMLElement) => {
    if (ficha?.f === f) return cerrar()
    const s = useTienda.getState(), seguia = ficha?.seguia || s.reproduciendo
    s.pausar(); setFicha({ f, seguia, boton })
  }
  const viva = useRef(ficha); viva.current = ficha
  const cerrar = useCallback(() => {
    const x = viva.current
    if (!x) return
    setFicha(null)
    if (x.boton.isConnected) x.boton.focus({ preventScroll: true })
    if (x.seguia) useTienda.getState().reproducir()
  }, [])
  // Si la película avanza por otro camino (barra, atajos), la ficha se retira sola.
  useEffect(() => { if (reproduciendo) setFicha(null) }, [reproduciendo])
  useEffect(() => setFicha(null), [escena, paso])

  return (
    <section className="subtitulo" aria-label="Narración">
      {ficha && <FichaTermino f={ficha.f} seguia={ficha.seguia} onCerrar={cerrar} />}
      <div className="placa" aria-live="polite" aria-atomic="true">
        <h2 key={g.id}>{g.titulo}</h2>
        <p key={g.id + paso}><ConTerminos texto={g.pasos[paso].texto(c)} escena={escena} abierto={ficha?.f ?? null} onAbrir={abrir} /></p>
      </div>
      {espera && !ultimo && !ficha && <button type="button" className="boton principal" onClick={siguientePaso}>Siguiente paso<Icono n="adelante" t={18} /></button>}
    </section>
  )
}
