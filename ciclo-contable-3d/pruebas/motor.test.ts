import { describe, expect, it, vi } from 'vitest'
import { AJUSTES, AJUSTES_BASE, CUENTAS, ERRORES, IMPORTES_BASE, aperturaDe, asientoDe, contabilizar, diferenciaCerrada, excesoCompensado, saldoDe, validar } from '../src/motor'
import type { AjustesActivos, Contabilidad, ErrorId, Importes, Poliza } from '../src/motor'
import { COMBINACIONES, TODOS, cent, escenarios } from './apoyo'

vi.setConfig({ testTimeout: 60_000 }) // decenas de miles de ciclos: en un equipo ocupado pasan de 5 s

const base = () => contabilizar(IMPORTES_BASE, AJUSTES_BASE, null)
const lados = (ps: Poliza[]) => { const m = ps.flatMap((p) => p.movimientos); return [m.reduce((s, x) => s + cent(x.debe), 0), m.reduce((s, x) => s + cent(x.haber), 0)] }
const errores = Object.keys(ERRORES) as ErrorId[]
const casos = escenarios(2000)
/** Comprueba sin crear miles de aserciones: junta las fallas con su escenario. */
const cumple = (reglas: Record<string, boolean>, contexto: unknown, fallas: unknown[]) => { for (const [r, ok] of Object.entries(reglas)) if (!ok) fallas.push({ r, contexto }) }

describe('caso base', () => {
  it('produce exactamente las cifras validadas', () => {
    const c = base(), s = c.estados.situacion
    expect(saldoDe(c.mayor, 'efectivo')).toBe(52_000)
    expect(saldoDe(c.mayor, 'inventario')).toBe(4_000)
    expect(s.totalActivo).toBe(56_000)
    expect(s.totalPasivo).toBe(0)
    expect(saldoDe(c.mayor, 'capitalAportado')).toBe(50_000)
    expect(c.estados.resultados).toMatchObject({ ventas: 15_000, costoVentas: 6_000, utilidadBruta: 9_000, gastosTotales: 3_000, utilidad: 6_000 })
    expect(s.totalCapital).toBe(56_000)
    expect(c.balanza).toMatchObject({ totalDeudor: 65_000, totalAcreedor: 65_000, diferencia: 0, cuadra: true })
    expect(c.estados.flujos).toMatchObject({ netoOperacion: 2_000, netoInversion: 0, netoFinanciamiento: 50_000, saldoFinal: 52_000, concilia: true })
    expect(c.estados.cambios).toEqual({ inicial: 0, aportaciones: 50_000, resultado: 6_000, final: 56_000 })
  })
  it('registra las cinco pólizas con tipo, fecha y cuentas correctas', () => {
    expect(base().polizas.map((p) => [p.folio, p.tipo, p.fecha, p.movimientos[0].cuenta, p.movimientos[0].debe, p.movimientos[1].cuenta, p.movimientos[1].haber])).toEqual([
      ['I-1', 'Ingreso', '1 de marzo', 'efectivo', 50_000, 'capitalAportado', 50_000],
      ['E-1', 'Egreso', '3 de marzo', 'inventario', 10_000, 'efectivo', 10_000],
      ['I-2', 'Ingreso', '10 de marzo', 'efectivo', 15_000, 'ventas', 15_000],
      ['D-1', 'Diario', '10 de marzo', 'costoVentas', 6_000, 'inventario', 6_000],
      ['E-2', 'Egreso', '28 de marzo', 'renta', 3_000, 'efectivo', 3_000],
    ])
  })
  it('sin ajustes, la balanza ajustada es igual a la balanza', () => { const c = base(); expect(c.balanzaAjustada).toEqual(c.balanza); expect(c.polizasAjuste).toEqual([]) })
  it('cierra ingresos y gastos, y abre abril con saldos permanentes', () => {
    const c = base()
    expect(c.cierre.balanzaPosterior.filas.map((f) => [f.cuenta.id, f.saldo])).toEqual([['efectivo', 52_000], ['inventario', 4_000], ['capitalAportado', 50_000], ['utilidadEjercicio', 6_000]])
    const [d, h] = lados([aperturaDe(c)]); expect([d, h]).toEqual([5_600_000, 5_600_000])
  })
  it('es determinístico y no modifica sus entradas', () => {
    const i = Object.freeze({ ...IMPORTES_BASE }), a = Object.freeze({ ...TODOS }), antes = JSON.stringify(AJUSTES)
    expect(JSON.stringify(contabilizar(i, a, 'compensados'))).toBe(JSON.stringify(contabilizar(i, a, 'compensados')))
    expect(JSON.stringify(AJUSTES)).toBe(antes)
    expect(base()).toEqual(base())
  })
  it('los nombres cortos caben en las placas 3D', () => { for (const c of Object.values(CUENTAS)) expect(c.corto.length).toBeLessThanOrEqual(12) })
})

