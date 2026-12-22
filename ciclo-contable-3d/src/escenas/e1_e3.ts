import * as THREE from 'three'
import type { DefEscena } from './base'
import { acota, facil, mezcla, ventana } from '../kit/pista'
import { situar } from '../kit/kit'
import { cilindro, pilas } from '../kit/instancias'
import { CUENTAS } from '../motor'
import type { Poliza } from '../motor'
import { pesos } from '../kit/formato'
import { P } from '../kit/paleta'
import { CAMPOS, dibujarFactura, dibujarPagina } from './papeles'
import type { Kit } from '../kit/kit'
import type { Contabilidad } from '../motor'

const v = new THREE.Vector3()
const rebote = facil('back.out(1.6)')

/** Factura física: hoja de Blender con su cara impresa. */
export function factura(k: Kit, id: string, c: Contabilidad, x: number, y: number, z: number, s: number, giro = 0, luz = 0, frente = 1) {
  const o = k.modelo(id, 'factura'); situar(o, x, y, z, s, giro); if (frente) { k.mirar(o, frente); o.rotateY(giro) }
  const cara = k.lienzo(id + ':cara', 1.52, 2.08, 340, `${c.importes.venta}|${luz.toFixed(2)}`, (g, W, H) => dibujarFactura(g, W, H, c, luz))
  cara.position.copy(o.position); cara.quaternion.copy(o.quaternion); cara.scale.setScalar(s); cara.translateZ(0.085 * s)
}
/** Lugar donde se detiene la cápsula en cada estación. */
export const CAPSULA = { x: -5.6, y: 1.15, z: 5.5 }

export const E1: DefEscena = {
  pista: () => ({
    andar: [0.5, 3.8, 'power1.inOut'], caja: [9.4, 2.4], entrega: [9, 2.2, 'none'], pago: [13.1, 3.3, 'none'],
    factura: [17.1, 2.2, 'power3.out'], pulso: [21.6, 2.2, 'power2.out'], salir: [23.4, 2.3],
  }),
  dibujar: ({ k, a, t, c, n }) => {
    const venta = c.importes.venta
    situar(k.modelo('mostrador'), 2.6, 0, 0.3); situar(k.modelo('registradora'), 3.5, 1.15, 0.2, 1 + 0.05 * ventana(t, 16.6, 17.1, 0.2), -0.35)
    const da = a.entrega > 0 && a.entrega < 1
    situar(k.actor('don_beto', da ? [['don_beto_reposo', k.aire, 0.0001], ['don_beto_entregar', a.entrega * 1.98, 1]] : [['don_beto_reposo', k.aire, 1]]), 2.1, 0, -1.25, 1, -0.45)
    const caminando = acota(a.andar * 14) * acota((1 - a.andar) * 14)
    situar(k.actor('clienta', [['clienta_reposo', k.aire + 0.7, 1 - caminando], ['clienta_caminar', a.andar * 5, Math.max(caminando, 0.0001)]]), mezcla(-7.4, -0.35, a.andar), 0, mezcla(3.4, 0.9, a.andar), 1, mezcla(1.75, 1.0, acota(a.andar * 1.3 - 0.3)))

    // No todo se registra: la conversación aparece y se apaga en gris.
    const habla = ventana(t, 4.8, 8.5, 0.45)
    k.placa('pregunta', '¿Cuánto cuesta?', -0.5, 2.75, 1, { op: habla, alto: 0.36 })
    k.placa('noreg', 'No se registra', -0.5, 3.3, 1, { op: ventana(t, 6.4, 8.5, 0.4), alto: 0.3, estilo: 'grafito' })

    // La mercancía cambia de manos.
    const e = a.caja
    situar(k.modelo('mercancia'), mezcla(1.05, 0.22, e), mezcla(1.15, 0.78, e) + Math.sin(e * Math.PI) * 0.7, mezcla(0.35, 1.5, e), mezcla(0.88, 0.62, e), mezcla(0.2, 1.0, e))
    k.placa('sale', 'Sale mercancía', 0.6, 2.75, 1.2, { op: ventana(t, 10, 13, 0.4), alto: 0.34 })

    // El dinero entra: monedas reales, contables de diez en diez.
    const llegan = k.fichas.vuelo('moneda', n(venta), { esc: 0.75, en: (_i, o) => { o.set(0.35, 1.45, 1.5) } }, pilas(2.62, 1.15, 0.62, 3, 5, 0.75), a.pago, { arco: 1.5, verOrigen: false })
    k.placa('entra', '+' + pesos(Math.round(venta * acota(llegan / Math.max(n(venta), 1e-6)))), 2.5, 2.95, 0.6, { sub: 'Entra efectivo', op: llegan > 0 ? ventana(t, 13.4, 20.8, 0.4) : 0, alto: 0.42, estilo: 'azul' })

    // Nace el documento fuente.
    if (a.factura > 0) {
      const f = a.factura, s = a.salir, q = facil('power2.inOut')(s)
      factura(k, 'factura', c, mezcla(mezcla(3.5, -2.35, f), CAPSULA.x, q), mezcla(mezcla(2.2, 3.3, f), CAPSULA.y, q) + Math.sin(s * Math.PI) * 1.6, mezcla(mezcla(0.4, 2.5, f), CAPSULA.z, q), mezcla(mezcla(0.12, 1.3, rebote(f)), 0.28, q), (1 - f) * 3.1, 0, 1)
      if (a.pulso > 0 && a.pulso < 1) { k.perlas.onda(-1.2, 0.12, 1.4, 0.5 + a.pulso * 6, P.azul, 1 - a.pulso); k.perlas.onda(-1.2, 0.12, 1.4, 0.2 + a.pulso * 4, P.azul, 1 - a.pulso) }
      k.placa('sireg', 'Sí se registra', -2.35, 5.35, 2.5, { op: ventana(t, 21.7, 25.2, 0.4), alto: 0.42, estilo: 'azul', sub: 'Cambió los recursos y se puede medir' })
    }
  },
}

