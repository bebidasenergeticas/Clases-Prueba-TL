import { PalabrasClave } from './PanelGuia'
import { memo, useEffect, useRef, useState } from 'react'
import { useContabilidad, useTienda } from '../estado/tienda'
import { CUENTAS } from '../motor'
import type { Balanza, Contabilidad, CuentaMayor, Movimiento, Poliza, Renglon } from '../motor'
import { pesos } from '../kit/formato'
import { Cifra, Conmutador } from './controles'

const entero = new Intl.NumberFormat('es-MX'), decimal = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** Misma cantidad de decimales en toda la tabla, para que las cifras se alineen. */
const formato = (valores: number[]) => {
  const f = valores.some((v) => !Number.isInteger(v)) ? decimal : entero
  return (n: number, signo = false) => <Cifra t={(n < 0 ? '−' : '') + (signo ? '$' : '') + f.format(Math.abs(n))} />
}
type F = ReturnType<typeof formato>
const lado = (m: Movimiento, i: number) => (m.debe ? 'debe' : m.haber ? 'haber' : i === 0 ? 'debe' : 'haber')

// ───────── Diario
function Diario({ c }: { c: Contabilidad }) {
  const grupos: [string, Poliza[]][] = [['Operaciones del mes', c.polizas], ['Ajustes', c.polizasAjuste], ['Cierre', c.cierre.polizas]]
  const f = formato(grupos.flatMap(([, p]) => p.flatMap((x) => x.movimientos.flatMap((m) => [m.debe, m.haber]))))
  return <>{grupos.filter(([, p]) => p.length).map(([titulo, ps]) => (
    <section className="bloque" key={titulo}>
      <table className="tabla diario">
        <caption>{titulo}</caption>
        <thead><tr><th scope="col">Cuenta</th><th scope="col">Debe</th><th scope="col">Haber</th></tr></thead>
        {ps.map((p) => (
          <tbody key={p.id}>
            <tr className="poliza"><th scope="rowgroup" colSpan={3}><span className="poliza-dato">{p.folio}, {p.fecha}</span>{p.concepto}</th></tr>
            {p.movimientos.map((m, i) => {
              const l = lado(m, i), falta = m.erroneo && !m.debe && !m.haber
              return (
                <tr key={i} data-erroneo={m.erroneo || undefined}>
                  <th scope="row" className={l === 'haber' ? 'sangria' : undefined}>{CUENTAS[m.cuenta].nombre}</th>
                  <td className="debe">{l === 'debe' && f(m.debe)}</td>
                  <td className="haber">{l === 'haber' && (falta ? 'Falta' : f(m.haber))}</td>
                </tr>
              )
            })}
          </tbody>
        ))}
      </table>
    </section>
  ))}</>
}

// ───────── Mayor: cuentas T
function CuentaT({ m, f, sel }: { m: CuentaMayor; f: F; sel: boolean }) {
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => { if (sel) caja.current?.scrollIntoView({ block: 'nearest' }) }, [sel])
  const col = (l: 'debe' | 'haber') => m.movimientos.filter((x) => (l === 'debe' ? x.debe > 0 : x.haber > 0 || (!x.debe && x.erroneo)))
  const deudor = m.saldoDeudor > 0 || (m.saldoAcreedor === 0 && m.cuenta.naturaleza === 'deudora')
  const lista = (l: 'debe' | 'haber') => (
    <div className={`t-lado ${l}`}>
      <span className="solo-lector">{l === 'debe' ? 'Debe' : 'Haber'}</span>
      {col(l).map((x, i) => <span key={i} className="t-mov" data-erroneo={x.erroneo || undefined}><small>{x.folio}</small>{x[l] ? f(x[l]) : 'Falta'}</span>)}
    </div>
  )
  return (
    <div className="cuenta-t" ref={caja} data-sel={sel || undefined}>
      <button type="button" aria-pressed={sel} onClick={() => useTienda.getState().fijar({ cuentaSel: sel ? null : m.cuenta.id })}>{m.cuenta.nombre}</button>
      <div className="t-cuerpo">{lista('debe')}{lista('haber')}</div>
      <div className="t-saldo"><span className={deudor ? 'debe' : ''}>{deudor && f(m.saldoDeudor)}</span><span className={deudor ? '' : 'haber'}>{!deudor && f(m.saldoAcreedor)}</span><span className="solo-lector">saldo {deudor ? 'deudor' : 'acreedor'}</span></div>
    </div>
  )
}
function Mayor({ c }: { c: Contabilidad }) {
  const sel = useTienda((s) => s.cuentaSel)
  const f = formato(c.mayorAjustado.flatMap((m) => m.movimientos.flatMap((x) => [x.debe, x.haber])))
  return (
    <section className="bloque">
      <p className="nota-panel">Cargos a la izquierda, abonos a la derecha. El saldo queda debajo de la línea.{c.polizasAjuste.length > 0 && ' Incluye los ajustes.'}</p>
      <div className="mayor">{c.mayorAjustado.map((m) => <CuentaT key={m.cuenta.id} m={m} f={f} sel={sel === m.cuenta.id} />)}</div>
    </section>
  )
}

