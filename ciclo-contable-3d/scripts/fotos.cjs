// Fotos exactas de la experiencia. Uso: node scripts/fotos.cjs <url> <carpeta> <calidad> <ancho> <alto> escena:t [escena:t ...]   (escena 1..9; "0:0" = portada)
const { chromium } = require('playwright')
const [url, dir, calidad, W, H, ...tomas] = process.argv.slice(2)
;(async () => {
  require('fs').mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: +W, height: +H } })
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 300)) })
  p.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 400)))
  await p.addInitScript(() => { window.__captura = true })
  await p.goto(url); await p.waitForFunction(() => window.__ciclo, null, { timeout: 60000 })
  await p.evaluate((c) => window.__ciclo.tienda.getState().fijar({ calidad: c, calidadReal: c }), calidad)
  if (process.env.ESTADO) await p.evaluate((s) => window.__ciclo.tienda.setState(s), JSON.parse(process.env.ESTADO))
  if (process.env.SIN_UI) await p.addStyleTag({ content: '.interfaz,[class*=interfaz]{display:none!important}' })
  for (const s of tomas) {
    const [e, t] = s.split(':').map(Number), t0 = Date.now()
    if (e === 0) await p.waitForTimeout(3000)
    else { await p.evaluate(([e, t]) => window.__ciclo.cuadro(e - 1, t, 20 + t), [e, t]); await p.waitForTimeout(150); await p.evaluate(([e, t]) => { window.__ciclo.cuadro(e - 1, t, 20 + t); window.__info = { ...window.__ciclo.gl.info.render } }, [e, t]) }
    await p.screenshot({ path: `${dir}/e${e}_${String(t).padStart(4, '0')}.png`, timeout: 60000 })
    console.log(s, Date.now() - t0 + 'ms', JSON.stringify(await p.evaluate(() => window.__info)))
  }
  await b.close()
})()
