// Mezcla la banda sonora fuera de línea (la misma partitura que suena en vivo) y la guarda como WAV.
// Uso: node scripts/audio.cjs <salida.wav> <velocidad> <segundos de apertura>
const { chromium } = require('playwright'), path = require('path'), fs = require('fs')
const [sal, vel = '1', pre = '0'] = process.argv.slice(2)
;(async () => {
  const { build } = await import('vite'), raiz = path.resolve(__dirname, '..')
  // Página vacía: solo el módulo de sonido, sin la ciudad 3D compitiendo por el procesador.
  const r = await build({ root: raiz, configFile: false, logLevel: 'error', build: { write: false, lib: { entry: raiz + '/scripts/audio-entrada.ts', formats: ['iife'], name: 'S' } } })
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message))
  await p.addScriptTag({ content: (Array.isArray(r) ? r[0] : r).output[0].code })
  const b64 = await p.evaluate(async ([v, pre]) => {
    const d = window.__sonido.duraciones, ini = []; let t = pre; for (const x of d) { ini.push(t); t += x / v }
    const a = await window.__sonido.mezclar(ini, t + 1.5, v), n = a.length, o = new Int16Array(n * 2), L = a.getChannelData(0), R = a.getChannelData(1)
    for (let i = 0; i < n; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767 }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s)
  }, [+vel, +pre])
  const d = Buffer.from(b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40)
  fs.writeFileSync(sal, Buffer.concat([h, d])); console.log((d.length / 176400).toFixed(1) + ' s'); await b.close()
})()
