import { useEffect, useMemo, useRef, useState } from 'react'
import { useContabilidad, useTienda } from '../estado/tienda'
import { AJUSTES, AJUSTES_BASE, IMPORTES_BASE, LISTA_AJUSTES, OPERACIONES, contabilizar, saldoDe, validar } from '../motor'
import type { AjusteId, Aviso, Contabilidad, Importes, OperacionId } from '../motor'
import { Cifra } from './controles'
import { conSigno, pesos } from '../kit/formato'

const CAMPOS: Record<OperacionId, { nombre: string; max: number; paso: number }> = {
  capital: { nombre: 'Aportación de capital', max: 100_000, paso: 1_000 },
  compra: { nombre: 'Compra de mercancía', max: 50_000, paso: 1_000 },
  venta: { nombre: 'Venta de mercancía', max: 60_000, paso: 1_000 },
  costo: { nombre: 'Costo de lo vendido', max: 50_000, paso: 1_000 },
  renta: { nombre: 'Pago de renta', max: 20_000, paso: 1_000 },
}
const miles = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
const leer = (s: string) => { const x = s.replace(/[$,\s]/g, ''); return x === '' || !/^-?\d*\.?\d*$/.test(x) ? NaN : Number(x) }

function Campo({ id, valor, vigente, avisos, onCambio }: { id: OperacionId; valor: number; vigente: number; avisos: Aviso[]; onCambio: (n: number) => void }) {
  const { nombre, max, paso } = CAMPOS[id]
  const [texto, setTexto] = useState<string | null>(null)       // solo mientras se escribe
  // Al escribir se espera una pausa: "12000" no debe contabilizar 1, 12, 120 y 1200 en el camino.
  const espera = useRef<{ id: number; v: string } | null>(null)
  const asentar = () => { const e = espera.current; if (!e) return; clearTimeout(e.id); espera.current = null; onCambio(leer(e.v)) }
  const escribir = (v: string) => { setTexto(v); if (espera.current) clearTimeout(espera.current.id); espera.current = { v, id: window.setTimeout(() => ultimo.current(), 450) } }
  const ultimo = useRef(asentar); ultimo.current = asentar
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current.id) }, [])
  const tope = Math.max(max, Number.isFinite(valor) ? valor : 0), bloquea = avisos.some((a) => a.nivel === 'bloquea')
  return (
    <div className="campo" data-mal={bloquea || undefined}>
      <label htmlFor={`importe-${id}`}>{nombre}</label>
      <span className="campo-num">
        <span aria-hidden="true">$</span>
        <input id={`importe-${id}`} type="text" inputMode="decimal" autoComplete="off" value={texto ?? (Number.isFinite(valor) ? miles.format(valor) : '')}
          aria-invalid={bloquea} aria-describedby={avisos.length ? `aviso-${id}` : undefined}
          onFocus={(e) => { setTexto(e.target.value); const el = e.target; requestAnimationFrame(() => el.select()) }}
          onChange={(e) => escribir(e.target.value)}
          onBlur={(e) => { asentar(); if (Number.isFinite(leer(e.target.value))) setTexto(null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
      </span>
      <input type="range" aria-label={`${nombre}, deslizador`} min={0} max={tope} step={paso} value={Number.isFinite(valor) ? valor : 0} aria-valuetext={pesos(valor || 0)}
        style={{ '--p': `${Math.max(0, Math.min(1, (valor || 0) / tope)) * 100}%` } as React.CSSProperties}
        onChange={(e) => { setTexto(null); onCambio(Number(e.target.value)) }} />
      {avisos.length > 0 && <div id={`aviso-${id}`} role="status">{avisos.map((a) => <p key={a.mensaje} className={`aviso-campo ${a.nivel}`}>{a.mensaje}{a.nivel === 'bloquea' && valor !== vigente && ` La ciudad sigue con ${pesos(vigente)}.`}</p>)}</div>}
    </div>
  )
}

const claves = (c: Contabilidad) => {
  const u = c.estados.resultados.utilidad
  return [
    ['Efectivo', saldoDe(c.mayorAjustado, 'efectivo')], ['Inventario', saldoDe(c.mayorAjustado, 'inventario')],
    ['Activo total', c.estados.situacion.totalActivo], ['Pasivo total', c.estados.situacion.totalPasivo],
    ['Capital aportado', saldoDe(c.mayorAjustado, 'capitalAportado')], [u < 0 ? 'Pérdida' : 'Utilidad', u],
    ['Capital contable', c.estados.situacion.totalCapital],
  ] as [string, number][]
}
const BASE = claves(contabilizar(IMPORTES_BASE, AJUSTES_BASE, null))

function Resultados({ congelado }: { congelado: boolean }) {
  const c = useContabilidad(), filas = claves(c)
  const hayCambio = filas.some(([, v], i) => v !== BASE[i][1])
  return (
    <section className="bloque">
      <h3>Cómo queda la empresa</h3>
      {congelado && <p className="nota-panel">La ciudad conserva el último caso válido mientras corriges el importe.</p>}
      <table className="tabla resultados">
        <thead className={hayCambio ? undefined : 'solo-lector'}><tr><th scope="col"><span className="solo-lector">Concepto</span></th><th scope="col">Importe</th><th scope="col">Contra el caso base</th></tr></thead>
        <tbody>{filas.map(([n, v], i) => {
          const d = Math.round((v - BASE[i][1]) * 100) / 100
          return <tr key={i} data-fuerte={[2, 5, 6].includes(i) || undefined}><th scope="row">{n}</th><td><Cifra t={pesos(v)} /></td>{hayCambio && <td className="delta">{d ? <Cifra t={conSigno(d)} /> : 'igual'}</td>}</tr>
        })}</tbody>
      </table>
    </section>
  )
}

function Ajustes() {
  const ajustes = useTienda((s) => s.ajustes), importes = useTienda((s) => s.importes), alternar = useTienda((s) => s.alternarAjuste)
  const [freno, setFreno] = useState<{ id: AjusteId; m: string } | null>(null)
  useEffect(() => setFreno(null), [importes, ajustes])
  const mover = (id: AjusteId) => {
    if (alternar(id)) return
    const b = validar(importes, { ...ajustes, [id]: !ajustes[id] }).find((a) => a.nivel === 'bloquea')
    if (b) setFreno({ id, m: b.mensaje })
  }
  return (
    <section className="bloque">
      <h3>Ajustes de fin de mes</h3>
      <p className="nota-panel">No forman parte del caso base. Enciéndelos para ver qué cambia antes de los estados.</p>
      <ul className="ajustes">
        {LISTA_AJUSTES.map((id) => {
          const a = AJUSTES[id]
          return (
            <li key={id}>
              <button type="button" role="switch" aria-checked={ajustes[id]} aria-describedby={`ajuste-${id}`} onClick={() => mover(id)}>
                <span className="ajuste-nombre">{a.nombre}</span><i className="palanca" aria-hidden="true" />
              </button>
              <p id={`ajuste-${id}`}>{a.situacion} <span className="ajuste-efecto">Ajuste de {pesos(a.importe)}: la utilidad {a.efectoUtilidad < 0 ? 'baja' : 'sube'} {pesos(Math.abs(a.efectoUtilidad))}.</span></p>
              {freno?.id === id && <p className="aviso-campo bloquea" role="alert">{freno.m}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function PanelCaso() {
  const importes = useTienda((s) => s.importes), ajustes = useTienda((s) => s.ajustes), s = useTienda.getState()
  const [borrador, setBorrador] = useState<Importes>(importes), [vuelta, setVuelta] = useState(0)
  useEffect(() => setBorrador(importes), [importes])
  const avisos = useMemo(() => validar(borrador, ajustes), [borrador, ajustes])
  const bloqueado = avisos.some((a) => a.nivel === 'bloquea')
  const cambiar = (id: OperacionId, n: number) => {
    const b = { ...borrador, [id]: Number.isFinite(n) ? Math.round(n * 100) / 100 : n }
    setBorrador(b)
    if (!validar(b, ajustes).some((a) => a.nivel === 'bloquea')) s.aplicarImportes(b)
  }
  const esBase = !bloqueado && OPERACIONES.every((o) => borrador[o] === IMPORTES_BASE[o]) && LISTA_AJUSTES.every((a) => !ajustes[a])
  const generales = avisos.filter((a) => a.campo === null)
  return (
    <div className="panel-cuerpo">
      <section className="bloque" key={vuelta}>
        <p className="nota-panel">Cambia un importe y la ciudad vuelve a contabilizar todo el mes. Las cinco operaciones son de contado y sin impuestos.</p>
        {OPERACIONES.map((o) => <Campo key={o} id={o} valor={borrador[o]} vigente={importes[o]} avisos={avisos.filter((a) => a.campo === o)} onCambio={(n) => cambiar(o, n)} />)}
        {generales.map((a) => <p key={a.mensaje} className={`aviso-campo ${a.nivel}`} role="status">{a.mensaje}</p>)}
        <button type="button" className="boton ancho" disabled={esBase} onClick={() => { s.restablecerCaso(); setBorrador(IMPORTES_BASE); setVuelta(vuelta + 1) }}>Restablecer el caso base</button>
      </section>
      <Resultados congelado={bloqueado} />
      <Ajustes />
    </div>
  )
}
