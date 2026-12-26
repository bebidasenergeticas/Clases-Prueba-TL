# Reporte de pruebas y limitaciones

Última corrida completa: 26 de diciembre de 2026, sobre la versión compilada.

| Conjunto | Resultado | Cómo repetirlo |
|---|---|---|
| Tipos de TypeScript | sin errores | `npm run typecheck` |
| Pruebas unitarias | 62 de 62 | `npm test` |
| Pruebas en navegador | 67 de 67 | `npm run build && npm run test:e2e` |

Las pruebas en navegador abren el archivo real con `file://` y la red desconectada. Cada una falla también si aparece cualquier error o aviso en la consola, o si la página intenta salir a internet. Un grupo se ejecuta solo con, por ejemplo, `npm run test:e2e -- exports`. Las capturas quedan en `tests/e2e/output/`.

## Qué se comprobó

| Área | Pruebas |
|---|---|
| Estudio | Los 65 controles cambian la configuración. Deshacer y rehacer. Color por flor con un clic. Girar, acercar y fijar la vista. Línea de tiempo y sus seis escenas. Los cuatro acabados. El borrador sobrevive a recargar. |
| Estilos | Los once se aplican, se ven y son distintos entre sí. Guardar, exportar, importar y borrar los propios. |
| Ramo | 1, 2, 5, 50 y 100 flores. Separación entre flores, hojas que no atraviesan pétalos, tallos que convergen y ramo lleno por los cuatro lados. |
| Regalo | Portada, toque y secuencia completa en tiempo real. Las cuatro animaciones de texto. Vertical y horizontal. Contador, firma y marca. Música y silencio. Movimiento reducido. |
| Imagen | 9:16, 16:9 y 1:1; 720p, 1080p, 1440p y 4K; fondo transparente medido píxel por píxel. |
| Video | MP4 (H.264) y WebM (VP9 con audio Opus) cuadro por cuadro, respaldo con MediaRecorder, y cancelar a la mitad. Además, un MP4 completo exportado desde la interfaz: 25.2 segundos, 720 × 1280, 756 cuadros, con música. |
| Regalo HTML y enlaces | Se abren sin internet, no contienen el editor y conservan acentos, emojis y símbolos. Un texto con código malicioso queda como texto. Los enlaces cortados se explican. |
| Versión publicada | `dist/` servida por HTTP dentro de una subcarpeta, como en GitHub Pages: abre, crea enlaces y exporta. |
| Pantallas | 360 × 800, 375 × 667, 393 × 852, 820 × 1180, 844 × 390, 1366 × 768 y 1920 × 1080, sin desbordes. |
| Resistencia | Sin WebGL se muestra una ilustración con la dedicatoria. Se recupera si el sistema retira el contexto gráfico. Deja de dibujar al ocultar la pestaña. Cuarenta cambios de ramo no acumulan memoria gráfica. |

## Defectos que las pruebas encontraron y ya están corregidos

- Los estilos guardados incluían la dedicatoria y los nombres. Ahora un estilo nunca lleva datos personales.
- Elegir un estilo y mover un control enseguida dejaba el escenario en negro.
- Cerrar la pestaña justo después de editar perdía el último cambio.
- Con el archivo abierto desde el disco, Chromium perdía a veces el borrador y los estilos al recargar (19 de 28 intentos). No era del estudio: pasa con cualquier página que use `localStorage` así. Ahora también se guardan en IndexedDB, sin pérdidas en 42 intentos.
- Algunas hojas atravesaban los pétalos en primer plano.
- En horizontal, un texto largo invadía un 2 % de la zona del ramo.
- Palabras largas de la dedicatoria se partían en pantallas angostas.

## Lo que no se pudo comprobar

El equipo de pruebas no tiene tarjeta gráfica, pantalla ni bocinas. Conviene que revises esto en equipos reales antes de un regalo importante:

- **Fluidez.** Aquí se dibujó por software, así que no hay una medición válida de cuadros por segundo. La calidad automática baja sola si el equipo no alcanza, y puede fijarse en Escena → Calidad.
- **iPhone, iPad, Android, macOS y Windows físicos.** Se probaron los tamaños de pantalla con Chromium en Linux, no los dispositivos.
- **Safari, Firefox y Edge.** El código usa WebGL 2 y funciones que esos navegadores documentan, pero sólo se ejecutó en Chromium, la base de Chrome y Edge.
- **La música.** Se verificó que suena sin saturar, con el volumen y la duración correctos, pero nadie la ha escuchado.
- **Compartir por WhatsApp, correo o el menú del teléfono.** Se comprobaron los enlaces generados, no el envío.

## Limitaciones conocidas

- **HTML en teléfonos.** Muchos teléfonos, sobre todo iPhone, muestran los archivos HTML como vista previa sin ejecutarlos. Para teléfonos usa el enlace o el video.
- **Enlaces y música propia.** Un archivo de audio no cabe en un enlace: en su lugar suena la caja de música. En el regalo HTML y en el video sí se incluye.
- **Música y primer toque.** Los navegadores exigen un gesto antes de reproducir sonido. Por eso el regalo empieza con un toque.
- **MP4.** Depende de que el navegador incluya codificador H.264. Si no lo tiene, el estudio ofrece WebM. Algunos navegadores crean MP4 pero no sonido AAC; entonces se usa Opus, que ciertos teléfonos no reproducen, y el estudio lo avisa.
- **Video.** Exportar tarda más que la duración del video, y la pestaña debe seguir abierta. En 4K puede faltar memoria en equipos modestos.
- **Primer arranque.** Construir el ramo y preparar los sombreadores puede tardar unos segundos la primera vez. En el regalo, la portada cubre ese momento.
- **Almacenamiento local.** El borrador y los estilos propios viven en ese navegador. Si borras sus datos se pierden; expórtalos como JSON para conservarlos.
