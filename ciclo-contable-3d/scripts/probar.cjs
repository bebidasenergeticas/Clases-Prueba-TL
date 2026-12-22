// Prueba de interacciones en un navegador real. Uso: node scripts/probar.cjs <url|archivo.html> [grupo]
// Grupos: controles | caso | errores | errores2 | modos | camara | movil   (sin grupo: todos, en serie)
const { chromium } = require('playwright'), path = require('path')
const [dest, solo] = process.argv.slice(2), url = /^\w+:\/\//.test(dest) ? dest : 'file://' + path.resolve(dest)
let bien = 0, s; const mal = []
const ok = (n, c, d = '') => { if (c) { bien++; console.log('  ✓', n) } else { mal.push(n); console.log('  ✗', n, d) } }
const S = (p) => p.evaluate(() => { const s = window.__ciclo.tienda.getState(); return { ...JSON.parse(JSON.stringify(s)), t: window.__ciclo.reloj.t, cam: window.__ciclo.camera.position.toArray() } })
const espera = (p, f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false)
const boton = (p, n, exact = false) => p.getByRole('button', { name: n, exact })

async function abrir(b, vista = { width: 1280, height: 720 }, modo = 'Explorar libremente', extra = {}) {
  const p = await b.newPage({ viewport: vista, ...extra }); p.fallas = []
  p.on('console', (m) => { if (m.type() === 'error') p.fallas.push(m.text().slice(0, 200)) }); p.on('pageerror', (e) => p.fallas.push(e.message.slice(0, 200)))
  await p.goto(url); await p.waitForFunction(() => window.__ciclo, null, { timeout: 40000 })
  await p.evaluate(() => window.__ciclo.tienda.getState().fijar({ calidad: 'ligera', calidadReal: 'ligera' }))
  await p.waitForTimeout(150); await p.evaluate(() => window.__ciclo.gl.setPixelRatio(0.25))   // aquí se prueba la lógica, no la imagen
  if (modo) { await boton(p, modo).click(); await espera(p, () => window.__ciclo.tienda.getState().iniciado) }
  return p
}
async function errores(b, desde, hasta) {
    const p = await abrir(b); await boton(p, 'Pausar').click()
    for (const [n, detecta] of [['Abono omitido', 1], ['Importe distinto', 1], ['Omisión total', 0], ['Cuenta equivocada', 0], ['Errores compensados', 0], ['Criterio incorrecto', 0]].slice(desde, hasta)) {
      if (await p.locator('#panel[data-abierto]').count() === 0) await boton(p, 'Simular error').click()
      await p.locator('#panel').getByRole('button', { name: n }).click(); await p.waitForTimeout(400)
      const s = await S(p), tx = await p.locator('body').innerText(); ok(`${n}: se activa`, !!s.error, s.error)
      ok(`${n}: ${detecta ? 'la balanza avisa el descuadre' : 'la balanza cuadra y se advierte'}`, detecta ? /no cuadra|descuadr/i.test(tx) : /cuadra/i.test(tx))
      if (await p.locator('#panel[data-abierto]').count() === 0) await boton(p, 'Simular error').click()
      await p.getByRole('button', { name: /corregir/i }).first().click(); await p.waitForTimeout(300); ok(`${n}: se corrige`, (await S(p)).error === null)
    }
    return p
  }
