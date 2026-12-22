// modelos/ciudad.glb (Blender) → src/kit/ciudad.bin: compacto + gzip, listo para incrustarse en el HTML.
import { NodeIO } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, simplify, weld } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import { gzipSync } from 'node:zlib'
import { statSync, writeFileSync } from 'node:fs'
const raiz = new URL('..', import.meta.url).pathname, ent = process.argv[2] ?? raiz + 'modelos/ciudad.glb', error = Number(process.argv[3] ?? 0.0006)
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), doc = await io.read(ent)
// Las posiciones se conservan en flotante (redondeadas a 1/2048) para no introducir escalas en los nodos que se animan.
for (const a of doc.getRoot().listAccessors()) if (a.getType() === 'VEC3' && a.getComponentType() === 5126) { const v = a.getArray(); for (let i = 0; i < v.length; i++) v[i] = Math.round(v[i] * 2048) / 2048 }
await MeshoptSimplifier.ready
const cuenta = () => { let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; return Math.round(t) }, antes = cuenta()
// `error` es relativo al tamaño de cada malla: quita triángulos que no cambian la silueta.
await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.35, error }), quantize({ pattern: /^(NORMAL|TEXCOORD)/, quantizeNormal: 8, quantizeTexcoord: 14 }), prune({ keepAttributes: true, keepLeaves: true }))
const bin = await io.writeBinary(doc), z = gzipSync(bin, { level: 9 }); writeFileSync(raiz + 'src/kit/ciudad.bin', z)
console.log(`GLB ${(statSync(ent).size / 1e6).toFixed(2)} MB → reducido ${(bin.length / 1e6).toFixed(2)} MB → gzip ${(z.length / 1e6).toFixed(2)} MB; ${antes} → ${cuenta()} triángulos; ${doc.getRoot().listAnimations().length} animaciones`)
