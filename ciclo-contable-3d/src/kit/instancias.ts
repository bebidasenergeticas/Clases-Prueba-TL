import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mallas } from './modelos'
import { MAT } from './materiales'
import { acota, azar, facil, mezcla } from './pista'

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color()
export const GROSOR = 0.115
export type Clase = 'moneda' | 'azul' | 'verde' | 'gris'
export interface Pila { en: (i: number, o: THREE.Vector3) => void; esc: number }

/** Pilas ordenadas: columnas de `por` fichas, para poder contarlas de diez en diez. */
export const pilas = (x: number, y: number, z: number, cols = 3, por = 10, esc = 1): Pila => ({
  esc,
  en: (i, o) => {
    const k = Math.floor(i / por), paso = 0.7 * esc
    o.set(x + ((k % cols) - (cols - 1) / 2) * paso, y + ((i % por) + 0.5) * GROSOR * esc, z + Math.floor(k / cols) * paso * 0.95)
  },
})
const HEX = [[0, 0], [1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]]
/** Relleno por capas dentro de un cilindro de vidrio. */
export const cilindro = (x: number, y: number, z: number, esc = 0.8): Pila => ({
  esc,
  en: (i, o) => { const h = HEX[i % 7]; o.set(x + h[0] * 0.66 * esc, y + (Math.floor(i / 7) + 0.5) * GROSOR * esc, z + h[1] * 0.66 * esc) },
})
export const punto = (x: number, y: number, z: number, esc = 0.6): Pila => ({ esc, en: (_i, o) => { o.set(x, y, z) } })

const suave = facil('power2.inOut')

/** Fichas y monedas en modo inmediato: cada cuadro se dibuja lo que hay, sin estado oculto. */
export class Fichas {
  grupo = new THREE.Group()
  private capas: Record<Clase, { malla: THREE.InstancedMesh; n: number }>
  constructor(private max = 420) {
    const partes = mallas('moneda')
    const geos = partes.map((p) => { const g = p.geometria.index ? p.geometria.toNonIndexed() : p.geometria; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); return g })
    const geo = geos.length ? mergeGeometries(geos, true)! : new THREE.CylinderGeometry(0.32, 0.32, 0.11, 32)
    const mats = geos.length ? partes.map((p) => p.material) : [MAT.laton, MAT.laton, MAT.laton]
    const teñir = (a: THREE.Material, b: THREE.Material) => mats.map((m) => (m === MAT.laton ? a : b))
    const crea = (mat: THREE.Material[]) => {
      const malla = new THREE.InstancedMesh(geo, mat, max)
      malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false; malla.count = 0
      this.grupo.add(malla); return { malla, n: 0 }
    }
    this.capas = { moneda: crea(mats), azul: crea(teñir(MAT.azul, MAT.azulClaro)), verde: crea(teñir(MAT.esmeralda, MAT.esmeraldaClara)), gris: crea(teñir(MAT.grafitoMedio, MAT.acero)) }
  }
  inicio() { for (const c of Object.values(this.capas)) c.n = 0 }
  fin() { for (const c of Object.values(this.capas)) { c.malla.count = c.n; c.malla.visible = c.n > 0; c.malla.instanceMatrix.needsUpdate = true } }
  uno(clase: Clase, x: number, y: number, z: number, rx = 0, rz = 0, esc = 1, grosor = 1) {
    const c = this.capas[clase]; if (c.n >= this.max || esc <= 0.001 || grosor <= 0.001) return
    m4.compose(v.set(x, y, z), q.setFromEuler(eu.set(rx, 0, rz)), s3.set(esc, esc * grosor, esc)); c.malla.setMatrixAt(c.n++, m4)
  }
  /** Pila de n fichas (n puede ser fraccionario: la última es más delgada). */
  pila(clase: Clase, n: number, a: Pila) {
    const o = new THREE.Vector3(), N = Math.ceil(n - 1e-6)
    for (let i = 0; i < N; i++) { a.en(i, o); const f = Math.min(1, n - i); this.uno(clase, o.x + (azar(i) - 0.5) * 0.02, o.y - (1 - f) * GROSOR * a.esc * 0.5, o.z + (azar(i, 1) - 0.5) * 0.02, 0, 0, a.esc, f) }
  }
  /** n fichas viajan de `de` a `a`. p: 0 = todas en origen, 1 = todas en destino. `desde`: fichas que ya había en el destino. Devuelve cuántas aterrizaron. */
  vuelo(clase: Clase, n: number, de: Pila, a: Pila, p: number, op: { arco?: number; desde?: number; verOrigen?: boolean; base?: number; tras?: number } = {}) {
    const { arco = 2.2, desde = 0, verOrigen = true, base = 0, tras = 1.8 } = op
    const o = new THREE.Vector3(), d = new THREE.Vector3(), N = Math.ceil(n - 1e-6); let llegaron = 0
    for (let i = 0; i < N; i++) {
      const pi = acota(p * (1 + tras) - (N > 1 ? i / (N - 1) : 0) * tras), e = suave(pi), f = Math.min(1, n - i)
      if (pi >= 0.999) llegaron += f
      if (pi <= 0 && !verOrigen) continue
      de.en(base + N - 1 - i, o); a.en(desde + i, d)
      const h = arco * 4 * e * (1 - e), giro = e * Math.PI * 2
      this.uno(clase, mezcla(o.x, d.x, e), mezcla(o.y, d.y, e) + h, mezcla(o.z, d.z, e), pi > 0 && pi < 1 ? giro : 0, pi > 0 && pi < 1 ? giro * 0.5 : 0, mezcla(de.esc, a.esc, e) * (verOrigen ? 1 : acota(pi * 6)), f)
    }
    return llegaron
  }
}

