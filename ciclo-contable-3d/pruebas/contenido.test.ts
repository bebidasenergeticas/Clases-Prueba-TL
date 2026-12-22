import { describe, expect, it, vi } from 'vitest'
import { AJUSTES, AJUSTES_BASE, ERRORES, IMPORTES_BASE, contabilizar, saldoDe } from '../src/motor'
import type { AjusteId, ErrorId, Importes } from '../src/motor'
import { pesos } from '../src/kit/formato'
import { DURACION_TOTAL, GUION } from '../src/contenido/guion'
import { GLOSARIO } from '../src/contenido/glosario'
import { COMBINACIONES, TODOS, escenarios } from './apoyo'

vi.setConfig({ testTimeout: 60_000 })

const caso = (cambios: Partial<Importes> = {}, ajuste?: AjusteId, error: ErrorId | null = null) => {
  const c = contabilizar({ ...IMPORTES_BASE, ...cambios }, { ...AJUSTES_BASE, ...(ajuste ? { [ajuste]: true } : {}) }, error)
  return { c, efectivo: saldoDe(c.mayorAjustado, 'efectivo'), inventario: saldoDe(c.mayorAjustado, 'inventario'), utilidad: c.estados.resultados.utilidad, capital: c.estados.situacion.totalCapital, pasivo: c.estados.situacion.totalPasivo }
}

describe('guion', () => {
  it('conserva los tiempos sincronizados con la animación', () => {
    expect(GUION.map((e) => `${e.id} ${e.duracion}: ${e.pasos.map((p) => `${p.id}@${p.t}`).join(' ')}`)).toEqual([
      'operacion 26: llegada@0 noregistra@4.5 entrega@9 pago@13 factura@17 reconocer@21.5',
      'analisis 27: viaje@0 escaneo@4 datos@8 contenedores@14 clasificar@17.5 costo@22.5',
      'diario 28: viaje@0 debe@4 haber@9 equilibrio@13.5 costo@17 diario@22',
      'mayor 28: viaje@0 cuentas@3.5 traslado@7 naturaleza@17 saldo@21',
      'balanza 28: viaje@0 columnas@4 comprobacion@13 ojo@17 errores@23',
      'ajustes 32: viaje@0 depreciacion@4 energia@10 seguro@16 servicio@21.5 ajustada@27',
      'estados 42: viaje@0 resultados@4 situacion@13 ecuacion@20 flujos@26 cambios@34',
      'cierre 30: viaje@0 temporales@4 resumen@9 capital@14 posterior@19 apertura@24',
      'erp 38: noche@0 conexion@6 modulos@11 venta@17 ia@23 humano@29.5 final@34',
    ])
    expect(DURACION_TOTAL).toBe(279)
  })
  it('ningún texto pasa de 130 caracteres ni muestra valores rotos, con cualquier error, ajuste o importe', () => {
    const grandes: Importes = { capital: 9_999_999.99, compra: 9_876_543.21, venta: 9_765_432.19, costo: 9_654_321.98, renta: 8_765_432.17 }
    const malos = new Set<string>()
    for (const [k, i] of [IMPORTES_BASE, grandes, { ...IMPORTES_BASE, renta: 10_000 }, ...escenarios(200, 5)].entries()) for (const e of [null, ...Object.keys(ERRORES)] as (ErrorId | null)[]) {
      const c = contabilizar(i, COMBINACIONES[k % 16], e)
      for (const p of GUION.flatMap((x) => x.pasos)) { const t = p.texto(c); if (t.length > 130 || t.length < 10 || /NaN|undefined|null|Infinity/.test(t)) malos.add(`${p.id} (${t.length}): ${t}`) }
    }
    expect([...malos]).toEqual([])
  })
  it('da tiempo de leer cada texto antes de que cambie', () => {
    const c = caso().c, rapidos: string[] = []
    for (const e of GUION) e.pasos.forEach((p, i) => { const seg = (e.pasos[i + 1]?.t ?? e.duracion) - p.t, v = p.texto(c).length / seg; if (v > 23) rapidos.push(`${e.id}/${p.id}: ${v.toFixed(1)} letras por segundo`) })
    expect(rapidos).toEqual([])
  })
  it('cuenta la verdad cuando hay un error activo', () => {
    const texto = (paso: string, escena: string, error: ErrorId) => GUION.find((e) => e.id === escena)!.pasos.find((p) => p.id === paso)!.texto(caso({}, undefined, error).c)
    expect(texto('haber', 'diario', 'abonoOmitido')).toContain('Falta el abono')
    expect(texto('equilibrio', 'diario', 'abonoOmitido')).toContain('No cuadra')
    expect(texto('equilibrio', 'diario', 'compensados')).toContain('$16,000')
    expect(texto('ecuacion', 'estados', 'importeDistinto')).toContain('$1,000')
    expect(texto('ojo', 'balanza', 'cuentaEquivocada')).toContain('está anotada en Inventario')
  })
})

