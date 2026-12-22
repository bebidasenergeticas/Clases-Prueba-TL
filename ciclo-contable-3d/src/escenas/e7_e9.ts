import * as THREE from 'three'
import type { Ctx, DefEscena } from './base'
import { acota, facil, mezcla, ventana } from '../kit/pista'
import { situar } from '../kit/kit'
import { cilindro, pilas, punto } from '../kit/instancias'
import type { CuentaMayor, Renglon } from '../motor'
import { CUENTAS } from '../motor'
import { conSigno, pesos } from '../kit/formato'
import { COLOR_ELEMENTO, P } from '../kit/paleta'
import { CAPSULA, factura } from './e1_e3'

const sale = facil('power3.out'), rebote = facil('back.out(1.3)'), suave = facil('power2.inOut')
const Z = 2.3, PISO = 0.4

function resultados({ k, t, c }: Ctx) {
  const r = c.estados.resultados, u = 1 - acota((t - 12.4) / 0.6)
  const otros = r.ingresosTotales - r.ventas
  const pasos = [
    { n: 'Ventas', v: r.ventas, de: 0, a: r.ventas, col: COLOR_ELEMENTO.ingreso, tot: true },
    { n: 'Costo de ventas', v: -r.costoVentas, de: r.ventas, a: r.utilidadBruta, col: COLOR_ELEMENTO.gasto },
    { n: r.utilidadBruta < 0 ? 'Pérdida bruta' : 'Utilidad bruta', v: r.utilidadBruta, de: 0, a: r.utilidadBruta, col: r.utilidadBruta < 0 ? P.alerta : P.esmeraldaClara, tot: true },
    ...(otros ? [{ n: 'Otros ingresos', v: otros, de: r.utilidadBruta, a: r.utilidadBruta + otros, col: COLOR_ELEMENTO.ingreso }] : []),
    { n: 'Gastos', v: -r.gastosTotales, de: r.utilidadBruta + otros, a: r.utilidad, col: COLOR_ELEMENTO.gasto },
    { n: r.utilidad < 0 ? 'Pérdida' : 'Utilidad', v: r.utilidad, de: 0, a: r.utilidad, col: r.utilidad < 0 ? P.alerta : COLOR_ELEMENTO.capital, tot: true },
  ] as { n: string; v: number; de: number; a: number; col: string; tot?: boolean }[]
  const mx = Math.max(...pasos.map((p) => Math.max(p.de, p.a)), 1), mn = Math.min(0, ...pasos.map((p) => Math.min(p.de, p.a))), f = 3.7 / (mx - mn), y0 = PISO - mn * f, ancho = 8.3 / pasos.length
  if (mn < 0) k.bloques.caja(0, y0 - 0.02, Z, 8.4, 0.03, 1.3, P.acero)
  pasos.forEach((p, i) => {
    const e = sale(acota((t - 4.7 - i * 1.15) / 1)) * u; if (e <= 0) return
    const x = (i - (pasos.length - 1) / 2) * ancho, lo = Math.min(p.de, p.a), hi = Math.max(p.de, p.a), h = (hi - lo) * f * e
    // Los totales crecen desde el piso; los costos y gastos descuelgan desde el nivel anterior.
    const yb = p.tot ? (p.a < 0 ? y0 - h : y0) : y0 + hi * f - h
    k.bloques.caja(x, yb, Z, ancho * 0.74, h, 1.15, p.col)
    if (i < pasos.length - 1 && e > 0.9) k.bloques.caja(x + ancho / 2, y0 + p.a * f, Z, ancho * 0.36, 0.03, 0.9, P.grafitoMedio)
    k.placa('r' + i, p.n, x, y0 + hi * f + 0.42, Z + 0.3, { sub: p.tot ? pesos(p.v) : conSigno(p.v), alto: 0.31, op: acota(e * 2 - 1), estilo: i === pasos.length - 1 ? (r.utilidad < 0 ? 'roja' : 'verde') : 'blanca' })
  })
}

