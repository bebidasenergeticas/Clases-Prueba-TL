import { useEffect, useMemo, useRef, useState } from 'react'
import { useContabilidad, useTienda } from '../estado/tienda'
import { ERRORES, contabilizar } from '../motor'
import type { Contabilidad, ErrorId } from '../motor'
import { pesos } from '../kit/formato'
import { Cifra } from './controles'
import { Icono } from './iconos'
import { ANGOSTO } from './util'

const LISTA = Object.values(ERRORES)
const medidas = (c: Contabilidad): [string, number][] => [
  ['Suma deudora', c.balanza.totalDeudor], ['Suma acreedora', c.balanza.totalAcreedor], ['Diferencia', Math.abs(c.balanza.diferencia)],
  ['Activo total', c.estados.situacion.totalActivo], ['Resultado', c.estados.resultados.utilidad], ['Capital contable', c.estados.situacion.totalCapital],
]

function Detalle({ id, corregir }: { id: ErrorId; corregir: () => void }) {
  const e = ERRORES[id], mal = useContabilidad(), s = useTienda.getState()
  const bien = useMemo(() => medidas(contabilizar(mal.importes, mal.ajustes, null)), [mal.importes, mal.ajustes])
  const con = medidas(mal)
  const ver = () => { if (matchMedia(ANGOSTO).matches) s.fijar({ panel: null }); s.irEscena(4, 13); s.reproducir() }
  return (
    <div className="detalle" id={`detalle-${id}`}>
      <p>{e.quePaso}</p>
      <p>{e.consecuencia}</p>
      <table className="tabla comparacion">
        <thead><tr><th scope="col"><span className="solo-lector">Concepto</span></th><th scope="col">Correcto</th><th scope="col">Con error</th></tr></thead>
        <tbody>{con.map(([n, v], i) => <tr key={n} data-difiere={v !== bien[i][1] || undefined}><th scope="row">{n}</th><td><Cifra t={pesos(bien[i][1])} /></td><td><Cifra t={pesos(v)} /></td></tr>)}</tbody>
      </table>
      <p><strong>Cómo se corrige.</strong> {e.comoSeCorrige}</p>
      <div className="fila-botones">
        <button type="button" className="boton principal" onClick={corregir}>Corregir el registro</button>
        <button type="button" className="boton" onClick={ver}>Verlo en la balanza</button>
      </div>
    </div>
  )
}

export function PanelErrores() {
  const error = useTienda((s) => s.error), fijar = useTienda((s) => s.fijar), c = useContabilidad(), s0 = useTienda.getState()
  const [hecho, setHecho] = useState<ErrorId | null>(null)
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (error) { setHecho(null); caja.current?.querySelector('[data-activo]')?.scrollIntoView({ block: 'start', behavior: s0.movimientoReducido ? 'auto' : 'smooth' }) }
    else caja.current?.scrollTo({ top: 0 })
  }, [error])
  const grupo = (titulo: string, nota: string, detectable: boolean) => (
    <section className="bloque">
      <h3>{titulo}</h3><p className="nota-panel">{nota}</p>
      <ul className="errores">
        {LISTA.filter((e) => e.detectable === detectable).map((e) => (
          <li key={e.id} data-activo={error === e.id || undefined}>
            <button type="button" aria-expanded={error === e.id} aria-controls={`detalle-${e.id}`} onClick={() => fijar({ error: error === e.id ? null : e.id })}>
              <span>{e.nombre}</span><Icono n="adelante" t={18} />
            </button>
            {error === e.id && <Detalle id={e.id} corregir={() => { fijar({ error: null }); setHecho(e.id) }} />}
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <div className="panel-cuerpo" ref={caja}>
      <div role="status">{hecho && <p className="corregido"><Icono n="listo" t={22} /><span><strong>Registro corregido: {ERRORES[hecho].nombre}.</strong> Sumas iguales por {pesos(c.balanza.totalDeudor)} y resultado de {pesos(c.estados.resultados.utilidad)}.</span></p>}</div>
      {grupo('La balanza lo detecta', 'Las columnas no miden lo mismo: hay que buscar la diferencia.', true)}
      {grupo('La balanza no lo detecta', 'Las sumas son iguales y aun así la información está mal.', false)}
    </div>
  )
}