describe('guía del profesor', () => {
  it('está completa en las nueve escenas', () => { for (const e of GUION) for (const t of Object.values(e.profesor)) expect(t.length).toBeGreaterThan(20) })
  // Cada cifra citada en "practica" se obtiene del motor, y el texto no cita ninguna otra.
  const a = caso({ venta: 20_000 }), b = caso({ costo: 8_000 }), d = caso({}, undefined, 'abonoOmitido'), m = caso({ compra: 12_000 })
  const q = caso({}, undefined, 'cuentaEquivocada'), x = caso({}, undefined, 'importeDistinto'), l = caso({}, 'energia')
  const r = caso({ renta: 10_000 }), v = caso({ venta: 8_000 }), k = caso({}, undefined, 'compensados'), o = caso()
  it.each<[string, number[]]>([
    ['operacion', [20_000, 20_000, a.efectivo, a.utilidad]],
    ['analisis', [8_000, b.c.estados.resultados.ventas, b.inventario, b.utilidad]],
    ['diario', [d.c.balanza.diferencia]],
    ['mayor', [12_000, m.efectivo, m.inventario, m.utilidad]],
    ['balanza', [q.c.balanza.totalDeudor, q.inventario, q.utilidad, x.c.balanza.diferencia]],
    ['ajustes', [l.utilidad, l.pasivo, l.efectivo]],
    ['estados', [10_000, -r.utilidad, r.capital, r.efectivo]],
    ['cierre', [8_000, -v.utilidad, v.capital]],
    ['erp', [k.c.balanza.totalDeudor, k.utilidad, o.utilidad]],
  ])('cifras verificadas en %s', (id, cifras) => {
    expect(GUION.find((e) => e.id === id)!.profesor.practica.match(/\$[\d,]+\d/g)).toEqual(cifras.map(pesos))
  })
  it('los errores citados existen con ese nombre', () => {
    const nombres = Object.values(ERRORES).map((e) => e.nombre)
    for (const e of GUION) for (const n of e.profesor.practica.matchAll(/«(.+?)»/g)) expect(nombres).toContain(n[1])
  })
  it('las cifras de la pregunta de estados salen del motor', () => {
    const t = GUION.find((e) => e.id === 'estados')!.profesor.pregunta
    expect(t).toContain(pesos(o.utilidad)); expect(t).toContain(pesos(o.c.estados.flujos.incremento))
  })
})

// ───────────────────────── Glosario ─────────────────────────

const palabras = (t: string) => t.trim().split(/\s+/).length
const formas = GLOSARIO.flatMap((g) => [g.termino, ...(g.alias ?? [])].map((forma) => ({ id: g.id, forma }))).sort((a, b) => b.forma.length - a.forma.length)
/** Misma regla que documenta glosario.ts: respeta mayúsculas, palabra completa y gana la forma más larga. */
function terminosEn(texto: string) {
  const ids = new Set<string>(), usadas = new Set<string>()
  for (const { id, forma } of formas) texto = texto.replace(new RegExp(`(?<![\\p{L}\\d])${forma.replace(/[()]/g, '\\$&')}(?![\\p{L}\\d])`, 'gu'), () => { ids.add(id); usadas.add(forma); return '·' })
  return { ids, usadas }
}
/** Narración del caso base; la guía incluye además todo lo que lee el profesor. */
const narracion = GUION.map((e) => e.pasos.map((p) => p.texto(caso().c)).join(' | '))
const guia = GUION.map((e) => Object.values(e.profesor).join(' | '))

