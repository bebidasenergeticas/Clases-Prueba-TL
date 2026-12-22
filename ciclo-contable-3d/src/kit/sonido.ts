/**
 * Banda sonora procedural (Web Audio, sin archivos). Dos capas:
 *  - Música: colchón de acordes y arpegio suave; cada escena tiene su acorde y su brillo.
 *  - Efectos: monedas, papel, engranes, campana de equilibrio… disparados por el guion de la escena.
 * La misma partitura se usa en vivo y al grabar el video.
 */
export type Efecto = 'moneda' | 'ficha' | 'papel' | 'viaje' | 'acierto' | 'aviso' | 'pulso' | 'golpe' | 'puerta' | 'digital'
/** [segundo, efecto, repeticiones, separación en segundos] */
export const PARTITURA: [number, Efecto, number?, number?][][] = [
  [[5, 'pulso'], [9.6, 'golpe'], [13.8, 'moneda', 14, 0.17], [17.2, 'papel'], [21.7, 'acierto'], [23.6, 'viaje']],
  [[0.3, 'viaje'], [4.7, 'digital', 8, 0.36], [8.4, 'papel'], [9.5, 'papel'], [10.7, 'papel'], [11.8, 'papel'], [14.2, 'golpe', 5, 0.25], [18.6, 'ficha', 16, 0.16], [23.4, 'ficha', 7, 0.28]],
  [[0.3, 'viaje'], [4.9, 'ficha', 9, 0.14], [7.1, 'ficha', 9, 0.15], [9.5, 'ficha', 9, 0.14], [11.7, 'ficha', 9, 0.15], [13.6, 'acierto'], [17.9, 'ficha', 7, 0.18], [19.9, 'ficha', 7, 0.18], [22.4, 'papel', 4, 0.8]],
  [[0.3, 'viaje'], [3.5, 'golpe', 6, 0.22], [7.6, 'ficha', 50, 0.19], [21.6, 'pulso'], [23.6, 'acierto']],
  [[0.3, 'viaje'], [5, 'golpe', 6, 1.36], [13.3, 'acierto'], [17.7, 'aviso'], [23.6, 'pulso', 4, 0.55]],
  [[0.3, 'viaje'], [5.8, 'digital'], [6.8, 'ficha', 5, 0.1], [12.7, 'ficha', 8, 0.1], [17.8, 'digital'], [18.8, 'ficha', 2, 0.2], [22.3, 'acierto'], [24.2, 'ficha', 6, 0.1], [27.2, 'pulso']],
  [[0.3, 'viaje'], [4.9, 'golpe', 5, 1.15], [12.4, 'viaje'], [13.8, 'golpe', 4, 0.8], [21, 'acierto'], [25.4, 'viaje'], [27.3, 'moneda', 34, 0.16], [33.4, 'viaje'], [35, 'golpe', 4, 1.25], [39.6, 'acierto']],
  [[0.3, 'viaje'], [4.1, 'puerta'], [9.8, 'ficha', 14, 0.18], [13.6, 'acierto'], [14.9, 'ficha', 7, 0.28], [20.3, 'puerta'], [25, 'viaje'], [28.6, 'acierto']],
  [[0.8, 'viaje'], [1.6, 'puerta'], [6, 'digital', 10, 0.45], [10.8, 'golpe', 5, 0.55], [17.5, 'digital', 4, 1], [24.1, 'digital', 6, 0.3], [30, 'acierto'], [31.9, 'golpe'], [32.3, 'acierto'], [34.2, 'viaje']],
]
// Acordes (frecuencias) por escena: abre luminoso, se tensa en balanza y ajustes, resuelve en estados y cierre, y se abre en el ERP.
const A = (...n: number[]) => n.map((x) => 440 * 2 ** ((x - 69) / 12))
const ACORDES = [
  [A(50, 57, 62, 66, 69), A(55, 59, 62, 66, 71)], [A(47, 54, 59, 62, 66), A(55, 59, 62, 67, 71)], [A(52, 55, 59, 64, 67), A(57, 61, 64, 67, 73)],
  [A(50, 57, 62, 66, 73), A(54, 57, 61, 66, 69)], [A(47, 54, 59, 62, 69), A(55, 59, 62, 66, 69)], [A(52, 59, 62, 67, 71), A(49, 57, 61, 64, 69)],
  [A(50, 57, 62, 66, 69), A(55, 62, 67, 71, 74)], [A(47, 54, 62, 66, 69), A(55, 59, 62, 69, 74)], [A(43, 55, 62, 66, 71), A(50, 57, 62, 69, 76)],
]
const COMPAS = 6.4