function situacion({ k, t, c }: Ctx) {
  const s = c.estados.situacion, u = 1 - acota((t - 25.4) / 0.6), junta = suave(acota((t - 19.9) / 1.6))
  const activos = juntarContra(s.activos), der: Renglon[] = [...s.pasivos, ...s.capital]
  const f = 3.9 / Math.max(s.totalActivo, s.totalPasivo + s.totalCapital, 1), xs = mezcla(2.15, 1.02, junta)
  const col = (rs: Renglon[], sg: number, t0: number) => {
    let y = PISO, ul = -1
    rs.filter((r) => r.importe > 0).forEach((r, i) => {
      const e = sale(acota((t - t0 - i * 0.75) / 0.95)) * u; if (e <= 0) return
      const h = r.importe * f, el = r.cuenta === 'utilidadEjercicio' ? P.esmeralda : r.cuenta ? COLOR_ELEMENTO[CUENTAS[r.cuenta].elemento] : P.azul
      k.bloques.caja(sg * xs, y + (1 - e) * 5 + 0.012, Z, 1.9, Math.max(h - 0.024, 0.02), 1.5, sg < 0 && i > 0 ? (i % 2 ? P.azulClaro : '#3F82FF') : el)
      const yl = Math.max(y + h / 2 + 0.15, ul + 0.6); ul = yl; y += h
      k.placa('s' + sg + i, r.concepto, sg * (xs + 1.12), yl, Z + 0.4, { sub: pesos(r.importe), alto: 0.32, op: acota(e * 2 - 1), ancla: sg < 0 ? 'der' : 'izq' })
    })
    // Una pérdida se ve como una franja roja que recorta el capital.
    rs.filter((r) => r.importe < 0).forEach((r, i) => {
      const e = acota((t - t0 - 2) / 0.8) * u, h = -r.importe * f; if (e <= 0) return
      k.bloques.caja(sg * xs, y - h, Z, 2, h * e, 1.62, P.alerta, 'vidrio'); y -= h
      k.placa('sn' + sg + i, r.concepto, sg * (xs + 1.12), y + h + 0.45, Z + 0.4, { sub: pesos(r.importe), alto: 0.32, op: e, ancla: sg < 0 ? 'der' : 'izq', estilo: 'roja' })
    })
    return y
  }
  const yi = col(activos, -1, 13.4), yd = col(der, 1, 15.2)
  const e = acota((t - 21) / 0.8) * u
  if (e > 0) {
    k.bloques.caja(0, Math.max(yi, yd) + 0.05, Z, 4.6 * e, 0.07, 1.9, s.cuadra ? '#8FE8CB' : P.alerta, 'vidrio')
    const y = 6.25, z = Z - 0.6, q = (i: number) => acota((t - 21 - i * 0.35) / 0.4) * u
    k.placa('eA', 'Activo', -3.75, y, z, { sub: pesos(s.totalActivo), alto: 0.5, estilo: 'azul', op: q(0) }); k.placa('e=', s.cuadra ? '=' : '≠', -1.95, y, z, { alto: 0.8, estilo: 'libre', op: q(1) })
    k.placa('eP', 'Pasivo', -0.35, y, z, { sub: pesos(s.totalPasivo), alto: 0.5, estilo: 'verde', op: q(2) }); k.placa('e+', '+', 1.15, y, z, { alto: 0.8, estilo: 'libre', op: q(3) })
    k.placa('eC', 'Capital contable', 3.6, y, z, { sub: pesos(s.totalCapital), alto: 0.5, estilo: 'verde', op: q(4) })
    if (!s.cuadra) k.placa('eD', 'Hay un error en los registros', 0, 5.2, z + 1, { sub: `Diferencia ${pesos(Math.abs(s.diferencia))}`, alto: 0.36, estilo: 'roja', op: q(5) })
  } else if (t > 13.4) { k.placa('tA', 'Activo', -2.15, 5.4, Z, { alto: 0.4, estilo: 'azul', op: ventana(t, 13.6, 20.6) }); k.placa('tP', 'Pasivo y capital contable', 2.15, 5.4, Z, { alto: 0.4, estilo: 'verde', op: ventana(t, 15.2, 20.6) }) }
}
/** La depreciación acumulada resta al equipo: se muestra el valor neto. */
function juntarContra(rs: Renglon[]): Renglon[] {
  const dep = rs.find((r) => r.cuenta === 'depAcumulada'); if (!dep) return rs
  return rs.filter((r) => r !== dep).map((r) => (r.cuenta === 'equipo' ? { ...r, concepto: 'Equipo neto', importe: r.importe + dep.importe } : r))
}

