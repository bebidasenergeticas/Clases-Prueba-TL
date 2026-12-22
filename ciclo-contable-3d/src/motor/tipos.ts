// Contrato del motor contable. Es puro y determinístico: mismas entradas, mismas cifras.
export type ElementoId = 'activo' | 'pasivo' | 'capital' | 'ingreso' | 'gasto'
export type Naturaleza = 'deudora' | 'acreedora'

export type CuentaId =
  | 'efectivo' | 'inventario' | 'clientes' | 'anticipados' | 'equipo' | 'depAcumulada'
  | 'acreedores'
  | 'capitalAportado' | 'utilidadEjercicio'
  | 'ventas' | 'ingresosServicios'
  | 'costoVentas' | 'renta' | 'depreciacion' | 'energia' | 'seguros'
  | 'resumen'

export interface Cuenta {
  id: CuentaId
  nombre: string        // nombre completo: "Gasto por renta"
  corto: string         // máx. ~12 caracteres para placas 3D: "Renta"
  elemento: ElementoId | 'puente'   // 'puente' solo para la cuenta resumen (Pérdidas y ganancias)
  naturaleza: Naturaleza
  temporal: boolean     // true = se cierra al final del periodo
  contra?: boolean      // true = resta dentro de su elemento (depreciación acumulada)
}

export type OperacionId = 'capital' | 'compra' | 'venta' | 'costo' | 'renta'
export type Importes = Record<OperacionId, number>

export type AjusteId = 'depreciacion' | 'energia' | 'seguro' | 'servicio'
export type AjustesActivos = Record<AjusteId, boolean>

export type ErrorId =
  | 'abonoOmitido'       // detectable: falta el abono de la venta
  | 'importeDistinto'    // detectable: el abono de la renta se capturó con se abonó una cantidad menor
  | 'omisionTotal'       // NO detectable: nunca se registró el pago de renta
  | 'cuentaEquivocada'   // NO detectable: la renta se cargó a Inventario
  | 'compensados'        // NO detectable: error igual en un cargo y en un abono
  | 'criterioIncorrecto' // NO detectable: la aportación se abonó a Ventas

export interface Movimiento { cuenta: CuentaId; debe: number; haber: number; erroneo?: boolean }

export interface Poliza {
  id: string
  folio: string                       // I-1, E-1, D-1...
  tipo: 'Ingreso' | 'Egreso' | 'Diario'
  dia: number
  fecha: string                       // "10 de marzo"
  concepto: string
  documento: string                   // documento fuente que la sustenta
  clase: 'operacion' | 'antecedente' | 'ajuste' | 'cierre' | 'apertura'
  origen?: OperacionId | AjusteId
  movimientos: Movimiento[]
}

export interface MovimientoMayor { polizaId: string; folio: string; dia: number; concepto: string; debe: number; haber: number; erroneo?: boolean }
export interface CuentaMayor {
  cuenta: Cuenta
  movimientos: MovimientoMayor[]
  cargos: number
  abonos: number
  saldo: number          // con signo según la naturaleza de la cuenta (positivo = normal)
  saldoDeudor: number    // >= 0, columna deudora de la balanza
  saldoAcreedor: number  // >= 0, columna acreedora de la balanza
}

export interface Balanza {
  filas: CuentaMayor[]         // solo cuentas con movimientos
  sumaCargos: number; sumaAbonos: number
  totalDeudor: number; totalAcreedor: number
  diferencia: number           // totalDeudor - totalAcreedor
  cuadra: boolean
}

export interface Renglon { cuenta?: CuentaId; concepto: string; importe: number }

export interface EstadoResultados {
  ventas: number; otrosIngresos: Renglon[]; ingresosTotales: number
  costoVentas: number; utilidadBruta: number   // ventas - costo
  gastos: Renglon[]; gastosTotales: number      // sin costo de ventas
  utilidad: number
}
export interface SituacionFinanciera {
  activos: Renglon[]; totalActivo: number
  pasivos: Renglon[]; totalPasivo: number
  capital: Renglon[]; totalCapital: number      // incluye la utilidad del periodo
  diferencia: number; cuadra: boolean
}
export interface FlujosEfectivo {
  operacion: Renglon[]; netoOperacion: number
  inversion: Renglon[]; netoInversion: number
  financiamiento: Renglon[]; netoFinanciamiento: number
  saldoInicial: number; incremento: number; saldoFinal: number
  concilia: boolean                             // saldoFinal === saldo de Efectivo en el mayor
}
export interface CambiosCapital { inicial: number; aportaciones: number; resultado: number; final: number }

export interface Estados {
  resultados: EstadoResultados; situacion: SituacionFinanciera
  flujos: FlujosEfectivo; cambios: CambiosCapital
}

export interface EfectoAjuste {
  id: AjusteId
  nombre: string; tipo: string                  // tipo según la tabla de la clase: "Gasto devengado no pagado"
  situacion: string                             // una frase
  antecedente: Poliza | null                    // operación ficticia previa que lo hace posible
  poliza: Poliza                                // póliza de ajuste
  importe: number
  efectoUtilidad: number                        // con signo
}

export interface Cierre {
  polizas: Poliza[]                             // ingresos -> resumen, gastos -> resumen, resumen -> utilidadEjercicio
  mayorPosterior: CuentaMayor[]
  balanzaPosterior: Balanza
}

export interface Contabilidad {
  importes: Importes; ajustes: AjustesActivos; error: ErrorId | null
  polizas: Poliza[]                             // operaciones + antecedentes de los ajustes activos, por fecha
  polizasAjuste: Poliza[]
  mayor: CuentaMayor[]                          // antes de ajustes
  balanza: Balanza                              // antes de ajustes
  mayorAjustado: CuentaMayor[]
  balanzaAjustada: Balanza
  estados: Estados                              // a partir de la balanza ajustada
  cierre: Cierre
}

export interface Aviso { campo: OperacionId | null; nivel: 'bloquea' | 'advierte'; mensaje: string }

export interface ErrorSimulado {
  id: ErrorId
  nombre: string                                // terminología de la clase cuando exista
  operacion: OperacionId
  detectable: boolean                           // ¿la balanza lo detecta?
  quePaso: string; consecuencia: string; comoSeCorrige: string   // una frase cada una
}
