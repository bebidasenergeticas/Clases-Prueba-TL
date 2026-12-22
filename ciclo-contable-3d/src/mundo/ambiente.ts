import * as THREE from 'three'
import { PASO } from '../kit/ciudad'

/**
 * «Un día» en la ciudad: cada fila es una hora del periodo contable (dia 0..8) y todo lo demás se interpola.
 * El sol se define respecto a la cámara guiada (azimut 0 = detrás de la cámara), así cada estación recibe
 * siempre una luz de estudio favorable: cálida y lateral por la izquierda de día, dorada y rasante al atardecer, contraluz de luna de noche.
 * El relleno es azul de cielo y débil: el contraste entre ambos es lo que da volumen de maqueta fotografiada.
 */
interface Hora {
  dia: number
  cenit: string; medio: string; horizonte: string; suelo: string
  halo: string; haloF: number            // resplandor del sol en el horizonte
  sol: string; solI: number; az: number; el: number
  cieloR: string; sueloR: string; rellenoI: number
  contraI: number; contra: string
  envI: number; noche: number            // noche: 0..1 (ventanas, faroles, mapa de entorno)
  nieblaA: number; nieblaB: number
  vol: number                             // luz visible en el aire (haces del sol entre los edificios)
  exp: number
}
const HORAS: Hora[] = [
  { dia: 0, cenit: '#A9C9EE', medio: '#C9DDF3', horizonte: '#E9F1F9', suelo: '#CFD8E2', halo: '#FFF4E2', haloF: 0.45, sol: '#FFEDD4', solI: 3.9, az: -56, el: 36, cieloR: '#A9CBFF', sueloR: '#8F8A84', rellenoI: 0.16, contraI: 0.55, contra: '#DCEBFF', envI: 0.40, noche: 0, nieblaA: 62, nieblaB: 210, vol: 0.22, exp: 1.0 },
  { dia: 2, cenit: '#8FB9EA', medio: '#C2D9F1', horizonte: '#E8F1FA', suelo: '#CBD6E2', halo: '#FFF6E6', haloF: 0.3, sol: '#FFF1DE', solI: 3.65, az: -44, el: 46, cieloR: '#A4C8FF', sueloR: '#8C8B8A', rellenoI: 0.16, contraI: 0.5, contra: '#DCEBFF', envI: 0.40, noche: 0, nieblaA: 62, nieblaB: 210, vol: 0.16, exp: 1.0 },
  { dia: 4, cenit: '#7FAAE0', medio: '#B6CEE9', horizonte: '#E3ECF5', suelo: '#BFCBDA', halo: '#FFE9C8', haloF: 0.45, sol: '#FFECD0', solI: 3.9, az: -52, el: 38, cieloR: '#9CC2FA', sueloR: '#8A867F', rellenoI: 0.17, contraI: 0.5, contra: '#CFE2FF', envI: 0.38, noche: 0, nieblaA: 60, nieblaB: 205, vol: 0.26, exp: 1.0 },
  { dia: 5, cenit: '#6793CF', medio: '#A7C1DE', horizonte: '#EADFCB', suelo: '#B1B8C1', halo: '#FFD69A', haloF: 0.7, sol: '#FFDDAE', solI: 5.6, az: -66, el: 26, cieloR: '#8DB6F5', sueloR: '#8C7F6E', rellenoI: 0.19, contraI: 0.6, contra: '#B9D4FF', envI: 0.32, noche: 0.05, nieblaA: 58, nieblaB: 195, vol: 0.62, exp: 1.03 },
  { dia: 6, cenit: '#3F6CAA', medio: '#8AA9C8', horizonte: '#D9CDB4', suelo: '#878D96', halo: '#FFC67C', haloF: 0.92, sol: '#FFC785', solI: 7.4, az: -73, el: 15.5, cieloR: '#7BA9F0', sueloR: '#7A6A55', rellenoI: 0.2, contraI: 0.7, contra: '#9FC4FF', envI: 0.27, noche: 0.32, nieblaA: 54, nieblaB: 185, vol: 1, exp: 1.0 },
  { dia: 7, cenit: '#0E2346', medio: '#23456E', horizonte: '#6388A0', suelo: '#26384F', halo: '#FFB45E', haloF: 0.8, sol: '#FFB468', solI: 5.0, az: -113, el: 9, cieloR: '#6FA3E4', sueloR: '#33485A', rellenoI: 0.34, contraI: 0.6, contra: '#86B4FF', envI: 0.33, noche: 0.82, nieblaA: 50, nieblaB: 175, vol: 1, exp: 1.1 },
  { dia: 8, cenit: '#0A1220', medio: '#142338', horizonte: '#26405E', suelo: '#121C29', halo: '#40669A', haloF: 0.35, sol: '#A9C6FF', solI: 1.5, az: -146, el: 42, cieloR: '#6590D6', sueloR: '#1C2A40', rellenoI: 0.30, contraI: 0.35, contra: '#7FAAFF', envI: 0.44, noche: 1, nieblaA: 46, nieblaB: 165, vol: 0.42, exp: 1.2 },
]
const C = ['cenit', 'medio', 'horizonte', 'suelo', 'halo', 'sol', 'cieloR', 'sueloR', 'contra'] as const
const N = ['haloF', 'solI', 'az', 'el', 'rellenoI', 'contraI', 'envI', 'noche', 'nieblaA', 'nieblaB', 'vol', 'exp'] as const
type Colores = Record<(typeof C)[number], THREE.Color>
type Numeros = Record<(typeof N)[number], number>
const claves = HORAS.map((h) => ({
  dia: h.dia, n: h,
  c: Object.fromEntries(C.map((k) => [k, new THREE.Color(h[k])])) as Colores,
}))

