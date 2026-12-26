# Eternal Roses

Ramos de flores en 3D que nacen, florecen y terminan en una dedicatoria. Cada pétalo se calcula con matemáticas: no hay fotografías ni modelos descargados. Funciona en el navegador, sin cuentas, sin servidor y sin internet.

![El estudio](docs/capturas/estudio.jpg)

## Empieza en un minuto

1. Descarga [`eternal-roses.html`](eternal-roses.html).
2. Ábrelo con doble clic en Chrome o Edge. Safari y Firefox recientes tienen lo necesario, pero todavía no se han probado.
3. Elige un estilo en la repisa, escribe la dedicatoria y presiona **Ver como regalo**.

Es un solo archivo de 1.5 MB con todo adentro. Guárdalo donde quieras: seguirá funcionando sin conexión.

## Crear y enviar un regalo

Presiona **Exportar** y elige según a quién se lo mandas:

| Quiero… | Usa | Ten en cuenta |
|---|---|---|
| Que se vea en cualquier teléfono, por WhatsApp o redes | **Video** (MP4 o WebM) | Se dibuja cuadro por cuadro; puede tardar varios minutos |
| La experiencia interactiva en una computadora | **Regalo HTML** | Un archivo que se abre con doble clic. El iPhone suele mostrar sólo una vista previa de los HTML |
| La experiencia interactiva en un teléfono | **Enlace** | Necesitas [publicar la página](#publicarlo-gratis) una vez |
| Una foto para imprimir o publicar | **Imagen** (PNG) | Hasta 4K, con fondo transparente si lo necesitas |
| Seguir editando después | **Proyecto** (JSON) | Incluye la dedicatoria |

> **Privacidad de los enlaces.** La dedicatoria viaja escrita dentro del enlace, sin cifrar. Cualquiera que tenga el enlace puede leerla. Va después del `#`, así que no se envía al servidor que aloja la página, pero compártelo sólo con la persona indicada.

## La secuencia

Dura 18 segundos, y puedes ajustarla: el vacío, el nacimiento, el florecimiento, el ramo, la revelación y la dedicatoria. Después el ramo queda girando.

![Seis momentos de la secuencia](docs/capturas/secuencia.jpg)

## Lo que puedes cambiar

![Los cuatro acabados: diamantes, realista, escultura y polvo de estrellas](docs/capturas/acabados.jpg)

- **Cuatro acabados** que se alternan al instante: diamantes, realista, escultura (oro, plata u oro rosa) y polvo de estrellas.
- **Flores:** de 1 a 100 rosas o tulipanes, pétalos, apertura, tamaño, colores, y un color propio para cada flor tocándola en el ramo.
- **Envoltorio y moño:** color, material, textura, capas, transparencia y tamaño.
- **Escena:** luz, fondo, partículas, brillo, cámara y velocidad. Gira el ramo con el dedo y usa **Fijar esta vista** para conservar ese ángulo.
- **Dedicatoria:** nombres, mensaje, firma, fecha, cuatro letras, posición y cuatro formas de aparecer.
- **Efectos:** corazones, constelaciones, estrellas, pétalos cayendo, contador desde una fecha y música.

![Diez de los once estilos incluidos](docs/capturas/presets.jpg)

La música incluida es una caja de música original compuesta por el propio programa. También puedes elegir un archivo tuyo; usa sólo música propia o con licencia.

### Ejemplos listos para abrir

En **Exportar → Proyecto → Abrir archivo JSON**:

- [`aniversario.json`](docs/ejemplos/aniversario.json): 36 rosas, contador de años juntos y música sincronizada.
- [`graduacion.json`](docs/ejemplos/graduacion.json): rosas de oro con papel azul noche.
- [`una-sola-rosa.json`](docs/ejemplos/una-sola-rosa.json): una rosa realista, sin papel.

Todos los campos están en la [referencia de configuración](docs/CONFIGURACION.md).

## Publicarlo gratis

Sólo hace falta si quieres usar enlaces. La carpeta [`dist/`](dist/) ya está compilada y no necesita servidor propio. Los pasos para GitHub Pages y Vercel están en [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Para desarrollar

Necesitas Node.js 22 o posterior.

```bash
npm install
```

```bash
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Estudio con recarga en vivo en `http://localhost:5199` |
| `npm run build` | Genera `dist/` y `eternal-roses.html` |
| `npm test` | Pruebas unitarias |
| `npm run test:e2e` | Pruebas en un navegador real (requiere `npm run build` y Playwright) |
| `npm run docs` | Regenera la referencia de configuración |

- [Arquitectura y cómo agregar una flor nueva](docs/ARQUITECTURA.md)
- [Reporte de pruebas y limitaciones conocidas](docs/PRUEBAS.md)

## Licencias

El código usa [three.js](https://github.com/mrdoob/three.js) y [fflate](https://github.com/101arrowz/fflate) (MIT), y [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL-2.0). Las tipografías Bodoni Moda, Cormorant Infant, Pinyon Script y Jost tienen licencia SIL Open Font License 1.1.