function reglasCorrectas(i: Importes, a: AjustesActivos, c: Contabilidad) {
  const e = c.estados, s = e.situacion, todas = [...c.polizas, ...c.polizasAjuste]
  const efecto = Object.values(AJUSTES).reduce((t, x) => t + (a[x.id] ? cent(x.efectoUtilidad) : 0), 0)
  const caja = todas.flatMap((p) => p.movimientos).reduce((t, m) => t + (m.cuenta === 'efectivo' ? cent(m.debe) - cent(m.haber) : 0), 0)
  return {
    'cada póliza cuadra': [...todas, ...c.cierre.polizas, aperturaDe(c)].every((p) => { const [d, h] = lados([p]); return d === h }),
    'balanza cuadra': c.balanza.cuadra && c.balanza.sumaCargos === c.balanza.sumaAbonos,
    'balanza ajustada cuadra': c.balanzaAjustada.cuadra,
    'activo = pasivo + capital': cent(s.totalActivo) === cent(s.totalPasivo) + cent(s.totalCapital) && s.cuadra,
    'flujos concilian': cent(e.flujos.saldoFinal) === caja && cent(saldoDe(c.mayorAjustado, 'efectivo')) === caja && e.flujos.concilia,
    'utilidad': cent(e.resultados.utilidad) === cent(i.venta) - cent(i.costo) - cent(i.renta) + efecto,
    'capital final': cent(e.cambios.final) === cent(e.cambios.inicial) + cent(i.capital) + cent(e.cambios.resultado) && e.cambios.final === s.totalCapital,
    'temporales en cero': c.cierre.mayorPosterior.every((m) => !m.cuenta.temporal || m.saldo === 0),
    'posterior solo permanentes y cuadra': c.cierre.balanzaPosterior.cuadra && c.cierre.balanzaPosterior.filas.every((f) => !f.cuenta.temporal),
    'resultado llega a capital': saldoDe(c.cierre.mayorPosterior, 'utilidadEjercicio') === e.resultados.utilidad,
    'sin marcas de error': todas.every((p) => p.movimientos.every((m) => !m.erroneo)),
  }
}

describe('invariantes', () => {
  it('se cumplen en 2,000 escenarios × 16 combinaciones de ajustes', () => {
    const fallas: unknown[] = []; let perdidas = 0, n = 0
    for (const i of casos) for (const a of COMBINACIONES) {
      const c = contabilizar(i, a, null); n++; if (c.estados.resultados.utilidad < 0) perdidas++
      cumple(reglasCorrectas(i, a, c), { i, a }, fallas)
    }
    expect(fallas.slice(0, 3)).toEqual([]); expect(n).toBe(32_000); expect(perdidas).toBeGreaterThan(1_000)
  })
})

describe('ajustes', () => {
  it.each([
    ['depreciacion', 1_000, -1_000, 'depreciacion', 'depAcumulada'], ['energia', 1_000, -1_000, 'energia', 'acreedores'],
    ['seguro', 1_000, -1_000, 'seguros', 'anticipados'], ['servicio', 2_000, 2_000, 'clientes', 'ingresosServicios'],
  ] as const)('%s: importe, efecto y cuentas', (id, importe, efecto, debe, haber) => {
    const a = AJUSTES[id], c = contabilizar(IMPORTES_BASE, { ...AJUSTES_BASE, [id]: true }, null)
    expect([a.importe, a.efectoUtilidad, a.poliza.tipo, a.poliza.dia]).toEqual([importe, efecto, 'Diario', 31])
    expect(a.poliza.movimientos).toEqual([{ cuenta: debe, debe: importe, haber: 0 }, { cuenta: haber, debe: 0, haber: importe }])
    expect(c.estados.resultados.utilidad).toBe(6_000 + efecto)
    // La póliza de ajuste no mueve efectivo; solo lo hace su antecedente.
    expect(saldoDe(c.mayorAjustado, 'efectivo')).toBe(saldoDe(c.mayor, 'efectivo'))
  })
  it('todos juntos: equipo en inversión, contracuenta en negativo y folios del caso base intactos', () => {
    const c = contabilizar(IMPORTES_BASE, TODOS, null), s = c.estados.situacion
    expect(c.estados.flujos.inversion).toEqual([{ cuenta: 'equipo', concepto: 'Compra de equipo de reparto', importe: -24_000 }])
    expect(c.estados.flujos).toMatchObject({ netoOperacion: -10_000, saldoFinal: 16_000, concilia: true })
    expect(c.estados.resultados.utilidad).toBe(5_000)
    expect(c.balanzaAjustada).toMatchObject({ totalDeudor: 69_000, totalAcreedor: 69_000 })
    expect(s.activos.find((r) => r.cuenta === 'depAcumulada')?.importe).toBe(-1_000)
    expect([s.totalActivo, s.totalPasivo, s.totalCapital]).toEqual([56_000, 1_000, 55_000])
    expect(c.polizas.map((p) => p.folio)).toEqual(['I-1', 'E-A1', 'E-A2', 'E-1', 'I-2', 'D-1', 'E-2'])
  })
})

