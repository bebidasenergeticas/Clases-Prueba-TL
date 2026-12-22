import * as THREE from 'three'
/**
 * Geometría de la ciudad. Es un disco: el ciclo contable es literalmente un anillo.
 * Ocho estaciones en un círculo de radio R, cada 45°, en el orden del ciclo; la novena (ERP) es el núcleo central.
 * Marco local de cada estación: +z apunta hacia AFUERA (hacia la cámara), +x a la derecha de la cámara, y arriba.
 * Avanzar en el ciclo = moverse hacia la derecha.
 */
export const R = 24                 // radio del centro de cada estación
export const R_DISCO = 36           // borde del disco
export const PASO = Math.PI / 4
export const Z_EDIFICIO = -5        // z local del centro del edificio
export const Z_CANAL = 5.5          // z local del canal luminoso (radio 29.5)
export const R_CANAL = R + Z_CANAL
export const ANCHO_PLAZA = 14       // x local de -7 a 7; plaza libre z de -1.5 a 5
export const angulo = (i: number) => i * PASO
/** Punto local de la estación i -> mundo. La estación 8 es el núcleo (centro, orientada a θ = 360° + 22.5°). */
export function aMundo(i: number, x: number, y: number, z: number, v = new THREE.Vector3()) {
  const a = i === 8 ? angulo(8) + PASO / 2 : angulo(i), r = i === 8 ? 0 : R
  return v.set(Math.sin(a) * (r + z) + Math.cos(a) * x, y, Math.cos(a) * (r + z) - Math.sin(a) * x)
}
