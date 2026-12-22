import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as Orbita } from 'three-stdlib'
import { reloj, useTienda } from '../estado/tienda'
import { GUION } from '../contenido/guion'
import { enfoque } from '../kit/enfoque'
import { acota, facil, mezcla } from '../kit/pista'
import { pistaCamara, pose, type Cil } from '../kit/camara'
import { TOMAS } from './tomas'
import { sonar } from '../kit/sonido'
import { CAPA_PLACAS } from '../kit/kit'
import { nivelDetalle } from '../kit/superficie'

const suave = facil('power2.inOut')
export const captura = () => !!(window as { __captura?: boolean }).__captura

/** Avanza el reloj. Es lo único que mueve el tiempo de la experiencia. */
export function Reloj() {
  const pub = useRef(0)
  useFrame((_, dt0) => {
    if (captura()) return
    const s = useTienda.getState(), dt = Math.min(dt0, 0.1)
    if (!s.movimientoReducido || s.reproduciendo) enfoque.tiempo += dt
    if (s.reproduciendo && s.iniciado) {
      const g = GUION[s.escena], antes = reloj.t; let t = antes + dt * s.velocidad
      if (s.sonido) sonar(s.escena, antes, t, s.velocidad)
      if (s.modo === 'profesor') {
        const p = g.pasos.find((x) => x.t > antes + 0.004 && x.t <= t + 0.01)
        if (p) { reloj.t = p.t - 0.01; s.pausar(); useTienda.setState({ tVisible: reloj.t }); return }
      }
      if (t >= g.duracion) {
        t = g.duracion; reloj.t = t
        if (s.modo === 'profesor' || s.escena === GUION.length - 1) { s.pausar(); useTienda.setState({ tVisible: t }) }
        else s.irEscena(s.escena + 1)
        return
      }
      reloj.t = t
    }
    pub.current += dt
    if (pub.current > 0.1) { pub.current = 0; if (Math.abs(s.tVisible - reloj.t) > 0.005) useTienda.setState({ tVisible: reloj.t }) }
  }, -3)
  return null
}

const PORTADA = { a: -0.42, r: 63, y: 34, ma: 0, mr: 0, my: 1.5, fov: 30 }