/** Bloques con bisel constante sin importar la escala (el radio se resuelve en el shader). */
export class Bloques {
  grupo = new THREE.Group()
  private capas: { malla: THREE.InstancedMesh; n: number }[]
  constructor(private max = 90) {
    const g = new RoundedBoxGeometry(1, 1, 1, 4, 0.1), p = g.attributes.position as THREE.BufferAttribute, e = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { e[i * 3 + k] = Math.sign(p.getComponent(i, k)) * 0.5; p.setComponent(i, k, e[i * 3 + k]) }
    const parche = (m: THREE.MeshPhysicalMaterial) => {
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 esc3 = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\nvec3 objectNormal = normal * esc3;')
          .replace('#include <begin_vertex>', 'float rad = min(0.07, 0.45 * min(esc3.x, min(esc3.y, esc3.z)));\nvec3 transformed = (position * esc3 - sign(position) * rad + normal * rad) / max(esc3, vec3(1e-4));')
      }
      return m
    }
    const base = { color: '#ffffff', roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.15 }
    const mats = [
      parche(new THREE.MeshPhysicalMaterial(base)),
      parche(new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.06, transparent: true, opacity: 0.35, depthWrite: false, envMapIntensity: 1.6 })),
      parche(new THREE.MeshPhysicalMaterial({ ...base, emissive: '#ffffff', emissiveIntensity: 0 })),
    ]
    // Capa 2: luz. El color de instancia se suma a la emisión.
    const previo = mats[2].onBeforeCompile
    mats[2].onBeforeCompile = (sh, r) => { previo.call(mats[2], sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * 1.7;') }
    mats[2].customProgramCacheKey = () => 'bloque-luz'; mats[0].customProgramCacheKey = () => 'bloque'; mats[1].customProgramCacheKey = () => 'bloque'
    this.capas = mats.map((mat, i) => {
      const malla = new THREE.InstancedMesh(g, mat, max); malla.castShadow = i === 0; malla.receiveShadow = i === 0
      malla.frustumCulled = false; malla.count = 0; malla.setColorAt(0, col.set('#fff')); if (i === 1) malla.renderOrder = 6
      this.grupo.add(malla); return { malla, n: 0 }
    })
  }
  inicio() { for (const c of this.capas) c.n = 0 }
  fin() { for (const c of this.capas) { c.malla.count = c.n; c.malla.visible = c.n > 0; c.malla.instanceMatrix.needsUpdate = true; if (c.malla.instanceColor) c.malla.instanceColor.needsUpdate = true } }
  /** Caja apoyada en (x, y, z): y es la base. */
  caja(x: number, y: number, z: number, w: number, h: number, d: number, color: string, tipo: 'laca' | 'vidrio' | 'luz' = 'laca', rz = 0, ry = 0) {
    const c = this.capas[tipo === 'laca' ? 0 : tipo === 'vidrio' ? 1 : 2]; if (c.n >= this.max || h < 0.003 || w < 0.003) return
    m4.compose(v.set(x, y + h / 2, z), q.setFromEuler(eu.set(0, ry, rz)), s3.set(w, h, d)); c.malla.setMatrixAt(c.n, m4); c.malla.setColorAt(c.n++, col.set(color))
  }
}

/** Perlas de información: esferitas luminosas que recorren una trayectoria. */
export class Perlas {
  malla: THREE.InstancedMesh; private n = 0
  constructor(private max = 500) {
    this.malla = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), max)
    this.malla.frustumCulled = false; this.malla.setColorAt(0, col.set('#fff')); this.malla.count = 0
  }
  inicio() { this.n = 0 }
  fin() { this.malla.count = this.n; this.malla.visible = this.n > 0; this.malla.instanceMatrix.needsUpdate = true; this.malla.instanceColor!.needsUpdate = true }
  una(x: number, y: number, z: number, r: number, color: string, brillo = 1.6) {
    if (this.n >= this.max || r < 0.002) return
    m4.compose(v.set(x, y, z), q.identity(), s3.set(r, r, r)); this.malla.setMatrixAt(this.n, m4); this.malla.setColorAt(this.n++, col.set(color).multiplyScalar(brillo))
  }
  /** Arco de a → b con n perlas; fase avanza el flujo; `op` 0..1 controla su presencia. */
  arco(a: [number, number, number], b: [number, number, number], alto: number, n: number, fase: number, color: string, op = 1, r = 0.05) {
    for (let i = 0; i < n; i++) {
      const u = (i / n + fase) % 1, w = Math.sin(u * Math.PI)
      this.una(mezcla(a[0], b[0], u) + (azar(i, 2) - 0.5) * 0.12 * w, mezcla(a[1], b[1], u) + alto * 4 * u * (1 - u) + (azar(i, 3) - 0.5) * 0.12 * w, mezcla(a[2], b[2], u) + (azar(i, 4) - 0.5) * 0.12 * w, r * (0.5 + azar(i) * 0.9) * op * Math.min(1, w * 4), color)
    }
  }
  /** Anillo que se expande: marca el instante en que algo queda reconocido. */
  onda(x: number, y: number, z: number, radio: number, color: string, op: number, n = 56) {
    for (let i = 0; i < n; i++) { const g = (i / n) * Math.PI * 2; this.una(x + Math.cos(g) * radio, y, z + Math.sin(g) * radio, 0.055 * op, color) }
  }
}
