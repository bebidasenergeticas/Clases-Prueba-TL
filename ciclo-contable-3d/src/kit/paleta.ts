// Paleta única. El tono codifica la naturaleza de la cuenta: azules = deudora, esmeraldas = acreedora.
export const P = {
  porcelana: '#F3F6FA', blanco: '#FFFFFF', grafito: '#22272E', grafitoMedio: '#4A525D', acero: '#C6CED8',
  azul: '#0A5BFF', azulProfundo: '#0B2E8A', azulClaro: '#7FB2FF', azulHielo: '#D6E6FF',
  esmeralda: '#05A377', esmeraldaProfunda: '#067A5B', esmeraldaClara: '#74DDB8',
  laton: '#D9A441', alerta: '#E5383B', ambar: '#F2A900',
} as const
export const COLOR_DEBE = P.azul
export const COLOR_HABER = P.esmeralda
export const COLOR_ELEMENTO = {
  activo: P.azul, gasto: P.azulClaro,                    // naturaleza deudora
  pasivo: P.esmeraldaClara, capital: P.esmeraldaProfunda, ingreso: P.esmeralda, // naturaleza acreedora
  puente: P.grafitoMedio,
} as const
