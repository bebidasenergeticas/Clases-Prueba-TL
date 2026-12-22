import type { Canales, Def } from '../kit/pista'
import type { Contabilidad } from '../motor'
import type { Kit } from '../kit/kit'

export interface Ctx {
  k: Kit; a: Canales; t: number; c: Contabilidad
  /** Cuántas fichas representan un importe (1 ficha = `valor` pesos). */
  n: (importe: number) => number
  valor: number
}
export interface DefEscena { pista: (c: Contabilidad) => Def; dibujar: (x: Ctx) => void }

const PASOS = [1, 2, 5]
/** Valor de cada ficha: $1,000 en el caso base; se reescala con importes grandes o pequeños para que siempre se puedan contar. */
export function valorFicha(c: Contabilidad) {
  const max = Math.max(c.balanza.totalDeudor, c.balanza.totalAcreedor, c.importes.capital, 1)
  let v = 0.01
  for (let e = -2; e < 9; e++) for (const p of PASOS) { v = p * 10 ** e; if (max / v <= 80) return v }
  return v
}
