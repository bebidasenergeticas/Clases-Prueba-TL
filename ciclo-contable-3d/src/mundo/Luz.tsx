import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { enfoque } from '../kit/enfoque'
import { encender } from '../kit/materiales'
import { useTienda } from '../estado/tienda'
import { U, amb, aperturaIris, calcularAmbiente, refSol, suave } from './ambiente'
import { radioPenumbra } from './optica'
import { Entorno } from './entorno'

const ROJO = new THREE.Color('#FF4438')

/** Sol, relleno, contraluz y foco de escenario. Las sombras siguen a `enfoque.punto`. */
export function Luz() {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  const calidad = useTienda((s) => s.calidadReal)
  const l = useMemo(() => {
    const sol = new THREE.DirectionalLight('#fff', 3)
    sol.castShadow = true
    sol.shadow.camera.near = 1; sol.shadow.camera.far = 130     // RANGO_SOMBRA
    sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03
    refSol.luz = sol
    const relleno = new THREE.HemisphereLight('#fff', '#889', 0.4)
    const contra = new THREE.DirectionalLight('#fff', 0.8)
    const foco = new THREE.SpotLight('#FFF3DC', 0, 34, 0.62, 0.85, 1.1)   // ilumina la plaza en turno al caer la noche
    return { sol, relleno, contra, foco, ejeX: new THREE.Vector3(), ejeY: new THREE.Vector3(), c: new THREE.Vector3(), ext: 0, noche: '', dia: NaN, error: NaN }
  }, [])
  const entorno = useMemo(() => new Entorno(gl), [gl])
  const niebla = useMemo(() => new THREE.Fog('#fff', 60, 190), [])

  useEffect(() => {
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.needsUpdate = true
    scene.fog = niebla; scene.background = null
    return () => { scene.fog = null; scene.environment = null; entorno.liberar() }
  }, [gl, scene, niebla, entorno])

  useEffect(() => {
    const t = calidad === 'alta' ? 4096 : calidad === 'media' ? 2048 : 1024
    l.sol.shadow.mapSize.set(t, t)
    l.ext = 0
    l.sol.shadow.map?.dispose(); l.sol.shadow.map = null
  }, [calidad, l])

  // Después de la cámara guiada (−2) y antes de todo lo demás: luz, sombra y encuadre son siempre del mismo cuadro.
  useFrame(({ camera }) => {
    calcularAmbiente(enfoque.dia)
    const alarma = 1 - enfoque.sinError
    U.uTiempo.value = enfoque.tiempo; U.uDia.value = enfoque.dia; U.uNoche.value = amb.noche
    U.uError.value = alarma; U.uHaloF.value = amb.haloF; U.uIris.value = aperturaIris(enfoque.dia)
    encender(amb.noche); U.uPx.value = gl.domElement.height
    U.uAditivo.value = calidad === 'ligera' ? 0.42 : 1        // sin compositor la suma ocurre en sRGB y se ve más intensa

    const { sol, relleno, contra, foco, ejeX, ejeY, c } = l
    sol.color.copy(amb.sol); sol.intensity = amb.solI
    // La cámara de sombra mide ±16 en los planos cercanos y se abre solo en las tomas aéreas.
    const dist = camera.position.distanceTo(enfoque.punto)
    const ext = Math.round(Math.min(44, Math.max(16, dist * 0.56)) * 2) / 2
    const sc = sol.shadow.camera
    if (ext !== l.ext) { l.ext = ext; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); sol.shadow.radius = calidad === 'alta' ? radioPenumbra(ext) : calidad === 'media' ? 3 + 2.6 * 16 / ext : 1.5 * 16 / ext }
    // centro ajustado al téxel para que el borde de la sombra no tiemble al seguir la acción
    c.copy(enfoque.punto).setY(1.5)
    ejeX.set(0, 1, 0).cross(amb.dirSol).normalize(); ejeY.copy(amb.dirSol).cross(ejeX)
    const tex = (2 * ext) / sol.shadow.mapSize.x
    const px = c.dot(ejeX), py = c.dot(ejeY)
    c.addScaledVector(ejeX, Math.round(px / tex) * tex - px).addScaledVector(ejeY, Math.round(py / tex) * tex - py)
    sol.target.position.copy(c); sol.position.copy(c).addScaledVector(amb.dirSol, 65)
    sol.target.updateMatrixWorld()

    const tinte = alarma * (0.42 + 0.43 * amb.noche)          // de noche el relleno es azul: hay que cubrirlo más para que no vire a morado
    sol.color.lerp(ROJO, alarma * amb.noche * 0.35)
    relleno.color.copy(amb.cieloR).lerp(ROJO, tinte); relleno.groundColor.copy(amb.sueloR).lerp(ROJO, tinte * 0.5)
    relleno.intensity = amb.rellenoI * (1 + alarma * 0.9)
    contra.color.copy(amb.contra).lerp(ROJO, tinte); contra.intensity = amb.contraI
    contra.position.copy(amb.dirContra).multiplyScalar(60)

    const p = enfoque.punto, r = Math.hypot(p.x, p.z), enc = suave(5, 7, enfoque.dia)
    const a = amb.azimutCamara, sx = Math.cos(a), sz = -Math.sin(a)
    foco.intensity = enc * 34 * (r > 10 ? 1 : 0.75)
    foco.position.set(p.x + Math.sin(a) * 7 - sx * 5, 15, p.z + Math.cos(a) * 7 - sz * 5)
    foco.target.position.set(p.x, 0.5, p.z); foco.target.updateMatrixWorld()

    niebla.color.copy(amb.horizonte).lerp(amb.medio, 0.55)   // la lejanía se enfría: así el azul del Debe no vira a morado con la luz dorada
    const lejos = Math.max(0, dist - 28) * 1.15
    niebla.near = amb.nieblaA + lejos; niebla.far = amb.nieblaB + lejos * 1.6
    const env = entorno.textura(amb.noche)
    if (scene.environment !== env) scene.environment = env
    scene.environmentIntensity = amb.envI * (1 - 0.45 * alarma * amb.noche)
    scene.environmentRotation.y = a                           // el estudio gira con la cámara: reflejos siempre bien puestos
    gl.toneMappingExposure = amb.exp

    const luz = enfoque.dia > 6.6 ? 'noche' : 'dia'
    if (luz !== l.noche) { l.noche = luz; document.documentElement.dataset.luz = luz }
  }, -1)

  return (
    <>
      <primitive object={l.sol} /><primitive object={l.sol.target} />
      <primitive object={l.relleno} /><primitive object={l.contra} />
      <primitive object={l.foco} /><primitive object={l.foco.target} />
    </>
  )
}