function flujos({ k, t, c, n, valor }: Ctx) {
  const F = c.estados.flujos, u = acota((t - 26) / 0.7) * (1 - acota((t - 33.5) / 0.6)); if (u <= 0) return
  const items = [...F.financiamiento.map((r) => ({ ...r, g: 'Financiamiento' })), ...F.operacion.map((r) => ({ ...r, g: 'Operación' })), ...F.inversion.map((r) => ({ ...r, g: 'Inversión' }))].filter((r) => r.importe !== 0)
    .sort((a, b) => Math.sign(b.importe) - Math.sign(a.importe))
  const E = 1.45, tq = k.modelo('tanque', 'contenedor'); situar(tq, 0, PISO, Z - 0.2, E * rebote(u)); const tapa = tq.getObjectByName('contenedor_tapa'); if (tapa) tapa.visible = false
  const dentro = cilindro(0, PISO + 0.3, Z - 0.2, 1.08), lapso = 5.6 / Math.max(1, items.length)
  let nivel = 0, monto = 0, ie = 0, is = 0
  const vuelos: (() => void)[] = []
  items.forEach((r, i) => {
    const p = acota((t - 26.9 - i * lapso) / Math.min(1.5, lapso * 1.05)), q = n(Math.abs(r.importe)), entra = r.importe > 0, op = acota((t - 26.7 - i * lapso) / 0.4) * u
    const y = entra ? 4.4 - ie++ * 1.15 : 4.4 - is++ * 1.15, x = entra ? -4 : 4
    k.placa('f' + i, conSigno(r.importe), x, y, Z, { sub: r.concepto, alto: 0.38, op, estilo: entra ? 'azul' : 'grafito', ancla: 'centro' })
    if (p > 0 && p < 1) {
      const base = nivel, afuera = { esc: 0.5, en: (_i: number, o: THREE.Vector3) => { o.set(x * 0.72, y, Z) } }
      vuelos.push(() => { if (entra) k.fichas.vuelo('moneda', q, afuera, dentro, p, { desde: Math.ceil(base), arco: 0.9, verOrigen: false }); else k.fichas.vuelo('moneda', q, dentro, { esc: 0.001, en: afuera.en }, p, { base: base - q, arco: 1.2 }) })
      if (!entra) nivel -= q
      monto += Math.trunc((r.importe * p) / valor) * valor   // el contador avanza en cantidades cerradas
    } else if (p >= 1) { nivel += entra ? q : -q; monto += r.importe }
  })
  if (u >= 1) { k.fichas.pila('moneda', Math.max(0, nivel), dentro); vuelos.forEach((f) => f()) } else if (t > 33) k.fichas.pila('moneda', nivel * u, dentro)
  k.placa('saldo', pesos(monto), 0, 5.15, Z, { sub: 'Efectivo disponible', alto: 0.46, estilo: 'azul', op: u })
}

