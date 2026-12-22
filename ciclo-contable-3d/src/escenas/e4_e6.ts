import type { DefEscena } from './base'
import { acota, facil, mezcla, ventana } from '../kit/pista'
import { situar } from '../kit/kit'
import { pilas } from '../kit/instancias'
import { AJUSTES, AJUSTES_BASE, CUENTAS, ERRORES, LISTA_AJUSTES, contabilizar } from '../motor'
import type { AjusteId, CuentaMayor } from '../motor'
import { conSigno, pesos } from '../kit/formato'
import { COLOR_ELEMENTO, P } from '../kit/paleta'
import { useTienda } from '../estado/tienda'
import { enfoque } from '../kit/enfoque'

const sale = facil('power3.out')
const abrirCuenta = (id: CuentaMayor['cuenta']['id']) => () => useTienda.getState().fijar({ cuentaSel: id, panel: 'libros' })

/** Posición de cada cuenta T: dos filas en anfiteatro. */
export function lugarT(i: number, total: number) {
  const cols = Math.ceil(total / 2), atras = i < cols, k = atras ? i : i - cols, enFila = atras ? cols : total - cols
  const paso = Math.min(4.3, 13.2 / cols)
  return { x: (k - (enFila - 1) / 2) * paso, y: atras ? 2.3 : 0, z: atras ? -0.9 : 3, esc: Math.min(1, paso / 3.05) }
}

export const E4: DefEscena = {
  pista: () => ({ terraza: [2.4, 1.4], neto: [21.4, 2.4, 'power2.inOut'] }),
  dibujar: ({ k, a, t, c, n }) => {
    const M = c.mayor, sel = useTienda.getState().cuentaSel
    k.bloques.caja(0, mezcla(-2.4, 0, a.terraza), -0.95, 14, 2.3, 2.5, P.porcelana)
    // El diario, arriba al centro, reparte cada línea.
    const libro = k.modelo('ico_contabilidad'), lu = ventana(t, 2.2, 18.5, 0.9), ly = 6.9 + Math.sin(k.aire * 1.4) * 0.08
    if (lu > 0) { situar(libro, 0, ly, -1, 1.7 * lu); k.mirar(libro, 0.7) } else libro.visible = false
    const ps = c.polizas, t0 = 7, dur = Math.min(2, 10 / ps.length)
    const actual = Math.floor((t - t0) / dur)
    if (actual >= 0 && actual < ps.length) k.placa('pol', ps[actual].concepto, 0, 8.5, -1, { sub: `${ps[actual].fecha}, póliza ${ps[actual].folio}`, alto: 0.44, op: ventana(t, t0 + actual * dur, t0 + (actual + 1) * dur - 0.25, 0.25) })

    M.forEach((m, i) => {
      const L = lugarT(i, M.length), ap = facil('back.out(1.4)')(acota((t - 3.4 - i * 0.22) / 0.9)); if (ap <= 0) return
      const s = L.esc * ap; situar(k.modelo('t' + i, 'cuenta_t', abrirCuenta(m.cuenta.id)), L.x, L.y, L.z, s)
      const deudora = m.cuenta.naturaleza === 'deudora', e = 0.68 * L.esc, y = L.y + 0.25 * L.esc
      const lado = (sg: number) => pilas(L.x + sg * 0.66 * L.esc, y, L.z - 0.1, 2, 13, e)
      let cg = 0, ab = 0, sc = 0, sa = 0
      m.movimientos.forEach((mv) => {
        const j = ps.findIndex((p) => p.id === mv.polizaId), p = acota((t - t0 - j * dur) / (dur * 0.92))
        const de = { esc: 0.4, en: (_i: number, o: { set: (x: number, y: number, z: number) => void }) => o.set(0, ly, -0.8) }
        const neto = a.neto > 0
        if (mv.debe > 0) { const q = n(mv.debe); if (!neto && p > 0) k.fichas.vuelo('azul', q, de, lado(-1), p, { desde: Math.ceil(cg), arco: 0.9, verOrigen: false }); if (p >= 1) sc += mv.debe; cg += q }
        if (mv.haber > 0) { const q = n(mv.haber); if (!neto && p > 0) k.fichas.vuelo('verde', q, de, lado(1), p, { desde: Math.ceil(ab), arco: 0.9, verOrigen: false }); if (p >= 1) sa += mv.haber; ab += q }
      })
      // Saldo: lo que coincide en ambos lados se compensa y desaparece.
      if (a.neto > 0) { const x = Math.min(cg, ab) * a.neto; k.fichas.pila('azul', cg - x, lado(-1)); k.fichas.pila('verde', ab - x, lado(1)) }
      const fin = a.neto > 0.6, yT = L.y + 2.95 * L.esc
      k.placa('tn' + i, m.cuenta.nombre, L.x, yT, L.z, {
        alto: 0.34, op: ap, estilo: sel === m.cuenta.id ? 'ambar' : fin || t > 17 ? (deudora ? 'azul' : 'verde') : 'blanca',
        sub: fin ? `Saldo ${pesos(m.saldo)}` : undefined, clic: abrirCuenta(m.cuenta.id),
      })
      if (!fin) {
        if (sc) k.placa('tc' + i, pesos(sc), L.x - 0.68 * L.esc, L.y + 0.16, L.z + 0.95 * L.esc, { alto: 0.25, estilo: 'azul', op: ap })
        if (sa) k.placa('ta' + i, pesos(sa), L.x + 0.68 * L.esc, L.y + 0.16, L.z + 0.95 * L.esc, { alto: 0.25, estilo: 'verde', op: ap })
      }
    })
    k.placa('cargos', 'Cargos', -1.3, 6.4, 0.6, { op: ventana(t, 4.6, 7.4), estilo: 'azul', alto: 0.42, ancla: 'der', sub: 'Lado izquierdo' })
    k.placa('abonos', 'Abonos', 1.3, 6.4, 0.6, { op: ventana(t, 4.6, 7.4), estilo: 'verde', alto: 0.42, ancla: 'izq', sub: 'Lado derecho' })
  },
}

