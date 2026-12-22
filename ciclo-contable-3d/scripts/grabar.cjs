// Graba la película cuadro por cuadro (exacta, no en tiempo real) y se puede reanudar: los cuadros ya hechos se saltan.
// Uso: node scripts/grabar.cjs <archivo.html> <carpeta> <calidad> <cuadros por segundo> <velocidad> <escenas, p. ej. 1,2,3> [ancho] [alto]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs')
const [html, dir, calidad = 'media', fps = '24', vel = '1', cuales = '1,2,3,4,5,6,7,8,9', W = '1280', H = '720'] = process.argv.slice(2)
const CSS = `.barra,.superior,.avisos{display:none!important}.subtitulo{transform:translateY(64px)!important}.hilo{opacity:1!important}.termino{text-decoration:none!important}.ui *,.ui *::before{animation:none!important;transition:none!important}`
;(async () => {
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: +W, height: +H } }); p.on('pageerror', (e) => console.log('[error]', e.message))
  await p.addInitScript(() => { window.__captura = true })
  await p.goto('file://' + path.resolve(html)); await p.waitForFunction(() => window.__ciclo, null, { timeout: 90000 })
  await p.evaluate((c) => window.__ciclo.tienda.getState().fijar({ calidad: c, calidadReal: c }), calidad); await p.addStyleTag({ content: CSS })
  const dur = await p.evaluate(() => window.__ciclo.duraciones), v = +vel, f = +fps
  for (const e of cuales.split(',').map(Number)) {
    const n = Math.round((dur[e - 1] / v) * f), antes = dur.slice(0, e - 1).reduce((a, x) => a + Math.round((x / v) * f), 0), t0 = Date.now(); let hechos = 0
    for (let k = 0; k < n; k++) {
      const sal = `${dir}/${String(antes + k).padStart(6, '0')}.jpg`; if (fs.existsSync(sal)) continue
      const pinta = ([e, t, a]) => window.__ciclo.cuadro(e, t, a), arg = [e - 1, Math.min((k / f) * v, dur[e - 1]), 20 + (antes + k) / f]
      if (!hechos) { await p.evaluate(pinta, arg); await p.waitForTimeout(400) }          // compila sombreadores y reparte luces antes del primer cuadro
      await p.evaluate(pinta, arg); await p.screenshot({ path: sal + '.tmp', type: 'jpeg', quality: 94, timeout: 90000 }); fs.renameSync(sal + '.tmp', sal); hechos++
    }
    console.log(`escena ${e}: ${n} cuadros, ${hechos} nuevos, ${((Date.now() - t0) / Math.max(1, hechos)).toFixed(0)} ms por cuadro`)
  }
  await b.close()
})()
