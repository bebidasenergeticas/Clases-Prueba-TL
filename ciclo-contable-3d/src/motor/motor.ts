// Motor contable: puro y determinístico. Trabaja en centavos enteros y entrega pesos.
// Ninguna cifra de los estados está escrita a mano: todo sale de los movimientos del mayor.
//
// Folios: el caso base usa las series I-, E- y D-. Los ejemplos de ajuste llevan la serie "A" (E-A1, D-A1…)
// para que encenderlos o apagarlos no renumere las pólizas del caso base.
import { pesos } from '../kit/formato'
import { CUENTAS, ERRORES, NOMBRE_OPERACION, OPERACIONES, ORDEN_CUENTAS } from './catalogo'
import type {
  AjusteId, AjustesActivos, Aviso, Balanza, Cierre, Contabilidad, CuentaId, CuentaMayor, EfectoAjuste, ErrorId,
  Estados, FlujosEfectivo, Importes, Movimiento, OperacionId, Poliza, Renglon,
} from './tipos'

export { CUENTAS, ERRORES, NOMBRE_OPERACION, OPERACIONES, ORDEN_CUENTAS }

export const IMPORTES_BASE: Importes = { capital: 50_000, compra: 10_000, venta: 15_000, costo: 6_000, renta: 3_000 }
export const AJUSTES_BASE: AjustesActivos = { depreciacion: false, energia: false, seguro: false, servicio: false }
export const LISTA_AJUSTES: AjusteId[] = ['depreciacion', 'energia', 'seguro', 'servicio']
export const IMPORTE_MAXIMO = 10_000_000

const aCentavos = (p: number) => Math.round(p * 100)
/** Suma en centavos enteros; el resultado regresa en pesos. */
const sumar = (xs: number[]) => xs.reduce((s, x) => s + aCentavos(x), 0) / 100
const restar = (a: number, b: number) => (aCentavos(a) - aCentavos(b)) / 100

const cargo = (cuenta: CuentaId, importe: number): Movimiento => ({ cuenta, debe: importe, haber: 0 })
const abono = (cuenta: CuentaId, importe: number): Movimiento => ({ cuenta, debe: 0, haber: importe })

// ───────────────────────── Pólizas de las operaciones ─────────────────────────

type Plantilla = Omit<Poliza, 'movimientos' | 'id' | 'fecha' | 'clase' | 'origen'> & { cargo: CuentaId; abono: CuentaId }
const PLANTILLAS: Record<OperacionId, Plantilla> = {
  capital: { folio: 'I-1', tipo: 'Ingreso', dia: 1, concepto: 'Aportación inicial de los dueños', documento: 'Contrato y comprobante de depósito', cargo: 'efectivo', abono: 'capitalAportado' },
  compra: { folio: 'E-1', tipo: 'Egreso', dia: 3, concepto: 'Compra de mercancía de contado', documento: 'Factura del proveedor', cargo: 'inventario', abono: 'efectivo' },
  venta: { folio: 'I-2', tipo: 'Ingreso', dia: 10, concepto: 'Venta de mercancía de contado', documento: 'Factura de venta', cargo: 'efectivo', abono: 'ventas' },
  costo: { folio: 'D-1', tipo: 'Diario', dia: 10, concepto: 'Costo de la mercancía vendida', documento: 'Nota de salida de almacén', cargo: 'costoVentas', abono: 'inventario' },
  renta: { folio: 'E-2', tipo: 'Egreso', dia: 28, concepto: 'Pago de la renta del local', documento: 'Recibo de renta', cargo: 'renta', abono: 'efectivo' },
}
const fechaDe = (dia: number) => `${dia} de marzo`

/** Póliza correcta de una operación, sin errores simulados. Sirve para comparar "como quedó" contra "como debe ser". */
export function asientoDe(origen: OperacionId, importes: Importes = IMPORTES_BASE): Poliza {
  const { cargo: c, abono: a, ...p } = PLANTILLAS[origen]
  const importe = aCentavos(importes[origen]) / 100
  return { id: origen, ...p, fecha: fechaDe(p.dia), clase: 'operacion', origen, movimientos: [cargo(c, importe), abono(a, importe)] }
}

// ───────────────────────── Ajustes (ejemplos con importes fijos) ─────────────────────────

