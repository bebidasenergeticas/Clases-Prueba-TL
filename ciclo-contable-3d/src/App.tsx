import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { Mundo } from './mundo/Mundo'
import { edificios } from './mundo/Mundo'
import { Interfaz } from './ui/Interfaz'
import { Escenas, kits } from './escenas/Escenas'
import { Camara, Placas, Reloj } from './escenas/Direccion'
import { cargarModelos } from './kit/modelos'
import { fijarAnisotropia } from './kit/kit'
import { reloj, useTienda } from './estado/tienda'
import { GUION } from './contenido/guion'
import { enfoque } from './kit/enfoque'

/** Clic (sin arrastre) sobre placas, cuentas T, ajustes y edificios. */
function Toques() {
  const { gl, camera, scene } = useThree(), ini = useRef({ x: 0, y: 0 })
  useEffect(() => {
    fijarAnisotropia(gl.capabilities.getMaxAnisotropy())
    const el = gl.domElement, rayo = new THREE.Raycaster(), p = new THREE.Vector2()
    rayo.layers.enableAll()
    const busca = (e: PointerEvent): (() => void) | null => {
      const r = el.getBoundingClientRect(); p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rayo.setFromCamera(p, camera)
      const s = useTienda.getState(); if (!s.iniciado) return null
      const k = kits[s.escena]
      if (k) for (const h of rayo.intersectObjects(k.grupo.children.filter((o) => o.visible && !(o as THREE.InstancedMesh).isInstancedMesh && o.type !== 'Points'), true)) for (let o: THREE.Object3D | null = h.object; o; o = o.parent) if (o.userData.clic) return o.userData.clic as () => void
      if (s.modo === 'explorar') { const ids = ['tienda', 'analisis', 'diario', 'mayor', 'balanza', 'ajustes', 'estados', 'cierre']; for (const [i, id] of ids.entries()) if (i !== s.escena && edificios[id] && rayo.intersectObject(edificios[id], true).length) return () => { useTienda.getState().irEscena(i); useTienda.getState().reproducir() } }
      return null
    }
    const baja = (e: PointerEvent) => { ini.current = { x: e.clientX, y: e.clientY } }
    const sube = (e: PointerEvent) => { if (Math.hypot(e.clientX - ini.current.x, e.clientY - ini.current.y) < 6) busca(e)?.() }
    let ult = 0; const mueve = (e: PointerEvent) => { if (e.buttons || e.timeStamp - ult < 90 || e.pointerType !== 'mouse') return; ult = e.timeStamp; el.style.cursor = busca(e) ? 'pointer' : 'grab' }
    el.addEventListener('pointerdown', baja); el.addEventListener('pointerup', sube); el.addEventListener('pointermove', mueve)
    return () => { el.removeEventListener('pointerdown', baja); el.removeEventListener('pointerup', sube); el.removeEventListener('pointermove', mueve) }
  }, [gl, camera, scene])
  return null
}

/** Puerta para pruebas y grabación: fija escena, tiempo y dibuja un cuadro exacto. */
function Puente() {
  const { advance, gl, scene, camera, setFrameloop } = useThree()
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>
    w.__ciclo = {
      tienda: useTienda, reloj, enfoque, gl, scene, camera, duraciones: GUION.map((g) => g.duracion),
      cuadro: (escena: number, t: number, aire: number) => {
        w.__captura = true; setFrameloop('never')
        if (useTienda.getState().escena !== escena || !useTienda.getState().iniciado) useTienda.setState({ escena, iniciado: true, reproduciendo: false, camaraLibre: false })
        reloj.t = t; enfoque.tiempo = aire; useTienda.setState({ tVisible: t }); advance(aire * 1000); return true
      },
    }
  }, [advance, gl, scene, camera, setFrameloop])
  return null
}

export function App() {
  const [listo, setListo] = useState(false), [falla, setFalla] = useState('')
  useEffect(() => {
    (async () => {
      try {
        const cv = document.createElement('canvas'); if (!cv.getContext('webgl2')) { setFalla('Tu navegador no tiene activo WebGL 2, necesario para la ciudad 3D. Puedes consultar los libros y estados financieros desde los botones de arriba.'); return }
        await Promise.all([cargarModelos(), document.fonts.load('700 40px "Mona Sans"'), document.fonts.load('500 40px "Mona Sans"')])
        setListo(true)
      } catch (e) { console.error(e); setFalla('No se pudieron cargar los modelos 3D. Vuelve a abrir la página.') }
    })()
  }, [])
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {listo && (
        <Canvas shadows gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }} camera={{ fov: 30, near: 1, far: 320, position: [-25, 34, 58] }} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="Ciudad contable en 3D">
          <Reloj /><Camara /><Mundo /><Escenas /><Placas /><Toques /><Puente />
        </Canvas>
      )}
      {falla && <p role="alert" style={{ position: 'absolute', left: 24, right: 24, top: '40%', maxWidth: 520, font: '500 18px/1.5 "Mona Sans", sans-serif', color: '#22272E' }}>{falla}</p>}
      <Interfaz />
    </div>
  )
}
