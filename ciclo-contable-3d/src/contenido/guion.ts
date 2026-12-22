import { AJUSTES } from '../motor'
import type { Contabilidad } from '../motor'
import { pesos } from '../kit/formato'
import { GUIAS } from './profesor'

export interface Paso { id: string; t: number; texto: (c: Contabilidad) => string }
export interface GuiaProfesor { objetivo: string; pregunta: string; errorFrecuente: string; practica: string }
export interface Escena { id: string; titulo: string; corto: string; duracion: number; pasos: Paso[]; profesor: GuiaProfesor }

const suma = (xs: number[]) => xs.reduce((s, x) => s + Math.round(x * 100), 0) / 100

/** Cargos y abonos de la póliza de venta tal como quedó registrada, con el error activo si lo hay. */
const ventaRegistrada = (c: Contabilidad) => {
  const m = c.polizas.find((p) => p.origen === 'venta')?.movimientos ?? []
  return { cargos: suma(m.map((x) => x.debe)), abonos: suma(m.map((x) => x.haber)) }
}
const utilidadDe = (c: Contabilidad) => c.estados.resultados.utilidad

// Los tiempos (t, duracion) y los id están sincronizados con las animaciones 3D: no cambiarlos.
// Cada etapa explica su término central con las palabras fáciles de glosario.ts.
export const GUION: Escena[] = [
  { id: 'operacion', titulo: 'La operación económica', corto: 'Operación', duracion: 26, profesor: GUIAS.operacion, pasos: [
    { id: 'llegada', t: 0, texto: () => '10 de marzo: Comercial Don Beto abre su tienda y entra una clienta.' },
    { id: 'noregistra', t: 4.5, texto: () => 'Pregunta un precio. Eso no cambia lo que el negocio tiene ni lo que debe: no se anota.' },
    { id: 'entrega', t: 9, texto: () => 'Decide comprar. La mercancía sale de la tienda…' },
    { id: 'pago', t: 13, texto: (c) => `…y entran ${pesos(c.importes.venta)} en efectivo.` },
    { id: 'factura', t: 17, texto: () => 'La factura es el papel que dice qué se vendió, cuándo y por cuánto.' },
    { id: 'reconocer', t: 21.5, texto: () => 'Eso es una operación económica: cambia lo que el negocio tiene o lo que debe. Sí se anota.' },
  ] },
  { id: 'analisis', titulo: 'Documentación y análisis', corto: 'Análisis', duracion: 27, profesor: GUIAS.analisis, pasos: [
    { id: 'viaje', t: 0, texto: () => 'La factura es un documento fuente: el papel que prueba lo que pasó.' },
    { id: 'escaneo', t: 4, texto: () => 'Antes de anotar, hay que leerla con cuidado.' },
    { id: 'datos', t: 8, texto: () => 'Dice la fecha, el concepto y el importe. Con eso se eligen las cuentas: cajas con etiqueta.' },
    { id: 'contenedores', t: 14, texto: () => 'Hay cinco grupos de cuentas: activo, pasivo, capital, ingresos y gastos.' },
    { id: 'clasificar', t: 17.5, texto: (c) => `Con la venta suben el efectivo (activo) y las ventas (ingresos): ${pesos(c.importes.venta)} en cada cuenta.` },
    { id: 'costo', t: 22.5, texto: (c) => `También salió mercancía: baja el inventario (activo) y sube el costo (gasto) por ${pesos(c.importes.costo)}.` },
  ] },
  { id: 'diario', titulo: 'Libro diario', corto: 'Diario', duracion: 28, profesor: GUIAS.diario, pasos: [
    { id: 'viaje', t: 0, texto: () => 'Un asiento es la nota de la operación. Se guarda en una hoja con fecha y número: la póliza.' },
    { id: 'debe', t: 4, texto: (c) => `Debe es el lado izquierdo: cargo de ${pesos(c.importes.venta)} a Efectivo. La balanza se inclina.` },
    { id: 'haber', t: 9, texto: (c) => {
      const { cargos, abonos } = ventaRegistrada(c)
      return abonos === 0 && cargos > 0 ? 'Haber es el lado derecho. Falta el abono a Ventas: la balanza sigue inclinada.'
        : `Haber es el lado derecho: abono de ${pesos(abonos)} a Ventas.`
    } },
    { id: 'equilibrio', t: 13.5, texto: (c) => {
      const { cargos, abonos } = ventaRegistrada(c)
      return cargos === abonos ? 'Los dos lados pesan lo mismo. Esa regla se llama partida doble.'
        : `No cuadra: ${pesos(cargos)} de un lado y ${pesos(abonos)} del otro. Hay que corregir.`
    } },
    { id: 'costo', t: 17, texto: (c) => `Falta anotar la mercancía que salió: cargo a Costo de ventas y abono a Inventario por ${pesos(c.importes.costo)}.` },
    { id: 'diario', t: 22, texto: () => 'El libro diario es el cuaderno donde se anota todo, en orden de fecha.' },
  ] },
  { id: 'mayor', titulo: 'Libro mayor', corto: 'Mayor', duracion: 28, profesor: GUIAS.mayor, pasos: [
    { id: 'viaje', t: 0, texto: () => 'El libro mayor tiene una hoja para cada cuenta, donde se junta todo lo suyo.' },
    { id: 'cuentas', t: 3.5, texto: () => 'Cada hoja es una cuenta T: cargos a la izquierda, abonos a la derecha.' },
    { id: 'traslado', t: 7, texto: () => 'Cada línea del diario pasa a su cuenta, sin cambiar de lado.' },
    { id: 'naturaleza', t: 17, texto: () => 'Naturaleza: el lado por donde crece. Azul crece con cargos; esmeralda, con abonos.' },
    { id: 'saldo', t: 21, texto: () => 'Saldo: lo que queda al restar un lado del otro, como el dinero que queda en tu alcancía.' },
  ] },
  { id: 'balanza', titulo: 'Balanza de comprobación', corto: 'Balanza', duracion: 28, profesor: GUIAS.balanza, pasos: [
    { id: 'viaje', t: 0, texto: () => 'La balanza de comprobación es una lista para revisar que los dos lados suman lo mismo.' },
    { id: 'columnas', t: 4, texto: () => 'En una columna van los saldos deudores; en la otra, los acreedores.' },
    { id: 'comprobacion', t: 13, texto: (c) => c.balanza.cuadra ? `Sumas iguales: ${pesos(c.balanza.totalDeudor)} en cada columna.` : `No cuadra: hay ${pesos(Math.abs(c.balanza.diferencia))} de diferencia. Se corrige antes de seguir.` },
    { id: 'ojo', t: 17, texto: (c) => c.error === 'cuentaEquivocada' ? 'La renta está anotada en Inventario y, aun así, las columnas miden lo mismo.'
      : c.balanza.cuadra ? 'Cuidado: si la renta se anotara en Inventario por error, las columnas medirían lo mismo.'
        : 'Este error se nota. Otros no: anotar la renta en Inventario no cambiaría las sumas.' },
    { id: 'errores', t: 23, texto: () => 'Que la balanza cuadre es necesario, pero no suficiente: también hay que revisar los documentos.' },
  ] },
  { id: 'ajustes', titulo: 'Ajustes contables', corto: 'Ajustes', duracion: 32, profesor: GUIAS.ajustes, pasos: [
    { id: 'viaje', t: 0, texto: () => 'Un ajuste anota algo que ya pasó, aunque no se cobre ni se pague. Verás ejemplos aparte.' },
    { id: 'depreciacion', t: 4, texto: () => `Depreciación: repartir lo que costó algo entre los meses que se usa. Ejemplo: ${pesos(AJUSTES.depreciacion.importe)} al mes.` },
    { id: 'energia', t: 10, texto: () => `Gasto devengado no pagado: la luz ya se usó y ahora se debe. Ejemplo: ${pesos(AJUSTES.energia.importe)}.` },
    { id: 'seguro', t: 16, texto: () => `Gasto pagado por anticipado: se pagó todo el año, pero se gasta mes por mes. Ejemplo: ${pesos(AJUSTES.seguro.importe)}.` },
    { id: 'servicio', t: 21.5, texto: () => `Ingreso devengado: la entrega ya se hizo, aunque falte cobrarla. Ejemplo: ${pesos(AJUSTES.servicio.importe)}.` },
    { id: 'ajustada', t: 27, texto: (c) => c.balanzaAjustada.cuadra ? 'La balanza ajustada repite la revisión de los dos lados, ya con los ajustes.'
      : `La balanza ajustada tampoco cuadra: siguen faltando ${pesos(Math.abs(c.balanzaAjustada.diferencia))}. Ajustar no corrige errores.` },
  ] },
  { id: 'estados', titulo: 'Estados financieros', corto: 'Estados', duracion: 42, profesor: GUIAS.estados, pasos: [
    { id: 'viaje', t: 0, texto: (c) => c.balanzaAjustada.cuadra ? 'Los estados financieros son cuatro informes que cuentan cómo le va al negocio.' : 'La balanza no cuadra: todavía no se puede confiar en estos estados financieros.' },
    { id: 'resultados', t: 4, texto: (c) => `Estado de resultados: ingresos menos costos y gastos. Dice si ganó o perdió. ${utilidadDe(c) >= 0 ? 'Utilidad' : 'Pérdida'}: ${pesos(Math.abs(utilidadDe(c)))}.` },
    { id: 'situacion', t: 13, texto: () => 'Estado de situación financiera: una foto de lo que tiene, lo que debe y lo que es de sus dueños.' },
    { id: 'ecuacion', t: 20, texto: (c) => {
      const s = c.estados.situacion
      return s.cuadra ? `Activo = Pasivo + Capital contable: ${pesos(s.totalActivo)} = ${pesos(s.totalPasivo)} + ${pesos(s.totalCapital)}.`
        : `No es igual: activo de ${pesos(s.totalActivo)}, pero pasivo y capital de ${pesos(suma([s.totalPasivo, s.totalCapital]))}. Diferencia: ${pesos(Math.abs(s.diferencia))}.`
    } },
    { id: 'flujos', t: 26, texto: (c) => `Estado de flujos de efectivo: por dónde entró y por dónde salió el dinero. Quedan ${pesos(c.estados.flujos.saldoFinal)}.` },
    { id: 'cambios', t: 34, texto: (c) => `Estado de cambios en el capital contable: cuánto creció o bajó la parte de los dueños. Queda en ${pesos(c.estados.cambios.final)}.` },
  ] },
  { id: 'cierre', titulo: 'Cierre contable', corto: 'Cierre', duracion: 30, profesor: GUIAS.cierre, pasos: [
    { id: 'viaje', t: 0, texto: (c) => c.balanzaAjustada.cuadra ? 'El cierre es como poner el marcador en cero para empezar el siguiente partido.' : 'La balanza no cuadra: antes del cierre hay que corregir el error.' },
    { id: 'temporales', t: 4, texto: () => 'Ingresos, costos y gastos son cuentas temporales: solo miden un periodo.' },
    { id: 'resumen', t: 9, texto: () => 'Se vacían en una cuenta resumen, Pérdidas y ganancias, y quedan en cero.' },
    { id: 'capital', t: 14, texto: (c) => {
      const u = utilidadDe(c)
      return u === 0 ? 'No hubo utilidad ni pérdida: la parte de los dueños no cambia.'
        : u > 0 ? `La utilidad de ${pesos(u)} pasa al capital contable: crece la parte de los dueños.` : `La pérdida de ${pesos(-u)} pasa al capital contable: baja la parte de los dueños.`
    } },
    { id: 'posterior', t: 19, texto: () => 'En la balanza posterior al cierre solo quedan las cuentas permanentes: las que no se borran.' },
    { id: 'apertura', t: 24, texto: () => 'Apertura: activo, pasivo y capital pasan con su saldo al nuevo periodo. El ciclo vuelve a empezar.' },
  ] },
  { id: 'erp', titulo: 'ERP e inteligencia artificial', corto: 'ERP e IA', duracion: 38, profesor: GUIAS.erp, pasos: [
    { id: 'noche', t: 0, texto: () => 'Un ERP, como Odoo, es un solo programa donde trabajan juntas todas las áreas del negocio.' },
    { id: 'conexion', t: 6, texto: () => 'Las estaciones ya no se pasan papeles: comparten los mismos datos.' },
    { id: 'modulos', t: 11, texto: () => 'Ventas, compras, inventarios y facturación alimentan la contabilidad.' },
    { id: 'venta', t: 17, texto: () => 'La venta se captura una sola vez: al publicar su factura, el sistema genera el asiento.' },
    { id: 'ia', t: 23, texto: () => 'La inteligencia artificial lee y propone, pero puede equivocarse. Su propuesta no es un registro.' },
    { id: 'humano', t: 29.5, texto: () => 'Una regla determinística, como una calculadora, revisa Debe = Haber. Una persona autoriza.' },
    { id: 'final', t: 34, texto: () => 'La tecnología acelera el ciclo. El criterio contable lo pones tú.' },
  ] },
]
export const DURACION_TOTAL = GUION.reduce((s, e) => s + e.duracion, 0)