// Cantidades cerradas: cada mes de uso o de cobertura vale exactamente $1,000.
const EQUIPO_COSTO = 24_000, EQUIPO_MESES = 24                 // supuesto didáctico: sin valor residual, línea recta
const SEGURO_ANUAL = 12_000, SEGURO_MESES = 12
const RECIBO_LUZ = 1_000, ENTREGA = 2_000

const antecedente = (id: AjusteId, folio: string, concepto: string, documento: string, cuenta: CuentaId, importe: number): Poliza => ({
  id: `antecedente-${id}`, folio, tipo: 'Egreso', dia: 1, fecha: fechaDe(1), concepto, documento, clase: 'antecedente', origen: id,
  movimientos: [cargo(cuenta, importe), abono('efectivo', importe)],
})
const ajuste = (
  id: AjusteId, folio: string, nombre: string, tipo: string, situacion: string, concepto: string, documento: string,
  c: CuentaId, a: CuentaId, importe: number, previo: Poliza | null,
): EfectoAjuste => ({
  id, nombre, tipo, situacion, antecedente: previo, importe,
  poliza: { id: `ajuste-${id}`, folio, tipo: 'Diario', dia: 31, fecha: fechaDe(31), concepto, documento, clase: 'ajuste', origen: id, movimientos: [cargo(c, importe), abono(a, importe)] },
  efectoUtilidad: (CUENTAS[a].elemento === 'ingreso' ? importe : 0) - (CUENTAS[c].elemento === 'gasto' ? importe : 0),
})

export const AJUSTES: Record<AjusteId, EfectoAjuste> = {
  depreciacion: ajuste('depreciacion', 'D-A1', 'Depreciación del equipo', 'Depreciación',
    `El equipo de reparto costó ${pesos(EQUIPO_COSTO)} y se usará ${EQUIPO_MESES} meses: a cada mes le toca una parte igual.`,
    'Depreciación de marzo del equipo de reparto', 'Cálculo de depreciación en línea recta',
    'depreciacion', 'depAcumulada', EQUIPO_COSTO / EQUIPO_MESES,
    antecedente('depreciacion', 'E-A1', 'Compra de equipo de reparto de contado', 'Factura del equipo', 'equipo', EQUIPO_COSTO)),
  energia: ajuste('energia', 'D-A2', 'Luz consumida sin pagar', 'Gasto devengado no pagado',
    'La luz de marzo ya se usó, pero el recibo todavía no se paga.',
    'Energía eléctrica consumida en marzo', 'Recibo de luz de marzo', 'energia', 'acreedores', RECIBO_LUZ, null),
  seguro: ajuste('seguro', 'D-A3', 'Seguro pagado por un año', 'Gasto pagado por anticipado',
    `El seguro anual de ${pesos(SEGURO_ANUAL)} se pagó por adelantado: en marzo solo se usó un mes.`,
    'Seguro consumido en marzo', 'Póliza de seguro y cálculo mensual', 'seguros', 'anticipados', SEGURO_ANUAL / SEGURO_MESES,
    antecedente('seguro', 'E-A2', 'Pago anticipado del seguro anual', 'Póliza de seguro y recibo de pago', 'anticipados', SEGURO_ANUAL)),
  servicio: ajuste('servicio', 'D-A4', 'Entrega prestada sin cobrar', 'Ingreso devengado',
    'La entrega a domicilio ya se hizo, pero el cliente todavía no la paga.',
    'Entrega a domicilio prestada en marzo', 'Comprobante de entrega firmado', 'clientes', 'ingresosServicios', ENTREGA, null),
}

// ───────────────────────── Errores simulados ─────────────────────────

/**
 * Tamaño de un error de captura, siempre en cifra cerrada: 10 % del importe con una sola cifra significativa y,
 * desde $2,000, nunca menos de $1,000. Nunca llega a cero ni rebasa el importe.
 */
export function diferenciaCerrada(importe: number): number {
  const c = aCentavos(importe)
  if (c <= 0) return 0
  const diez = Math.max(1, Math.floor(c / 10)), orden = 10 ** (String(diez).length - 1), redonda = Math.floor(diez / orden) * orden
  return (c >= 200_000 ? Math.max(100_000, redonda) : redonda) / 100
}
/** Exceso de los errores compensados: cabe en los dos importes que se alteran. */
export const excesoCompensado = (importes: Importes) => diferenciaCerrada(Math.min(importes.compra, importes.venta))

