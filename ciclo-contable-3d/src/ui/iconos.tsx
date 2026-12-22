import type { ReactNode } from 'react'

// Trazo único: 24×24, línea de 1.75, extremos redondos. Solo reproducir y pausar van rellenos.
const TRAZOS = {
  reproducir: <path d="M8 5.6v12.8c0 .8.9 1.3 1.6.8l9.4-6.4a1 1 0 0 0 0-1.6L9.6 4.8C8.9 4.3 8 4.8 8 5.6Z" fill="currentColor" stroke="none" />,
  pausar: <><rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none" /><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none" /></>,
  etapaAnterior: <><path d="M17.5 6.5 11 12l6.5 5.5" /><path d="M6.5 6v12" /></>,
  etapaSiguiente: <><path d="M6.5 6.5 13 12l-6.5 5.5" /><path d="M17.5 6v12" /></>,
  reiniciar: <><path d="M5 12a7 7 0 1 0 2.3-5.2" /><path d="M7.5 3v4.2h4.2" /></>,
  sonido: <><path d="M4.5 9.5v5h3.2L12 18.3V5.7L7.7 9.5H4.5Z" /><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.7a7.5 7.5 0 0 1 0 10.6" /></>,
  silencio: <><path d="M4.5 9.5v5h3.2L12 18.3V5.7L7.7 9.5H4.5Z" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" /></>,
  ampliar: <path d="M4.5 9.5v-5h5M19.5 14.5v5h-5M14.5 4.5h5v5M9.5 19.5h-5v-5" />,
  reducir: <path d="M9.5 4.5v5h-5M14.5 19.5v-5h5M19.5 9.5h-5v-5M4.5 14.5h5v5" />,
  calidad: <><path d="M12 3.5 19.5 7.8v8.4L12 20.5l-7.5-4.3V7.8L12 3.5Z" /><path d="M4.8 8 12 12.1 19.2 8M12 12.1v8.2" /></>,
  cerrar: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  caso: <><path d="M4.5 8h8M17.5 8h2M4.5 16h2M11.5 16h8" /><circle cx="15" cy="8" r="2.3" /><circle cx="9" cy="16" r="2.3" /></>,
  libros: <><path d="M12 7c-2-1.6-4.6-2-7.5-2v12.5c2.9 0 5.5.4 7.5 2 2-1.6 4.6-2 7.5-2V5c-2.9 0-5.5.4-7.5 2Z" /><path d="M12 7v12.5" /></>,
  error: <><path d="M12 4v15.5M8.5 19.5h7M5 9.5l14-3.5" /><path d="M2.8 14.5 5 9.5l2.2 5c-1.1 1.2-3.3 1.2-4.4 0ZM16.8 11 19 6l2.2 5c-1.1 1.2-3.3 1.2-4.4 0Z" /></>,
  guia: <><path d="M4.5 5h15v10.5H11L7 19v-3.5H4.5V5Z" /><path d="M8.5 9h7M8.5 12h4" /></>,
  camara: <><path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4" /><path d="m14.5 13-3 3 3 3" /></>,
  listo: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  aviso: <><path d="M12 7.5v5.5" /><circle cx="12" cy="16.5" r=".6" fill="currentColor" /><circle cx="12" cy="12" r="8.5" /></>,
  atras: <path d="M14.5 6 8.5 12l6 6" />,
  adelante: <path d="m9.5 6 6 6-6 6" />,
} satisfies Record<string, ReactNode>

export type NombreIcono = keyof typeof TRAZOS

export function Icono({ n, t = 22 }: { n: NombreIcono; t?: number }) {
  return (
    <svg className="icono" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {TRAZOS[n]}
    </svg>
  )
}
