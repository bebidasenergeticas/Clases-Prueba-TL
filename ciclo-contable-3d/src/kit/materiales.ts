import * as THREE from 'three'
import { P } from './paleta'
import { conDetalle as det, conFresnel } from './superficie'

const std = (color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })
const laca = (color: string, roughness = 0.32) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.2 })
const luz = (color: string, i = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.4 })
const vidrio = (color: string, opacity: number) =>
  conFresnel(new THREE.MeshPhysicalMaterial({
    color, roughness: 0.05, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.04,
    envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide,
  }))

/** Biblioteca PBR compartida. Los nombres coinciden con los materiales de Blender (docs/MODELOS.md). */
export const MAT = {
  // Estuco y porcelana mate con poro fino; lacas con piel de naranja casi imperceptible; metales cepillados.
  porcelana: det(laca(P.porcelana, 0.46), { canal: 'r', escala: 1.1, relieve: 0.0011, tono: 0.03, rugosidad: 0.25, manchas: 0.05 }),
  blanco: det(laca(P.blanco, 0.5), { canal: 'r', escala: 0.9, relieve: 0.0013, tono: 0.03, rugosidad: 0.25, manchas: 0.04 }),
  grafito: det(std(P.grafito, 0.52, 0.25), { canal: 'r', escala: 0.8, relieve: 0.0018, tono: 0.08, rugosidad: 0.3, manchas: 0.14 }),
  grafitoMedio: det(std(P.grafitoMedio, 0.52, 0.3), { canal: 'r', escala: 0.8, relieve: 0.0018, tono: 0.08, rugosidad: 0.3, manchas: 0.12 }),
  acero: det(std(P.acero, 0.34, 0.92), { canal: 'g', escala: 0.6, relieve: 0.0005, tono: 0.1, rugosidad: 0.32, manchas: 0.06 }), cromo: std('#E8EEF5', 0.1, 1),
  azul: det(laca(P.azul, 0.3), { canal: 'r', escala: 0.5, relieve: 0.0008, tono: 0.05, rugosidad: 0.16, manchas: 0.08 }), azulProfundo: det(laca(P.azulProfundo, 0.32), { canal: 'r', escala: 0.5, relieve: 0.0008, tono: 0.06, rugosidad: 0.16, manchas: 0.1 }), azulClaro: laca(P.azulClaro, 0.35),
  esmeralda: det(laca(P.esmeralda, 0.32), { canal: 'r', escala: 0.5, relieve: 0.0008, tono: 0.05, rugosidad: 0.16, manchas: 0.08 }), esmeraldaProfunda: laca(P.esmeraldaProfunda, 0.32), esmeraldaClara: laca(P.esmeraldaClara, 0.35),
  laton: det(std(P.laton, 0.3, 0.95), { canal: 'g', escala: 1.2, relieve: 0.0004, tono: 0.12, rugosidad: 0.3, manchas: 0.1 }),
  vidrio: vidrio('#DCEBFF', 0.22), vidrioAzul: vidrio('#5C9BFF', 0.42),
  ventana: new THREE.MeshPhysicalMaterial({ color: '#9FB8D6', roughness: 0.12, metalness: 0.2, clearcoat: 1, emissive: '#FFE2B0', emissiveIntensity: 0, envMapIntensity: 1.5 }),
  luzAzul: luz('#3B82FF', 2.2), luzBlanca: luz('#FFF6E6', 1.2), luzVerde: luz('#12D69B', 1.8), luzRoja: luz('#FF3B40', 2.2),
  papel: std('#FDFEFF', 0.85, 0, { side: THREE.DoubleSide }), carton: det(std('#C08F5E', 0.88), { canal: 'g', escala: 0.9, relieve: 0.0012, tono: 0.14, rugosidad: 0.1, manchas: 0.12 }), madera: det(std('#C79D6E', 0.55), { canal: 'b', escala: 0.9, relieve: 0.0016, tono: 0.2, rugosidad: 0.25, manchas: 0.14 }),
  hoja: det(std('#2A8F62', 0.62, 0, { side: THREE.DoubleSide }), { canal: 'r', escala: 0.45, relieve: 0.003, tono: 0.4, rugosidad: 0.3, manchas: 0.5 }), piel: std('#C98A63', 0.6), piel2: std('#E0AC84', 0.6), cabello: std('#2B211D', 0.7), cabelloCano: std('#C9CDD2', 0.7),
  tela: det(std('#F4F6F8', 0.9), { canal: 'a', escala: 0.9, relieve: 0.0022, tono: 0.12, rugosidad: 0.1, manchas: 0.06 }), telaAzul: det(std('#1D56D8', 0.88), { canal: 'a', escala: 0.9, relieve: 0.0022, tono: 0.12, rugosidad: 0.1, manchas: 0.06 }), telaGrafito: det(std('#39414C', 0.9), { canal: 'a', escala: 0.9, relieve: 0.0022, tono: 0.12, rugosidad: 0.1, manchas: 0.06 }), telaVerde: det(std('#15996F', 0.88), { canal: 'a', escala: 0.9, relieve: 0.0022, tono: 0.12, rugosidad: 0.1, manchas: 0.06 }),
  goma: std('#14171B', 0.7), alerta: laca(P.alerta, 0.35), ambar: laca(P.ambar, 0.35),
} satisfies Record<string, THREE.Material>
export type NombreMaterial = keyof typeof MAT

/** 0 = día, 1 = noche: enciende ventanas y faroles. Lo llama el ambiente. */
export function encender(noche: number) {
  MAT.ventana.emissiveIntensity = noche * 1.5
  MAT.luzBlanca.emissiveIntensity = 0.5 + noche * 3
}

/** Reemplaza los materiales importados por los de la biblioteca, según su nombre. */
export function aplicarMateriales(raiz: THREE.Object3D) {
  const lib = MAT as Record<string, THREE.Material>
  const cambia = (x: THREE.Material) => lib[x.name.split('.')[0]] ?? x
  raiz.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.material = Array.isArray(m.material) ? m.material.map(cambia) : cambia(m.material)
    const transp = !Array.isArray(m.material) && m.material.transparent
    m.castShadow = !transp
    m.receiveShadow = true
    if (transp) m.renderOrder = 5
  })
}

/** Oclusión ambiental horneada con Cycles: un solo atlas para toda la ciudad. */
export function aplicarOclusion(tex: THREE.Texture, canal: number) {
  tex.flipY = false; tex.channel = canal; tex.anisotropy = 4; tex.needsUpdate = true
  for (const [n, m] of Object.entries(MAT)) if (!/^(vidrio|luz)/.test(n)) { const s = m as THREE.MeshStandardMaterial; s.aoMap = tex; s.aoMapIntensity = 1.1; s.needsUpdate = true }
}
