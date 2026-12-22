import { useEffect, useId, useMemo, useState } from 'react'
import { useContabilidad, useTienda } from '../estado/tienda'
import { GUION } from '../contenido/guion'
import { usePaso } from './Subtitulo'
import { Icono } from './iconos'
import { CuerpoFicha, TERMINOS, llano, terminosDeEtapa, type Ficha } from './terminos'

/** Términos de la etapa y buscador de todo el glosario. La ficha se abre debajo de la lista. */
export function PalabrasClave({ escena, titulo = 'Palabras clave' }: { escena: number; titulo?: string }) {
  const c = useContabilidad(), id = useId()
  const [busca, setBusca] = useState(''), [ver, setVer] = useState<Ficha | null>(null)
  const deEtapa = useMemo(() => terminosDeEtapa(escena, c), [escena, c])
  const q = llano(busca.trim())
  const lista = useMemo(() => {
    if (!q) return deEtapa
    const nombre = TERMINOS.filter((f) => llano(f.termino).includes(q))
    return [...nombre, ...TERMINOS.filter((f) => !nombre.includes(f) && llano(f.facil).includes(q))]
  }, [q, deEtapa])
  useEffect(() => setVer(null), [escena])
  const abierta = ver && lista.includes(ver) ? ver : null
  return (
    <section>
      <h3>{titulo}</h3>
      <input className="buscador" type="search" id="buscar-termino" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar en todo el glosario" aria-label="Buscar un término en el glosario" autoComplete="off"
        onKeyDown={(e) => { if (e.key === 'Escape' && busca) { e.preventDefault(); setBusca('') } }} />
      <ul className="palabras">
        {lista.map((f) => <li key={f.termino}><button type="button" className="termino" aria-expanded={abierta === f} aria-controls={id} onClick={() => setVer(abierta === f ? null : f)}>{f.termino}</button></li>)}
      </ul>
      <div id={id} aria-live="polite">{abierta && <div className="ficha-panel" key={abierta.termino}><CuerpoFicha f={abierta} /></div>}</div>
      {q && !lista.length && <p className="nota-panel" role="status">No hay términos con «{busca.trim()}». Prueba con una palabra más corta.</p>}
    </section>
  )
}

export function PanelGuia() {
  const escena = useTienda((s) => s.escena), en = useTienda((s) => s.reproduciendo), paso = usePaso(), c = useContabilidad()
  const s = useTienda.getState(), g = GUION[escena], n = g.pasos.length
  const ultimoPaso = paso === n - 1, fin = ultimoPaso && escena === GUION.length - 1
  const { pregunta, objetivo, errorFrecuente, practica } = g.profesor
  return <>
    <div className="panel-cuerpo guia" key={g.id}>
      <p className="guia-etapa">Etapa {escena + 1} de {GUION.length}: {g.titulo}</p>
      <p className="guia-narracion" aria-hidden="true">{g.pasos[paso].texto(c)}</p>
      {pregunta && <section><h3>Pregunta para el grupo</h3><p className="guia-pregunta">{pregunta}</p></section>}
      <PalabrasClave escena={escena} />
      {objetivo && <section><h3>Objetivo</h3><p>{objetivo}</p></section>}
      {errorFrecuente && <section><h3>Error frecuente</h3><p>{errorFrecuente}</p></section>}
      {practica && <section><h3>Práctica</h3><p>{practica}</p></section>}
    </div>
    <footer className="guia-pie">
      <p role="status">{en ? `Paso ${paso + 1} de ${n} en curso` : fin ? 'Terminó el recorrido' : `Paso ${paso + 1} de ${n} terminado`}</p>
      <div className="fila-botones">
        <button type="button" className="boton alto" disabled={escena === 0 && paso === 0} onClick={s.pasoAnterior}><Icono n="atras" t={20} />Paso anterior</button>
        <button type="button" className={`boton alto ${en ? '' : 'principal'}`} disabled={fin} onClick={s.siguientePaso}>{ultimoPaso ? 'Siguiente etapa' : 'Siguiente paso'}<Icono n="adelante" t={20} /></button>
      </div>
    </footer>
  </>
}
