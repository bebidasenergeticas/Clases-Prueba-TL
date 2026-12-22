import * as THREE from 'three'
import { Bloques, Fichas, Perlas } from './instancias'
import { clip, copia } from './modelos'
import { P } from './paleta'
import { enfoque } from './enfoque'
import { acota } from './pista'

export type EstiloPlaca = 'blanca' | 'azul' | 'verde' | 'grafito' | 'ambar' | 'roja' | 'libre'
const ESTILO: Record<Exclude<EstiloPlaca, 'libre'>, [string, string, string]> = {
  blanca: ['#FFFFFF', P.grafito, '#566070'], azul: [P.azul, '#FFFFFF', '#DCE8FF'], verde: ['#04865F', '#FFFFFF', '#D5F5E9'],
  grafito: [P.grafito, '#FFFFFF', '#C6CED8'], ambar: ['#FFC53D', '#2A2008', '#5A4510'], roja: [P.alerta, '#FFFFFF', '#FFE1E1'],
}
interface Placa { malla: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; lienzo: HTMLCanvasElement; tex: THREE.CanvasTexture; clave: string; viva: number; w: number; h: number }
interface Lienzo { malla: THREE.Mesh; lienzo: HTMLCanvasElement; tex: THREE.CanvasTexture; clave: string; viva: number }
interface Modelo { obj: THREE.Object3D; viva: number; mezclador?: THREE.AnimationMixer; acciones?: Record<string, THREE.AnimationAction> }
export interface OpPlaca { sub?: string; alto?: number; estilo?: EstiloPlaca; op?: number; ancla?: 'centro' | 'izq' | 'der' | 'abajo'; alFrente?: boolean; clic?: () => void }

const PX = 112 // pixeles por línea de texto
const plano = new THREE.PlaneGeometry(1, 1)
let anisotropia = 4
export const fijarAnisotropia = (n: number) => { anisotropia = Math.min(8, n) }
const fuente = (peso: number, px: number) => `${peso} ${px}px "Mona Sans", "Helvetica Neue", Arial, sans-serif`

/** Caja de herramientas de una escena. Modo inmediato: lo que no se pide en el cuadro, no se ve. */
/** Las placas se dibujan al final, sobre la imagen ya revelada: la profundidad de campo y el brillo no las tocan. */
export const CAPA_PLACAS = 1

export class Kit {
  grupo = new THREE.Group()
  fichas = new Fichas(); bloques = new Bloques(); perlas = new Perlas()
  camara: THREE.Camera | null = null
  /** Opacidad general de las placas: la escena que se despide las retira antes que sus objetos. */
  presencia = 1
  private cuadro = 0
  private placas = new Map<string, Placa>(); private lienzos = new Map<string, Lienzo>(); private modelos = new Map<string, Modelo>()
  private qCam = new THREE.Quaternion(); private pCam = new THREE.Vector3()
  /** Tiempo ambiental (respiraciones, flotaciones). */
  get aire() { return enfoque.tiempo }

  constructor() { this.grupo.add(this.fichas.grupo, this.bloques.grupo, this.perlas.malla) }

  inicio(camara: THREE.Camera) {
    this.camara = camara; this.cuadro++
    this.fichas.inicio(); this.bloques.inicio(); this.perlas.inicio()
    this.grupo.getWorldQuaternion(this.qCam).invert(); this.qCam.multiply(camara.quaternion)
    this.pCam.copy(camara.position); this.grupo.worldToLocal(this.pCam)
  }
  fin() {
    this.fichas.fin(); this.bloques.fin(); this.perlas.fin()
    for (const p of this.placas.values()) p.malla.visible = p.viva === this.cuadro
    for (const l of this.lienzos.values()) l.malla.visible = l.viva === this.cuadro
    for (const m of this.modelos.values()) m.obj.visible = m.viva === this.cuadro
  }