function aplicarError(polizas: Poliza[], error: ErrorId | null, importes: Importes): Poliza[] {
  if (!error) return polizas
  const cambiar = (origen: OperacionId, f: (cargo: Movimiento, abono: Movimiento) => Movimiento[]) =>
    polizas = polizas.map((p) => (p.origen === origen ? { ...p, movimientos: f(p.movimientos[0], p.movimientos[1]) } : p))
  switch (error) {
    // El renglón se conserva en ceros y marcado para poder señalar el hueco.
    case 'abonoOmitido': cambiar('venta', (c, a) => [c, { ...a, haber: 0, erroneo: true }]); break
    case 'importeDistinto': cambiar('renta', (c, a) => [c, { ...a, haber: restar(a.haber, diferenciaCerrada(a.haber)), erroneo: true }]); break
    case 'omisionTotal': return polizas.filter((p) => p.origen !== 'renta')
    case 'cuentaEquivocada': cambiar('renta', (c, a) => [{ ...c, cuenta: 'inventario', erroneo: true }, a]); break
    case 'criterioIncorrecto': cambiar('capital', (c, a) => [c, { ...a, cuenta: 'ventas', erroneo: true }]); break
    case 'compensados': {
      const extra = excesoCompensado(importes)
      if (extra === 0) break
      cambiar('compra', (c, a) => [{ ...c, debe: sumar([c.debe, extra]), erroneo: true }, a])
      cambiar('venta', (c, a) => [c, { ...a, haber: sumar([a.haber, extra]), erroneo: true }])
    }
  }
  return polizas
}

// ───────────────────────── Mayor y balanza ─────────────────────────

/** Traslada cada línea de las pólizas a su cuenta, sin cambiar de lado. */
export function mayorizar(polizas: Poliza[]): CuentaMayor[] {
  return ORDEN_CUENTAS.flatMap((id) => {
    const movimientos = polizas.flatMap((p) => p.movimientos.filter((m) => m.cuenta === id).map((m) => ({
      polizaId: p.id, folio: p.folio, dia: p.dia, concepto: p.concepto, debe: m.debe, haber: m.haber, ...(m.erroneo ? { erroneo: true } : {}),
    })))
    if (!movimientos.length) return []
    const cuenta = CUENTAS[id], cargos = sumar(movimientos.map((m) => m.debe)), abonos = sumar(movimientos.map((m) => m.haber))
    const neto = restar(cargos, abonos)
    return [{
      cuenta, movimientos, cargos, abonos,
      saldo: cuenta.naturaleza === 'deudora' ? neto : restar(abonos, cargos),
      saldoDeudor: Math.max(0, neto), saldoAcreedor: Math.max(0, restar(abonos, cargos)),
    }]
  })
}

/** Saldo de una cuenta con el signo de su naturaleza; cero si no tuvo movimientos. */
export const saldoDe = (mayor: CuentaMayor[], id: CuentaId) => mayor.find((m) => m.cuenta.id === id)?.saldo ?? 0

export function comprobar(mayor: CuentaMayor[]): Balanza {
  const filas = mayor.filter((m) => m.cargos !== 0 || m.abonos !== 0)
  const totalDeudor = sumar(filas.map((f) => f.saldoDeudor)), totalAcreedor = sumar(filas.map((f) => f.saldoAcreedor))
  const diferencia = restar(totalDeudor, totalAcreedor)
  return { filas, sumaCargos: sumar(filas.map((f) => f.cargos)), sumaAbonos: sumar(filas.map((f) => f.abonos)), totalDeudor, totalAcreedor, diferencia, cuadra: diferencia === 0 }
}

// ───────────────────────── Estados financieros ─────────────────────────

// El destino del dinero se clasifica por la contrapartida de Efectivo (método directo).
const FLUJO: Partial<Record<CuentaId, { grupo: 'operacion' | 'inversion' | 'financiamiento'; concepto: string }>> = {
  ventas: { grupo: 'operacion', concepto: 'Cobros a clientes' },
  inventario: { grupo: 'operacion', concepto: 'Pagos por mercancía' },
  renta: { grupo: 'operacion', concepto: 'Pago de renta' },
  anticipados: { grupo: 'operacion', concepto: 'Pago del seguro anual' },
  equipo: { grupo: 'inversion', concepto: 'Compra de equipo de reparto' },
  capitalAportado: { grupo: 'financiamiento', concepto: 'Aportación de los dueños' },
}

