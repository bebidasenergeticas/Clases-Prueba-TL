import * as THREE from 'three'
/** Lo escribe la cámara guiada cada cuadro; lo leen el ambiente, las sombras y la profundidad de campo. */
export const enfoque = {
  punto: new THREE.Vector3(0, 2, 24),  // punto de interés en mundo
  dia: 0,                              // avance continuo del periodo: 0 = escena 1, 7 = cierre, 8 = ERP nocturno (fraccionario en transiciones)
  tiempo: 0,                           // segundos de animación ambiental (determinístico al grabar)
  sinError: 1,                         // 1 normal; 0 = alerta roja de descuadre (tinte sutil del ambiente)
}
