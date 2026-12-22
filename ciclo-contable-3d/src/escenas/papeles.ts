import type { Contabilidad, Poliza } from '../motor'
import { CUENTAS } from '../motor'
import { pesos } from '../kit/formato'
import { P } from '../kit/paleta'
import { fuente } from '../kit/kit'

/** Campos de la factura en coordenadas relativas de la hoja (para que los datos salgan de su lugar). */
export const CAMPOS = { fecha: 0.3, concepto: 0.44, importe: 0.86 }
export function dibujarFactura(g: CanvasRenderingContext2D, W: number, H: number, c: Contabilidad, luz = 0) {
  const u = W / 100, m = 9 * u
  g.fillStyle = '#FDFEFF'; g.fillRect(0, 0, W, H)
  g.fillStyle = P.azul; g.fillRect(0, 0, W, 3.2 * u)
  g.fillStyle = P.grafito; g.textAlign = 'left'; g.font = fuente(800, 11.5 * u); g.fillText('Factura', m, 19 * u)
  g.font = fuente(550, 5 * u); g.fillStyle = '#4A525D'; g.fillText('Comercial Don Beto', m, 27 * u)
  const campo = (y: number, et: string, val: string) => {
    if (luz > y) { g.fillStyle = P.azulHielo; g.beginPath(); g.roundRect(m - 2 * u, y * H - 11 * u, W - 2 * m + 4 * u, 14.5 * u, 2 * u); g.fill() }
    g.fillStyle = '#66707D'; g.font = fuente(500, 4.4 * u); g.fillText(et, m, y * H - 6.2 * u)
    g.fillStyle = P.grafito; g.font = fuente(650, 6.2 * u); g.fillText(val, m, y * H + 1 * u)
  }
  campo(CAMPOS.fecha + 0.02, 'Fecha', '10 de marzo'); campo(CAMPOS.concepto + 0.02, 'Concepto', 'Venta de mercancía')
  g.strokeStyle = '#D3DAE3'; g.lineWidth = 0.5 * u
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(m, H * (0.54 + i * 0.055)); g.lineTo(W - m, H * (0.54 + i * 0.055)); g.stroke() }
  if (luz > CAMPOS.importe) { g.fillStyle = P.azulHielo; g.beginPath(); g.roundRect(m - 2 * u, H * 0.78, W - 2 * m + 4 * u, 16 * u, 2 * u); g.fill() }
  g.fillStyle = '#66707D'; g.font = fuente(500, 4.4 * u); g.fillText('Total', m, H * 0.865)
  g.textAlign = 'right'; g.fillStyle = P.azul; g.font = fuente(800, 10 * u); g.fillText(pesos(c.importes.venta), W - m, H * 0.875)
  g.textAlign = 'left'; g.fillStyle = '#66707D'; g.font = fuente(500, 3.7 * u); g.fillText('Ejemplo didáctico, sin impuestos', m, H * 0.955)
}

/** Página del libro diario. `lineas(p)` indica cuántas líneas de esa póliza ya están escritas. */
export function dibujarPagina(g: CanvasRenderingContext2D, W: number, H: number, titulo: string, ps: Poliza[], lineas: (p: Poliza) => number) {
  const u = W / 100, m = 7 * u, xD = 72 * u, xH = 94 * u
  g.fillStyle = '#FCFDFF'; g.fillRect(0, 0, W, H)
  g.fillStyle = P.grafito; g.font = fuente(800, 6.4 * u); g.textAlign = 'left'; g.fillText(titulo, m, 11 * u)
  g.font = fuente(650, 4.2 * u); g.textAlign = 'right'; g.fillStyle = P.azul; g.fillText('Debe', xD, 11 * u); g.fillStyle = '#04865F'; g.fillText('Haber', xH, 11 * u)
  g.strokeStyle = P.grafito; g.lineWidth = 0.6 * u; g.beginPath(); g.moveTo(m, 14.5 * u); g.lineTo(xH, 14.5 * u); g.stroke()
  const alto = Math.min(23 * u, (H - 19 * u) / Math.max(3, ps.length)), f = alto / (23 * u)
  ps.forEach((p, i) => {
    const y = 15 * u + i * alto, v = lineas(p); if (v <= 0) return
    g.textAlign = 'left'; g.fillStyle = '#5A6471'; g.font = fuente(550, 3.7 * u * Math.max(0.85, f)); g.fillText(`${p.fecha}, póliza ${p.folio}`, m, y + 5.4 * u * f)
    p.movimientos.slice(0, Math.floor(v)).forEach((mv, j) => {
      const yy = y + (11 + j * 6) * u * f, haber = mv.haber > 0 || (!!mv.erroneo && mv.debe === 0)
      if (mv.erroneo) { g.fillStyle = '#FFE0E1'; g.fillRect(m - 1.5 * u, yy - 4.6 * u * f, xH - m + 3 * u, 6.2 * u * f) }
      g.fillStyle = P.grafito; g.font = fuente(620, 4.7 * u * Math.max(0.85, f)); g.textAlign = 'left'; g.fillText(CUENTAS[mv.cuenta].nombre, m + (haber ? 7 * u : 0), yy)
      g.textAlign = 'right'; g.fillStyle = haber ? '#04865F' : P.azul; g.font = fuente(700, 4.7 * u * Math.max(0.85, f)); g.fillText(pesos(haber ? mv.haber : mv.debe), haber ? xH : xD, yy)
    })
    g.strokeStyle = '#DDE3EB'; g.lineWidth = 0.35 * u; g.beginPath(); g.moveTo(m, y + alto - 0.6 * u); g.lineTo(xH, y + alto - 0.6 * u); g.stroke()
  })
}
