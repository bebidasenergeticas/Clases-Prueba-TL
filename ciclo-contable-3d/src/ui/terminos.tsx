import { Fragment, useMemo, type ReactNode } from 'react'
import { GLOSARIO } from '../contenido/glosario'
import { GUION } from '../contenido/guion'
import type { Contabilidad } from '../motor'

export interface Ficha { termino: string; oficial: string; fuente: string; facil: string; ejemplo: string }

/** Glosario con todos los campos presentes, aunque alguno falte en la fuente. */
export const TERMINOS: Ficha[] = (GLOSARIO as unknown as (Partial<Ficha> & { termino: string; definicion?: string })[])
  .map((g) => ({ termino: g.termino, oficial: g.oficial ?? '', fuente: g.fuente ?? '', facil: g.facil ?? g.definicion ?? '', ejemplo: g.ejemplo ?? '' }))

/** Sin acentos ni mayúsculas. Conserva el largo del texto, para poder recortar el original por posición. */
export const llano = (s: string) => [...s].map((c) => c.normalize('NFD')[0].toLowerCase()).join('')

const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const plural = (frase: string) => frase.split(/\s+/).map((p) => (/[aeio]$/.test(p) && p.length > 3 ? `${literal(p)}s?` : /[nlrd]$/.test(p) && p.length > 3 ? `${literal(p)}(?:es)?` : literal(p))).join('\\s+')
const singular = (p: string) => (/(?:[aeio])s$/.test(p) && !/\s/.test(p) ? p.replace(/s$/, '') : p)

// Los más largos primero: "capital contable" gana sobre "capital". El nombre del término se busca sin acentos ni mayúsculas;
// sus variantes (alias) respetan mayúsculas, para distinguir «Debe», el lado de la cuenta, de «debe», el verbo.
const PATRONES = TERMINOS.flatMap((f, n) => {
  const base = singular(llano(f.termino.replace(/\s*\(.*?\)/g, ''))), alias = GLOSARIO[n].alias ?? []
  return [
    { f, largo: base.length, exacto: false, re: new RegExp(`(?<![a-z0-9])${plural(base)}(?![a-z0-9])`) },
    ...alias.map((x) => ({ f, largo: x.length, exacto: true, re: new RegExp(`(?<![\\p{L}\\p{N}])${literal(x)}(?![\\p{L}\\p{N}])`, 'u') })),
  ]
}).sort((a, b) => b.largo - a.largo)

const ACENTO = /[áéíóú]/i
export interface Hallazgo { f: Ficha; i: number; j: number }
/** Primera aparición de cada término en un texto, sin traslapes y en orden de lectura. */
export function buscarTerminos(texto: string, escena = -1): Hallazgo[] {
  const h: Hallazgo[] = []
  let libre = llano(texto), crudo = texto
  for (const { f, re, exacto } of PATRONES) {
    if (h.some((x) => x.f === f) || (escena === 2 && f.termino === 'Balanza de comprobación')) continue   // en el diario, «la balanza» es la de platos
    const m = re.exec(exacto ? crudo : libre)
    if (!m || (!exacto && ACENTO.test(texto.slice(m.index, m.index + m[0].length)) && !ACENTO.test(f.termino))) continue   // «costó», el verbo, no es «costo»
    h.push({ f, i: m.index, j: m.index + m[0].length })
    const tapa = (s: string) => s.slice(0, m.index) + '#'.repeat(m[0].length) + s.slice(m.index + m[0].length)
    libre = tapa(libre); crudo = tapa(crudo)
  }
  return h.sort((a, b) => a.i - b.i)
}

/** Términos que se mencionan en una etapa, en el orden en que aparecen. */
export function terminosDeEtapa(escena: number, c: Contabilidad): Ficha[] {
  const g = GUION[escena], vistos = new Set<Ficha>()
  for (const t of [g.titulo, ...g.pasos.map((p) => p.texto(c)), g.profesor.objetivo, g.profesor.errorFrecuente]) buscarTerminos(t, escena).forEach((h) => vistos.add(h.f))
  return [...vistos]
}

/** Texto con sus términos de subrayado punteado. Son `span` y no `button` para que se partan y puntúen como texto corrido. */
export function ConTerminos({ texto, escena, abierto, onAbrir }: { texto: string; escena: number; abierto: Ficha | null; onAbrir: (f: Ficha, boton: HTMLElement) => void }) {
  const h = useMemo(() => buscarTerminos(texto, escena), [texto, escena]), partes: ReactNode[] = []
  let desde = 0
  h.forEach(({ f, i, j }) => {
    partes.push(<Fragment key={i}>{texto.slice(desde, i)}<span role="button" tabIndex={0} className="termino" aria-haspopup="dialog" aria-expanded={abierto === f} onClick={(e) => onAbrir(f, e.currentTarget)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAbrir(f, e.currentTarget) } }}>{texto.slice(i, j)}</span></Fragment>)
    desde = j
  })
  return <>{partes}{texto.slice(desde)}</>
}

/** Lo fácil primero y grande; luego el ejemplo; al final, la definición oficial con su fuente. */
export function CuerpoFicha({ f, id }: { f: Ficha; id?: string }) {
  return <>
    <h3 id={id}>{f.termino}</h3>
    <p className="ficha-facil">{f.facil}</p>
    {f.ejemplo && <p className="ficha-ejemplo"><strong>Ejemplo.</strong> {f.ejemplo}</p>}
    {f.oficial && <div className="ficha-oficial"><h4>Definición oficial</h4><p>{f.oficial}</p>{f.fuente && <p className="ficha-fuente">{f.fuente}</p>}</div>}
  </>
}