export const E5: DefEscena = {
  pista: () => ({ cols: [2.4, 1.6, 'back.out(1.1)'], rayo: [13, 1.4, 'power2.out'], ojo: [17.2, 1], fin: [22.4, 0.8] }),
  dibujar: ({ k, a, t, c }) => {
    const B = c.balanza, H = 5.1, Y0 = 0.36, max = Math.max(B.totalDeudor, B.totalAcreedor, 1), h = (x: number) => (x / max) * H
    const X = 1.75, y = mezcla(-7, 0, a.cols), roja = !B.cuadra && t > 13
    situar(k.modelo('colD', 'columna_vidrio'), -X, y, 0.8); situar(k.modelo('colA', 'columna_vidrio'), X, y, 0.8)
    k.placa('ld', 'Saldos deudores', -X, 0.55, 2.3, { estilo: 'azul', alto: 0.32, op: a.cols }); k.placa('la', 'Saldos acreedores', X, 0.55, 2.3, { estilo: 'verde', alto: 0.32, op: a.cols })
    const filas = B.filas, lapso = 8.2 / Math.max(1, filas.length)
    const pila = { '-1': 0, '1': 0 } as Record<string, number>, ult = { '-1': -1, '1': -1 } as Record<string, number>
    let vD = 0, vA = 0
    filas.forEach((m, i) => {
      for (const sg of [-1, 1] as const) {
        const val = sg < 0 ? m.saldoDeudor : m.saldoAcreedor; if (val <= 0) continue
        const e = sale(acota((t - 4.2 - i * lapso) / 1.5)); if (e <= 0) { continue }
        const alto = h(val), yb = Y0 + pila[sg]; pila[sg] += alto
        if (e > 0.95) { if (sg < 0) vD += val; else vA += val }
        const x = mezcla(sg * 8.5, sg * X, e), yy = mezcla(1, yb, e) + Math.sin(e * Math.PI) * 2.4
        const sosp = m.cuenta.id === 'renta' && !c.error ? ventana(t, 17.6, 22.6, 0.5) : 0
        const mal = m.movimientos.some((q) => q.erroneo) && t > 13
        const color = sosp > 0.5 || (mal && B.cuadra) ? '#F2A900' : mal ? P.alerta : COLOR_ELEMENTO[m.cuenta.elemento]
        k.bloques.caja(x, yy + 0.012, 0.8, 1.42, Math.max(alto - 0.024, 0.02), 1.42, color)
        const yl = Math.max(yb + alto / 2 + 0.2, ult[sg] + 0.86); ult[sg] = yl
        const cambia = sosp > 0.5
        k.placa('b' + sg + i, cambia ? '¿Inventario?' : m.cuenta.nombre, sg * (X + 1.35), yl, 1.2, { sub: pesos(val), alto: 0.33, op: acota(e * 2 - 1), ancla: sg < 0 ? 'der' : 'izq', estilo: cambia ? 'ambar' : 'blanca', clic: abrirCuenta(m.cuenta.id) })
      }
    })
    // Rayo de nivel: si las columnas miden lo mismo, queda horizontal.
    if (a.rayo > 0) {
      const yi = Y0 + h(B.totalDeudor), yd = Y0 + h(B.totalAcreedor), ang = Math.atan2(yd - yi, 2 * X), L = Math.hypot(2 * X, yd - yi) + 2.2, col = B.cuadra ? '#12D69B' : '#FF3B40'
      k.bloques.caja(0, (yi + yd) / 2 + 0.05, 1.62, L * a.rayo, 0.055, 0.055, col, 'luz', ang)
      k.bloques.caja(0, (yi + yd) / 2 + 0.05, -0.02, L * a.rayo, 0.055, 0.055, col, 'luz', ang)
      if (B.cuadra && t < 16) k.perlas.onda(0, yi + 0.1, 0.8, (t - 13) * 2.4, P.esmeralda, acota(1 - (t - 13) / 2.4))
      if (t < 22.6 || !B.cuadra) k.placa('res', B.cuadra ? 'Sumas iguales' : 'No cuadra', 0, 6.95, 1, { sub: B.cuadra ? `${pesos(B.totalDeudor)} = ${pesos(B.totalAcreedor)}` : `Diferencia de ${pesos(Math.abs(B.diferencia))}`, alto: 0.5, estilo: B.cuadra ? 'verde' : 'roja', op: a.rayo * (B.cuadra ? 1 - a.fin : 1) })
    } else if (t > 5) k.placa('acum', pesos(vD), -X, 6.75, 0.8, { alto: 0.4, estilo: 'azul' }), k.placa('acum2', pesos(vA), X, 6.75, 0.8, { alto: 0.4, estilo: 'verde' })
    enfoque.sinError = roja ? 0.35 + 0.35 * Math.sin(t * 5) ** 2 : 1
    if (B.cuadra && a.fin > 0) {
      const er = c.error ? ERRORES[c.error] : null
      k.placa('nec', er ? er.nombre : 'Cuadrada no es lo mismo que correcta', 0, 7.35, 1, { alto: 0.46, estilo: er ? 'ambar' : 'grafito', op: a.fin, sub: er ? 'La balanza cuadra y aun así hay un error' : 'Lo que la balanza no detecta' })
      if (!er) ['Omisión total', 'Cuenta equivocada', 'Errores compensados', 'Criterio incorrecto'].forEach((x, i) =>
        k.placa('nd' + i, x, (i - 1.5) * 3.05, 6.35, 1.4, { alto: 0.32, estilo: 'ambar', op: acota((t - 23.6 - i * 0.55) / 0.4), clic: () => useTienda.getState().fijar({ panel: 'errores' }) }))
    }
  },
}