  /** Etiqueta nítida que mira a la cámara. */
  placa(id: string, texto: string, x: number, y: number, z: number, o: OpPlaca = {}) {
    const op = acota(o.op ?? 1) * this.presencia; if (op <= 0.01) return
    const estilo = o.estilo ?? 'blanca', noche = enfoque.dia > 6.6, clave = texto + '|' + (o.sub ?? '') + '|' + estilo + (estilo === 'libre' ? noche : '')
    let p = this.placas.get(id)
    if (!p) {
      const lienzo = document.createElement('canvas'), tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace
      const malla = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))
      malla.layers.set(CAPA_PLACAS)
      malla.renderOrder = 20; this.grupo.add(malla); p = { malla, lienzo, tex, clave: '', viva: 0, w: 1, h: 1 }; this.placas.set(id, p)
    }
    if (p.clave !== clave) { this.pintarPlaca(p, texto, o.sub, estilo, noche); p.clave = clave }
    p.viva = this.cuadro
    const dist = this.pCam.distanceTo(v3.set(x, y, z)), k = (o.alto ?? 0.4) * acota(dist / 19, 0.6, 2) * (0.86 + 0.14 * op)
    const w = p.w * k, h = p.h * k
    p.malla.scale.set(w, h, 1); p.malla.quaternion.copy(this.qCam); p.malla.position.set(x, y, z)
    const der = o.ancla === 'izq' ? w / 2 : o.ancla === 'der' ? -w / 2 : 0
    if (der) p.malla.position.add(v3.set(der, 0, 0).applyQuaternion(this.qCam))
    if (o.ancla === 'abajo') p.malla.position.y += h / 2
    p.malla.material.opacity = op; p.malla.renderOrder = o.alFrente ? 21 : 20
    p.malla.userData.clic = o.clic
  }
  private pintarPlaca(p: Placa, texto: string, sub: string | undefined, estilo: EstiloPlaca, noche: boolean) {
    const c = p.lienzo, g = c.getContext('2d')!, libre = estilo === 'libre'
    const px = PX * 0.72, ps = PX * 0.54, mx = libre ? 14 : PX * 0.42, my = libre ? 10 : PX * 0.26, s = 16
    const f1 = fuente(libre ? 700 : 650, px), f2 = fuente(520, ps)
    g.font = f1; let w = g.measureText(texto).width
    if (sub) { g.font = f2; w = Math.max(w, g.measureText(sub).width) }
    const W = Math.ceil((w + mx * 2 + s * 2) / 32) * 32, H = Math.ceil(px + my * 2 + (sub ? ps * 1.25 : 0) + s * 2)
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; p.tex.dispose() } else g.clearRect(0, 0, W, H)
    const [fondo, tinta, tenue] = libre ? ['', noche ? '#FFFFFF' : P.grafito, noche ? '#C6D6EE' : '#4A525D'] : ESTILO[estilo]
    if (!libre) {
      g.shadowColor = 'rgba(16,28,48,.28)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = fondo
      g.beginPath(); g.roundRect((W - w) / 2 - mx, s, w + mx * 2, H - s * 2, sub ? PX * 0.26 : PX * 0.36); g.fill(); g.shadowColor = 'transparent'
    }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = tinta; g.font = f1; g.fillText(texto, W / 2, s + my + px * 0.8)
    if (sub) { g.font = f2; g.fillStyle = tenue; g.fillText(sub, W / 2, s + my + px + ps * 0.98) }
    p.tex.anisotropy = anisotropia; p.tex.needsUpdate = true; p.w = W / PX; p.h = H / PX
  }

  /** Superficie dibujable (páginas del diario, factura, rótulo). `clave` decide cuándo se repinta. */
  lienzo(id: string, w: number, h: number, res: number, clave: string, dibujar: (g: CanvasRenderingContext2D, W: number, H: number) => void, op: { luz?: boolean; transparente?: boolean } = {}) {
    let l = this.lienzos.get(id)
    if (!l) {
      const lienzo = document.createElement('canvas'); lienzo.width = Math.round(w * res); lienzo.height = Math.round(h * res)
      const tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropia
      const mat = op.luz ? new THREE.MeshBasicMaterial({ map: tex, transparent: !!op.transparente }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: !!op.transparente })
      if (op.transparente) { mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2 }
      const malla = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); malla.receiveShadow = !op.luz
      this.grupo.add(malla); l = { malla, lienzo, tex, clave: '', viva: 0 }; this.lienzos.set(id, l)
    }
    if (l.clave !== clave) { const g = l.lienzo.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, l.lienzo.width, l.lienzo.height); dibujar(g, l.lienzo.width, l.lienzo.height); l.tex.needsUpdate = true; l.clave = clave }
    l.viva = this.cuadro
    return l.malla
  }
  /** Modelo de Blender por nombre; `id` distingue varias copias. */
  modelo(id: string, nombre = id, clic?: () => void) {
    let m = this.modelos.get(id)
    if (!m) { m = { obj: copia(nombre), viva: 0 }; this.modelos.set(id, m); this.grupo.add(m.obj) }
    m.viva = this.cuadro; m.obj.userData.clic = clic
    return m.obj
  }
  /** Personaje con acciones de Blender, posicionadas por tiempo (no por reloj del navegador). */
  actor(id: string, poses: [string, number, number][]) {
    const obj = this.modelo(id), m = this.modelos.get(id)!
    if (!m.mezclador) { m.mezclador = new THREE.AnimationMixer(obj); m.acciones = {} }
    for (const a of Object.values(m.acciones!)) a.setEffectiveWeight(0)
    for (const [nombre, t, peso] of poses) {
      let a = m.acciones![nombre]
      if (!a) { const k = clip(nombre); if (!k) continue; a = m.acciones![nombre] = m.mezclador.clipAction(k); a.play() }
      const d = a.getClip().duration; a.time = ((t % d) + d) % d; a.setEffectiveWeight(peso)
    }
    m.mezclador.update(0)
    return obj
  }
  /** Orienta un objeto hacia la cámara, mezclado con su giro propio (0 = no gira, 1 = de frente). */
  mirar(o: THREE.Object3D, k = 1) { o.quaternion.slerpQuaternions(qI, this.qCam, k) }
}
const v3 = new THREE.Vector3(), qI = new THREE.Quaternion()
export const situar = (o: THREE.Object3D, x: number, y: number, z: number, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(Math.max(s, 1e-4)); o.rotation.set(0, ry, 0); return o }
export { fuente }