export function Camara() {
  const { camera, size } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const orb = useRef<Orbita>(null)
  const pistas = useMemo(() => {
    let previa: Cil = { ...PORTADA }
    return TOMAS.map((t, i) => { const p = pistaCamara(i, t, previa); previa = p.final; return p })
  }, [])
  const real = useRef<Cil>({ ...PORTADA }), salto = useRef<{ de: Cil; t: number } | null>(null)
  const memo = useRef({ escena: 0, t: 0, libre: false, iniciado: false })
  const desvio = useRef(0), hoja = useRef(0)

  useEffect(() => { // Un arrastre o la rueda ceden la cámara a la persona.
    const o = orb.current; if (!o) return
    const f = () => { if (!useTienda.getState().camaraLibre) useTienda.getState().fijar({ camaraLibre: true }) }
    o.addEventListener('start', f); return () => o.removeEventListener('start', f)
  }, [])

  useFrame((_, dt) => {
    const s = useTienda.getState(), m = memo.current, t = reloj.t, cap = captura(), o = orb.current
    const c = s.iniciado ? pistas[s.escena].en(t) : { ...PORTADA, a: PORTADA.a + (s.movimientoReducido ? 0 : enfoque.tiempo * 0.035) }
    // Avance del día: transición continua entre estaciones.
    const obj = s.iniciado ? (s.escena === 0 ? 0 : s.escena === 8 ? 7 + suave(acota(t / 6)) : s.escena - 1 + suave(acota(t / 3.4))) : 0
    enfoque.dia = cap || Math.abs(enfoque.dia - obj) < 0.02 ? obj : enfoque.dia + (obj - enfoque.dia) * Math.min(1, dt * 3)

    const natural = s.escena === m.escena + 1 && t < 0.4 && m.t > GUION[m.escena].duracion - 0.6
    const corte = s.iniciado !== m.iniciado || (s.escena !== m.escena && !natural) || (s.escena === m.escena && Math.abs(t - m.t) > 1.2)
    const regreso = m.libre && !s.camaraLibre
    if (!cap && (corte || regreso) && !(m.libre && s.camaraLibre && s.escena === m.escena)) salto.current = { de: { ...real.current }, t: 0 }
    const libreFija = s.camaraLibre && !salto.current && s.iniciado
    m.escena = s.escena; m.t = t; m.libre = s.camaraLibre; m.iniciado = s.iniciado

    if (!libreFija || !o) {
      let f = c
      if (salto.current) {
        const j = salto.current; j.t += dt / (s.movimientoReducido ? 0.01 : 1.7); const w = suave(acota(j.t)); f = {} as Cil
        for (const k of Object.keys(c) as (keyof Cil)[]) f[k] = mezcla(j.de[k], c[k], w)
        if (j.t >= 1) salto.current = null
      }
      const viva = s.movimientoReducido || !s.iniciado ? 0 : 1, k = enfoque.tiempo
      const a = f.a + viva * Math.sin(k * 0.31) * 0.012, y = f.y + viva * Math.sin(k * 0.23 + 1) * 0.16
      const px = Math.sin(a) * f.r, pz = Math.cos(a) * f.r, mx = Math.sin(f.ma) * f.mr, mz = Math.cos(f.ma) * f.mr
      const asp = size.width / size.height, lejos = Math.min(2.4, Math.max(1, 1.55 / asp)) * (s.iniciado ? 1.16 : 1)
      cam.position.set(mx + (px - mx) * lejos, f.my + (y - f.my) * lejos, mz + (pz - mz) * lejos)
      if (cam.fov !== f.fov) { cam.fov = f.fov }
      cam.lookAt(mx, f.my, mz)
      enfoque.punto.set(mx, f.my, mz)
      if (o) o.target.copy(enfoque.punto)
      Object.assign(real.current, f)
    } else {
      enfoque.punto.copy(o.target)
      const p = cam.position, r = real.current // guarda la pose libre en cilíndricas para el regreso suave
      const giro = (x: number, ref: number) => x + Math.round((ref - x) / (Math.PI * 2)) * Math.PI * 2
      r.a = giro(Math.atan2(p.x, p.z), c.a); r.r = Math.hypot(p.x, p.z); r.y = p.y
      r.ma = giro(Math.atan2(o.target.x, o.target.z), c.ma); r.mr = Math.hypot(o.target.x, o.target.z); r.my = o.target.y
    }
    // Deja aire para la barra inferior y para el panel lateral.
    const conPanel = s.panel && size.width > 900 && s.iniciado ? 1 : 0
    desvio.current += (conPanel - desvio.current) * (cap ? 1 : Math.min(1, dt * 4))
    const portada = !s.iniciado && size.width > 900 ? -0.17 : 0
    const conHoja = s.panel && size.width <= 760 && s.iniciado ? 1 : 0; hoja.current += (conHoja - hoja.current) * (cap ? 1 : Math.min(1, dt * 4))
    const dx = Math.round(desvio.current * 213 + portada * size.width), dy = Math.round(size.height * (s.iniciado ? 0.07 + hoja.current * 0.2 : size.width > 900 ? 0 : -0.16))
    cam.setViewOffset(size.width, size.height, dx, dy, size.width, size.height)
  }, -2)

  return <OrbitControls ref={orb as never} enableDamping dampingFactor={0.08} minDistance={6} maxDistance={95} maxPolarAngle={1.5} makeDefault />
}

/** Segunda pasada: placas de datos nítidas sobre la imagen con óptica de cine. En la versión ligera van en la pasada única. */
export function Placas() {
  const ligera = useTienda((s) => s.calidadReal === 'ligera'), camera = useThree((s) => s.camera)
  useEffect(() => { nivelDetalle.value = ligera ? 0 : 1; if (ligera) camera.layers.enable(CAPA_PLACAS); else camera.layers.disable(CAPA_PLACAS) }, [ligera, camera])
  return ligera ? null : <PasadaPlacas />
}
function PasadaPlacas() {
  useFrame(({ gl, scene, camera }) => {
    const fondo = scene.background, niebla = scene.fog, capas = camera.layers.mask, limpia = gl.autoClear, sombras = gl.shadowMap.autoUpdate, tono = gl.toneMapping
    scene.background = null; scene.fog = null; camera.layers.set(CAPA_PLACAS); gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NoToneMapping
    gl.setRenderTarget(null); gl.render(scene, camera)
    scene.background = fondo; scene.fog = niebla; camera.layers.mask = capas; gl.autoClear = limpia; gl.shadowMap.autoUpdate = sombras; gl.toneMapping = tono
  }, 2)
  return null
}