// ───────── Balanza
type Corte = 'antes' | 'ajustada' | 'posterior'
const CORTES: { v: Corte; texto: string }[] = [{ v: 'antes', texto: 'Antes' }, { v: 'ajustada', texto: 'Ajustada' }, { v: 'posterior', texto: 'Tras el cierre' }]
const NOTA: Record<Corte, string> = { antes: 'Saldos al terminar de registrar el mes, antes de los ajustes.', ajustada: 'Saldos después de los ajustes. De aquí salen los estados financieros.', posterior: 'Solo quedan cuentas permanentes: las de ingresos y gastos ya están en cero.' }
function TablaBalanza({ b }: { b: Balanza }) {
  const sel = useTienda((s) => s.cuentaSel)
  const f = formato(b.filas.flatMap((x) => [x.saldoDeudor, x.saldoAcreedor]))
  return <>
    <table className="tabla balanza">
      <thead><tr><th scope="col">Cuenta</th><th scope="col">Deudor</th><th scope="col">Acreedor</th></tr></thead>
      <tbody>{b.filas.map((x) => (
        <tr key={x.cuenta.id} data-sel={sel === x.cuenta.id || undefined} data-erroneo={x.movimientos.some((m) => m.erroneo) || undefined}>
          <th scope="row">{x.cuenta.nombre}</th><td className="debe">{x.saldoDeudor > 0 && f(x.saldoDeudor)}</td><td className="haber">{x.saldoAcreedor > 0 && f(x.saldoAcreedor)}</td>
        </tr>))}</tbody>
      <tfoot><tr data-mal={!b.cuadra || undefined}><th scope="row">Sumas</th><td><span className="corte">{f(b.totalDeudor, true)}</span></td><td><span className="corte">{f(b.totalAcreedor, true)}</span></td></tr></tfoot>
    </table>
    <p className={b.cuadra ? 'veredicto' : 'veredicto mal'} role="status">{b.cuadra ? 'Sumas iguales: la balanza cuadra.' : `No cuadra: hay una diferencia de ${pesos(Math.abs(b.diferencia))}.`}</p>
  </>
}
function VistaBalanza({ c }: { c: Contabilidad }) {
  const [corte, setCorte] = useState<Corte>('antes')
  const b = { antes: c.balanza, ajustada: c.balanzaAjustada, posterior: c.cierre.balanzaPosterior }[corte]
  return (
    <section className="bloque">
      <Conmutador clase="interno" etiqueta="Momento de la balanza" opciones={CORTES} valor={corte} onCambio={setCorte} />
      <p className="nota-panel">{NOTA[corte]}{corte === 'ajustada' && !c.polizasAjuste.length && ' Sin ajustes encendidos, es igual a la anterior.'}</p>
      <TablaBalanza b={b} />
    </section>
  )
}

