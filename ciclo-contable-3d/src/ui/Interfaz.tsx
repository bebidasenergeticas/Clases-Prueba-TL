import { useCallback, useEffect, useRef, useState } from 'react'
import { useTienda, type Calidad, type Modo } from '../estado/tienda'
import type { AjusteId, AjustesActivos, ErrorId, Importes } from '../motor'
import { ERRORES, LISTA_AJUSTES, OPERACIONES } from '../motor'
import { GUION } from '../contenido/guion'
import { Portada } from './Portada'
import { Apertura, empezarPelicula } from './Apertura'
import { Cartela } from './Cartela'
import { Subtitulo } from './Subtitulo'
import { Barra, Riel, usePantallaCompleta } from './Barra'
import { Avisos, Superior } from './Superior'
import { Panel } from './Panel'
import { leer } from './util'
import './estilos.css'

// ───────── Conservación de estado entre versiones publicadas
interface Guardado { iniciado: boolean; escena: number; modo: Modo; importes: Importes; ajustes: AjustesActivos; error: ErrorId | null; calidad: Calidad | 'auto'; velocidad: number }
interface Caliente { snapshot?: (f: () => unknown) => void; ready?: (f: (d: unknown) => void) => void; data?: unknown }
const CALIDADES = ['auto', 'alta', 'media', 'ligera'], MODOS = ['cine', 'profesor', 'explorar'], VELOCIDADES = [0.5, 1, 1.5, 2]
let conectado = false

function restaurar(d: unknown) {
  if (!d || typeof d !== 'object') return
  const g = d as Partial<Guardado>, s = useTienda.getState()
  if (g.importes && OPERACIONES.every((o) => typeof g.importes![o] === 'number')) s.aplicarImportes(g.importes)
  if (g.ajustes) for (const a of LISTA_AJUSTES as AjusteId[]) if (!!g.ajustes[a] !== s.ajustes[a]) s.alternarAjuste(a)
  if (g.error && g.error in ERRORES) s.fijar({ error: g.error })
  if (CALIDADES.includes(g.calidad!)) s.fijar({ calidad: g.calidad })
  if (VELOCIDADES.includes(g.velocidad!)) s.fijar({ velocidad: g.velocidad })
  if (g.iniciado && MODOS.includes(g.modo!) && GUION[g.escena!]) { s.iniciar(g.modo!); s.irEscena(g.escena!) }
}

function conectarMemoria() {
  if (conectado) return
  conectado = true
  const v = Number(leer('velocidad')), c = leer('calidad'), s = useTienda.getState()
  if (VELOCIDADES.includes(v)) s.fijar({ velocidad: v })
  if (c && CALIDADES.includes(c)) s.fijar({ calidad: c as Calidad })
  const h = (window as unknown as { claude?: { hot?: Caliente } }).claude?.hot
  try {
    h?.snapshot?.(() => {
      const { iniciado, escena, modo, importes, ajustes, error, calidad, velocidad } = useTienda.getState()
      return { iniciado, escena, modo, importes: { ...importes }, ajustes: { ...ajustes }, error, calidad, velocidad } satisfies Guardado
    })
    if (h?.ready) h.ready(restaurar); else restaurar(h?.data)
  } catch { /* fuera del visor de Claude no hay nada que conservar */ }
}

// ───────── Atajos de teclado
function useAtajos(pantalla: () => void) {
  useEffect(() => {
    let teclado = false                                       // cómo llegó el foco: con teclado o con puntero
    const puntero = () => { teclado = false }
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Tab') teclado = true
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement, s = useTienda.getState()
      if (e.key === 'Escape' && s.panel) { (document.activeElement as HTMLElement | null)?.blur(); s.fijar({ panel: null }); return }
      if (!s.iniciado || el.closest?.('input, textarea, select, [contenteditable=true]')) return
      if (e.key === ' ') {
        const b = el.closest?.<HTMLElement>('button, a')
        if (b && teclado) return                              // con foco de teclado, espacio activa ese botón
        b?.blur(); e.preventDefault(); if (!e.repeat) s.alternar()
      } else if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) s.siguiente(); else s.siguientePaso() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) s.anterior(); else s.pasoAnterior() }
      else if (e.key.toLowerCase() === 'f' && !e.repeat) pantalla()
      else if (e.key.toLowerCase() === 'm' && !e.repeat) s.alternarSonido()
      else if (/^[1-9]$/.test(e.key)) s.irEscena(Number(e.key) - 1)
    }
    addEventListener('keydown', f); addEventListener('pointerdown', puntero, true)
    return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', puntero, true) }
  }, [pantalla])
}

/** En la película, la interfaz se retira tras 3 s sin mover el puntero ni usar el teclado. */
function useQuietud() {
  const aplica = useTienda((s) => s.iniciado && s.modo === 'cine' && s.reproduciendo && !s.panel)
  const [quieta, setQuieta] = useState(false)
  useEffect(() => {
    setQuieta(false)
    if (!aplica) return
    let id = 0
    const vivo = () => { setQuieta(false); clearTimeout(id); id = window.setTimeout(() => { if (!document.querySelector('.menu-lista')) setQuieta(true) }, 3000) }
    const ev = ['pointermove', 'pointerdown', 'keydown', 'focusin'] as const
    vivo(); ev.forEach((n) => addEventListener(n, vivo, { passive: true }))
    return () => { clearTimeout(id); ev.forEach((n) => removeEventListener(n, vivo)) }
  }, [aplica])
  return quieta
}

export function Interfaz() {
  const iniciado = useTienda((s) => s.iniciado), panel = useTienda((s) => s.panel), reducido = useTienda((s) => s.movimientoReducido)
  const [mensaje, setMensaje] = useState<string | null>(null), reloj = useRef(0)
  const avisar = useCallback((m: string) => { setMensaje(m); clearTimeout(reloj.current); reloj.current = window.setTimeout(() => setMensaje(null), 5000) }, [])
  const pantalla = usePantallaCompleta(avisar), alternarPantalla = useRef(pantalla.alternar)
  alternarPantalla.current = pantalla.alternar
  useAtajos(useCallback(() => { void alternarPantalla.current() }, []))
  useEffect(conectarMemoria, [])
  const quieta = useQuietud()
  const [abriendo, setAbriendo] = useState(false)
  const finApertura = useCallback(() => setAbriendo(false), [])
  return (
    <div className="ui" data-quieta={quieta || undefined} data-panel={panel ?? undefined} data-reducido={reducido || undefined}>
      <Portada abriendo={abriendo} onPelicula={() => empezarPelicula(() => setAbriendo(true))} />
      {iniciado && <>
        <Cartela />
        <Subtitulo />
        <Superior />
        <Avisos mensaje={mensaje} />
        <Panel />
        <Barra pantalla={pantalla} />
        <div className="hilo" aria-hidden="true"><Riel marcas={false} /></div>
      </>}
      {abriendo && <Apertura onFin={finApertura} />}
    </div>
  )
}
