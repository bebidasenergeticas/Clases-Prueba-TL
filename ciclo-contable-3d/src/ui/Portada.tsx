import { useEffect, useState } from 'react'
import { useTienda } from '../estado/tienda'
import { DURACION_TOTAL } from '../contenido/guion'
import { Icono } from './iconos'

export function Portada({ onPelicula, abriendo }: { onPelicula: () => void; abriendo: boolean }) {
  const iniciado = useTienda((s) => s.iniciado), iniciar = useTienda((s) => s.iniciar)
  const [fuera, setFuera] = useState(iniciado)
  useEffect(() => {
    if (!iniciado) { setFuera(false); return }
    const id = setTimeout(() => setFuera(true), 700)
    return () => clearTimeout(id)
  }, [iniciado])
  if (fuera || (iniciado && abriendo)) return null      // tras la apertura, el fundido es del video y no de la portada
  const min = Math.round(DURACION_TOTAL / 60 * 2) / 2
  return (
    <header className="portada" data-saliendo={iniciado || undefined} inert={iniciado || abriendo}>
      <h1>
        <span className="portada-titulo">El ciclo contable:</span>{' '}
        <span className="portada-resto">de una operación económica a los estados financieros</span>
      </h1>
      <div className="portada-pie">
        <p>Acompaña una venta de Comercial Don Beto por nueve estaciones, durante un mes de operaciones. Dura {Math.floor(min)}{'\u00a0'}minutos{min % 1 ? '\u00a0y\u00a0medio' : ''}.</p>
        <div className="portada-acciones">
          <button type="button" className="boton principal grande" onClick={onPelicula}><Icono n="reproducir" />Ver la película</button>
          <button type="button" className="boton grande" onClick={() => iniciar('profesor')}>Modo profesor</button>
          <button type="button" className="boton grande" onClick={() => iniciar('explorar')}>Explorar libremente</button>
        </div>
      </div>
    </header>
  )
}
