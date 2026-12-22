import { create } from 'zustand'
import { useMemo } from 'react'
import { contabilizar, validar, IMPORTES_BASE, AJUSTES_BASE } from '../motor'
import type { AjusteId, AjustesActivos, CuentaId, ErrorId, Importes, OperacionId } from '../motor'
import { GUION } from '../contenido/guion'
import { encenderSonido } from '../kit/sonido'

export type Modo = 'cine' | 'profesor' | 'explorar'
export type Calidad = 'alta' | 'media' | 'ligera'
export type Panel = null | 'caso' | 'libros' | 'errores' | 'guia'

/** Reloj de la escena actual, en segundos. Es mutable para no provocar renders de React por cuadro. */
export const reloj = { t: 0 }

interface Estado {
  iniciado: boolean
  escena: number                 // 0..8
  tVisible: number               // copia de reloj.t publicada ~10 veces por segundo, para la interfaz
  reproduciendo: boolean
  velocidad: number              // 0.5 | 1 | 1.5 | 2
  modo: Modo
  camaraLibre: boolean           // el usuario tomó la cámara; "Volver a la cámara guiada" la regresa
  calidad: Calidad | 'auto'
  calidadReal: Calidad
  panel: Panel
  importes: Importes
  ajustes: AjustesActivos
  error: ErrorId | null
  foco: OperacionId              // operación que se sigue en las escenas 1 a 3
  cuentaSel: CuentaId | null     // cuenta T seleccionada en 3D o en los libros
  movimientoReducido: boolean
  sonido: boolean                // banda sonora procedural

  alternarSonido: () => void
  iniciar: (modo: Modo) => void
  irEscena: (i: number, t?: number) => void
  siguiente: () => void
  anterior: () => void
  siguientePaso: () => void      // avanza al siguiente momento del guion (o a la siguiente escena)
  pasoAnterior: () => void
  buscar: (t: number) => void    // mueve el reloj dentro de la escena actual
  reproducir: () => void
  pausar: () => void
  alternar: () => void
  reiniciar: () => void
  fijar: (p: Partial<Pick<Estado, 'velocidad' | 'modo' | 'camaraLibre' | 'calidad' | 'calidadReal' | 'panel' | 'foco' | 'cuentaSel' | 'error' | 'movimientoReducido'>>) => void
  /** Aplica importes si son válidos. Devuelve false (y no cambia nada) si algún aviso bloquea. */
  aplicarImportes: (i: Importes) => boolean
  restablecerCaso: () => void
  /** Enciende o apaga un ajuste. Devuelve false si no alcanza el efectivo para su antecedente. */
  alternarAjuste: (id: AjusteId) => boolean
}

const N = GUION.length

export const useTienda = create<Estado>((set, get) => ({
  iniciado: false, escena: 0, tVisible: 0, reproduciendo: false, velocidad: 1,
  modo: 'cine', camaraLibre: false, calidad: 'auto', calidadReal: 'media', panel: null,
  importes: IMPORTES_BASE, ajustes: AJUSTES_BASE, error: null, foco: 'venta', cuentaSel: null,
  movimientoReducido: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,

  sonido: true,
  alternarSonido: () => { const v = !get().sonido; set({ sonido: v }); encenderSonido(v) },

  iniciar: (modo) => { if (get().sonido) encenderSonido(true); reloj.t = 0; set({ iniciado: true, modo, escena: 0, tVisible: 0, camaraLibre: modo === 'explorar', reproduciendo: true, panel: modo === 'profesor' ? 'guia' : null }) },
  irEscena: (i, t = 0) => { const e = Math.max(0, Math.min(N - 1, i)); reloj.t = t; set({ escena: e, tVisible: t, iniciado: true, camaraLibre: get().modo === 'explorar' && get().camaraLibre, cuentaSel: null }) },
  siguiente: () => { const { escena, irEscena } = get(); if (escena < N - 1) { irEscena(escena + 1); set({ reproduciendo: true }) } },
  anterior: () => { const { escena, irEscena } = get(); if (reloj.t > 3 || escena === 0) irEscena(escena); else irEscena(escena - 1); set({ reproduciendo: true }) },
  siguientePaso: () => {
    const { escena } = get(); const g = GUION[escena]
    const s = g.pasos.find((p) => p.t > reloj.t + 0.004)
    if (s) { get().buscar(s.t); set({ reproduciendo: true }) } else get().siguiente()
  },
  pasoAnterior: () => {
    const { escena } = get(); const antes = GUION[escena].pasos.filter((p) => p.t < reloj.t - 1.2)
    if (antes.length) { get().buscar(antes[antes.length - 1].t); set({ reproduciendo: true }) }
    else if (escena > 0) { const p = GUION[escena - 1].pasos; get().irEscena(escena - 1, p[p.length - 1].t); set({ reproduciendo: true }) }
    else get().irEscena(0)
  },
  buscar: (t) => { const d = GUION[get().escena].duracion; reloj.t = Math.max(0, Math.min(d, t)); set({ tVisible: reloj.t }) },
  reproducir: () => {
    const { escena } = get()
    if (reloj.t >= GUION[escena].duracion - 0.01) { if (escena < N - 1) get().irEscena(escena + 1); else get().irEscena(0) }
    // En modo profesor el reloj se detiene justo antes de cada paso: al reanudar, entra en él.
    const s = GUION[escena].pasos.find((p) => p.t > reloj.t && p.t - reloj.t < 0.06)
    if (s && get().escena === escena) reloj.t = s.t
    set({ reproduciendo: true, iniciado: true })
  },
  pausar: () => set({ reproduciendo: false }),
  alternar: () => (get().reproduciendo ? get().pausar() : get().reproducir()),
  reiniciar: () => { get().irEscena(0); set({ reproduciendo: true, camaraLibre: get().modo === 'explorar', error: null }) },
  fijar: (p) => set(p),
  aplicarImportes: (i) => { if (validar(i, get().ajustes).some((a) => a.nivel === 'bloquea')) return false; set({ importes: i }); return true },
  restablecerCaso: () => set({ importes: IMPORTES_BASE, ajustes: AJUSTES_BASE, error: null }),
  alternarAjuste: (id) => {
    const ajustes = { ...get().ajustes, [id]: !get().ajustes[id] }
    if (validar(get().importes, ajustes).some((a) => a.nivel === 'bloquea')) return false
    set({ ajustes }); return true
  },
}))

/** Contabilidad vigente. Toda cifra visible en la experiencia sale de aquí. */
export function useContabilidad() {
  const importes = useTienda((s) => s.importes), ajustes = useTienda((s) => s.ajustes), error = useTienda((s) => s.error)
  return useMemo(() => contabilizar(importes, ajustes, error), [importes, ajustes, error])
}
