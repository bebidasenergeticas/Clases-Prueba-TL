import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { useMemo } from 'react'
import glb from './ciudad.bin?inline'
import ao from '../../modelos/ao.webp?inline'
import { aplicarMateriales, aplicarOclusion } from './materiales'

let nodos: Record<string, THREE.Object3D> = {}
let clips: THREE.AnimationClip[] = []

async function oclusion(raiz: THREE.Object3D) {
  if ((ao as string).length < 2000) return
  let canal = -1
  raiz.traverse((o) => { const m = o as THREE.Mesh; if (canal < 0 && m.isMesh) canal = m.geometry.attributes.uv1 ? 1 : m.geometry.attributes.uv ? 0 : -1 })
  if (canal < 0) return
  const img = new Image(); img.src = ao; await img.decode(); aplicarOclusion(new THREE.Texture(img), canal)
}

/** Decodifica el GLB incrustado (sin fetch, para que funcione con doble clic y dentro del Artifact). */
export async function cargarModelos() {
  const b64 = (glb as string).slice((glb as string).indexOf(',') + 1)
  const bin = atob(b64), buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  const crudo = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const g = await new GLTFLoader().parseAsync(crudo, '')
  aplicarMateriales(g.scene)
  await oclusion(g.scene)
  nodos = Object.fromEntries(g.scene.children.map((n) => [n.name, n]))
  clips = g.animations
}

/** Copia del modelo (comparte geometrías y materiales). Si falta, devuelve un grupo vacío y lo avisa. */
export function copia(nombre: string): THREE.Object3D {
  const n = nodos[nombre]
  if (!n) { console.warn('Modelo ausente:', nombre); return new THREE.Group() }
  return n.clone(true)
}
export function useModelo(nombre: string) { return useMemo(() => copia(nombre), [nombre]) }

/** Mallas {geometría, material} de un modelo, para instanciarlo. */
export function mallas(nombre: string) {
  const r: { geometria: THREE.BufferGeometry; material: THREE.Material }[] = []
  const n = nodos[nombre]
  if (!n) return r
  n.updateMatrixWorld(true)
  const inv = n.matrixWorld.clone().invert()
  n.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) r.push({ geometria: m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)), material: m.material as THREE.Material })
  })
  return r
}
export const clip = (nombre: string) => clips.find((c) => c.name === nombre)