// ───────── Estados financieros
type Fila = [texto: string, importe: number, nivel?: 'suma' | 'total' | 'grupo']
const TablaEstado = ({ titulo, filas }: { titulo: string; filas: Fila[] }) => {
  const f = formato(filas.map((x) => x[1]))
  return (
    <table className="tabla estado">
      <caption>{titulo}<small>Comercial Don Beto, marzo</small></caption>
      <thead className="solo-lector"><tr><th scope="col">Concepto</th><th scope="col">Importe</th></tr></thead>
      <tbody>{filas.map(([t, n, nivel], i) => (
        <tr key={i} className={nivel}><th scope="row" colSpan={nivel === 'grupo' ? 2 : undefined}>{t}</th>{nivel !== 'grupo' && <td>{nivel === 'total' ? <span className="corte">{f(n, true)}</span> : f(n, nivel === 'suma')}</td>}</tr>
      ))}</tbody>
    </table>
  )
}
type EstadoId = 'resultados' | 'situacion' | 'flujos' | 'cambios'
const ESTADOS: { v: EstadoId; texto: string }[] = [{ v: 'resultados', texto: 'Resultados' }, { v: 'situacion', texto: 'Situación' }, { v: 'flujos', texto: 'Efectivo' }, { v: 'cambios', texto: 'Capital' }]
const deRenglon = (r: Renglon): Fila => [r.concepto, r.importe]
const sumar = (r: Renglon[]) => r.reduce((s, x) => s + x.importe, 0)
function VistaEstados({ c }: { c: Contabilidad }) {
  const [ver, setVer] = useState<EstadoId>('resultados')
  const { resultados: r, situacion: s, flujos: j, cambios: k } = c.estados
  const flujo = (t: string, l: Renglon[], n: number): Fila[] => (l.length ? [[t, 0, 'grupo'], ...l.map(deRenglon), ['Flujo neto', n, 'suma']] : [])
  const datos: Record<EstadoId, { titulo: string; filas: Fila[] }> = {
    resultados: { titulo: 'Estado de resultados', filas: [
      ['Ventas', r.ventas], ['Costo de ventas', -r.costoVentas], [r.utilidadBruta < 0 ? 'Pérdida bruta' : 'Utilidad bruta', r.utilidadBruta, 'suma'],
      ...r.otrosIngresos.map(deRenglon), ...r.gastos.map((g): Fila => [g.concepto, -g.importe]),
      [r.utilidad < 0 ? 'Pérdida del ejercicio' : 'Utilidad del ejercicio', r.utilidad, 'total']] },
    situacion: { titulo: 'Estado de situación financiera', filas: [
      ['Activo', 0, 'grupo'], ...s.activos.map(deRenglon), ['Total activo', s.totalActivo, 'total'],
      ['Pasivo', 0, 'grupo'], ...(s.pasivos.length ? s.pasivos.map(deRenglon) : [['Sin deudas', 0] as Fila]), ['Total pasivo', s.totalPasivo, 'suma'],
      ['Capital contable', 0, 'grupo'], ...s.capital.map(deRenglon), ['Total capital contable', s.totalCapital, 'suma'],
      ['Total pasivo y capital', sumar([...s.pasivos, ...s.capital]), 'total']] },
    flujos: { titulo: 'Estado de flujos de efectivo', filas: [
      ...flujo('Operación', j.operacion, j.netoOperacion), ...flujo('Inversión', j.inversion, j.netoInversion), ...flujo('Financiamiento', j.financiamiento, j.netoFinanciamiento),
      ['Saldo al inicio', j.saldoInicial], ['Aumento del periodo', j.incremento], ['Efectivo al final', j.saldoFinal, 'total']] },
    cambios: { titulo: 'Estado de cambios en el capital contable', filas: [
      ['Saldo inicial', k.inicial], ['Aportaciones de los dueños', k.aportaciones], [k.resultado < 0 ? 'Pérdida del ejercicio' : 'Utilidad del ejercicio', k.resultado], ['Capital contable final', k.final, 'total']] },
  }
  return (
    <section className="bloque">
      <Conmutador clase="interno" etiqueta="Estado financiero" opciones={ESTADOS} valor={ver} onCambio={setVer} />
      <TablaEstado {...datos[ver]} />
      {ver === 'situacion' && <p className={s.cuadra ? 'veredicto' : 'veredicto mal'}>{s.cuadra ? `Activo = Pasivo + Capital: ${pesos(s.totalActivo)} = ${pesos(s.totalPasivo)} + ${pesos(s.totalCapital)}.` : `La ecuación no se cumple: faltan o sobran ${pesos(Math.abs(s.diferencia))}.`}</p>}
      {ver === 'flujos' && <p className={j.concilia ? 'veredicto' : 'veredicto mal'}>{j.concilia ? 'Coincide con el saldo de Efectivo en el mayor.' : 'No coincide con el saldo de Efectivo en el mayor.'}</p>}
    </section>
  )
}

type Libro = 'diario' | 'mayor' | 'balanza' | 'estados' | 'glosario'
const LIBROS: { v: Libro; texto: string }[] = [{ v: 'diario', texto: 'Diario' }, { v: 'mayor', texto: 'Mayor' }, { v: 'balanza', texto: 'Balanza' }, { v: 'estados', texto: 'Estados' }, { v: 'glosario', texto: 'Glosario' }]
/** Abre el libro que corresponde a la etapa que se está viendo. */
const libroDe = (escena: number): Libro => (escena <= 2 ? 'diario' : escena === 3 ? 'mayor' : escena === 6 ? 'estados' : 'balanza')

export const PanelLibros = memo(function PanelLibros() {
  const c = useContabilidad(), sel = useTienda((s) => s.cuentaSel), escena = useTienda((s) => s.escena)
  const [libro, setLibro] = useState<Libro>(() => (sel ? 'mayor' : libroDe(useTienda.getState().escena)))
  useEffect(() => { if (sel) setLibro((l) => (l === 'balanza' ? l : 'mayor')) }, [sel])
  return <>
    <Conmutador tipo="pestanas" clase="pestanas" etiqueta="Libros y estados" opciones={LIBROS} valor={libro} onCambio={setLibro} controla="libro" />
    <div className="panel-cuerpo" id="libro" role="tabpanel" aria-label={LIBROS.find((l) => l.v === libro)?.texto} tabIndex={0} key={libro}>
      {libro === 'diario' && <Diario c={c} />}{libro === 'mayor' && <Mayor c={c} />}{libro === 'balanza' && <VistaBalanza c={c} />}{libro === 'estados' && <VistaEstados c={c} />}{libro === 'glosario' && <div className="guia"><PalabrasClave escena={escena} titulo="Palabras de esta etapa" /></div>}
    </div>
  </>
})
