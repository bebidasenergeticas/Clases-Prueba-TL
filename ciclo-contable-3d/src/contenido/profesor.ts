// Guía docente de cada escena. Las cifras parten del caso base, son cerradas y se comprueban con el motor
// en pruebas/contenido.test.ts: si cambia una, la prueba correspondiente falla.
import type { GuiaProfesor } from './guion'

type EscenaId = 'operacion' | 'analisis' | 'diario' | 'mayor' | 'balanza' | 'ajustes' | 'estados' | 'cierre' | 'erp'

export const GUIAS: Record<EscenaId, GuiaProfesor> = {
  operacion: {
    objetivo: 'Decir qué cosas se anotan en contabilidad, cuáles no y por qué.',
    pregunta: 'Si la clienta dice «luego vengo por él», sin pagar ni llevárselo, ¿hay algo que anotar? ¿Por qué?',
    errorFrecuente: 'Creer que el reconocimiento contable, es decir, anotar la operación, depende del dinero. Una venta a crédito también se anota.',
    practica: 'Cambia la venta a $20,000. Observa que entran $20,000 a la tienda, el efectivo final sube a $57,000 y la utilidad a $11,000.',
  },
  analisis: {
    objetivo: 'Leer una factura y poner cada cuenta en su grupo: activo, pasivo, capital, ingresos o gastos.',
    pregunta: 'La factura solo dice en cuánto se vendió. ¿Cómo sabemos cuánto costó la mercancía?',
    errorFrecuente: 'Olvidar que una venta hace dos cosas: entra dinero y sale mercancía. Las dos se anotan.',
    practica: 'Cambia el costo a $8,000. La venta sigue en $15,000, pero el inventario baja a $2,000 y la utilidad a $4,000.',
  },
  diario: {
    objetivo: 'Armar un asiento con los dos lados iguales y explicar por qué cuadra.',
    pregunta: 'Entró dinero y se anotó en el lado izquierdo de Efectivo. ¿En qué lado se anotaría si saliera?',
    errorFrecuente: 'Pensar que Debe es malo y Haber es bueno. Solo son dos lados: izquierdo y derecho.',
    practica: 'Simula el error «Abono omitido». La balanza queda inclinada por $15,000. Al quitar el error, vuelve al equilibrio.',
  },
  mayor: {
    objetivo: 'Pasar cada línea del diario a su cuenta T y calcular lo que queda: el saldo.',
    pregunta: 'Si quieres saber cuánto dinero queda, ¿buscas en el diario o en el mayor? ¿Por qué?',
    errorFrecuente: 'Cambiar de lado una cantidad al pasarla. Si en el diario fue cargo, en el mayor también es cargo.',
    practica: 'Cambia la compra a $12,000. Efectivo baja a $50,000 e Inventario sube a $6,000. La utilidad sigue en $6,000: comprar mercancía todavía no es un gasto.',
  },
  balanza: {
    objetivo: 'Comprobar que las dos columnas suman igual y nombrar los cuatro errores que la balanza no detecta.',
    pregunta: 'Si las dos columnas suman lo mismo, ¿ya está todo bien? ¿Qué más revisarías?',
    errorFrecuente: 'Creer que cuadrar es lo mismo que estar bien. Si algo no se anotó, la balanza no avisa.',
    practica: 'Simula «Cuenta equivocada»: cada columna sigue en $65,000, pero el inventario dice $7,000 y la utilidad $9,000. Luego prueba «Importe distinto»: aparece una diferencia de $1,000.',
  },
  ajustes: {
    objetivo: 'Explicar por qué un gasto se anota cuando ocurre y no cuando se paga.',
    pregunta: 'Usaste la luz en marzo y la pagas en abril. ¿De qué mes es el gasto?',
    errorFrecuente: 'Creer que un ajuste mueve dinero. La póliza de ajuste solo anota lo que ya pasó: no entra ni sale efectivo.',
    practica: 'Activa solo el ajuste de la luz. La utilidad baja a $5,000 y aparece un pasivo de $1,000, pero el efectivo sigue en $52,000. Al apagarlo, vuelve el caso base.',
  },
  estados: {
    objetivo: 'Decir qué pregunta responde cada estado financiero.',
    pregunta: 'En el caso base el negocio ganó $6,000, pero su dinero aumentó $52,000. ¿Por qué no es lo mismo?',
    errorFrecuente: 'Confundir utilidad con dinero. Lo que ponen los dueños es dinero, pero no es una ganancia.',
    practica: 'Cambia la renta a $10,000. Hay una pérdida de $1,000, el capital contable baja a $49,000 y quedan $45,000 en efectivo. La ecuación contable se sigue cumpliendo.',
  },
  cierre: {
    objetivo: 'Separar las cuentas que vuelven a cero de las que siguen, y decir a dónde llega el resultado.',
    pregunta: 'Si no pusiéramos en cero las ventas de marzo, ¿qué pasaría con las de abril?',
    errorFrecuente: 'Querer poner en cero Efectivo o Inventario. El dinero y la mercancía siguen ahí el siguiente periodo.',
    practica: 'Cambia la venta a $8,000. Una pérdida de $1,000 pasa al capital contable, que termina en $49,000. Las cuentas temporales quedan en cero, igual que cuando hay utilidad.',
  },
  erp: {
    objetivo: 'Separar lo que hace el sistema, lo que propone la inteligencia artificial y lo que autoriza una persona.',
    pregunta: 'Si la IA pone una factura en la cuenta equivocada y todo cuadra, ¿quién se daría cuenta? ¿Cómo?',
    errorFrecuente: 'Creer que lo automático ya está revisado. Un sistema mal configurado repite el mismo error muy rápido.',
    practica: 'Simula «Errores compensados». Cada columna suma $66,000 y cuadra, pero la utilidad dice $7,000 y no $6,000. Pide al grupo encontrar las dos cantidades equivocadas.',
  },
}
