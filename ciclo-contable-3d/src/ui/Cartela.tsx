import { useTienda } from '../estado/tienda'
import { GLOSARIO } from '../contenido/glosario'

/** Término central de cada etapa: título de película con su definición oficial, mientras la narración lo dice en palabras sencillas. */
const CENTRAL = ['operacion-economica', 'documento-fuente', 'libro-diario', 'libro-mayor', 'balanza', 'ajuste', 'estados-financieros', 'cierre', 'erp'].map((id) => GLOSARIO.find((g) => g.id === id))
const ENTRA = 0.5, SALE = 6.4, FUNDE = 0.6

export function Cartela() {
  const escena = useTienda((s) => s.escena), oculta = useTienda((s) => !!s.panel)
  const op = useTienda((s) => Math.round(20 * Math.max(0, Math.min(1, (s.tVisible - ENTRA) / FUNDE, (SALE - s.tVisible) / FUNDE))) / 20)
  const g = CENTRAL[escena]
  if (!g || oculta || op <= 0) return null
  return (
    <aside className="cartela" aria-label={`Definición de ${g.termino}`} style={{ opacity: op, '--e': 1 - op } as React.CSSProperties}>
      <h2>{g.termino}</h2>
      <p>{g.oficial}</p>
      <small>{g.fuente}</small>
    </aside>
  )
}
