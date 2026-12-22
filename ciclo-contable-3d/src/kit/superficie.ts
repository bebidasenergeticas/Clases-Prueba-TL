import * as THREE from 'three'

/** Textura de detalle generada por código (sin archivos). Canales: R estuco, G metal cepillado, B veta de madera, A trama de tela. */
function texturaDetalle(N = 512) {
  const d = new Uint8Array(N * N * 4), hash = (x: number, y: number, s: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n) }
  const tabla = new Map<string, Float32Array>()
  const ruido = (x: number, y: number, px: number, py: number, s: number) => { // ruido de valor periódico
    const k = `${px},${py},${s}`; let t = tabla.get(k); if (!t) { t = new Float32Array(px * py); for (let j = 0; j < py; j++) for (let i = 0; i < px; i++) t[j * px + i] = hash(i, j, s); tabla.set(k, t) }
    const fx = x * px, fy = y * py, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (m: number, n: number) => t[(n % py) * px + (m % px)]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, o = (y * N + x) * 4
    const estuco = 0.34 * ruido(u, v, 12, 12, 1) + 0.28 * ruido(u, v, 40, 40, 2) + 0.38 * ruido(u, v, 150, 150, 3)
    const cepillo = 0.55 * ruido(u, v, 5, 256, 4) + 0.45 * ruido(u, v, 14, 512, 5)
    const onda = ruido(u, v, 3, 8, 6), veta = 0.6 * (0.5 + 0.5 * Math.sin((v * 22 + onda * 1.6) * Math.PI * 2)) + 0.4 * ruido(u, v, 7, 200, 7)
    const trama = 0.5 + 0.25 * (Math.sin(u * Math.PI * 2 * 64) * (Math.floor(v * 64) % 2 ? 1 : -1) + Math.sin(v * Math.PI * 2 * 64)) + 0.2 * (ruido(u, v, 90, 90, 8) - 0.5)
    d[o] = estuco * 255; d[o + 1] = cepillo * 255; d[o + 2] = veta * 255; d[o + 3] = Math.max(0, Math.min(1, trama)) * 255
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
  return t
}
let tex: THREE.DataTexture | null = null
/** 1 = superficie con microrrelieve; 0 = lisa (versión ligera: se ahorran seis lecturas de textura por pixel). */
export const nivelDetalle = { value: 1 }
export interface Detalle { canal: 'r' | 'g' | 'b' | 'a'; escala: number; relieve: number; tono?: number; rugosidad?: number; manchas?: number }

/** Añade microrrelieve y variación de tono y rugosidad en espacio del objeto (triplanar: no necesita UV). */
export function conDetalle<M extends THREE.MeshStandardMaterial>(m: M, d: Detalle): M {
  const { canal, escala, relieve, tono = 0.08, rugosidad = 0.2, manchas = 0.06 } = d
  const f = (x: number) => x.toFixed(5)
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tDet = { value: (tex ??= texturaDetalle()) }; sh.uniforms.uDet = nivelDetalle
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vObj; varying vec3 vObjN; uniform sampler2D tDet; uniform float uDet;
float detalle(float e){ vec3 b = pow(abs(normalize(vObjN)), vec3(5.0)); b /= (b.x + b.y + b.z); return texture2D(tDet, vObj.zy * e).${canal} * b.x + texture2D(tDet, vObj.xz * e).${canal} * b.y + texture2D(tDet, vObj.xy * e).${canal} * b.z; }
float mancha(){ vec3 b = pow(abs(normalize(vObjN)), vec3(5.0)); b /= (b.x + b.y + b.z); float e = 0.11; return texture2D(tDet, vObj.zy * e).r * b.x + texture2D(tDet, vObj.xz * e).r * b.y + texture2D(tDet, vObj.xy * e).r * b.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float hDet = 0.5, hMan = 0.5; if (uDet > 0.5) { hDet = detalle(${f(escala)}); hMan = mancha(); }
diffuseColor.rgb *= 1.0 + (hDet - 0.5) * ${f(tono * 2)} + (hMan - 0.5) * ${f(manchas * 2)};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (hDet - 0.5) * ${f(rugosidad)} + (hMan - 0.5) * ${f(rugosidad * 0.8)}, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uDet > 0.5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
  vec3 g = sign(dt) * (dFdx(hDet) * r1 + dFdy(hDet) * r2) * ${f(relieve)} * (1.0 - smoothstep(0.006, 0.03, length(fwidth(vObj)))); normal = normalize(abs(dt) * normal - g); }`)
  }
  m.customProgramCacheKey = () => `det-${canal}-${escala}-${relieve}-${tono}-${rugosidad}-${manchas}`
  return m
}

/** Vidrio: casi invisible de frente, espejo en los bordes, como el cristal real. */
export function conFresnel(m: THREE.MeshPhysicalMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
diffuseColor.a = clamp(mix(diffuseColor.a, 0.88, fr) + dot(reflectedLight.directSpecular, vec3(0.4)), 0.0, 1.0);
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'vidrio-fresnel'
  return m
}
