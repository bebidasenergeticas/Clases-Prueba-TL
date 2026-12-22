// Arnés visual del mundo: /src/mundo/prueba.html?dia=3&cal=alta&vista=iso|aerea|bajo&fps=0
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { createRoot } from 'react-dom/client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { cargarModelos, copia } from '../kit/modelos'
import { enfoque } from '../kit/enfoque'
import { aMundo } from '../kit/ciudad'
import { useTienda } from '../estado/tienda'
import type { Calidad } from '../estado/tienda'
import { Mundo, alturaNucleo } from './Mundo'

const q = new URLSearchParams(location.search), dia = +(q.get('dia') ?? 0), vista = q.get('vista') ?? 'iso'
const w = window as unknown as { __captura: boolean; __cuadros: number; __info: unknown; __dia: (d: number) => void }
w.__captura = q.get('auto') !== '1'; w.__cuadros = 0
useTienda.getState().fijar({ calidad: q.get('auto') === '1' ? 'auto' : ((q.get('cal') ?? 'alta') as Calidad) })

const L: Record<string, [number, number, number]> = { iso: [6, 9, 24], cerca: [3, 5, 15], bajo: [-9, 4, 20] }
function poner(cam: THREE.Camera, d: number) {
  const i = Math.min(8, Math.floor(d)), f = d - i
  enfoque.dia = d
  if (vista === 'aerea') { enfoque.punto.set(0, 1, 0); const a = d * Math.PI / 4 + 0.2; cam.position.set(Math.sin(a) * 74, 52, Math.cos(a) * 74) }
  else if (i === 8 || f > 0.4) { enfoque.punto.set(0, 4.6, 0); aMundo(8, 5, 13, 38, cam.position); if (i < 8) cam.position.multiplyScalar(0.55).setY(16) }
  else { aMundo(i, 0, 2.5, 0, enfoque.punto); aMundo(i, ...(L[vista] ?? L.iso), cam.position) }
  if (q.get('error')) enfoque.sinError = 0
  cam.lookAt(enfoque.punto); cam.updateMatrixWorld()
}
function Guia() {
  const cam = useThree((s) => s.camera), nuc = useMemo(() => copia('nucleo'), [])
  const gl = useThree((s) => s.gl)
  w.__dia = (d) => { poner(cam, d); w.__cuadros = 0 }
  useMemo(() => { poner(cam, dia); gl.info.autoReset = false }, [cam, gl])
  useFrame(({ gl }) => {
    w.__info = { calls: gl.info.render.calls, tri: gl.info.render.triangles, prog: gl.info.programs?.length, cal: useTienda.getState().calidadReal, t: performance.now() }
    gl.info.reset(); enfoque.tiempo = +(q.get('t') ?? 12.4) + (q.get('vivo') ? performance.now() / 1000 : 0); w.__cuadros++
    const y = alturaNucleo(enfoque.dia); nuc.visible = y > -9.7; nuc.position.y = y
  }, -20)
  return <primitive object={nuc} />
}
await cargarModelos()
createRoot(document.getElementById('r')!).render(
  <Canvas shadows dpr={1} camera={{ fov: vista === 'aerea' ? 34 : 26, near: 0.5, far: 400 }} gl={{ antialias: q.get('cal') === 'ligera', powerPreference: 'high-performance' }}><Guia /><Mundo /></Canvas>)