function cambios({ k, t, c, n }: Ctx) {
  const C = c.estados.cambios, u = acota((t - 34.2) / 0.5); if (u <= 0) return
  const mx = Math.max(C.inicial, C.inicial + C.aportaciones, C.final, 1), f = 3.7 / mx
  const ps = [
    { n: 'Saldo inicial', v: C.inicial, de: 0, a: C.inicial, col: P.acero, tot: true }, { n: 'Aportaciones', v: C.aportaciones, de: C.inicial, a: C.inicial + C.aportaciones, col: COLOR_ELEMENTO.capital },
    { n: C.resultado < 0 ? 'Pérdida' : 'Utilidad', v: C.resultado, de: C.inicial + C.aportaciones, a: C.final, col: C.resultado < 0 ? P.alerta : P.esmeralda }, { n: 'Saldo final', v: C.final, de: 0, a: C.final, col: COLOR_ELEMENTO.capital, tot: true },
  ]
  ps.forEach((p, i) => {
    const e = sale(acota((t - 34.5 - i * 1.25) / 1)); if (e <= 0) return
    const x = (i - 1.5) * 2.15, lo = Math.max(0, Math.min(p.de, p.a)), hi = Math.max(p.de, p.a, 0), h = (hi - lo) * f
    if (h < 0.01) k.bloques.caja(x, PISO, Z, 1.5, 0.05, 1.3, P.acero)
    else if (p.tot) k.bloques.caja(x, PISO, Z, 1.5, h * e, 1.3, p.col)
    else { k.bloques.caja(x, PISO + lo * f + (1 - e) * 3, Z, 1.5, h, 1.3, p.col); if (lo > 0) k.bloques.caja(x, PISO, Z, 1.44, lo * f * e, 1.24, '#BFEFDD', 'vidrio') }
    if (i < 3 && e > 0.9) k.bloques.caja(x + 1.07, PISO + p.a * f, Z, 0.66, 0.03, 1, P.grafitoMedio)
    k.placa('k' + i, p.n, x, PISO + hi * f + 0.45, Z + 0.3, { sub: p.tot ? pesos(p.v) : conSigno(p.v), alto: 0.34, op: acota(e * 2 - 1), estilo: i === 3 ? 'verde' : 'blanca' })
  })
  void n
}

const TITULO7: [string, number, number][] = [['Estado de resultados', 4.4, 12.2], ['Estado de situación financiera', 13.2, 20.4], ['Estado de flujos de efectivo', 26.2, 33.4], ['Estado de cambios en el capital contable', 34.2, 99]]
export const E7: DefEscena = {
  pista: () => ({ sube: [1.6, 1.8, 'power3.out'], g1: [12.3, 1.3], g2: [25.3, 1.3], g3: [33.3, 1.3] }),
  dibujar: (x) => {
    const { k, a, t } = x
    situar(k.modelo('tornamesa'), 0, mezcla(-1, 0, a.sube), 1.4, 1, (a.g1 + a.g2 + a.g3) * -Math.PI / 2)
    // El contenido viaja con la plataforma: se retira un estado y llega el siguiente.
    if (t > 4 && t < 13) resultados(x)
    if (t > 13 && t < 26) situacion(x)
    if (t >= 26 && t < 34.1) flujos(x)
    if (t >= 34) cambios(x)
    TITULO7.forEach(([s, i, f], j) => k.placa('tit' + j, s, 0, j === 1 ? 7.45 : 6.55, 0.6, { estilo: 'grafito', alto: 0.44, op: ventana(t, i, f, 0.5) }))
  },
}