/** Ambiente vigente (mutable, sin reservar memoria por cuadro). `dirSol` apunta del origen hacia la luz. */
export const amb = {
  ...(Object.fromEntries(C.map((k) => [k, new THREE.Color()])) as Colores),
  ...(Object.fromEntries(N.map((k) => [k, 0])) as Numeros),
  dirSol: new THREE.Vector3(0, 1, 0), dirContra: new THREE.Vector3(0, 1, 0), azimutCamara: 0,
}
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export { suave }
/** Azimut (rad) desde el que mira la cámara guiada; la novena estación queda media vuelta de estación más allá. */
export const azimutGuiado = (dia: number) => dia * PASO + suave(7, 8, dia) * (PASO / 2)
const RAD = Math.PI / 180

export function calcularAmbiente(dia: number) {
  const d = Math.min(8, Math.max(0, dia))
  let i = 0
  while (i < claves.length - 2 && d > claves[i + 1].dia) i++
  const a = claves[i], b = claves[i + 1], t = suave(a.dia, b.dia, d)
  for (const k of C) amb[k].lerpColors(a.c[k], b.c[k], t)
  for (const k of N) amb[k] = a.n[k] + (b.n[k] - a.n[k]) * t
  const base = (amb.azimutCamara = azimutGuiado(d))
  const az = base + amb.az * RAD, el = amb.el * RAD
  amb.dirSol.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  const az2 = base + 152 * RAD, el2 = 34 * RAD
  amb.dirContra.set(Math.sin(az2) * Math.cos(el2), Math.sin(el2), Math.cos(az2) * Math.cos(el2))
  return amb
}
calcularAmbiente(0)

/** 0 = iris cerrado (la plaza central es piso continuo), 1 = abierto por completo. */
export const aperturaIris = (dia: number) => suave(7.2, 7.72, dia)
/** Altura sugerida para la base del núcleo: sube desde el foso cuando el iris ya le deja paso. */
export const alturaNucleo = (dia: number) => -9.8 * (1 - suave(7.42, 8, dia))

/** Uniformes compartidos por los sombreadores del mundo; los actualiza <Luz/> una vez por cuadro. */
export const U = {
  uTiempo: { value: 0 }, uDia: { value: 0 }, uNoche: { value: 0 }, uError: { value: 0 },
  uCenit: { value: amb.cenit }, uMedio: { value: amb.medio }, uHorizonte: { value: amb.horizonte }, uSuelo: { value: amb.suelo },
  uHalo: { value: amb.halo }, uHaloF: { value: 0 }, uSol: { value: amb.dirSol }, uIris: { value: 0 }, uAditivo: { value: 1 }, uPx: { value: 540 },
  uRef: { value: null as THREE.Texture | null }, uRefM: { value: new THREE.Matrix4() }, uRefF: { value: 0 },   // reflejo plano del piso (solo «alta»)
}
/** Lo que no debe aparecer en el reflejo del piso (el propio piso, el cielo, la mesa, el polvo). */
export const fueraDelReflejo = new Set<THREE.Object3D>()
/** Luz principal, para que la bruma lea su mapa de sombra. */
export const refSol: { luz: THREE.DirectionalLight | null } = { luz: null }
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