function flujosDe(polizas: Poliza[], efectivo: number): FlujosEfectivo {
  const grupos = { operacion: [] as Renglon[], inversion: [] as Renglon[], financiamiento: [] as Renglon[] }
  for (const p of polizas) {
    const caja = p.movimientos.filter((m) => m.cuenta === 'efectivo')
    if (!caja.length) continue
    const importe = restar(sumar(caja.map((m) => m.debe)), sumar(caja.map((m) => m.haber)))
    const contra = p.movimientos.find((m) => m.cuenta !== 'efectivo')?.cuenta
    const destino = contra && FLUJO[contra]
    if (!contra || !destino) throw new Error(`Movimiento de efectivo sin clasificar en la póliza ${p.folio}`)
    const previo = grupos[destino.grupo].find((r) => r.cuenta === contra)
    if (previo) previo.importe = sumar([previo.importe, importe])
    else grupos[destino.grupo].push({ cuenta: contra, concepto: destino.concepto, importe })
  }
  const neto = (r: Renglon[]) => sumar(r.map((x) => x.importe))
  const netoOperacion = neto(grupos.operacion), netoInversion = neto(grupos.inversion), netoFinanciamiento = neto(grupos.financiamiento)
  const saldoInicial = 0                                         // primer periodo de la empresa
  const incremento = sumar([netoOperacion, netoInversion, netoFinanciamiento]), saldoFinal = sumar([saldoInicial, incremento])
  return { ...grupos, netoOperacion, netoInversion, netoFinanciamiento, saldoInicial, incremento, saldoFinal, concilia: saldoFinal === efectivo }
}

function prepararEstados(mayor: CuentaMayor[], polizas: Poliza[]): Estados {
  const conMovimiento = comprobar(mayor).filas
  const renglones = (elemento: string, excepto?: CuentaId): Renglon[] => conMovimiento
    .filter((m) => m.cuenta.elemento === elemento && m.cuenta.id !== excepto)
    .map((m) => ({ cuenta: m.cuenta.id, concepto: m.cuenta.nombre, importe: m.cuenta.contra ? restar(0, m.saldo) : m.saldo }))
  const total = (r: Renglon[]) => sumar(r.map((x) => x.importe))

  const ventas = saldoDe(mayor, 'ventas'), costoVentas = saldoDe(mayor, 'costoVentas')
  const otrosIngresos = renglones('ingreso', 'ventas'), gastos = renglones('gasto', 'costoVentas')
  const ingresosTotales = sumar([ventas, total(otrosIngresos)]), gastosTotales = total(gastos)
  const utilidad = restar(restar(ingresosTotales, costoVentas), gastosTotales)

  const activos = renglones('activo'), pasivos = renglones('pasivo')
  const capital: Renglon[] = [...renglones('capital'), { cuenta: 'utilidadEjercicio', concepto: utilidad < 0 ? 'Pérdida del ejercicio' : 'Utilidad del ejercicio', importe: utilidad }]
  const totalActivo = total(activos), totalPasivo = total(pasivos), totalCapital = total(capital)
  const diferencia = restar(totalActivo, sumar([totalPasivo, totalCapital]))

  const aportaciones = saldoDe(mayor, 'capitalAportado'), inicial = 0
  return {
    resultados: { ventas, otrosIngresos, ingresosTotales, costoVentas, utilidadBruta: restar(ventas, costoVentas), gastos, gastosTotales, utilidad },
    situacion: { activos, totalActivo, pasivos, totalPasivo, capital, totalCapital, diferencia, cuadra: diferencia === 0 },
    flujos: flujosDe(polizas, saldoDe(mayor, 'efectivo')),
    cambios: { inicial, aportaciones, resultado: utilidad, final: sumar([inicial, aportaciones, utilidad]) },
  }
}

// ───────────────────────── Cierre y apertura ─────────────────────────