export const E8: DefEscena = {
  pista: () => ({
    sube: [2.2, 1.6, 'back.out(1.2)'], junta: [9.3, 2.8, 'none'], compensa: [12.3, 1.5, 'power2.inOut'], traslado: [14.4, 2.6, 'none'],
    guarda: [17.6, 2.6, 'power2.inOut'], puerta: [[4, 2.2, 'power2.inOut', 0, 1], [20.2, 2, 'power2.inOut', 1, 0]], puente: [22.6, 1.6, 'back.out(1.1)'], cruza: [25, 5, 'power1.inOut'],
  }),
  dibujar: ({ k, a, t, c, n }) => {
    const temp = c.mayorAjustado.filter((m) => m.cuenta.temporal && m.saldo !== 0), perm = c.mayorAjustado.filter((m) => !m.cuenta.temporal && (m.saldoDeudor || m.saldoAcreedor))
    const util = c.estados.resultados.utilidad, NT = temp.length, u = a.sube
    const xt = (i: number) => -4.35 + (i % 3 - (Math.min(3, NT) - 1) / 2) * 1.75, zt = (i: number) => 2.7 - Math.floor(i / 3) * 1.75
    // Cuenta resumen: ahí se encuentran ingresos y gastos.
    const RX = -0.35, RZ = 1.2, res = k.modelo('resumen', 'contenedor'), rs = u * (1 - a.guarda); if (rs > 0.02) situar(res, RX, 0, RZ, rs)
    const tapa = res.getObjectByName('contenedor_tapa'); if (tapa) tapa.visible = false; res.visible = rs > 0.02
    k.placa('pg', 'Pérdidas y ganancias', RX, 3.2, RZ, { sub: 'Cuenta resumen', alto: 0.34, op: ventana(t, 9, 17.4), estilo: 'grafito' })
    const DI = pilas(RX - 0.36, 0.24, RZ, 1, 40, 0.9), DD = pilas(RX + 0.36, 0.24, RZ, 1, 40, 0.9)
    let ing = 0, gas = 0
    temp.forEach((m: CuentaMayor, i) => {
      const x = xt(i), z = mezcla(zt(i), -3.4, a.guarda), s = mezcla(1, 0.4, a.guarda) * u, y = Math.sin(a.guarda * Math.PI) * 0.8, ac = m.saldoAcreedor > 0, q = n(ac ? m.saldoAcreedor : m.saldoDeudor), xx = mezcla(x, 0, a.guarda)
      if (a.guarda < 1) k.bloques.caja(xx, y, z, 1.35 * s, 0.22 * s, 1.35 * s, ac ? P.esmeralda : P.azulClaro)
      const O = pilas(x, 0.22, z, 2, 10, 0.72)
      if (a.junta <= 0) k.fichas.pila(ac ? 'verde' : 'azul', q * u, O)
      else if (a.junta < 1) k.fichas.vuelo(ac ? 'verde' : 'azul', q, O, ac ? DI : DD, a.junta, { desde: Math.ceil(ac ? ing : gas), arco: 1.6 })
      if (ac) ing += q; else gas += q
      k.placa('te' + i, m.cuenta.corto, x, 1.55, z + 0.4, { sub: a.junta >= 1 ? pesos(0) : pesos(ac ? m.saldoAcreedor : m.saldoDeudor), alto: 0.3, estilo: a.junta >= 1 ? 'grafito' : ac ? 'verde' : 'azul', op: u * (1 - acota(a.guarda * 4)) })
    })
    k.placa('tmp', 'Cuentas temporales', -4.35, 3.1, 0.6, { op: ventana(t, 4.4, 9), alto: 0.4, sub: 'Miden un solo periodo', estilo: 'libre' })
    if (a.junta >= 1 && a.traslado < 1) {
      const x = Math.min(ing, gas) * a.compensa
      if (a.traslado <= 0) { k.fichas.pila('verde', ing - x, DI); k.fichas.pila('azul', gas - x, DD) }
      k.placa('ut', util < 0 ? 'Pérdida' : 'Utilidad', RX, 4.35, RZ, { sub: pesos(Math.abs(util)), alto: 0.44, estilo: util < 0 ? 'roja' : 'verde', op: ventana(t, 13.4, 17, 0.4) })
    }
    // Cuentas permanentes: conservan su saldo y cruzan al siguiente periodo.
    const lista: { n: string; v: number; d: boolean; r?: boolean }[] = [...perm.map((m) => ({ n: m.cuenta.corto, v: m.saldoDeudor || m.saldoAcreedor, d: m.saldoDeudor > 0 })), { n: util < 0 ? 'Pérdida' : 'Resultado', v: Math.abs(util), d: util < 0, r: true }]
    const cols = Math.min(4, lista.length), pasoX = 1.42
    lista.forEach((m, i) => {
      const cx = 1.75 + (i % cols) * pasoX, cz = 2.9 - Math.floor(i / cols) * 1.5
      const p = suave(acota(a.cruza * 1.9 - ((cols - 1 - (i % cols)) / cols) * 0.7)), x = cx + p * 7.2, y = 0.42 * suave(acota((x - 6) / 1.2)) * a.puente, z = mezcla(cz, 1.6 + (cz - 2.9) * 0.5, p)
      k.bloques.caja(x, y, z, 1.25 * u, 0.2, 1.25 * u, m.d ? P.azul : COLOR_ELEMENTO.capital)
      const D = pilas(x, y + 0.2, z - 0.22, 2, 10, 0.66), q = n(m.v)
      if (!m.r) k.fichas.pila(m.d ? 'azul' : 'verde', q * u, D)
      else if (a.traslado > 0 && a.traslado < 1) k.fichas.vuelo(m.d ? 'azul' : 'verde', q, util < 0 ? DD : DI, D, a.traslado, { arco: 2 })
      else if (a.traslado >= 1) k.fichas.pila(m.d ? 'azul' : 'verde', q, D)
      if (!m.r || a.traslado > 0.6) k.placa('pe' + i, m.n, x, y + 1.7 + (Math.floor(i / cols)) * 0.5, z + 0.3, { sub: pesos(m.v), alto: 0.27, estilo: m.d ? 'azul' : 'verde', op: u * acota((t - 4) / 0.6) })
    })
    const B = c.cierre.balanzaPosterior
    k.placa('post', 'Balanza posterior al cierre', 3.5, 5, 1, { sub: `${pesos(B.totalDeudor)} ${B.cuadra ? '=' : '≠'} ${pesos(B.totalAcreedor)}`, alto: 0.44, estilo: B.cuadra ? 'grafito' : 'roja', op: ventana(t, 19.2, 24.6) })
    if (a.puente > 0) { situar(k.modelo('puente'), 8.2, mezcla(-4, 0, a.puente), 1.6); k.placa('abr', 'Siguiente periodo', 9.9, 4.9, 1.6, { op: ventana(t, 24.6, 99), alto: 0.42, sub: '1 de abril', estilo: 'blanca' }) }
  },
}