describe('glosario', () => {
  it('está completo, con ids y términos únicos', () => {
    expect(new Set(GLOSARIO.map((g) => g.id)).size).toBe(GLOSARIO.length)
    expect(new Set(formas.map((f) => f.forma)).size).toBe(formas.length)
    expect(GLOSARIO.length).toBeGreaterThanOrEqual(32)
    for (const g of GLOSARIO) {
      expect(g.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      for (const t of [g.termino, g.oficial, g.fuente, g.facil, g.ejemplo]) expect(t.trim().length).toBeGreaterThan(2)
      for (const t of [g.oficial, g.facil, g.ejemplo]) expect(t).toMatch(/^[^a-záéíóúñ].*\.$/)
      expect(g.escenas.length).toBeGreaterThan(0); expect(new Set(g.escenas).size).toBe(g.escenas.length)
      for (const e of g.escenas) expect(Number.isInteger(e) && e >= 0 && e <= 8).toBe(true)
    }
  })
  it('respeta las longitudes: fácil ≤ 18 palabras y ejemplo ≤ 16', () => {
    expect(GLOSARIO.filter((g) => palabras(g.facil) > 18 || palabras(g.ejemplo) > 16).map((g) => `${g.id}: ${palabras(g.facil)}/${palabras(g.ejemplo)}`)).toEqual([])
  })
  it('declara fuentes permitidas y no presenta citas literales', () => {
    for (const g of GLOSARIO) {
      expect(g.fuente).toMatch(/^(Con base en la NIF (A-1|B-2|B-3|B-4|B-6|C-4|C-6)|Material de clase|Práctica contable general|Concepto general de informática)$/)
      expect(g.oficial).not.toMatch(/["“”«»]|párrafo|fracción/i)
    }
  })
  it('cada término se menciona en las escenas donde dice estar, y cada alias se usa', () => {
    const faltan = GLOSARIO.flatMap((g) => g.escenas.filter((e) => !terminosEn(narracion[e] + ' | ' + guia[e]).ids.has(g.id)).map((e) => `${g.id} no aparece en la escena ${e}`))
    const usadas = terminosEn([...narracion, ...guia].join(' | ')).usadas
    const sobran = GLOSARIO.flatMap((g) => (g.alias ?? []).filter((a) => !usadas.has(a)).map((a) => `${g.id}: alias sin uso «${a}»`))
    expect([...faltan, ...sobran]).toEqual([])
  })
  it('cada etapa explica su término central en la narración', () => {
    const central = ['operacion-economica', 'documento-fuente', 'asiento', 'libro-mayor', 'balanza', 'ajuste', 'estados-financieros', 'cierre', 'erp']
    central.forEach((id, e) => { expect(terminosEn(narracion[e]).ids, id).toContain(id); expect(GLOSARIO.find((g) => g.id === id)!.escenas[0]).toBe(e) })
  })

  // Cada cantidad citada, calculada con el motor. Un término nuevo sin renglón aquí hace fallar la prueba.
  const { c } = caso(), t4 = contabilizar(IMPORTES_BASE, TODOS, null), luz = caso({}, 'energia'), r = c.estados.resultados, s = c.estados.situacion, f = c.estados.flujos
  const saldo = (id: Parameters<typeof saldoDe>[1]) => saldoDe(c.mayor, id), T = (id: string) => c.mayor.find((m) => m.cuenta.id === id)!
  const mov = (origen: string, lado: 'debe' | 'haber') => c.polizas.find((p) => p.origen === origen)!.movimientos.find((m) => m[lado] > 0)![lado]
  const tras = (id: string) => c.cierre.mayorPosterior.find((m) => m.cuenta.id === id)!.saldo
  const entradas = T('efectivo').cargos, salidas = T('efectivo').abonos, restas = r.costoVentas + r.gastosTotales
  const esperado: Record<string, number[]> = {
    'operacion-economica': [mov('venta', 'debe')], reconocimiento: [mov('venta', 'debe')], efectivo: [saldo('efectivo')], factura: [mov('venta', 'haber')],
    'documento-fuente': [mov('renta', 'debe')], cuenta: [saldo('ventas')], activo: [saldo('efectivo'), saldo('inventario'), s.totalActivo],
    pasivo: [AJUSTES.energia.importe, luz.pasivo], 'capital-contable': [s.totalActivo, s.totalPasivo, s.totalCapital], ingreso: [r.ingresosTotales, saldo('capitalAportado')],
    gasto: [r.gastosTotales], inventario: [T('inventario').cargos, T('inventario').abonos, saldo('inventario')], costo: [r.ventas, r.costoVentas],
    asiento: [mov('venta', 'debe'), mov('venta', 'haber')], poliza: [c.polizas.find((p) => p.folio === 'E-2')!.movimientos[0].debe], cargo: [mov('venta', 'debe')], abono: [mov('venta', 'haber')],
    'partida-doble': [saldo('capitalAportado'), mov('capital', 'debe'), mov('capital', 'haber')], 'libro-diario': [mov('compra', 'debe'), mov('renta', 'debe')],
    'libro-mayor': [saldo('efectivo')], 'cuenta-t': [T('inventario').cargos, T('inventario').abonos], naturaleza: [mov('venta', 'debe')], saldo: [T('inventario').cargos, T('inventario').abonos, saldo('inventario')],
    balanza: [c.balanza.totalDeudor], ajuste: [AJUSTES.energia.importe], devengacion: [AJUSTES.servicio.importe],
    depreciacion: [AJUSTES.depreciacion.antecedente!.movimientos[0].debe, AJUSTES.depreciacion.importe], 'pago-anticipado': [AJUSTES.seguro.antecedente!.movimientos[0].debe, AJUSTES.seguro.importe],
    'balanza-ajustada': [t4.balanzaAjustada.totalAcreedor], 'estados-financieros': [s.totalActivo, r.utilidad], 'estado-resultados': [r.ingresosTotales, restas, r.utilidad],
    utilidad: [r.ventas, r.costoVentas, r.gastosTotales, r.utilidad], 'situacion-financiera': [s.totalActivo, s.totalPasivo], 'ecuacion-contable': [s.totalActivo, s.totalPasivo, s.totalCapital],
    'flujos-efectivo': [entradas, salidas, f.saldoFinal], 'cambios-capital': [c.estados.cambios.aportaciones, c.estados.cambios.resultado, c.estados.cambios.final],
    cierre: [saldo('ventas'), tras('ventas'), tras('utilidadEjercicio')], 'cuenta-temporal': [saldo('renta'), tras('renta')], 'cuenta-resumen': [r.ingresosTotales, restas, r.utilidad],
    'cuenta-permanente': [saldo('efectivo'), tras('efectivo')], apertura: [tras('efectivo'), tras('inventario')],
    erp: [mov('venta', 'debe')], ia: [mov('venta', 'haber')], 'regla-deterministica': [mov('venta', 'debe'), mov('venta', 'haber')],
  }
  it.each(GLOSARIO.map((g) => [g.id, g.ejemplo] as const))('cifras verificadas: %s', (id, ejemplo) => {
    expect(ejemplo.match(/\$\d[\d,]*/g)?.map((x) => x.replace(/,$/, ''))).toEqual(esperado[id].map(pesos))
  })
})

describe('cantidades cerradas', () => {
  it('toda cantidad de los contenidos es múltiplo de $1,000', () => {
    const estados = [...[null, ...Object.keys(ERRORES)].flatMap((e) => COMBINACIONES.map((a) => contabilizar(IMPORTES_BASE, a, e as ErrorId | null))), caso({ venta: 20_000 }).c, caso({ costo: 8_000 }).c, caso({ compra: 12_000 }).c, caso({ renta: 10_000 }).c, caso({ venta: 8_000 }).c]
    const textos = [
      ...estados.flatMap((c) => GUION.flatMap((e) => e.pasos.map((p) => p.texto(c)))), ...guia, ...GLOSARIO.flatMap((g) => [g.oficial, g.facil, g.ejemplo]),
      ...Object.values(AJUSTES).flatMap((a) => [a.situacion, pesos(a.importe), ...(a.antecedente ? [pesos(a.antecedente.movimientos[0].debe)] : [])]), ...Object.values(ERRORES).flatMap((e) => [e.quePaso, e.consecuencia, e.comoSeCorrige]),
    ]
    const cifras = textos.flatMap((t) => t.match(/\$\d[\d,.]*\d|\$\d/g) ?? [])
    expect(cifras.length).toBeGreaterThan(1_000)
    expect([...new Set(cifras.filter((x) => Number(x.replace(/[$,]/g, '')) % 1_000 !== 0))]).toEqual([])
    // Ninguna cantidad de cuatro o más dígitos se escapa por ir sin signo de pesos.
    expect(textos.filter((t) => /(?<![$\d,.])\d{1,3}(,\d{3})+|(?<![$\d,.])\d{4,}/.test(t))).toEqual([])
  })
})
