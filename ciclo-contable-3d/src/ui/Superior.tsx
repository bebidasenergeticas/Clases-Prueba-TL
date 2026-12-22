import { useTienda, type Modo, type Panel } from '../estado/tienda'
import { ERRORES } from '../motor'
import { Conmutador } from './controles'
import { Icono, type NombreIcono } from './iconos'

const MODOS: { v: Modo; texto: string }[] = [{ v: 'cine', texto: 'Cinematográfico' }, { v: 'profesor', texto: 'Profesor' }, { v: 'explorar', texto: 'Explorar' }]
const PANELES: { v: Exclude<Panel, null>; texto: string; icono: NombreIcono }[] = [
  { v: 'guia', texto: 'Guía', icono: 'guia' }, { v: 'caso', texto: 'Caso práctico', icono: 'caso' },
  { v: 'libros', texto: 'Libros', icono: 'libros' }, { v: 'errores', texto: 'Simular error', icono: 'error' },
]

export function Superior() {
  const modo = useTienda((s) => s.modo), panel = useTienda((s) => s.panel), fijar = useTienda((s) => s.fijar)
  const cambiar = (m: Modo) => fijar({ modo: m, camaraLibre: m === 'explorar', panel: m === 'profesor' ? 'guia' : panel === 'guia' ? null : panel })
  return (
    <div className="superior">
      <Conmutador clase="superficie modos" etiqueta="Modo" opciones={MODOS} valor={modo} onCambio={cambiar} />
      <div className="paneles superficie" role="group" aria-label="Paneles">
        {PANELES.filter((p) => p.v !== 'guia' || modo === 'profesor').map((p) => (
          <button key={p.v} type="button" aria-expanded={panel === p.v} aria-controls="panel" data-panel={p.v} onClick={() => fijar({ panel: panel === p.v ? null : p.v })}>
            <Icono n={p.icono} t={20} />{p.texto}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Avisos({ mensaje }: { mensaje: string | null }) {
  const libre = useTienda((s) => s.camaraLibre), error = useTienda((s) => s.error), panel = useTienda((s) => s.panel), fijar = useTienda((s) => s.fijar)
  const e = error && ERRORES[error]
  return (
    <div className="avisos">
      {libre && <button type="button" className="superficie aviso accion" onClick={() => fijar({ camaraLibre: false })}><Icono n="camara" t={20} />Volver a la cámara guiada</button>}
      {e && panel !== 'errores' && (
        <div className="superficie aviso" role="status">
          <span className="punto-ambar" /><span>Error activo: {e.nombre}</span>
          <button type="button" className="enlace" onClick={() => fijar({ error: null })}>Corregir</button>
        </div>
      )}
      <div role="status" aria-live="polite">{mensaje && <div className="superficie aviso nota">{mensaje}</div>}</div>
    </div>
  )
}