/** Movimiento que deja una cuenta en cero: abona su saldo deudor o carga su saldo acreedor. */
const saldar = (m: CuentaMayor): Movimiento => (m.saldoDeudor > 0 ? abono(m.cuenta.id, m.saldoDeudor) : cargo(m.cuenta.id, m.saldoAcreedor))
/** Contrapartida que cuadra un conjunto de movimientos. */
function contrapartida(cuenta: CuentaId, movs: Movimiento[], ladoVacio: 'debe' | 'haber'): Movimiento {
  const neto = restar(sumar(movs.map((m) => m.debe)), sumar(movs.map((m) => m.haber)))
  return neto > 0 || (neto === 0 && ladoVacio === 'haber') ? abono(cuenta, neto) : cargo(cuenta, -neto || 0)
}

function cerrar(polizasPrevias: Poliza[], mayor: CuentaMayor[]): Cierre {
  const poliza = (id: string, folio: string, concepto: string, documento: string, movimientos: Movimiento[]): Poliza =>
    ({ id, folio, tipo: 'Diario', dia: 31, fecha: fechaDe(31), concepto, documento, clase: 'cierre', movimientos })
  const saldarElemento = (e: string) => mayor.filter((m) => m.cuenta.elemento === e && m.saldo !== 0).map(saldar)

  const ingresos = saldarElemento('ingreso'), gastos = saldarElemento('gasto')
  const aResumen = contrapartida('resumen', ingresos, 'haber'), deResumen = contrapartida('resumen', gastos, 'debe')
  const utilidad = restar(sumar([aResumen.haber, deResumen.haber]), sumar([aResumen.debe, deResumen.debe]))
  const saldoResumen = utilidad >= 0 ? cargo('resumen', utilidad) : abono('resumen', -utilidad)
  const aCapital = utilidad >= 0 ? abono('utilidadEjercicio', utilidad) : cargo('utilidadEjercicio', -utilidad)

  const polizas = [
    poliza('cierre-ingresos', 'D-2', 'Cierre de las cuentas de ingresos', 'Balanza ajustada', [...ingresos, aResumen]),
    poliza('cierre-gastos', 'D-3', 'Cierre de las cuentas de costos y gastos', 'Balanza ajustada', [deResumen, ...gastos]),
    poliza('cierre-resultado', 'D-4', utilidad >= 0 ? 'Traslado de la utilidad al capital' : 'Traslado de la pérdida al capital', 'Estado de resultados',
      utilidad >= 0 ? [saldoResumen, aCapital] : [aCapital, saldoResumen]),
  ]
  const mayorPosterior = mayorizar([...polizasPrevias, ...polizas])
  return { polizas, mayorPosterior, balanzaPosterior: comprobar(mayorPosterior.filter((m) => !m.cuenta.temporal)) }
}

/** Póliza de apertura del siguiente periodo: abre las cuentas permanentes con sus saldos. */
export function aperturaDe(c: Contabilidad): Poliza {
  return {
    id: 'apertura', folio: 'D-1', tipo: 'Diario', dia: 1, fecha: '1 de abril', concepto: 'Apertura con los saldos del periodo anterior',
    documento: 'Balanza posterior al cierre', clase: 'apertura',
    movimientos: c.cierre.balanzaPosterior.filas.filter((f) => f.saldo !== 0)
      .map((f) => (f.saldoDeudor > 0 ? cargo(f.cuenta.id, f.saldoDeudor) : abono(f.cuenta.id, f.saldoAcreedor))),
  }
}

// ───────────────────────── Entrada principal ─────────────────────────

function polizasCorrectas(importes: Importes, ajustes: AjustesActivos): Poliza[] {
  const previas = LISTA_AJUSTES.filter((a) => ajustes[a]).flatMap((a) => { const p = AJUSTES[a].antecedente; return p ? [p] : [] })
  // sort es estable: el 1 de marzo la aportación va antes que los pagos que financia.
  return [...OPERACIONES.map((o) => asientoDe(o, importes)), ...previas].sort((a, b) => a.dia - b.dia)
}

/**
 * Ciclo completo a partir de los importes. Los importes se redondean a centavos.
 * Una operación en cero conserva su póliza en ceros, para que la secuencia didáctica no pierda etapas.
 * Lanza RangeError con importes negativos o no finitos: hay que pasar antes por validar().
 */
