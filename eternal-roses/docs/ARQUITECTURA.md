# Arquitectura

## Idea central

Pétalos, hojas, tallos, papel y listones son la misma cosa: una **superficie paramétrica** (`SurfacePatch`) muestreada en una rejilla *u × v*, con tres estados de apertura. De esa única descripción salen la malla sólida y la nube de gemas. Por eso toda especie nueva obtiene los cuatro acabados sin trabajo adicional.

```
configuración ─► generadores ─► SurfacePatch ─► PatchMesher ─┬─► malla   ─► realista, escultura
 (schema.ts)     rosa, papel…                   + oclusión   └─► gemas   ─► diamantes, polvo de estrellas
                                                                  │
                          Timeline(t) ─► FlowerEngine ─► sombras, luz, brillo ─► lienzo
```

## Módulos

| Carpeta | Responsabilidad |
|---|---|
| `src/config` | `bouquetConfig.ts` tiene los valores predeterminados. `schema.ts` describe cada campo una sola vez: validación, etiquetas y controles salen de ahí. `codec.ts` comprime la configuración para los enlaces. |
| `src/engine` | Geometría, distribución del ramo, cámara, partículas, posproceso y calidad. No sabe que existe una interfaz. |
| `src/materials`, `src/shaders` | Un modelo de iluminación compartido por malla y gemas, escrito en GLSL. |
| `src/animation` | `Timeline.ts` es una función pura del tiempo. Permite adelantar, retroceder y exportar video sin depender de la velocidad del equipo. |
| `src/audio` | Caja de música sintetizada, reproducción y energía para sincronizar. |
| `src/presets` | Los once estilos y los que guarda cada persona. |
| `src/export` | Imagen, video, regalo HTML y enlaces. |
| `src/utils/storage.ts` | Guarda el borrador y los estilos propios en IndexedDB y `localStorage`; al abrir gana la copia más reciente. |
| `src/ui` | `Experience.ts` reúne motor, dedicatoria y gestos, y lo usan por igual el estudio (`Studio.ts`) y el regalo (`GiftMode.ts`). Lo que se edita es lo que se entrega. |

## Usar el motor sin la interfaz

```ts
import { FlowerEngine } from './src/engine/FlowerEngine';

const engine = new FlowerEngine({ canvas, config: { flowerCount: 12, primaryColor: '#F4A7B9' } });
engine.resize(canvas.clientWidth, canvas.clientHeight);
engine.start();

engine.setConfig({ renderMode: 'sculpture' }); // rehace sólo lo necesario
engine.seek(8);                                // segundo 8 de la secuencia
engine.on('frame', () => { /* cada cuadro */ });
engine.dispose();                              // libera toda la memoria gráfica
```

Desde la consola del estudio, `eternalRoses.change({ flowerCount: 50 })` hace lo mismo y conserva el historial.

## Decisiones que explican el resto

- **Florecer no regenera nada.** Cada vértice guarda su posición cerrada, media y abierta; el sombreador interpola con una parábola.
- **Pocas rosas distintas, muchas únicas.** Se generan entre 3 y 10 variantes según la calidad y se dibujan con instancias. Tamaño, giro, apertura, tono y balanceo cambian en cada una.
- **Oclusión horneada.** Un campo de densidad calcula cuánta luz llega a cada punto entre los pétalos. Es lo que da profundidad al corazón de la rosa y no cuesta nada al animar.
- **Sin cruces.** Las flores se separan sobre una cúpula hasta respetar su distancia. Las hojas se giran, levantan o acortan hasta librar los pétalos, y se descartan si no caben.
- **Todo es reproducible.** La misma semilla da el mismo ramo en cualquier equipo.
- **Un solo script clásico en el HTML autónomo.** Los módulos de JavaScript no cargan desde `file://` en varios navegadores.

## Rendimiento

Hay cuatro niveles (`low`, `medium`, `high`, `ultra`). En automático se elige según el equipo y se vigila el tiempo por cuadro: primero baja la resolución y sólo si no alcanza baja el nivel. Al ocultar la pestaña se detiene el dibujo, y en pausa sólo se dibuja si algo cambia.

Cada campo del esquema declara qué afecta (`flowers`, `layout`, `wrapper`, `ribbon`, `uniforms`…). Cambiar un color no toca la geometría.

## Agregar una flor

1. Crea su generador. Debe devolver superficies; `key` es 0 cerrada, 1 a medio abrir y 2 abierta.

```ts
// src/engine/DaisyGenerator.ts
import { lerp } from '../utils/math';
import { registerSpecies } from './FlowerSpecies';
import { buildCalyx } from './RoseGenerator';
import { PatchPart, samplePatch, type SurfacePatch } from './SurfacePatch';

registerSpecies({
  id: 'daisy',
  label: 'Margarita',
  petalRange: [12, 34],
  defaultPetals: 21,
  footprint: 0.8,   // radio que ocupa abierta
  center: 0.2,      // altura del centro visual
  pattern: 0,
  leaf: 'rose',
  build({ petals, nu, nv, rng }) {
    const out: SurfacePatch[] = [];
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + rng.spread(0.05);
      const long = rng.range(0.68, 0.78);
      out.push(samplePatch(nu, nv, (u, v, key) => {
        const lift = lerp(1.35, 0.12, key / 2);                   // de vertical a tendido
        const w = 0.11 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.14)) ** 0.6;
        const r = 0.12 + v * long * Math.cos(lift);
        const y = 0.12 + v * long * Math.sin(lift) - 0.12 * v * v + 0.03 * u * u;
        return [Math.cos(a) * r - Math.sin(a) * u * w, y, Math.sin(a) * r + Math.cos(a) * u * w];
      }, { part: PatchPart.Petal, order: 0.7, rand: rng.next() }));
    }
    // El botón central: una media esfera.
    out.push(samplePatch(nu, nv, (u, v) => {
      const t = v * Math.PI * 0.5;
      const p = (u + 1) * Math.PI;
      return [Math.cos(p) * Math.sin(t) * 0.17, 0.1 + Math.cos(t) * 0.1, Math.sin(p) * Math.sin(t) * 0.17];
    }, { part: PatchPart.Core, order: 0, rand: rng.next(), closed: true }, false));
    out.push(buildCalyx(0.1, 0.14, rng.next(), nv));
    return out;
  },
});
```

2. Impórtala en `src/engine/species.ts`: `import './DaisyGenerator';`
3. Ejecuta `npm run docs && npm test`.

La opción aparece en el estudio, en los enlaces y en los archivos JSON.

## Agregar un estilo, un campo o un efecto

- **Estilo:** añade un objeto a `PRESETS` en `src/presets/presets.ts`. Sólo se escribe lo que difiere de los valores predeterminados.
- **Campo:** decláralo en `bouquetConfig.ts` y descríbelo en `schema.ts`. El control, la validación y la exportación aparecen solos; falta usarlo en el motor.
- **Material de papel o listón:** `src/materials/finishes.ts`.