const EL = [
  ['activo', 'Activo', 'Lo que tiene'], ['pasivo', 'Pasivo', 'Lo que debe'], ['capital', 'Capital', 'De los dueños'],
  ['ingreso', 'Ingresos', 'Lo que gana'], ['gasto', 'Gastos', 'Lo que consume'],
] as const
const XE = (i: number) => (i - 2) * 2.7

export const E2: DefEscena = {
  pista: () => ({
    sube: [2.9, 1.6], barrido: [4.6, 3.2, 'power1.inOut'], datos: [8.1, 1.4], fuera: [13.6, 1.2],
    c0: [14, 1.1, 'back.out(1.3)'], c1: [14.25, 1.1, 'back.out(1.3)'], c2: [14.5, 1.1, 'back.out(1.3)'], c3: [14.75, 1.1, 'back.out(1.3)'], c4: [15, 1.1, 'back.out(1.3)'],
    venta: [18, 3.4, 'none'], costo: [22.9, 2.8, 'none'],
  }),
  dibujar: ({ k, a, t, c, n }) => {
    const { capital, venta, costo } = c.importes
    // Lectura del documento.
    const s = a.sube, d = a.datos, f = a.fuera, luz = a.barrido
    const fx = mezcla(mezcla(CAPSULA.x, 0, s), -2.6, d), fy = mezcla(mezcla(CAPSULA.y, 3.5, s), 5.9, f), fz = mezcla(mezcla(CAPSULA.z, 1.6, s), -1.2, f)
    if (t < 27) factura(k, 'factura', c, mezcla(fx, 0, f), fy + Math.sin(s * Math.PI) * 1.2, fz, mezcla(mezcla(0.28, 1.5, s), 0.6, f), 0, luz * 1.02)
    if (t > 4.5 && t < 8) {
      const y = 5.05 - luz * 3.1, op = ventana(t, 4.5, 7.6, 0.3)
      k.bloques.caja(0, y, 1.95, 3.1 * op, 0.05, 0.05, '#5C9BFF', 'luz')
      for (let i = 0; i < 26; i++) k.perlas.una(-1.45 + (i / 25) * 2.9, y + Math.sin(i * 2.1 + t * 7) * 0.09, 2 + Math.cos(i * 1.7 + t * 5) * 0.12, 0.03 * op, P.azul)
    }
    const DATOS: [string, string, number][] = [['10 de marzo', 'Fecha', CAMPOS.fecha], ['Venta de mercancía', 'Concepto', CAMPOS.concepto], [pesos(venta), 'Importe', CAMPOS.importe], ['Efectivo y Ventas', 'Cuentas afectadas', 0.6]]
    DATOS.forEach(([v1, et, yy], i) => {
      const p = facil('power3.out')(acota((t - 8.3 - i * 1.15) / 0.9)), op = p * (1 - f); if (op <= 0) return
      const y0 = 3.5 + (0.5 - yy) * 3, y1 = 5.35 - i * 1.22
      k.placa('dato' + i, v1, mezcla(-2.4, 0.35, p), mezcla(y0, y1, p), 2, { sub: et, ancla: 'izq', alto: 0.47, op, estilo: i === 3 ? 'azul' : 'blanca' })
      k.perlas.arco([-1.5, y0, 1.9], [0.3, y1, 1.95], 0.12, 12, t * 0.6 + i * 0.2, P.azul, op * 0.8, 0.045)
    })
    // Los cinco elementos.
    EL.forEach(([id, nombre, idea], i) => {
      const u = a['c' + i]; if (u <= 0) return
      const o = k.modelo('cont' + i, 'contenedor'); situar(o, XE(i), mezcla(-3.4, 0, u), 1.3)
      const tapa = o.getObjectByName('contenedor_tapa'); if (tapa) { tapa.userData.y0 ??= tapa.position.y; tapa.position.y = tapa.userData.y0 + 0.9 * ventana(t, 16.6, 26.2, 0.8) }
      const deudora = id === 'activo' || id === 'gasto'
      k.placa('el' + i, nombre, XE(i), mezcla(0.4, 0.62, u), 2.75, { sub: idea, alto: 0.36, op: acota(u * 2 - 1), estilo: deudora ? 'azul' : 'verde' })
    })
    if (a.c4 > 0.9) {
      const y = 0.24, z = 1.3, base = n(capital), op = acota((t - 15.9) / 0.6), nV = n(venta), nC = n(costo)
      const A = cilindro(XE(0), y, z), K = cilindro(XE(2), y, z), I = cilindro(XE(3), y, z), G = cilindro(XE(4), y, z)
      const enA = base * op + (a.venta >= 1 ? nV : 0)
      k.fichas.pila('azul', Math.max(0, enA - (a.costo > 0 ? nC : 0)), A); k.fichas.pila('verde', base * op, K)
      const origen = { esc: 0.7, en: (_i: number, o: THREE.Vector3) => { o.set(0, 5.4, -1) } }
      if (a.venta > 0 && a.venta < 1) k.fichas.vuelo('azul', nV, origen, A, a.venta, { desde: base, arco: 0.8, verOrigen: false })
      if (a.venta > 0) k.fichas.vuelo('verde', nV, origen, I, a.venta, { arco: 0.8, verOrigen: false })
      if (a.costo > 0) k.fichas.vuelo('azul', nC, A, G, a.costo, { base: enA - nC, arco: 2.6 })
      k.placa('v1', '+' + pesos(venta), XE(0), 4.25, 1.3, { sub: 'Aumenta Efectivo', op: ventana(t, 18.4, 22.4), alto: 0.4, estilo: 'azul' })
      k.placa('v2', '+' + pesos(venta), XE(3), 4.25, 1.3, { sub: 'Aumentan Ventas', op: ventana(t, 18.8, 22.4), alto: 0.4, estilo: 'verde' })
      k.placa('c1', '−' + pesos(costo), XE(0), 4.25, 1.3, { sub: 'Baja Inventario', op: ventana(t, 23, 26.6), alto: 0.4 })
      k.placa('c2', '+' + pesos(costo), XE(4), 4.25, 1.3, { sub: 'Aumenta Costo de ventas', op: ventana(t, 24.2, 26.6), alto: 0.4, estilo: 'azul' })
    }
  },
}

