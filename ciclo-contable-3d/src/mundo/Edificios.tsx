import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { copia, mallas } from '../kit/modelos'
import { MAT } from '../kit/materiales'
import { PASO, Z_EDIFICIO, aMundo, angulo } from '../kit/ciudad'
import { hash } from './ambiente'
import { Y_CALLE, losa } from './geometrias'

export const ORDEN = ['tienda', 'analisis', 'diario', 'mayor', 'balanza', 'ajustes', 'estados', 'cierre'] as const

/**
 * Edificios ya colocados y orientados. Cada entrada contiene los hijos móviles (engranes, puerta…) listos para animarse;
 * la parte fija se dibuja en lotes por material, pero sigue la matriz y la visibilidad de su grupo: se puede mover, escalar u ocultar.
 */
export const edificios: Record<string, THREE.Object3D> = {}

type Pieza = { geometria: THREE.BufferGeometry; material: THREE.Material; id: number }
type Dueno = { objeto: THREE.Object3D; ultima: THREE.Matrix4; visible: boolean; refs: { lote: THREE.BatchedMesh; inst: number }[] }

const limpia = (g: THREE.BufferGeometry) => {
  const r = new THREE.BufferGeometry(), n = g.attributes.position.count
  // las UV llevan la oclusión horneada; un lote exige los mismos atributos en todas sus piezas, así que siempre existen
  for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2]] as const) {
    const a = g.attributes[k] ?? (k === 'uv1' ? g.attributes.uv : undefined), v = new Float32Array(n * t)
    if (a) for (let i = 0; i < n; i++) for (let c = 0; c < t; c++) v[i * t + c] = a.getComponent(i, c)
    r.setAttribute(k, new THREE.BufferAttribute(v, t))
  }
  r.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i))
  return r
}

const espejo = (p: [number, number][]) => p.map(([x, z]) => [-x, z] as [number, number]).reverse()

/** Tapizante bajo de las jardineras: más apagado que el follaje, para que los árboles destaquen. */
const INVISIBLE = new THREE.MeshBasicMaterial({ visible: false })
const BORDILLO = new THREE.MeshStandardMaterial({ name: 'bordillo', color: '#E9EDF2', roughness: 0.55 })
const MUSGO = new THREE.MeshStandardMaterial({ name: 'musgo', color: '#4E7768', roughness: 0.95 })

