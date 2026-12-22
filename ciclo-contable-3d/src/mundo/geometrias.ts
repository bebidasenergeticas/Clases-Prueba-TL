import * as THREE from 'three'

/** Nivel de calles y andadores: las plazas (y = 0) son losas que sobresalen y su canto biselado atrapa la luz. */
export const Y_CALLE = -0.06

/** Losa con canto biselado a partir de un contorno en planta (x, z), con la cara superior en `y`. */
export function losa(puntos: [number, number][], y: number, r: number, mete = 0) {
  const s = new THREE.Shape(), n = puntos.length, v = puntos.map((p) => new THREE.Vector2(...p))
  v.forEach((p, i) => {   // esquinas redondeadas, sin rebasar la mitad de cada lado
    const a = v[(i + n - 1) % n].clone().sub(p), b = v[(i + 1) % n].clone().sub(p), k = Math.min(r, a.length() * 0.45, b.length() * 0.45)
    a.setLength(k).add(p); b.setLength(k).add(p)
    if (i) s.lineTo(a.x, a.y); else s.moveTo(a.x, a.y)
    s.quadraticCurveTo(p.x, p.y, b.x, b.y)
  })
  s.closePath()
  const b = 0.03, g = new THREE.ExtrudeGeometry(s, { depth: y - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b - mete, bevelSegments: 2, curveSegments: 5 })
  g.rotateX(Math.PI / 2); g.scale(1, -1, 1)          // y del contorno → +z, extrusión hacia arriba
  const i = g.index; if (!i) { const p = g.attributes.position, q = g.attributes.normal; for (let k = 0; k < p.count; k += 3) for (const a of [p, q]) { const x = a.getX(k + 1), yy = a.getY(k + 1), z = a.getZ(k + 1); a.setXYZ(k + 1, a.getX(k + 2), a.getY(k + 2), a.getZ(k + 2)); a.setXYZ(k + 2, x, yy, z) } }
  return g
}
