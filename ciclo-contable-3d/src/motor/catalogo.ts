// Catálogo de cuentas y textos fijos del caso ficticio "Comercial Don Beto" (marzo, primer periodo, sin impuestos).
import type { Cuenta, CuentaId, ElementoId, ErrorId, ErrorSimulado, Naturaleza, OperacionId } from './tipos'

const cuenta = (id: CuentaId, nombre: string, corto: string, elemento: ElementoId | 'puente', naturaleza: Naturaleza, extra: Partial<Cuenta> = {}): Cuenta =>
  ({ id, nombre, corto, elemento, naturaleza, temporal: elemento === 'ingreso' || elemento === 'gasto' || elemento === 'puente', ...extra })

/** El orden de este catálogo es el orden de presentación en mayor, balanza y estados. */
export const CUENTAS: Record<CuentaId, Cuenta> = {
  efectivo: cuenta('efectivo', 'Efectivo', 'Efectivo', 'activo', 'deudora'),
  clientes: cuenta('clientes', 'Clientes', 'Clientes', 'activo', 'deudora'),
  inventario: cuenta('inventario', 'Inventario', 'Inventario', 'activo', 'deudora'),
  anticipados: cuenta('anticipados', 'Pagos anticipados', 'Anticipados', 'activo', 'deudora'),
  equipo: cuenta('equipo', 'Equipo de reparto', 'Equipo', 'activo', 'deudora'),
  depAcumulada: cuenta('depAcumulada', 'Depreciación acumulada', 'Dep. acum.', 'activo', 'acreedora', { contra: true }),
  acreedores: cuenta('acreedores', 'Acreedores diversos', 'Acreedores', 'pasivo', 'acreedora'),
  capitalAportado: cuenta('capitalAportado', 'Capital aportado', 'Capital', 'capital', 'acreedora'),
  utilidadEjercicio: cuenta('utilidadEjercicio', 'Resultado del ejercicio', 'Resultado', 'capital', 'acreedora'),
  ventas: cuenta('ventas', 'Ventas', 'Ventas', 'ingreso', 'acreedora'),
  ingresosServicios: cuenta('ingresosServicios', 'Ingresos por servicios', 'Servicios', 'ingreso', 'acreedora'),
  costoVentas: cuenta('costoVentas', 'Costo de ventas', 'Costo ventas', 'gasto', 'deudora'),
  renta: cuenta('renta', 'Gasto por renta', 'Renta', 'gasto', 'deudora'),
  depreciacion: cuenta('depreciacion', 'Gasto por depreciación', 'Depreciación', 'gasto', 'deudora'),
  energia: cuenta('energia', 'Gasto por energía', 'Energía', 'gasto', 'deudora'),
  seguros: cuenta('seguros', 'Gasto por seguros', 'Seguros', 'gasto', 'deudora'),
  resumen: cuenta('resumen', 'Pérdidas y ganancias', 'Resumen', 'puente', 'acreedora'),
}
export const ORDEN_CUENTAS = Object.keys(CUENTAS) as CuentaId[]

export const OPERACIONES: OperacionId[] = ['capital', 'compra', 'venta', 'costo', 'renta']
export const NOMBRE_OPERACION: Record<OperacionId, string> = {
  capital: 'aportación de capital', compra: 'compra de mercancía', venta: 'venta de mercancía',
  costo: 'costo de lo vendido', renta: 'pago de renta',
}

// Sin cifras a propósito: los textos valen también cuando el usuario cambia los importes.
export const ERRORES: Record<ErrorId, ErrorSimulado> = {
  abonoOmitido: {
    id: 'abonoOmitido', nombre: 'Abono omitido', operacion: 'venta', detectable: true,
    quePaso: 'Se anotó el dinero que entró a Efectivo, pero se olvidó el abono a Ventas.',
    consecuencia: 'La balanza no cuadra: a un lado le falta la venta completa.',
    comoSeCorrige: 'Se completa la póliza con el abono a Ventas por el importe de la factura.',
  },
  importeDistinto: {
    id: 'importeDistinto', nombre: 'Importe distinto', operacion: 'renta', detectable: true,
    quePaso: 'La renta se cargó completa, pero a Efectivo se le abonó una cantidad menor.',
    consecuencia: 'La balanza no cuadra: la diferencia es justo lo que faltó abonar a Efectivo.',
    comoSeCorrige: 'Se compara la póliza con el recibo de renta y se escribe el mismo importe en los dos lados.',
  },
  omisionTotal: {
    id: 'omisionTotal', nombre: 'Omisión total', operacion: 'renta', detectable: false,
    quePaso: 'La renta se pagó, pero nadie la anotó: no hay cargo ni abono.',
    consecuencia: 'La balanza cuadra, pero los libros muestran más efectivo y mejor resultado que los reales.',
    comoSeCorrige: 'Se cuenta el efectivo, se compara con los recibos y se registra la póliza que falta.',
  },
  cuentaEquivocada: {
    id: 'cuentaEquivocada', nombre: 'Cuenta equivocada', operacion: 'renta', detectable: false,
    quePaso: 'La renta se cargó a Inventario en lugar de Gasto por renta.',
    consecuencia: 'La balanza cuadra, pero parece que hay mercancía de más y un gasto de menos.',
    comoSeCorrige: 'Se cambia de cuenta: cargo a Gasto por renta y abono a Inventario por el mismo importe.',
  },
  compensados: {
    id: 'compensados', nombre: 'Errores compensados', operacion: 'venta', detectable: false,
    quePaso: 'Hay dos errores iguales: un cargo de más en Inventario y un abono de más en Ventas.',
    consecuencia: 'Un error tapa al otro: la balanza cuadra, pero el inventario y el resultado salen más altos.',
    comoSeCorrige: 'Se revisa cada póliza contra su documento y se corrigen los dos importes.',
  },
  criterioIncorrecto: {
    id: 'criterioIncorrecto', nombre: 'Criterio incorrecto', operacion: 'capital', detectable: false,
    quePaso: 'El dinero que pusieron los dueños se abonó a Ventas, como si fuera un ingreso.',
    consecuencia: 'La balanza cuadra, pero el resultado incluye dinero que no se ganó vendiendo.',
    comoSeCorrige: 'Se cambia de cuenta: cargo a Ventas y abono a Capital aportado por el mismo importe.',
  },
}