export function crearMesa(ctx: BaseAudioContext, salida: AudioNode) {
  const sala = ctx.createConvolver(), n = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, n, ctx.sampleRate)
  let s = 7; const ru = () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1 }
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = ru() * (1 - i / n) ** 3.2 }
  sala.buffer = ir
  const eco = ctx.createGain(); eco.gain.value = 0.32; sala.connect(eco).connect(salida)
  const seco = ctx.createGain(); seco.connect(salida); seco.connect(sala)
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = ru() }

  const tono = (f: number, t: number, dur: number, vol: number, tipo: OscillatorType = 'sine', ataque = 0.004, corte = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    if (corte) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = corte; o.connect(q).connect(g) } else o.connect(g)
    g.connect(seco); o.start(t); o.stop(t + dur + 0.05); return o
  }
  const soplo = (t: number, dur: number, vol: number, f0: number, f1: number, q = 1.2) => {
    const b = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = ruido; b.loop = true; fl.type = 'bandpass'; fl.Q.value = q
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur)
    b.connect(fl).connect(g).connect(seco); b.start(t, (t * 0.37) % 1); b.stop(t + dur + 0.05)
  }
  const efecto = (e: Efecto, t: number, i = 0) => {
    const v = 0.85 + 0.3 * Math.abs(Math.sin(i * 12.9)), f = 1 + 0.05 * Math.sin(i * 7.3)
    if (e === 'moneda') { tono(3180 * f, t, 0.34, 0.05 * v); tono(4730 * f, t, 0.22, 0.032 * v); tono(7060 * f, t + 0.004, 0.12, 0.018 * v) }
    if (e === 'ficha') { tono(880 * f * [1, 1.125, 1.25, 1.5][i % 4], t, 0.16, 0.035 * v, 'triangle'); soplo(t, 0.03, 0.03, 2600, 1800) }
    if (e === 'papel') soplo(t, 0.24, 0.07, 3600, 1300, 0.8)
    if (e === 'viaje') { soplo(t, 2.4, 0.055, 260, 1500, 0.9); const o = tono(146.8, t, 2.4, 0.03, 'triangle', 0.8); o.frequency.exponentialRampToValueAtTime(293.7, t + 2) }
    if (e === 'acierto') [587.3, 740, 880, 1174.7].forEach((x, j) => tono(x, t + j * 0.085, 1.5, 0.05, 'sine'))
    if (e === 'aviso') { tono(415.3, t, 0.5, 0.05, 'triangle'); tono(392, t + 0.22, 0.8, 0.05, 'triangle') }
    if (e === 'pulso') { tono(293.7, t, 1.1, 0.055); tono(587.3, t + 0.05, 0.9, 0.025) }
    if (e === 'golpe') { const o = tono(150 * f, t, 0.26, 0.13); o.frequency.exponentialRampToValueAtTime(62, t + 0.16); soplo(t, 0.05, 0.03, 900, 300) }
    if (e === 'puerta') { soplo(t, 2, 0.06, 110, 260, 0.7); tono(73.4, t, 2.1, 0.1, 'triangle', 0.4, 300); tono(55, t + 1.9, 0.9, 0.12) }
    if (e === 'digital') { tono(1174.7 * [1, 1.335, 1.5][i % 3], t, 0.2, 0.024, 'triangle'); tono(2349.3, t + 0.07, 0.16, 0.012) }
  }
  /** Un compás de música: colchón cálido, bajo y arpegio de cuerda pulsada. */
  const compas = (escena: number, k: number, t: number) => {
    const ac = ACORDES[Math.max(0, Math.min(8, escena))][k % 2], brillo = [1500, 1300, 1200, 1300, 950, 900, 1600, 1100, 2100][escena] ?? 1300
    ac.forEach((f, j) => {
      for (const d of [-3.5, 3.5]) {
        const o = ctx.createOscillator(), q = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d + j; q.type = 'lowpass'; q.Q.value = 0.4
        q.frequency.setValueAtTime(brillo * 0.45, t); q.frequency.linearRampToValueAtTime(brillo, t + COMPAS * 0.5); q.frequency.linearRampToValueAtTime(brillo * 0.45, t + COMPAS + 1.5)
        p.pan.value = (d > 0 ? 1 : -1) * (0.2 + j * 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.0095, t + 1.8); g.gain.setValueAtTime(0.0095, t + COMPAS - 0.6); g.gain.linearRampToValueAtTime(0, t + COMPAS + 1.6)
        o.connect(q).connect(g).connect(p).connect(seco); o.start(t); o.stop(t + COMPAS + 1.7)
      }
    })
    tono(ac[0] / 2, t, COMPAS, 0.075, 'sine', 0.06)
    const orden = [0, 2, 3, 4, 2, 3, 1, 4], paso = COMPAS / 16
    for (let i = 0; i < 16; i++) if ((i * 5 + k * 3 + escena) % 7 !== 0) { const f = ac[orden[(i + k) % 8]] * (i % 8 === 7 ? 4 : 2); tono(f, t + i * paso, 0.9, i % 4 === 0 ? 0.03 : 0.018, 'triangle', 0.003, 2600) }
  }
  return { efecto, compas }
}

