# El ciclo contable: de una operación económica a los estados financieros

Experiencia 3D interactiva para aprender el ciclo contable desde cero. Una venta de la empresa ficticia **Comercial Don Beto** recorre nueve estaciones de una ciudad en miniatura: nace como operación, se vuelve asiento, llega al mayor y termina en los estados financieros.

## Abrir sin instalar nada

Haz doble clic en [`entrega/ciclo-contable.html`](entrega/ciclo-contable.html). Es un solo archivo: funciona sin internet en Chrome, Edge, Firefox o Safari recientes (necesita WebGL 2).

¿Sin proyector 3D o con un equipo muy limitado? Usa el video de respaldo en [`video/`](video/).

## Ejecutar el proyecto

Requiere Node 20 o posterior.

```bash
cd ciclo-contable-3d
npm install
npm run dev
```

Abre `http://127.0.0.1:5173`. Para generar el archivo único en `dist/index.html`:

```bash
npm run build
```

Para correr las pruebas del motor contable y de los contenidos:

```bash
npm test
```

## Cómo se usa en clase

| Modo | Para qué sirve |
|---|---|
| **Ver la película** | Recorrido automático con narración, cámara y música. |
| **Modo profesor** | Se detiene al terminar cada paso. Muestra pregunta para el grupo, palabras clave, error frecuente y práctica. |
| **Explorar libremente** | Cámara orbital de 360° y clic sobre edificios, cuentas T y saldos. |

- **Palabras subrayadas:** tócalas para ver la explicación sencilla, un ejemplo y la definición formal con su fuente. Todo el glosario está en *Libros → Glosario*.
- **Caso práctico:** cambia un importe y se recalculan asientos, mayor, balanza y estados.
- **Simular error:** seis errores; dos los detecta la balanza y cuatro no.
- **Teclado:** `espacio` reproduce o pausa, `←` `→` cambian de paso, `M` silencia, `F` pantalla completa.

### Equipos sin tarjeta gráfica dedicada

La calidad se elige sola y baja si el equipo no llega a 32 cuadros por segundo. También se puede fijar en el botón del cubo: **Ligera** quita oclusión, desenfoque, brillo y microrrelieve; el contenido y las cifras son idénticos.

## El caso y sus cifras

Sin impuestos y todo de contado. El motor (`src/motor/`) es determinístico: no usa IA ni números escritos a mano.

| Operación | Importe | | Resultado | Importe |
|---|---:|---|---|---:|
| Aportación de capital | $50,000 | | Efectivo | $52,000 |
| Compra de mercancía | $10,000 | | Inventario | $4,000 |
| Venta de mercancía | $15,000 | | Activo total | $56,000 |
| Costo de lo vendido | $6,000 | | Pasivo | $0 |
| Pago de renta | $3,000 | | Capital aportado | $50,000 |
| | | | Utilidad | $6,000 |
| | | | Capital contable | $56,000 |

Los cuatro ajustes (depreciación, luz, seguro y entrega sin cobrar) son **ejemplos aparte**: vienen apagados para no alterar estas cifras. Con los cuatro encendidos, la utilidad pasa a $5,000.

## Decisiones que conviene conocer antes de dar la clase

- **Definiciones formales.** Son redacción propia *con base en* las NIF, el material de clase o la práctica contable general, según indica cada ficha. No son citas textuales: el texto íntegro de las NIF es una publicación del CINIF que no se consultó aquí. Cotéjalas antes de presentarlas como cita.
- **Alcance simplificado.** No hay IVA ni otros impuestos, y se usa «Efectivo» y «Capital aportado» como nombres de cuenta. La balanza ajustada forma parte de *Ajustes* y la apertura del nuevo periodo, de *Cierre*.
- **Odoo.** Solo se muestra lo general: módulos que comparten datos y asiento generado al publicar la factura. La escena de IA es conceptual y **no** describe una función de Odoo.
- **Comercial Don Beto** y sus personajes son ficticios.

## Estructura

```
src/motor/       motor contable determinístico y catálogo de cuentas
src/contenido/   narración, guía del profesor y glosario
src/escenas/     las nueve escenas y el plan de cámara
src/mundo/       ciudad, luz, clima, óptica y niveles de calidad
src/kit/         materiales, instancias, pistas de animación (GSAP) y sonido
src/ui/          interfaz
blender/         guiones de Blender (Python) que construyen todos los modelos
modelos/         ciudad.blend, ciudad.glb y mapa de oclusión
scripts/         empaque, fotos, pruebas de interacción, audio y video
pruebas/         pruebas del motor y de los contenidos
```

### Regenerar los modelos

Se construyen por código con Blender (módulo `bpy`):

```bash
python blender/construir.py --blend
```

```bash
node scripts/empacar.mjs
```

### Volver a grabar el video

Cada cuadro es función exacta del tiempo, así que el video se graba cuadro por cuadro y se puede reanudar:

```bash
npm run build
node scripts/grabar.cjs dist/index.html cuadros media 24 1 1,2,3,4,5,6,7,8,9
```

`scripts/grabar.cjs`, `fotos.cjs`, `probar.cjs` y `audio.cjs` usan Playwright, que se instala aparte.