describe('errores simulados', () => {
  it('detectable ⇔ descuadra, siempre con efecto y con cierre consistente', () => {
    const fallas: unknown[] = []; let n = 0
    for (const [k, i] of casos.entries()) for (const error of errores) {
      const a = COMBINACIONES[k % 16], c = contabilizar(i, a, error), ok = contabilizar(i, a, null)
      const enCero = error === 'compensados' ? excesoCompensado(i) === 0 : i[ERRORES[error].operacion] === 0
      if (enCero) continue
      n++
      const s = c.estados.situacion
      cumple({
        'detectable ⇔ descuadra': ERRORES[error].detectable === !c.balanza.cuadra,
        'ajustada conserva la diferencia': c.balanzaAjustada.diferencia === c.balanza.diferencia,
        'situación muestra la diferencia': s.diferencia === c.balanza.diferencia && s.cuadra === c.balanza.cuadra,
        'tiene efecto en el mayor': JSON.stringify(c.mayor.map((m) => [m.cuenta.id, m.saldo])) !== JSON.stringify(ok.mayor.map((m) => [m.cuenta.id, m.saldo])),
        'marca el movimiento': (error === 'omisionTotal') === !c.mayor.some((m) => m.movimientos.some((x) => x.erroneo)),
        'temporales en cero': c.cierre.mayorPosterior.every((m) => !m.cuenta.temporal || m.saldo === 0),
        'posterior conserva la diferencia': c.cierre.balanzaPosterior.diferencia === c.balanza.diferencia,
        'flujos concilian': c.estados.flujos.concilia,
      }, { i, a, error }, fallas)
    }
    expect(fallas.slice(0, 3)).toEqual([]); expect(n).toBeGreaterThan(10_000)
  })
  it.each([
    // error, diferencia, utilidad, activo
    ['abonoOmitido', 15_000, -9_000, 56_000], ['importeDistinto', 1_000, 6_000, 57_000], ['omisionTotal', 0, 9_000, 59_000],
    ['cuentaEquivocada', 0, 9_000, 59_000], ['compensados', 0, 7_000, 57_000], ['criterioIncorrecto', 0, 56_000, 56_000],
  ] as const)('%s en el caso base', (error, diferencia, utilidad, activo) => {
    const c = contabilizar(IMPORTES_BASE, AJUSTES_BASE, error)
    expect([c.balanza.diferencia, c.estados.resultados.utilidad, c.estados.situacion.totalActivo]).toEqual([diferencia, utilidad, activo])
  })
  it('las diferencias son cerradas: importes en miles dan errores en miles, sin rebasar el importe', () => {
    expect([3_000, 10_000, 15_000, 100_000, 2_000].map(diferenciaCerrada)).toEqual([1_000, 1_000, 1_000, 10_000, 1_000])
    expect(contabilizar(IMPORTES_BASE, AJUSTES_BASE, 'importeDistinto').polizas.at(-1)!.movimientos[1]).toEqual({ cuenta: 'efectivo', debe: 0, haber: 2_000, erroneo: true })
    for (const x of [0.01, 0.5, 900, 1_000, 1_999.99]) { expect(diferenciaCerrada(x)).toBeGreaterThan(0); expect(diferenciaCerrada(x)).toBeLessThanOrEqual(x) }
    expect(diferenciaCerrada(0)).toBe(0)
    const abiertas = new Set<string>()
    for (let k = 2; k <= 60; k++) for (const e of [null, ...errores]) {
      const c = contabilizar({ capital: 200_000, compra: k * 1_000, venta: k * 2_000, costo: k * 1_000, renta: k * 1_000 }, TODOS, e)
      for (const m of [...c.polizas, ...c.polizasAjuste, ...c.cierre.polizas].flatMap((p) => p.movimientos)) if ((m.debe + m.haber) % 1_000) abiertas.add(`${e} ${k} ${m.cuenta} ${m.debe + m.haber}`)
    }
    expect([...abiertas]).toEqual([])
  })
  it('asientoDe devuelve la póliza correcta para comparar', () => {
    expect(asientoDe('renta').movimientos).toEqual([{ cuenta: 'renta', debe: 3_000, haber: 0 }, { cuenta: 'efectivo', debe: 0, haber: 3_000 }])
    expect(asientoDe('venta', { ...IMPORTES_BASE, venta: 20_000 }).movimientos[1].haber).toBe(20_000)
  })
})