const deOrigen = (c: Contabilidad, o: string) => c.polizas.find((p) => p.origen === o)
const suma = (p: Poliza | undefined, lado: 'debe' | 'haber') => p ? p.movimientos.reduce((s, m) => s + m[lado], 0) : 0
const nombre = (p: Poliza | undefined, lado: 'debe' | 'haber') => { const m = p?.movimientos.find((x) => x[lado] > 0); return m ? CUENTAS[m.cuenta].nombre : '' }

export const E3: DefEscena = {
  pista: () => ({
    entra: [2.6, 1.6, 'back.out(1.1)'], d1: [4.4, 2, 'none'], d2: [6.6, 2, 'none'], h1: [9.1, 1.9, 'none'], h2: [11.2, 1.9, 'none'],
    limpia: [16.6, 0.7], c1: [17.4, 1.8, 'none'], c2: [19.4, 1.8, 'none'], fin: [21.6, 1],
  }),
  dibujar: ({ k, a, t, c, n }) => {
    const venta = deOrigen(c, 'venta'), costo = deOrigen(c, 'costo'), D = n(suma(venta, 'debe')), H = n(suma(venta, 'haber')), CD = n(suma(costo, 'debe')), CH = n(suma(costo, 'haber'))
    // Dos plataformas: Debe a la izquierda, Haber a la derecha.
    const u = a.entra, yP = mezcla(-0.6, 0, u)
    for (const [x, col, nom, sub] of [[-5.1, P.azul, 'Debe', 'Cargos'], [5.1, P.esmeralda, 'Haber', 'Abonos']] as const) {
      k.bloques.caja(x, yP, 1.6, 2.7, 0.22, 2.3, P.porcelana); k.bloques.caja(x, yP + 0.22, 1.6, 2.4, 0.16, 2, col)
      k.placa(nom, nom, x, 0.75, 3.1, { sub, alto: 0.46, estilo: x < 0 ? 'azul' : 'verde', op: u * (1 - acota((t - 21.8) / 0.5)) })
    }
    const PD = pilas(-5.1, 0.38, 1.3, 3, 10, 0.85), PH = pilas(5.1, 0.38, 1.3, 3, 10, 0.85)
    const fuente1 = { esc: 0.6, en: (_i: number, o: THREE.Vector3) => { o.set(CAPSULA.x, CAPSULA.y, CAPSULA.z) } }
    const fuente2 = { esc: 0.6, en: (_i: number, o: THREE.Vector3) => { o.set(0, 6, -1.5) } }

    // Balanza física: el ángulo se calcula con el peso que ya cayó en cada plato.
    const bal = k.modelo('balanza_romana'), ESC = 0.86; situar(bal, 0, mezcla(-5, 0, u), 1.3, ESC)
    const viga = bal.getObjectByName('balanza_viga'), pi = bal.getObjectByName('balanza_plato_izq'), pd = bal.getObjectByName('balanza_plato_der')
    const seg2 = (p: number, m: number) => { let s = 0; for (let i = 0; i < Math.ceil(m); i++) s += facil('power1.in')(acota(p * 2.8 - (m > 1 ? i / (m - 1) : 0) * 1.8)) >= 0.98 ? Math.min(1, m - i) : 0; return s }
    const lim = 1 - a.limpia
    const wI = seg2(a.d2, D) * lim + seg2(a.c2, CD), wD = seg2(a.h2, H) * lim + seg2(a.c2, CH), ref = Math.max(D, H, 1)
    const vib = (t0: number) => (t > t0 ? Math.exp(-(t - t0) * 1.5) * Math.sin((t - t0) * 5.2) * 0.05 : 0)
    const ang = acota((wI - wD) / ref, -1, 1) * 0.2 + vib(8.3) - vib(13)
    if (viga) viga.rotation.z = ang; if (pi) pi.rotation.z = -ang; if (pd) pd.rotation.z = -ang
    bal.updateWorldMatrix(true, true)
    const plato = (o: THREE.Object3D | undefined, x: number) => { if (!o) return cilindro(x, 1.2, 1.3, 0.85); o.localToWorld(v.set(0, -2.28, 0)); k.grupo.worldToLocal(v); return cilindro(v.x, v.y, v.z, 0.85) }
    const PI = plato(pi, -2.3), PDr = plato(pd, 2.3)

    if (a.d1 > 0 && a.d2 <= 0) k.fichas.vuelo('azul', D, fuente1, PD, a.d1, { verOrigen: false }); else if (a.d2 > 0 && lim > 0) k.fichas.vuelo('azul', D * lim, PD, PI, a.d2, { arco: 1.4 })
    if (a.h1 > 0 && a.h2 <= 0) k.fichas.vuelo('verde', H, fuente1, PH, a.h1, { verOrigen: false, arco: 3 }); else if (a.h2 > 0 && lim > 0) k.fichas.vuelo('verde', H * lim, PH, PDr, a.h2, { arco: 1.4 })
    if (a.c1 > 0 && a.c2 <= 0) { k.fichas.vuelo('azul', CD, fuente2, PD, a.c1, { verOrigen: false, arco: 0.6 }); k.fichas.vuelo('verde', CH, fuente2, PH, a.c1, { verOrigen: false, arco: 0.6 }) }
    else if (a.c2 > 0) { k.fichas.vuelo('azul', CD, PD, PI, a.c2, { arco: 1.2 }); k.fichas.vuelo('verde', CH, PH, PDr, a.c2, { arco: 1.2 }) }

    const cuadra = Math.abs(D - H) < 1e-6
    k.placa('n1', nombre(venta, 'debe') || 'Sin cargo', -5.1, 2.75, 1.3, { sub: pesos(suma(venta, 'debe')), op: ventana(t, 4.8, 16.6), alto: 0.4 })
    k.placa('n2', nombre(venta, 'haber') || 'Falta el abono', 5.1, 2.75, 1.3, { sub: pesos(suma(venta, 'haber')), op: ventana(t, 9.4, 16.6), alto: 0.4, estilo: suma(venta, 'haber') ? 'blanca' : 'roja' })
    k.placa('n3', nombre(costo, 'debe'), -5.1, 2.4, 1.3, { sub: pesos(suma(costo, 'debe')), op: ventana(t, 17.8, 22), alto: 0.4 })
    k.placa('n4', nombre(costo, 'haber'), 5.1, 2.4, 1.3, { sub: pesos(suma(costo, 'haber')), op: ventana(t, 17.8, 22), alto: 0.4 })
    k.placa('eq', cuadra ? 'Cargos = Abonos' : 'No cuadra', 0, 5.05, 1.8, { op: ventana(t, 13.6, 16.8), alto: 0.46, estilo: cuadra ? 'verde' : 'roja', sub: cuadra ? pesos(suma(venta, 'debe')) : `Diferencia ${pesos(Math.abs(suma(venta, 'debe') - suma(venta, 'haber')))}` })
    if (cuadra && t > 13.5 && t < 15.6) k.perlas.onda(0, 0.12, 1.3, (t - 13.5) * 3.4, P.esmeralda, 1 - (t - 13.5) / 2.1)

    // El diario se escribe solo, en orden de fecha.
    const otras = c.polizas.filter((p) => p.origen !== 'venta' && p.origen !== 'costo')
    const lineas = (p: Poliza) => {
      if (p.origen === 'venta') return (t > 8.4 ? 1 : 0) + (t > 12.9 ? 1 : 0)
      if (p.origen === 'costo') return (t > 20 ? 1 : 0) + (t > 21 ? 1 : 0)
      return acota(Math.floor((t - 22.3 - otras.indexOf(p) * 0.8) / 0.4) + 1, 0, 2)
    }
    const izq = c.polizas.filter((p) => p.dia < 10), der = c.polizas.filter((p) => p.dia >= 10)
    const clave = (ps: Poliza[]) => ps.map((p) => p.id + lineas(p) + p.movimientos.map((m) => m.debe + '/' + m.haber).join()).join('|')
    const L = k.lienzo('pagI', 3.9, 4.5, 230, clave(izq), (g, W, H2) => dibujarPagina(g, W, H2, 'Libro diario', izq, lineas))
    const Rr = k.lienzo('pagD', 3.9, 4.5, 230, clave(der), (g, W, H2) => dibujarPagina(g, W, H2, 'Marzo', der, lineas))
    L.position.set(-2.2, 3.6, -3.32); Rr.position.set(2.2, 3.6, -3.32)
    if (t > 22) for (let i = 0; i < 3; i++) k.perlas.arco([i * 2 - 2, 2, 1.3], [i * 2.2 - 2.2, 4, -3.1], 0.5, 12, t * 0.5 + i / 3, P.azul, ventana(t, 22, 26))
  },
}