const GRUPOS = {
  async controles(b) {
    const p = await abrir(b); let s
    ok('inicia reproduciendo', (await S(p)).reproduciendo)
    ok('el reloj avanza', await espera(p, () => window.__ciclo.reloj.t > 0.4))
    await boton(p, 'Pausar').click(); s = await S(p); await p.waitForTimeout(500); ok('pausar detiene el reloj', !s.reproduciendo && Math.abs((await S(p)).t - s.t) < 0.01)
    await boton(p, 'Reproducir').click(); ok('reproducir continúa', await espera(p, (t) => window.__ciclo.reloj.t > t + 0.2, s.t))
    await boton(p, 'Etapa siguiente').click(); ok('avanza a la etapa 2', (await S(p)).escena === 1)
    await boton(p, 'Etapa anterior').click(); ok('retrocede a la etapa 1', (await S(p)).escena === 0)
    for (let i = 0; i < 9; i++) { await boton(p, new RegExp(`Ir a la etapa ${i + 1},`)).click(); const e = (await S(p)).escena; if (e !== i) ok(`etapa ${i + 1} desde la línea de tiempo`, false, 'quedó en ' + e) }
    ok('las 9 etapas se abren desde la línea de tiempo', (await S(p)).escena === 8)
    await boton(p, 'Reiniciar el ciclo').click(); s = await S(p); ok('reiniciar vuelve al principio', s.escena === 0 && s.t < 1)
    const r = await p.getByRole('slider', { name: 'Línea de tiempo' }).boundingBox()
    await p.mouse.click(r.x + r.width * 0.5, r.y + r.height / 2); s = await S(p); ok('clic a media línea de tiempo cae en etapas 5 o 6', s.escena === 4 || s.escena === 5, 'etapa ' + (s.escena + 1))
    await p.mouse.move(r.x + r.width * 0.5, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.9, r.y + r.height / 2, { steps: 5 }); await p.mouse.up(); s = await S(p); ok('arrastrar la línea de tiempo', s.escena >= 7, 'etapa ' + (s.escena + 1))
    await boton(p, /^Velocidad/).click(); await p.getByRole('menuitemradio', { name: /2/ }).first().click(); ok('velocidad 2×', (await S(p)).velocidad === 2)
    await boton(p, /^(Silenciar|Activar sonido)/).click(); const son = (await S(p)).sonido; await boton(p, /^(Silenciar|Activar sonido)/).click(); ok('el sonido se apaga y se enciende', son === false && (await S(p)).sonido === true)
    await p.locator('canvas').first().click({ position: { x: 640, y: 300 } }); s = await S(p); await p.keyboard.press('Space'); ok('barra espaciadora alterna', (await S(p)).reproduciendo !== s.reproduciendo)
    await boton(p, /^Pantalla completa/).click(); ok('pantalla completa', await espera(p, () => !!document.fullscreenElement, null, 10000)); await p.evaluate(() => { document.exitFullscreen().catch(() => {}) })
    await boton(p, /^Calidad de imagen/).click(); await p.getByRole('menuitemradio', { name: /Equilibrada/ }).click(); ok('cambia la calidad', (await S(p)).calidad === 'media'); await p.waitForTimeout(1500)
    return p
  },
  async caso(b) {
    const p = await abrir(b); await boton(p, 'Pausar').click(); await boton(p, 'Caso práctico').click()
    const fila = async (n) => (await p.locator('#panel').getByRole('row', { name: new RegExp('^' + n) }).first().innerText()).replace(/\s+/g, ' ')
    const BASE = { Efectivo: '$52,000', Inventario: '$4,000', 'Activo total': '$56,000', 'Pasivo total': '$0', 'Capital aportado': '$50,000', Utilidad: '$6,000', 'Capital contable': '$56,000' }
    for (const [k, v] of Object.entries(BASE)) { const f = await fila(k); ok(`caso base, ${k} ${v}`, f.includes(v), f) }
    const pon = async (n, v) => { const c = p.getByRole('textbox', { name: n }); await c.fill(String(v)); await c.press('Enter'); await p.waitForTimeout(250) }
    await pon('Venta de mercancía', 20000); ok('venta de $20,000: efectivo $57,000', (await fila('Efectivo')).includes('$57,000')); ok('… y utilidad $11,000', (await fila('Utilidad')).includes('$11,000'))
    await pon('Pago de renta', 20000); ok('renta de $20,000: pérdida', /P[ée]rdida/.test(await p.locator('#panel').innerText()))
    const antes = (await S(p)).importes.costo; await pon('Costo de lo vendido', 90000); s = await S(p); ok('rechaza un costo mayor que el inventario', s.importes.costo === antes && await p.locator('.aviso-campo.bloquea').count() > 0)
    await boton(p, 'Restablecer el caso base').click(); ok('restablece el caso base', (await fila('Efectivo')).includes('$52,000'))
    const sw = p.locator('#panel').getByRole('switch'), n = await sw.count(); ok('hay cuatro ajustes', n === 4, n)
    for (let i = 0; i < n; i++) await sw.nth(i).click()
    s = await S(p); ok('los cuatro ajustes se encienden', Object.values(s.ajustes).every(Boolean)); const u = await fila('Utilidad'); ok('con los cuatro ajustes la utilidad es $5,000', u.includes('$5,000'), u)
    await boton(p, 'Libros').click(); const txt = async () => p.locator('#panel').innerText()
    for (const [t, busca] of [['Mayor', /Efectivo/], ['Balanza', /Sumas/i], ['Estados', /Ventas/], ['Glosario', /Libro diario|Factura|Operación/i]]) { await p.getByRole('tab', { name: t }).click(); ok(`libro ${t} con contenido`, busca.test(await txt())) }
    return p
  },
  errores: (b) => errores(b, 0, 3), errores2: (b) => errores(b, 3, 6),
  async modos(b) {
    const p = await abrir(b, undefined, 'Modo profesor'); let s = await S(p); ok('modo profesor abre la guía', s.modo === 'profesor' && s.panel === 'guia')
    ok('se detiene solo al terminar cada paso', await espera(p, () => !window.__ciclo.tienda.getState().reproduciendo, null, 40000)); s = await S(p)
    await boton(p, 'Siguiente paso').click(); ok('siguiente paso continúa', await espera(p, (t) => window.__ciclo.reloj.t > t + 0.2, s.t))
    await boton(p, 'Paso anterior').click(); ok('paso anterior regresa', (await S(p)).t <= s.t + 0.5)
    await p.getByRole('radio', { name: 'Explorar' }).click(); ok('modo explorar', (await S(p)).modo === 'explorar')
    await p.getByRole('radio', { name: 'Cinematográfico' }).click(); ok('modo cinematográfico', (await S(p)).modo === 'cine')
    await p.evaluate(() => { const c = window.__ciclo; c.tienda.getState().irEscena(1, 25.6); c.tienda.getState().reproducir() }); ok('el modo cinematográfico pasa solo a la etapa siguiente', await espera(p, () => window.__ciclo.tienda.getState().escena === 2, null, 30000))
    await p.evaluate(() => { const c = window.__ciclo; c.tienda.getState().irEscena(8, 37.6); c.tienda.getState().reproducir() }); ok('termina y se detiene al final', await espera(p, () => !window.__ciclo.tienda.getState().reproduciendo, null, 30000))
    return p
  },
  async camara(b) {
    const p = await abrir(b); await boton(p, 'Pausar').click(); await p.waitForTimeout(1900); const a = await S(p)
    await p.mouse.move(700, 330); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(700 + i * 40, 330); await p.waitForTimeout(40) } await p.mouse.up(); await p.waitForTimeout(700)
    let s = await S(p); ok('arrastrar orbita la cámara', s.camaraLibre && Math.hypot(...s.cam.map((x, i) => x - a.cam[i])) > 3)
    const d = await p.evaluate(() => window.__ciclo.camera.position.length()); await p.mouse.wheel(0, 900); await p.waitForTimeout(700); ok('la rueda acerca o aleja', Math.abs(await p.evaluate(() => window.__ciclo.camera.position.length()) - d) > 0.5)
    const vuelve = p.getByRole('button', { name: /cámara guiada/i }); ok('ofrece volver a la cámara guiada', await vuelve.count() > 0); if (await vuelve.count()) { await vuelve.first().click(); ok('regresa a la cámara guiada', await espera(p, () => !window.__ciclo.tienda.getState().camaraLibre)) }
    return p
  },
  async movil(b) {
    const p = await abrir(b, { width: 390, height: 844 }, 'Modo profesor', { hasTouch: true, isMobile: true })
    ok('sin desplazamiento horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await p.waitForTimeout(600)
    const chicos = await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.closest('[inert]')).map((x) => [x.getAttribute('aria-label') || x.innerText, x.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 30 || r.height < 30)).map(([n]) => n)); ok('botones de tamaño táctil', chicos.length === 0, chicos.join(', '))
    await boton(p, 'Libros').click(); await p.waitForTimeout(500); ok('abre los libros en el teléfono', (await S(p)).panel === 'libros'); return p
  },
}
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  for (const g of solo ? [solo] : Object.keys(GRUPOS)) {
    console.log(g); try { const p = await GRUPOS[g](b); ok('sin errores en la consola', p.fallas.length === 0, p.fallas.join(' | ')); await p.close() } catch (e) { ok(g + ' completo', false, e.message.split('\n').slice(0, 3).join(' ')) }
  }
  await b.close(); console.log(`${bien} correctas, ${mal.length} fallas`); process.exit(mal.length ? 1 : 0)
})()