describe('pérdidas', () => {
  it('el resultado queda como saldo deudor y reduce el capital', () => {
    const c = contabilizar({ ...IMPORTES_BASE, venta: 8_000 }, AJUSTES_BASE, null)
    expect(c.estados.resultados.utilidad).toBe(-1_000)
    expect(c.cierre.polizas[2].movimientos).toEqual([{ cuenta: 'utilidadEjercicio', debe: 1_000, haber: 0 }, { cuenta: 'resumen', debe: 0, haber: 1_000 }])
    const r = c.cierre.mayorPosterior.find((m) => m.cuenta.id === 'utilidadEjercicio')!
    expect([r.saldo, r.saldoDeudor, r.saldoAcreedor]).toEqual([-1_000, 1_000, 0])
    expect(c.cierre.balanzaPosterior).toMatchObject({ totalDeudor: 50_000, totalAcreedor: 50_000, cuadra: true })
    expect(c.estados.situacion.capital.at(-1)).toMatchObject({ concepto: 'Pérdida del ejercicio', importe: -1_000 })
  })
  it('resultado cero y todos los importes en cero no rompen el ciclo', () => {
    for (const i of [{ ...IMPORTES_BASE, venta: 9_000 }, { capital: 0, compra: 0, venta: 0, costo: 0, renta: 0 }]) for (const e of [null, ...errores]) {
      const c = contabilizar(i, AJUSTES_BASE, e); expect(c.cierre.polizas).toHaveLength(3); expect(c.estados.flujos.concilia).toBe(true)
    }
  })
})

describe('validar', () => {
  const con = (p: Partial<Importes>, a?: AjustesActivos) => validar({ ...IMPORTES_BASE, ...p }, a).map((x) => `${x.nivel}:${x.campo}`)
  it('acepta el caso base sin avisos', () => expect(con({})).toEqual([]))
  it.each([[-1], [NaN], [Infinity], [10_000_000.01], [undefined], ['5']])('bloquea %s', (v) => expect(con({ venta: v as number })).toEqual(['bloquea:venta']))
  it('acepta el máximo exacto', () => expect(con({ capital: 10_000_000 })).toEqual([]))
  it('bloquea costo mayor que compra', () => { expect(con({ costo: 10_000.01 })).toEqual(['bloquea:costo']); expect(con({ costo: 10_000 })).not.toContain('bloquea:costo') })
  it('bloquea efectivo negativo en la fecha en que ocurre', () => {
    expect(con({ capital: 9_999 })).toEqual(['bloquea:compra'])            // el 3 de marzo, aunque la venta posterior alcanzaría
    expect(con({ renta: 55_000.01 })).toEqual(['bloquea:renta'])
    expect(con({ renta: 55_000 })).toEqual(['advierte:null'])
  })
  it('considera los antecedentes de los ajustes activos', () => {
    expect(con({ capital: 30_000 }).some((x) => x.startsWith('bloquea'))).toBe(false)
    expect(con({ capital: 30_000 }, TODOS)).toEqual(['bloquea:null'])
    expect(con({ capital: 45_000 }, TODOS)).toEqual(['bloquea:compra'])
    expect(con({}, TODOS)).toEqual([])
  })
  it('advierte sin bloquear: pérdida, venta bajo el costo e importes en cero', () => {
    expect(con({ venta: 5_000 })).toEqual(['advierte:venta', 'advierte:null'])
    expect(con({ renta: 0 })).toEqual(['advierte:renta'])
    expect(con({ renta: 9_000 })).toEqual([])
    expect(con({ renta: 9_000 }, { ...AJUSTES_BASE, energia: true })).toEqual(['advierte:null'])
  })
  it('contabilizar rechaza importes que no pasaron la validación', () => expect(() => contabilizar({ ...IMPORTES_BASE, venta: NaN }, AJUSTES_BASE, null)).toThrow(RangeError))
})
