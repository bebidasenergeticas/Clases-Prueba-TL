import { useEffect, useRef, useState } from 'react'
import { useTienda, type Panel as TipoPanel } from '../estado/tienda'
import { BotonIcono } from './controles'
import { PanelCaso } from './PanelCaso'
import { PanelLibros } from './PanelLibros'
import { PanelErrores } from './PanelErrores'
import { PanelGuia } from './PanelGuia'

const CONTENIDO = {
  caso: { titulo: 'Caso práctico', C: PanelCaso }, libros: { titulo: 'Libros', C: PanelLibros },
  errores: { titulo: 'Simular un error', C: PanelErrores }, guia: { titulo: 'Guía del profesor', C: PanelGuia },
}

export function Panel() {
  const panel = useTienda((s) => s.panel), fijar = useTienda((s) => s.fijar)
  // Se conserva el último contenido mientras la hoja sale.
  const [visto, setVisto] = useState<TipoPanel>(panel)
  const caja = useRef<HTMLElement>(null)
  useEffect(() => {
    if (panel) { setVisto(panel); return }
    const id = setTimeout(() => setVisto(null), 320)
    return () => clearTimeout(id)
  }, [panel])
  const p = panel ?? visto
  const cerrar = () => { const b = document.querySelector<HTMLElement>(`.paneles [data-panel=${panel}]`); fijar({ panel: null }); if (caja.current?.contains(document.activeElement)) b?.focus() }
  const { titulo, C } = p ? CONTENIDO[p] : { titulo: '', C: null }
  return (
    <aside id="panel" ref={caja} className="panel superficie" data-abierto={!!panel || undefined} inert={!panel} aria-label={titulo || 'Panel'}>
      {C && <>
        <header className="panel-cabeza"><h2>{titulo}</h2><BotonIcono n="cerrar" nombre="Cerrar" atajo="Esc" clase="ayuda-abajo" onClick={cerrar} /></header>
        <C key={p} />
      </>}
    </aside>
  )
}
