import { mezclar } from '../src/kit/sonido'
import { GUION } from '../src/contenido/guion'
;(window as unknown as Record<string, unknown>).__sonido = { mezclar, duraciones: GUION.map((g) => g.duracion) }
