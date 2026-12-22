import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { useTienda } from '../estado/tienda'
import { U, fueraDelReflejo } from './ambiente'

/**
 * Reflejo plano del piso (y = 0), solo en «alta»: la ciudad se dibuja desde una cámara espejo a media resolución y el piso la
 * lee borrosa según el pulido de cada loseta. Usa las sombras del cuadro anterior para no recalcularlas.
 */
export function Reflejo() {
  const activo = useTienda((s) => s.calidadReal === 'alta')
  useEffect(() => () => { U.uRefF.value = 0 }, [])
  if (!activo) return null
  return <Espejo />
}
function Espejo() {
  const size = useThree((s) => s.size)
  const o = useMemo(() => ({
    cam: new THREE.PerspectiveCamera(), rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    m: new THREE.Matrix4(), rot: new THREE.Matrix4(), v: new THREE.Vector3(), q: new THREE.Vector4(), plano: new THREE.Plane(), clip: new THREE.Vector4(), N: new THREE.Vector3(0, 1, 0), O: new THREE.Vector3(0, -0.02, 0), color: new THREE.Color(), oc: [] as THREE.Object3D[], par: 0,
  }), [])
  useEffect(() => { o.rt.setSize(Math.max(4, Math.round(size.width * 0.6)), Math.max(4, Math.round(size.height * 0.6))) }, [o, size])
  useEffect(() => { U.uRef.value = o.rt.texture; U.uRefF.value = 1; return () => { U.uRefF.value = 0; U.uRef.value = null; o.rt.dispose() } }, [o])
  useFrame(({ gl, scene, camera }) => {
    // En vivo se renueva un cuadro sí y uno no: la matriz viaja con la imagen, así que el desfase no se nota. Al grabar, siempre.
    if (o.par++ % 2 && !(globalThis as { __captura?: boolean }).__captura) return
    camera.updateMatrixWorld()
    const { cam, rt, rot, v, q, plano, clip, N, O, oc } = o, y0 = O.y
    if (camera.position.y < 0.2) { U.uRefF.value = 0; return } U.uRefF.value = 1
    cam.position.set(camera.position.x, 2 * y0 - camera.position.y, camera.position.z)
    rot.extractRotation(camera.matrixWorld)
    v.set(0, 0, -1).applyMatrix4(rot); v.y *= -1; v.add(cam.position)
    cam.up.set(0, 1, 0).applyMatrix4(rot); cam.up.y *= -1
    cam.lookAt(v); cam.updateMatrixWorld()
    const P = cam.projectionMatrix.copy(camera.projectionMatrix); P.elements[8] *= -1; P.elements[12] *= -1
    U.uRefM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(cam.matrixWorldInverse)
    // plano cercano oblicuo: nada por debajo del piso entra al reflejo
    plano.setFromNormalAndCoplanarPoint(N, O).applyMatrix4(cam.matrixWorldInverse)
    clip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant)
    q.set((Math.sign(clip.x) + P.elements[8]) / P.elements[0], (Math.sign(clip.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14])
    clip.multiplyScalar(2 / clip.dot(q))
    P.elements[2] = clip.x; P.elements[6] = clip.y; P.elements[10] = clip.z + 1; P.elements[14] = clip.w

    oc.length = 0
    for (const x of fueraDelReflejo) if (x.visible) { x.visible = false; oc.push(x) }
    const auto = gl.shadowMap.autoUpdate, limpia = gl.autoClear, alfa = gl.getClearAlpha(), destino = gl.getRenderTarget()
    gl.getClearColor(o.color); gl.setClearColor(0x000000, 0); gl.shadowMap.autoUpdate = false; gl.autoClear = true
    gl.setRenderTarget(rt); gl.render(scene, cam)
    gl.setRenderTarget(destino); gl.setClearColor(o.color, alfa); gl.shadowMap.autoUpdate = auto; gl.autoClear = limpia
    for (const x of oc) x.visible = true
  }, 0.5)
  return null
}