/** Mezcla completa del video, fuera de línea. `inicios[i]` = segundo del video en que empieza la escena i. */
export async function mezclar(inicios: number[], total: number, velocidad = 1): Promise<AudioBuffer> {
  const HZ = 44100, TRAMO = COMPAS * 2, COLA = 10, n = Math.ceil(total * HZ), suma = [new Float32Array(n), new Float32Array(n)]
  const notas: [number, (m: ReturnType<typeof crearMesa>, t: number) => void][] = []
  for (let k = 0, t = 0; t < total - 1; k++, t += COMPAS) { let e = 0; inicios.forEach((x, i) => { if (t >= x - 1) e = i }); notas.push([t, (m, u) => m.compas(e, k, u)]) }
  PARTITURA.forEach((p, i) => p.forEach(([t, ef, r = 1, d = 0.2]) => { for (let j = 0; j < r; j++) notas.push([inicios[i] + (t + j * d) / velocidad, (m, u) => m.efecto(ef, u, j)]) }))
  // Por tramos con cola superpuesta: miles de notas programadas a la vez harían el cálculo cuadrático.
  for (let de = 0; de < total; de += TRAMO) {
    const c = new OfflineAudioContext(2, Math.ceil((TRAMO + COLA) * HZ), HZ), m = crearMesa(c, c.destination)
    notas.forEach(([t, toca]) => { if (t >= de && t < de + TRAMO) toca(m, t - de) })
    const b = await c.startRendering(), o = Math.round(de * HZ)
    for (let h = 0; h < 2; h++) { const x = b.getChannelData(h), y = suma[h]; for (let i = 0; i < x.length && o + i < n; i++) y[o + i] += x[i] }
  }
  const c = new OfflineAudioContext(2, n, HZ), src = c.createBufferSource(), g = c.createGain(), comp = c.createDynamicsCompressor(), buf = c.createBuffer(2, n, HZ)
  suma.forEach((x, h) => buf.copyToChannel(x, h)); src.buffer = buf
  g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1.5, 2); g.gain.setValueAtTime(1.5, total - 4); g.gain.linearRampToValueAtTime(0, total - 0.1)
  src.connect(g).connect(comp).connect(c.destination); src.start()
  return c.startRendering()
}

let ctx: AudioContext | null = null, mesa: ReturnType<typeof crearMesa> | null = null, maestro: GainNode | null = null, prox = 0, k = 0
/** Debe llamarse desde un clic. */
export function encenderSonido(si: boolean) {
  try {
    if (si && !ctx) { ctx = new AudioContext(); maestro = ctx.createGain(); maestro.gain.value = 0; const c = ctx.createDynamicsCompressor(); maestro.connect(c).connect(ctx.destination); mesa = crearMesa(ctx, maestro); prox = ctx.currentTime + 0.1 }
    if (!ctx || !maestro) return
    if (si) void ctx.resume(); maestro.gain.cancelScheduledValues(ctx.currentTime); maestro.gain.linearRampToValueAtTime(si ? 1.1 : 0, ctx.currentTime + 0.8)
    prox = Math.max(prox, ctx.currentTime + 0.05)
  } catch { /* sin audio disponible: la experiencia sigue en silencio */ }
}
/** Lo llama el reloj en cada cuadro con el tramo recorrido. */
export function sonar(escena: number, t0: number, t1: number, velocidad: number) {
  if (!ctx || !mesa || ctx.state !== 'running') return
  const ya = ctx.currentTime
  if (prox < ya) prox = ya + 0.05
  if (prox - ya < 0.5) { mesa.compas(escena, k++, prox); prox += COMPAS }
  if (t1 <= t0 || t1 - t0 > 0.5) return
  for (const [t, ef, n = 1, d = 0.2] of PARTITURA[escena] ?? []) { if (t + n * d < t0 || t > t1) continue; for (let j = 0; j < n; j++) { const x = t + j * d; if (x > t0 && x <= t1) mesa.efecto(ef, ya + 0.01 + (x - t0) / velocidad, j) } }
}