const MODS = [
  ['ventas', 'Ventas', 4], ['compras', 'Compras', 3], ['inventarios', 'Inventarios', 2], ['facturacion', 'Facturación', 1], ['contabilidad', 'Contabilidad', 0],
] as const
const RM = 7.2
const lugarMod = (i: number): [number, number, number] => { const g = (MODS[i][2] / 5) * Math.PI * 2; return [Math.sin(g) * RM, 0, Math.cos(g) * RM] }
export const E9: DefEscena = {
  pista: () => ({ emerge: [1.4, 4.6, 'power3.out'], mods: [10.4, 1], ia: [22.6, 1.8, 'power3.out'], hum: [29, 1.6, 'power3.out'], sello: [31.2, 1.5, 'none'], fin: [33.8, 1.2] }),
  dibujar: ({ k, a, t, c }) => {
    const nu = k.actor('nucleo', [['nucleo_giro', k.aire, 1]]); situar(nu, 0, mezcla(-10.5, 0, a.emerge), 0)
    const cen: [number, number, number] = [0, 4.6, 0]
    MODS.forEach(([id, nom], i) => {
      const e = rebote(acota((t - 10.6 - i * 0.55) / 1)); if (e <= 0) return
      const [x, , z] = lugarMod(i)
      situar(k.modelo('mod' + i, 'modulo'), x, mezcla(-2.2, 0, e), z, 1); const ic = k.modelo('ico_' + id); situar(ic, x, mezcla(-1, 1.68, e) + Math.sin(k.aire * 1.2 + i) * 0.05, z, 1.25 * acota(e)); k.mirar(ic, 0.8)
      const vis = 1 - acota((t - 22.4) / 0.6) + a.fin
      k.placa('m' + i, nom, x, 3.55, z, { alto: 0.42, op: e * acota(vis), estilo: i === 4 ? 'azul' : 'blanca' })
      const quieto = t < 17 || t > 22.4 ? 1 : 0.25
      k.perlas.arco([x, 1.9, z], cen, 0.7, 16, k.aire * 0.32 + i * 0.13, '#4C8DFF', acota(e) * quieto, 0.06); k.perlas.arco(cen, [x, 1.9, z], 0.35, 10, k.aire * 0.32 + i * 0.29, '#2FD3A2', acota(e) * quieto, 0.05)
    })
    // Una sola captura recorre el sistema: ventas → núcleo → inventarios, facturación y contabilidad.
    if (t > 17 && t < 23) {
      const tramo = (de: [number, number, number], hasta: [number, number, number], t0: number, d: number, col: string) => {
        const p = acota((t - t0) / d); if (p <= 0 || p >= 1) return; const e = suave(p)
        for (let j = 0; j < 22; j++) { const q = e - j * 0.014; if (q > 0) k.perlas.una(mezcla(de[0], hasta[0], q), mezcla(de[1], hasta[1], q) + 3 * q * (1 - q), mezcla(de[2], hasta[2], q), 0.2 * (1 - j / 22), col, 1.8) }
      }
      const top = (i: number): [number, number, number] => { const [x, , z] = lugarMod(i); return [x, 2, z] }
      tramo(top(0), cen, 17.4, 1.3, '#5C9BFF'); tramo(cen, top(2), 18.8, 1.2, '#5C9BFF'); tramo(cen, top(3), 19.1, 1.2, '#5C9BFF'); tramo(cen, top(4), 20.3, 1.2, '#2FD3A2')
      const pl = (i: number, s: string, sub: string, t0: number) => { const [x, , z] = lugarMod(i); k.placa('fl' + i, s, x, 4.75, z, { sub, alto: 0.4, estilo: i === 4 ? 'verde' : 'azul', op: ventana(t, t0, 22.6, 0.4) }) }
      pl(0, `Venta de ${pesos(c.importes.venta)}`, 'Se captura una vez', 17.2); pl(2, 'Sale mercancía', pesos(c.importes.costo), 19.9); pl(3, 'Se emite la factura', 'Documento fuente', 20.2); pl(4, 'Asiento generado', 'Queda ligado a su factura', 21.3)
    }
    // IA: extrae y propone. Regla exacta: verifica. Persona: autoriza.
    if (a.ia > 0 && a.fin < 1) {
      const f = 1 - a.fin, y = 2.5, z = 10.4, le = k.modelo('lente_ia'); situar(le, -0.15, mezcla(7, 3.05, a.ia) + Math.sin(k.aire * 1.3) * 0.06, z - 0.6, 0.95 * a.ia * f)
      const an = le.getObjectByName('lente_anillo'); if (an) an.rotation.y = k.aire * 0.9
      const li = acota((t - 24) / 2.2); factura(k, 'fia', c, -3.3, mezcla(-1, y, a.ia), z, 1.05 * a.ia * f, 0.25, li, 0.9)
      k.perlas.arco([-2.5, y + 0.3, z], [-0.9, 3, z - 0.5], 0.25, 18, t * 0.8, '#5C9BFF', ventana(t, 24, 27) * f, 0.05)
      const pr = acota((t - 26) / 0.5) * f, val = t > 32.2
      k.perlas.arco([0.7, 3, z - 0.5], [2, y + 0.3, z], 0.2, 14, t * 0.8, '#5C9BFF', ventana(t, 26, 28.6) * f, 0.05)
      k.placa('le', 'La IA lee y propone', -0.15, 4.75, z - 0.6, { alto: 0.3, op: ventana(t, 24.2, 29.2) * f, estilo: 'grafito' })
      k.placa('pro', 'Efectivo / Ventas', 3, 3.5, z, { sub: val ? 'Póliza autorizada' : 'Propuesta, pendiente de revisar', alto: 0.33, estilo: val ? 'verde' : 'ambar', op: pr })
      const re = acota((t - 29.6) / 0.5) * f
      k.placa('reg', `Debe ${pesos(c.importes.venta)} = Haber ${pesos(c.importes.venta)}`, -0.15, 4.75, z - 0.6, { sub: 'Regla exacta, no la decide la IA', alto: 0.33, estilo: 'azul', op: re })
      if (a.hum > 0) {
        situar(k.actor('contadora', a.sello > 0 && a.sello < 1 ? [['contadora_reposo', k.aire, 0.0001], ['contadora_sellar', a.sello * 1.49, 1]] : [['contadora_reposo', k.aire, 1]]), mezcla(7.5, 3.6, a.hum), 0, z - 0.7, 1.05 * f, -0.45)
        k.bloques.caja(2.55, 0, z + 0.35, 1.5 * a.hum * f, 0.85, 1 * f, P.porcelana)
        const b = Math.sin(acota((a.sello - 0.12) / 0.6) * Math.PI); situar(k.modelo('sello'), 2.55, 0.87 + (1 - b) * 0.6, z + 0.35, 0.8 * a.hum * f)
        if (val && t < 34) k.perlas.onda(2.55, 0.9, z + 0.35, (t - 32.2) * 2.6, P.esmeralda, acota(1 - (t - 32.2) / 1.6))
        k.placa('aut', 'Una persona autoriza', 3.4, 4.35, z - 0.5, { alto: 0.32, estilo: 'verde', op: acota((t - 32.2) / 0.4) * f })
      }
    }
    void CAPSULA; void punto
  },
}
