import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Icono, type NombreIcono } from './iconos'

/** Botón de icono con nombre accesible y globo de ayuda. */
export function BotonIcono({ n, nombre, atajo, clase = '', t, ...r }: { n: NombreIcono; nombre: string; atajo?: string; clase?: string; t?: number } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`b-icono ${clase}`} aria-label={nombre} data-ayuda={atajo ? `${nombre} (${atajo})` : nombre} {...r}>
      <Icono n={n} t={t} />
    </button>
  )
}

/** Cifra tabular: cada dígito ocupa una casilla; el lector de pantalla recibe el número completo. */
export const Cifra = ({ t }: { t: string }) => <>
  <span className="solo-lector">{t}</span>
  <span className="cifra" aria-hidden="true">{[...t].map((c, i) => (c >= '0' && c <= '9' ? <i key={i}>{c}</i> : c))}</span>
</>

interface Opcion<T> { v: T; texto: string; icono?: NombreIcono; nota?: string }

const mover = (e: KeyboardEvent, i: number, n: number) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (d) return (i + d + n) % n
  if (e.key === 'Home') return 0
  if (e.key === 'End') return n - 1
  return null
}

/** Selector de una opción entre varias: modos (radiogroup) o pestañas (tablist). */
export function Conmutador<T extends string>({ etiqueta, opciones, valor, onCambio, tipo = 'opciones', clase = '', controla }: {
  etiqueta: string; opciones: Opcion<T>[]; valor: T; onCambio: (v: T) => void; tipo?: 'opciones' | 'pestanas'; clase?: string; controla?: string
}) {
  const caja = useRef<HTMLDivElement>(null)
  const pest = tipo === 'pestanas'
  return (
    <div ref={caja} className={`conmutador ${clase}`} role={pest ? 'tablist' : 'radiogroup'} aria-label={etiqueta}>
      {opciones.map((o, i) => {
        const si = o.v === valor
        return (
          <button key={o.v} type="button" role={pest ? 'tab' : 'radio'} aria-selected={pest ? si : undefined} aria-checked={pest ? undefined : si}
            aria-controls={pest ? controla : undefined} tabIndex={si ? 0 : -1}
            onClick={() => onCambio(o.v)}
            onKeyDown={(e) => {
              const j = mover(e, i, opciones.length)
              if (j === null) return
              e.preventDefault(); onCambio(opciones[j].v)
              caja.current?.querySelectorAll('button')[j]?.focus()
            }}>
            {o.texto}
          </button>
        )
      })}
    </div>
  )
}

/** Menú breve de opciones excluyentes que abre hacia arriba. */
export function Menu<T extends string | number>({ nombre, valor, opciones, onCambio, children }: {
  nombre: string; valor: T; opciones: Opcion<T>[]; onCambio: (v: T) => void; children: React.ReactNode
}) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null), id = useId()
  const cerrar = (foco: boolean) => { setAbierto(false); if (foco) caja.current?.querySelector('button')?.focus() }
  useEffect(() => {
    if (!abierto) return
    caja.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus()
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false) }
    addEventListener('pointerdown', fuera, true)
    return () => removeEventListener('pointerdown', fuera, true)
  }, [abierto])
  return (
    <div className="menu" ref={caja} onKeyDown={(e) => {
      if (!abierto) return
      if (e.key === 'Escape') { e.preventDefault(); cerrar(true) }
      if (e.key === 'Tab') setAbierto(false)
    }}>
      <button type="button" className="b-icono" aria-haspopup="menu" aria-expanded={abierto} aria-controls={id} aria-label={`${nombre}: ${opciones.find((o) => o.v === valor)?.texto}`}
        data-ayuda={abierto ? undefined : nombre} onClick={() => setAbierto(!abierto)}
        onKeyDown={(e) => { if (e.key === 'ArrowUp' && !abierto) { e.preventDefault(); setAbierto(true) } }}>{children}</button>
      {abierto && (
        <div className="menu-lista" role="menu" id={id} aria-label={nombre}>
          <p className="menu-titulo" aria-hidden="true">{nombre}</p>
          {opciones.map((o, i) => (
            <button key={o.v} type="button" role="menuitemradio" aria-checked={o.v === valor} tabIndex={-1}
              onClick={() => { onCambio(o.v); cerrar(true) }}
              onKeyDown={(e) => {
                const j = mover(e, i, opciones.length)
                if (j === null) return
                e.preventDefault(); (e.currentTarget.parentElement?.querySelectorAll('button')[j] as HTMLElement)?.focus()
              }}>
              <span>{o.texto}{o.nota && <small>{o.nota}</small>}</span>
              {o.v === valor && <Icono n="listo" t={18} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