const PUESTOS: { id: AjusteId; modelo: string; t: number; rot: number }[] = [
  { id: 'depreciacion', modelo: 'equipo', t: 4, rot: -0.5 }, { id: 'energia', modelo: 'medidor', t: 10, rot: 0.1 },
  { id: 'seguro', modelo: 'poliza_seguro', t: 16, rot: 0 }, { id: 'servicio', modelo: 'servicio', t: 21.5, rot: -0.2 },
]
export const E6: DefEscena = {
  pista: () => ({ sube: [2, 1.8, 'back.out(1.2)'], fin: [26.9, 1.2] }),
  dibujar: ({ k, a, t, c }) => {
    const base = contabilizar(c.importes, AJUSTES_BASE, c.error).estados.resultados.utilidad
    let util = base
    PUESTOS.forEach((p, i) => {
      const x = (i - 1.5) * 3.45, z = 0.7, A = AJUSTES[p.id], y0 = mezcla(-3, 0, acota(a.sube * 1.6 - i * 0.2)), activo = c.ajustes[p.id]
      const q = t - p.t, tocar = () => { useTienda.getState().alternarAjuste(p.id) }
      k.bloques.caja(x, y0, z, 2.9, 0.35, 2.7, P.porcelana); k.bloques.caja(x, y0 + 0.35, z + 1.3, 2.6, 0.04, 0.05, activo ? '#12D69B' : '#9FC0FF', 'luz')
      const o = k.modelo('puesto' + i, p.modelo, tocar); situar(o, x, y0 + 0.35, z - 0.15, 1, p.rot + (p.id === 'depreciacion' ? Math.sin(k.aire * 0.6) * 0.08 : 0))
      const [cg, ab] = A.poliza.movimientos, xD = x - 0.75, xH = x + 0.75, zf = 2.75
      // Meses de vida útil o de cobertura: uno se consume.
      if (p.id === 'depreciacion' || p.id === 'seguro') {
        const N = p.id === 'depreciacion' ? 24 : 12, op = ventana(q, 0.4, 27 - p.t, 0.6)
        for (let j = 0; j < N; j++) {
          const g = Math.PI * (0.94 - (j / (N - 1)) * 0.88), r = 1.62, us = j === 0 ? facil('power2.inOut')(acota((q - 1.6) / 1.4)) : 0
          k.fichas.uno(j === 0 && us > 0 ? 'azul' : 'gris', mezcla(x + Math.cos(g) * r, xD, us), mezcla(1.15 + y0 + Math.sin(g) * r, 0.5, us), mezcla(z - 0.6, zf, us), mezcla(Math.PI / 2, 0, us), 0, op * (N === 24 ? 0.33 : 0.52))
        }
        k.placa('mes' + i, N === 24 ? '1 de 24 meses' : '1 de 12 meses', x, 3.55, z - 0.4, { op: ventana(q, 1.2, 5.6, 0.4), alto: 0.32, estilo: 'grafito' })
      }
      const foco = o.getObjectByName('medidor_foco'); if (foco) foco.scale.setScalar(1 + 0.05 * Math.sin(t * 6) * ventana(q, 0, 6))
      if (p.id === 'energia') k.placa('rec', 'Ya se consumió, aún no se paga', x, 3.35, z - 0.3, { op: ventana(q, 1, 5.6, 0.4), alto: 0.3, estilo: 'grafito' })
      if (p.id === 'servicio') k.placa('ser', 'Ya se entregó, aún no se cobra', x, 3.05, z - 0.3, { op: ventana(q, 0.8, 5.2, 0.4), alto: 0.3, estilo: 'grafito' })
      // Póliza de ajuste: cargo y abono por el mismo importe.
      const e1 = facil('back.out(1.5)')(acota((q - 2.6) / 0.8)), e2 = facil('back.out(1.5)')(acota((q - 3.4) / 0.8))
      k.bloques.caja(xD, y0, zf, 1.36, 0.12, 1.1, P.azulHielo); k.bloques.caja(xH, y0, zf, 1.36, 0.12, 1.1, '#CFF3E5')
      const m = Math.max(1, Math.round(A.importe / 1000))
      k.fichas.pila('azul', m * acota(e1), pilas(xD, 0.12, zf, 2, 4, 0.72)); k.fichas.pila('verde', m * acota(e2), pilas(xH, 0.12, zf, 2, 4, 0.72))
      const cerca = 1 - a.fin
      k.placa('pc' + i, CUENTAS[cg.cuenta].corto, xD - 0.02, 0.98, zf + 0.6, { sub: pesos(cg.debe), op: e1 * cerca, alto: 0.27, estilo: 'azul' })
      k.placa('pa' + i, CUENTAS[ab.cuenta].corto, xH + 0.02, 0.98, zf + 0.6, { sub: pesos(ab.haber), op: e2 * cerca, alto: 0.27, estilo: 'verde' })
      if (a.fin > 0) k.placa('pf' + i, A.nombre, x, 3.1, z, { sub: activo ? 'Registrado, toca para quitar' : 'Toca para registrarlo', op: a.fin, alto: 0.3, estilo: activo ? 'verde' : 'blanca', clic: tocar })
      if (q > 4.2) util += A.efectoUtilidad
      k.placa('ef' + i, `Utilidad ${conSigno(A.efectoUtilidad)}`, x, 4.25, z - 0.4, { op: ventana(q, 4.2, 5.7, 0.3), alto: 0.4, estilo: A.efectoUtilidad > 0 ? 'verde' : 'azul' })
    })
    const n = LISTA_AJUSTES.filter((x) => c.ajustes[x]).length, B = c.balanzaAjustada, uf = c.estados.resultados.utilidad
    k.placa('uf', n ? `Balanza ajustada: ${pesos(B.totalDeudor)} = ${pesos(B.totalAcreedor)}` : 'Caso base: sin ajustes pendientes', 0, 5.6, 0, { op: a.fin, alto: 0.46, estilo: 'grafito', sub: n ? `${n === 1 ? '1 ajuste registrado' : n + ' ajustes registrados'}, utilidad ${pesos(uf)}` : `Utilidad ${pesos(uf)}. Con los cuatro ejemplos sería ${pesos(util)}` })
  },
}
