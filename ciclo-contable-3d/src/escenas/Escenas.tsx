import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { reloj, useContabilidad, useTienda } from '../estado/tienda'
import { GUION } from '../contenido/guion'
import { Kit, situar } from '../kit/kit'
import { crearPista, acota, facil, mezcla } from '../kit/pista'
import { aMundo, angulo, PASO, R_CANAL } from '../kit/ciudad'
import { enfoque } from '../kit/enfoque'
import { P } from '../kit/paleta'
import { fuente } from '../kit/kit'
import { copia } from '../kit/modelos'
import { edificios } from '../mundo/Mundo'
import { valorFicha, type DefEscena } from './base'
import { E1, E2, E3 } from './e1_e3'
import { E4, E5, E6 } from './e4_e6'
import { E7, E8, E9 } from './e7_e9'

const DEFS: DefEscena[] = [E1, E2, E3, E4, E5, E6, E7, E8, E9]
export const kits: Kit[] = []

function Escena({ i, def }: { i: number; def: DefEscena }) {
  const kit = useMemo(() => { const k = new Kit(); aMundo(i, 0, 0, 0, k.grupo.position); k.grupo.rotation.y = i === 8 ? angulo(8) + PASO / 2 : angulo(i); kits[i] = k; return k }, [i])
  const c = useContabilidad(), camara = useThree((s) => s.camera)
  const pista = useMemo(() => crearPista(def.pista(c)), [def, c]), valor = useMemo(() => valorFicha(c), [c])
  useEffect(() => () => pista.matar(), [pista])
  useFrame(() => {
    const { escena, iniciado } = useTienda.getState()
    // La estación anterior sigue viva mientras la cámara se aleja.
    const activa = iniciado ? escena === i || (escena === i + 1 && reloj.t < 3.6) : i === 0
    kit.grupo.visible = activa; if (!activa) return
    const t = !iniciado ? 0 : escena === i ? reloj.t : GUION[i].duracion
    if (escena === i) enfoque.sinError = 1
    kit.presencia = !iniciado || escena === i ? 1 : 1 - acota(reloj.t / 0.7)
    kit.inicio(camara); def.dibujar({ k: kit, a: pista.en(t), t, c, n: (x) => Math.abs(x) / valor, valor }); kit.fin()
  }, -1)
  return <primitive object={kit.grupo} />
}

/** Cápsula de cristal que recorre el canal entre estaciones, con el documento de cada etapa. */
const CARGA: (string | null)[] = [null, 'factura', 'ico_facturacion', 'ico_contabilidad', 'ico_contabilidad', 'ico_contabilidad', 'ico_contabilidad', 'ico_contabilidad', null]
function Capsula() {
  const [g, cap, cargas] = useMemo(() => {
    const g = new THREE.Group(), cap = copia('capsula'), cargas = CARGA.map((n) => (n ? copia(n) : null)); g.add(cap); cargas.forEach((o, i) => { if (o) { o.scale.setScalar(i === 1 ? 0.3 : 0.7); o.position.y = i === 1 ? 0.95 : 0.55; g.add(o) } }); return [g, cap, cargas] as const
  }, [])
  const ease = useMemo(() => facil('power2.inOut'), [])
  useFrame(() => {
    const { escena, iniciado } = useTienda.getState(), t = iniciado ? reloj.t : 0
    const llega = escena === 0 ? 0 : ease(acota(t / 3.1)), d = Math.atan2(-5.6, R_CANAL)
    const a = (escena === 8 ? angulo(7) + PASO * 1.2 * llega : escena === 0 ? 0 : angulo(escena - 1) + PASO * llega) + d
    g.position.set(Math.sin(a) * R_CANAL, 0.28 + Math.sin(enfoque.tiempo * 1.7) * 0.05, Math.cos(a) * R_CANAL); g.rotation.y = a
    g.rotation.z = -Math.sin(llega * Math.PI) * 0.09
    g.visible = escena < 8 || t < 6
    // Al llegar, la carga sale hacia la estación.
    const dentro = 1 - acota((t - 2.7) / 0.5), fin = GUION[escena].duracion
    cargas.forEach((o, i) => { if (o) { const s = i === escena ? dentro : 0; o.visible = s > 0.01; o.scale.setScalar((i === 1 ? 0.3 : 0.7) * Math.max(s, 0.001)) } })
    void cap; void fin; void mezcla; void situar
  }, -1)
  return <primitive object={g} />
}

/** Rótulos permanentes: nombre de la tienda y de cada estación grabado en el piso. */
function Rotulos() {
  const g = useMemo(() => {
    const g = new THREE.Group()
    const hoja = (w: number, h: number, dib: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
      const cv = document.createElement('canvas'); cv.width = w * 128; cv.height = h * 128; dib(cv.getContext('2d')!, cv.width, cv.height)
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8
      return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
    }
    GUION.slice(0, 8).forEach((e, i) => {
      const est = new THREE.Group(); aMundo(i, 0, 0, 0, est.position); est.rotation.y = angulo(i)
      const m = hoja(7, 0.7, (c, W, H) => { c.fillStyle = '#6B7684'; c.font = fuente(750, H * 0.72); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.titulo, W / 2, H / 2) })
      m.rotation.x = -Math.PI / 2; m.position.set(0, 0.03, 4.35); est.add(m)
      if (i === 0) {
        const r = hoja(4.8, 0.86, (c, W, H) => { c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = H * 0.66; c.font = fuente(800, s); while (c.measureText('Comercial Don Beto').width > W * 0.94) { s *= 0.96; c.font = fuente(800, s) } c.fillText('Comercial Don Beto', W / 2, H * 0.53) })
        r.position.set(0, 5.2, -5 + 2.63); est.add(r)
      }
      g.add(est)
    })
    return g
  }, [])
  return <primitive object={g} />
}

/** Partes móviles de los edificios: cada giro acompaña su etapa. */
function Mecanismos() {
  const { invalidate } = useThree(); void invalidate
  useFrame(() => {
    const { escena, iniciado } = useTienda.getState(), t = enfoque.tiempo, te = reloj.t
    const e1 = edificios.ajustes?.getObjectByName('ajustes_engrane1'), e2 = edificios.ajustes?.getObjectByName('ajustes_engrane2')
    const giro = iniciado && escena === 5 ? te * 0.5 : t * 0.05
    if (e1) e1.rotation.z = giro; if (e2) { e2.userData.r0 ??= e2.rotation.z; e2.rotation.z = e2.userData.r0 - giro * (e2.userData.razon ?? 1.4) }
    const p = edificios.cierre?.getObjectByName('cierre_puerta')
    if (p) p.rotation.y = -1.9 * (iniciado && escena === 7 ? facil('power2.inOut')(acota((te - 4) / 2.2)) * (1 - facil('power2.inOut')(acota((te - 20.2) / 2))) : 0)
  }, -1)
  return null
}

export function Escenas() {
  return <>{DEFS.map((d, i) => <Escena key={i} i={i} def={d} />)}<Capsula /><Rotulos /><Mecanismos /></>
}