export function Edificios() {
  const { lotes, duenos, grupos } = useMemo(() => {
    const piezas: Pieza[] = [], usos: { pieza: number; matriz: THREE.Matrix4; dueno: number }[] = []
    const duenos: Dueno[] = [], grupos: THREE.Object3D[] = []

    // --- edificios
    ORDEN.forEach((nombre, i) => {
      const o = copia(nombre)
      o.position.copy(aMundo(i, 0, 0, Z_EDIFICIO)); o.rotation.set(0, angulo(i), 0); o.updateMatrixWorld(true)
      const inv = o.matrixWorld.clone().invert(), d = duenos.push({ objeto: o, ultima: o.matrixWorld.clone(), visible: true, refs: [] }) - 1
      const movil = (x: THREE.Object3D | null): boolean => !!x && x !== o && (new RegExp(`^${nombre}_[a-z]`, 'i').test(x.name) || movil(x.parent))
      const fijas: THREE.Mesh[] = []
      o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !movil(m) && !Array.isArray(m.material)) fijas.push(m) })
      for (const m of fijas) {
        const g = limpia(m.geometry); g.applyMatrix4(inv.clone().multiply(m.matrixWorld))
        usos.push({ pieza: piezas.push({ geometria: g, material: m.material as THREE.Material, id: piezas.length }) - 1, matriz: o.matrixWorld, dueno: d })
      }
      // la raíz puede ser ella misma una malla fija: se conserva solo lo móvil
      const g = new THREE.Group(); g.name = nombre; g.position.copy(o.position); g.quaternion.copy(o.quaternion); g.scale.copy(o.scale)
      const moviles = o.children.filter((x) => movil(x)); if (moviles.length) g.add(...moviles)
      // volumen invisible para que el puntero pueda elegir el edificio (la parte fija vive en los lotes)
      const caja = new THREE.Box3(); for (const u of usos) if (u.dueno === d) caja.union(new THREE.Box3().setFromBufferAttribute(piezas[u.pieza].geometria.attributes.position as THREE.BufferAttribute))
      if (!caja.isEmpty()) { const t = caja.getSize(new THREE.Vector3()), z = new THREE.Mesh(new THREE.BoxGeometry(t.x, t.y, t.z), INVISIBLE); caja.getCenter(z.position); z.name = nombre + '-zona'; g.add(z) }
      g.updateMatrixWorld(true); duenos[d].objeto = g
      edificios[nombre] = g; grupos.push(g)
    })

    // --- jardineras, árboles y mobiliario, en el marco de cada camino (x lateral, z = distancia al centro)
    const utileria: Record<string, number[]> = {}
    const modelo = (n: string) => (utileria[n] ??= mallas(n).map((m) => piezas.push({ geometria: limpia(m.geometria), material: m.material, id: piezas.length }) - 1))
    const propia = (n: string, g: THREE.BufferGeometry, material: THREE.Material) => { utileria[n] = [piezas.push({ geometria: limpia(g), material, id: piezas.length }) - 1] }
    const cama1: [number, number][] = [[1.42, 22.9], [1.72, 22.9], [3.72, 28.15], [1.42, 28.15]]
    const cama2: [number, number][] = [[1.42, 17.6], [1.62, 17.6], [3.2, 21.9], [1.42, 21.9]]
    const cama3: [number, number][] = [[-3.6, 32.1], [3.6, 32.1], [3.9, 34.5], [-3.9, 34.5]]
    const une = (gs: THREE.BufferGeometry[]) => { const l = gs.map(limpia); const t = l.reduce((s, g) => s + g.attributes.position.count, 0); const r = new THREE.BufferGeometry(), p = new Float32Array(t * 3), n = new Float32Array(t * 3), ix: number[] = []; let k = 0; for (const g of l) { p.set(g.attributes.position.array, k * 3); n.set(g.attributes.normal.array, k * 3); for (const j of g.index!.array) ix.push(j + k); k += g.attributes.position.count } r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(n, 3)); r.setIndex(ix); return r }
    const camas = [cama1, espejo(cama1), cama2, espejo(cama2), cama3]
    propia('bordillo', une(camas.map((c) => losa(c, 0.13, 0.28))), BORDILLO)
    propia('cesped', une(camas.map((c) => losa(c, 0.16, 0.26, 0.1))), MUSGO)

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0)
    const pon = (n: string, ang: number, x: number, r: number, giro = 0, esc = 1, y = 0) => {
      const p = new THREE.Vector3(Math.sin(ang) * r + Math.cos(ang) * x, y, Math.cos(ang) * r - Math.sin(ang) * x)
      m4.compose(p, q.setFromAxisAngle(Y, ang + giro), new THREE.Vector3(esc, esc, esc))
      for (const pieza of modelo(n)) usos.push({ pieza, matriz: m4.clone(), dueno: -1 })
    }
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * PASO, h = (k: number) => hash(i * 17 + k), e = (k: number) => 0.88 + h(k) * 0.34, par = i % 2 === 0
      pon('bordillo', a, 0, 0); pon('cesped', a, 0, 0)
      for (const s of [-1, 1]) {
        const k = s > 0 ? 5 : 1, A = par === s > 0 ? 'arbol1' : 'arbol2', B = A === 'arbol1' ? 'arbol2' : 'arbol1'
        pon('farol', a, s * 1.35, 22.4, s > 0 ? -Math.PI / 2 : Math.PI / 2, 1, Y_CALLE)
        pon(A, a, s * 2.45, 27.1, h(k) * 6, 1.12 * e(k), 0.15)
        pon(B, a, s * 2.0, 25.0, h(k + 1) * 6, 0.86 * e(k + 1), 0.15)
        pon('agave', a, s * 1.85, 23.75, h(k + 2) * 6, 1.05 * e(k + 2), 0.15)
        pon('agave', a, s * 3.2, 27.9, h(k + 3) * 6, 0.85, 0.15)
        pon(B, a, s * 2.25, 21.1, h(k + 4) * 6, 1.05 * e(k + 4), 0.15)
        pon(A, a, s * 1.85, 19.1, h(k + 5) * 6, 0.8 * e(k + 5), 0.15)
        // jardín del borde exterior: bajo, para no tapar la escena
        pon(A, a, s * 2.75, 33.5, h(k + 6) * 6, 0.92 * e(k + 6), 0.15)
        pon('agave', a, s * 1.5, 33.2 + h(k + 7) * 0.5, h(k + 7) * 6, 1.15, 0.15)
        // arboleda detrás de los edificios, hacia la plaza central
        pon(par ? 'arbol2' : 'arbol1', i * PASO, s * 2.5, 14.5, h(k + 8) * 6, 1.0 * e(k + 8))
      }
      pon('banca', a, 0, 31.35, Math.PI, 1, Y_CALLE)
      if (i % 3 === 0) pon('buzon', a, -1.05, 28.3, Math.PI / 2, 1, Y_CALLE)
    }

    // --- un lote por material
    const porMat = new Map<THREE.Material, number[]>()
    usos.forEach((u, k) => { const m = piezas[u.pieza].material; (porMat.get(m) ?? porMat.set(m, []).get(m)!).push(k) })
    const lotes: THREE.BatchedMesh[] = []
    porMat.forEach((ks, mat) => {
      const ps = [...new Set(ks.map((k) => usos[k].pieza))]
      const nv = ps.reduce((s, p) => s + piezas[p].geometria.attributes.position.count, 0), ni = ps.reduce((s, p) => s + piezas[p].geometria.index!.count, 0)
      const b = new THREE.BatchedMesh(ks.length, nv, ni, mat), ids = new Map(ps.map((p) => [p, b.addGeometry(piezas[p].geometria)]))
      for (const k of ks) {
        const inst = b.addInstance(ids.get(usos[k].pieza)!); b.setMatrixAt(inst, usos[k].matriz)
        if (usos[k].dueno >= 0) duenos[usos[k].dueno].refs.push({ lote: b, inst })
      }
      const esLuz = mat === MAT.luzAzul || mat === MAT.luzBlanca || mat === MAT.luzVerde
      b.castShadow = !mat.transparent && !esLuz; b.receiveShadow = true; b.frustumCulled = false
      b.name = 'lote_' + mat.name; if (mat.transparent) b.renderOrder = 5
      lotes.push(b)
    })
    piezas.forEach((p) => p.geometria.dispose())
    return { lotes, duenos, grupos }
  }, [])

  useFrame(() => {
    for (const d of duenos) {
      const o = d.objeto; o.updateWorldMatrix(true, false)
      if (!o.matrixWorld.equals(d.ultima)) { d.ultima.copy(o.matrixWorld); for (const r of d.refs) r.lote.setMatrixAt(r.inst, o.matrixWorld) }
      if (o.visible !== d.visible) { d.visible = o.visible; for (const r of d.refs) r.lote.setVisibleAt(r.inst, o.visible) }
    }
  }, 0)

  return <>{lotes.map((b, i) => <primitive key={'l' + i} object={b} />)}{grupos.map((g) => <primitive key={g.name} object={g} />)}</>
}
