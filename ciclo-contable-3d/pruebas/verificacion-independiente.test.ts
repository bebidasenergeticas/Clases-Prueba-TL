// Segunda opinión: recalcula con fórmulas directas, sin pólizas ni mayor, y compara contra el motor.
// Las fórmulas viven aquí a propósito: no importan ninguna función de cálculo del motor.
import { describe, expect, it, vi } from 'vitest'
import { contabilizar } from '../src/motor'
import type { AjustesActivos, Importes } from '../src/motor'
import { COMBINACIONES, escenarios } from './apoyo'

vi.setConfig({ testTimeout: 60_000 })

function formulas(i: Importes, a?: AjustesActivos) {
  const c = (x: number) => BigInt(Math.round(x * 100))
  const si = (x: boolean | undefined, pesos: number) => (x ? c(pesos) : 0n)
  const efectivo = c(i.capital) - c(i.compra) + c(i.venta) - c(i.renta) - si(a?.depreciacion, 24_000) - si(a?.seguro, 12_000)
  const inventario = c(i.compra) - c(i.costo)
  const otrosActivos = si(a?.depreciacion, 23_000) + si(a?.seguro, 11_000) + si(a?.servicio, 2_000)
  const pasivo = si(a?.energia, 1_000)
  const utilidad = c(i.venta) + si(a?.servicio, 2_000) - c(i.costo) - c(i.renta) - si(a?.depreciacion, 1_000) - si(a?.energia, 1_000) - si(a?.seguro, 1_000)
  const n = (x: bigint) => Number(x) / 100
  return {
    efectivo: n(efectivo), inventario: n(inventario), activo: n(efectivo + inventario + otrosActivos), pasivo: n(pasivo),
    capitalAportado: n(c(i.capital)), utilidad: n(utilidad), capitalContable: n(c(i.capital) + utilidad),
    // Lado deudor de la balanza ajustada: activos brutos más costos y gastos.
    balanza: n(efectivo + inventario + otrosActivos + si(a?.depreciacion, 1_000) + c(i.costo) + c(i.renta) + si(a?.depreciacion, 1_000) + si(a?.energia, 1_000) + si(a?.seguro, 1_000)),
  }
}
function delMotor(i: Importes, a: AjustesActivos) {
  const { estados: e, balanzaAjustada: b, mayorAjustado: m } = contabilizar(i, a, null)
  const saldo = (id: string) => m.find((x) => x.cuenta.id === id)?.saldo ?? 0
  return { efectivo: saldo('efectivo'), inventario: saldo('inventario'), activo: e.situacion.totalActivo, pasivo: e.situacion.totalPasivo, capitalAportado: saldo('capitalAportado'), utilidad: e.resultados.utilidad, capitalContable: e.situacion.totalCapital, balanza: b.totalDeudor }
}

describe('verificación independiente', () => {
  const caso: Importes = { capital: 50_000, compra: 10_000, venta: 15_000, costo: 6_000, renta: 3_000 }
  const esperado = { efectivo: 52_000, inventario: 4_000, activo: 56_000, pasivo: 0, capitalAportado: 50_000, utilidad: 6_000, capitalContable: 56_000, balanza: 65_000 }
  it('las fórmulas directas dan las cifras del encargo', () => expect(formulas(caso)).toEqual(esperado))
  it('el motor coincide con las fórmulas en el caso base', () => expect(delMotor(caso, COMBINACIONES[0])).toEqual(formulas(caso)))
  it('también coincide con importes modificados y ajustes', () => {
    const distintos = escenarios(500, 77).flatMap((i) => COMBINACIONES.filter((a) => JSON.stringify(delMotor(i, a)) !== JSON.stringify(formulas(i, a))).map((a) => ({ i, a, motor: delMotor(i, a), formulas: formulas(i, a) })))
    expect(distintos.slice(0, 2)).toEqual([])
  })
})
