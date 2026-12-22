import { validar } from '../src/motor'
import type { AjusteId, AjustesActivos, Importes } from '../src/motor'

/** Generador pseudoaleatorio mulberry32: con la misma semilla produce siempre los mismos escenarios. */
export function azar(semilla: number) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const IDS: AjusteId[] = ['depreciacion', 'energia', 'seguro', 'servicio']
export const COMBINACIONES: AjustesActivos[] = Array.from({ length: 16 }, (_, n) =>
  Object.fromEntries(IDS.map((id, i) => [id, Boolean(n & (1 << i))])) as AjustesActivos)
export const TODOS = COMBINACIONES[15]

/** Escenarios válidos incluso con todos los ajustes activos: con centavos, ceros, pérdidas y magnitudes distintas. */
export function escenarios(n: number, semilla = 20260301): Importes[] {
  const r = azar(semilla), lista: Importes[] = []
  const importe = (max: number) => (r() < 0.05 ? 0 : Math.round(r() * max * 100) / 100)
  while (lista.length < n) {
    const capital = Math.round((37_000 + r() * 10 ** (4 + r() * 2.9)) * 100) / 100
    const compra = importe(capital - 36_000), venta = importe(compra * 2 + 5_000), costo = importe(compra)
    const renta = importe(Math.min(capital, venta + 20_000))
    const i = { capital, compra, venta, costo, renta }
    if (!validar(i, TODOS).some((a) => a.nivel === 'bloquea')) lista.push(i)
  }
  return lista
}

export const cent = (p: number) => Math.round(p * 100)