export function contabilizar(importes: Importes, ajustes: AjustesActivos = AJUSTES_BASE, error: ErrorId | null = null): Contabilidad {
  for (const o of OPERACIONES) if (!Number.isFinite(importes[o]) || importes[o] < 0) throw new RangeError(`Importe no válido en ${NOMBRE_OPERACION[o]}: ${importes[o]}`)
  const polizas = aplicarError(polizasCorrectas(importes, ajustes), error, importes)
  const polizasAjuste = LISTA_AJUSTES.filter((a) => ajustes[a]).map((a) => AJUSTES[a].poliza)
  const todas = [...polizas, ...polizasAjuste]
  const mayor = mayorizar(polizas), mayorAjustado = mayorizar(todas)
  return {
    importes, ajustes, error, polizas, polizasAjuste,
    mayor, balanza: comprobar(mayor), mayorAjustado, balanzaAjustada: comprobar(mayorAjustado),
    estados: prepararEstados(mayorAjustado, todas), cierre: cerrar(todas, mayorAjustado),
  }
}

// ───────────────────────── Validación ─────────────────────────

/**
 * Revisa los importes antes de contabilizar. `ajustes` es opcional: si se indica, también se exige que el efectivo
 * alcance para los antecedentes de los ajustes activos (equipo y seguro). Conviene usarlo al cambiar importes
 * con ajustes encendidos y al encender un ajuste.
 */
export function validar(importes: Importes, ajustes: AjustesActivos = AJUSTES_BASE): Aviso[] {
  const avisos: Aviso[] = []
  const bloquea = (campo: OperacionId | null, mensaje: string) => avisos.push({ campo, nivel: 'bloquea', mensaje })
  const advierte = (campo: OperacionId | null, mensaje: string) => avisos.push({ campo, nivel: 'advierte', mensaje })

  for (const o of OPERACIONES) {
    const v = importes[o], n = NOMBRE_OPERACION[o]
    if (typeof v !== 'number' || !Number.isFinite(v)) bloquea(o, `Falta un importe válido en ${n}. Escribe solo números.`)
    else if (v < 0) bloquea(o, `El importe de ${n} no puede ser negativo. Escribe cero o una cantidad mayor.`)
    else if (v > IMPORTE_MAXIMO) bloquea(o, `El importe de ${n} rebasa el máximo de ${pesos(IMPORTE_MAXIMO)}. Escribe una cantidad menor.`)
  }
  if (avisos.length) return avisos

  if (aCentavos(importes.costo) > aCentavos(importes.compra))
    bloquea('costo', `No puedes entregar más mercancía de la que compraste. Baja el costo a ${pesos(importes.compra)} o menos, o sube la compra.`)

  const faltante = primerFaltante(polizasCorrectas(importes, ajustes))
  if (faltante) {
    const { poliza: p, falta } = faltante
    if (p.clase === 'antecedente') bloquea(null, `No alcanza el efectivo para "${p.concepto}": faltan ${pesos(falta)}. Sube la aportación o apaga ese ajuste.`)
    else bloquea(p.origen as OperacionId, `El ${p.fecha} faltarían ${pesos(falta)} de efectivo para ${p.origen === 'compra' ? 'pagar la mercancía' : 'pagar la renta'}. Sube la aportación o baja ese pago.`)
  }
  if (avisos.length) return avisos

  for (const o of OPERACIONES) if (aCentavos(importes[o]) === 0)
    advierte(o, `El importe de ${NOMBRE_OPERACION[o]} está en cero: no cambia ningún saldo. Escribe una cantidad para ver su efecto.`)
  if (aCentavos(importes.venta) < aCentavos(importes.costo))
    advierte('venta', 'Vendes por debajo del costo: cada venta te hace perder. Sube la venta o revisa el costo.')
  const utilidad = LISTA_AJUSTES.filter((a) => ajustes[a]).reduce((s, a) => s + aCentavos(AJUSTES[a].efectoUtilidad),
    aCentavos(importes.venta) - aCentavos(importes.costo) - aCentavos(importes.renta)) / 100
  if (utilidad < 0) advierte(null, `Hay una pérdida de ${pesos(-utilidad)}: los costos y gastos superan a los ingresos. Es válido; observa cómo baja el capital.`)
  return avisos
}

/** Primera póliza después de la cual el efectivo sería negativo. */
function primerFaltante(polizas: Poliza[]): { poliza: Poliza; falta: number } | null {
  let caja = 0
  for (const p of polizas) {
    for (const m of p.movimientos) if (m.cuenta === 'efectivo') caja += aCentavos(m.debe) - aCentavos(m.haber)
    if (caja < 0) return { poliza: p, falta: -caja / 100 }
  }
  return null
}
