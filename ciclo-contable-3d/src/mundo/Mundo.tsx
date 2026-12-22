import './optica'
import { Cielo } from './Cielo'
import { Disco } from './Disco'
import { Edificios } from './Edificios'
import { Efectos } from './Efectos'
import { Luz } from './Luz'
import { Reflejo } from './Reflejo'
import { Volumen } from './Volumen'
import { useCalidadAutomatica } from './calidad'

export { aperturaIris, alturaNucleo } from './ambiente'
export { edificios } from './Edificios'

/** El mundo completo: ciudad, luz del día, atmósfera y acabado de cámara. No incluye cámara ni acción. */
export function Mundo() {
  useCalidadAutomatica()
  return <><Luz /><Cielo /><Disco /><Edificios /><Volumen /><Reflejo /><Efectos /></>
}
