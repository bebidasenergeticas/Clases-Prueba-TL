# El Club de las Grandes Aventuras — Prototipo de animación 2D (Blender)

**Escena 01 · «El misterio entre los árboles»** — 15 s · 1920×1080 · 30 fps (450 fotogramas) · H.264 + AAC 48 kHz

La animación se produce **100 % por código**: personaje vectorial articulado, rig 2D jerárquico con
IK, caminata con pies plantados, expresiones, lip-sync, escenario con parallax real, iluminación de
linterna con máscaras, partículas, música original sintetizada y foley. No usa APIs de pago
ni generación de video por IA.

| Entregable | Ruta |
|---|---|
| Video final | `renders/Kiara_Adventure_01.mp4` |
| Vista previa ligera (960×540) | `renders/Kiara_Adventure_01_preview.mp4` · `renders/contact_sheet.png` |
| Proyecto Blender horneado (abrir y reproducir) | `renders/Kiara_Adventure_01.blend` |
| Personaje SVG articulado | `renders/kiara_rig.svg` (una pieza por `<path>` con `data-joint` + metadatos de pivotes) |
| Biblioteca de movimientos | `animation/motion/` (curvas, easing, resortes, ciclo de caminata) |
| Biblioteca de expresiones y visemas | `animation/expressions/faces.py`, `components/characters/kiara_design.py` |
| Banda sonora | `assets/soundtrack.wav`, voz en `assets/voice/` |

---

## 1. Requisitos e instalación

* Python 3.13 + **Blender 5.x como módulo** (`pip install bpy`) — o Blender 5.x instalado (`blender -b -P ...`).
* `ffmpeg`, `espeak-ng` (solo para la voz provisional), `numpy` (incluido con bpy).
* Render con **Cycles en CPU** (no requiere GPU). EEVEE también funciona en equipos con GPU.

```bash
pip install bpy
sudo apt-get install -y ffmpeg espeak-ng
```

## 2. Renderizar

```bash
./render.sh --preview   # vista previa 960×540 (~2 s/fotograma en 4 núcleos)
```

```bash
./render.sh             # final 1080p (~7–8 s/fotograma en 4 núcleos CPU ≈ 1 h)
```

Pasos sueltos:

```bash
python3 scenes/scene01_misterio.py --blend-only          # solo construye y hornea el .blend
```

```bash
python3 scenes/scene01_misterio.py --preview --frames=120,230,320   # fotogramas sueltos
```

```bash
python3 components/characters/kiara_svg.py renders/kiara_rig.svg  # exporta el SVG articulado
```

## 3. Arquitectura

```
components/characters/kiara_design.py   ← FUENTE ÚNICA del personaje (paleta, esqueleto, piezas, visemas)
components/characters/kiara_blender.py  ← construye el rig en Blender (empties = huesos, mallas = recortes)
components/characters/kiara_svg.py      ← exporta el mismo personaje a SVG articulado
components/environments/forest.py       ← bosque en 8 planos de profundidad + viento + partículas
animation/rigging/geom.py               ← geometría 2D: splines Catmull-Rom, cápsulas, contornos
animation/rigging/rig2d.py              ← FK jerárquica + IK analítica de 2 huesos
animation/rigging/bl_util.py            ← materiales (plano, degradado, aditivo, máscara de luz) + horneado
animation/motion/curves.py              ← easing (Bézier, back, smooth), pistas con claves, resortes
animation/motion/gait.py                ← ciclo de caminata con fase derivada de la distancia
animation/expressions/faces.py          ← expresiones mezclables (alegre, curiosa, sorpresa, risa…)
scenes/scene01_misterio.py              ← guion de actuación, cámara, luciérnaga, linterna, render
audio/voice.py                          ← voz PROVISIONAL (espeak-ng) + extracción de visemas
audio/mix.py                            ← música original, ambiente, foley sincronizado y mezcla
```

### Principios técnicos aplicados
* **Determinismo:** cada valor depende del número de fotograma; los resortes (follow-through) se
  simulan desde el fotograma 0 y se **hornean** como F-Curves → el render es reproducible.
* **Sin deslizamiento de pies:** la fase de la caminata se calcula a partir de la distancia recorrida;
  durante el apoyo el tobillo es un objetivo fijo resuelto por IK (frenado, retroceso y arranque incluidos).
  El alto se calcula para caer en doble apoyo.
* **Doce principios:** anticipación e inercia al detenerse (inclinación con resorte + aceleración),
  follow-through de orejas, flequillo y cola (resortes alimentados por el movimiento real de la cabeza),
  slow-in/slow-out, arcos, acción secundaria (respiración, parpadeos, cola), exageración controlada (sorpresa).
* **Ojos:** pupilas que siguen objetivos del mundo (luciérnaga, arbusto, sendero), recortadas por un
  anillo de pelaje; párpados con línea de pestañas que se deforma al cerrar; parpadeos naturales.
* **Lip-sync:** envolvente de la voz por fotograma + secuencia de vocales del texto → visemas A/E/O/M.
* **Profundidad real:** cámara en perspectiva y planos a distintas distancias (cielo 150, nubes 100,
  montañas 60, acantilado 24, bosque lejano 16, pradera/cabaña 6, escenario 0–3, primer plano −3.5).
* **Linterna:** haz aditivo con caída + **máscara esférica** que sigue el punto de mira e ilumina solo
  las hojas, el suelo y la roca cercanos. Sin poderes mágicos: solo luz.

### Reutilizar a Kiara en otros episodios
```python
from components.characters.kiara_blender import build
kia = build()                      # crea el rig completo
kia.key(baker, frame, pose)        # pose = {'root':(x,z), 'rot':{...}, 'loc':{...}, 'scale':{...}}
```
Las expresiones (`faces.EXPR`), la caminata (`Gait`) y las curvas son independientes de la escena.

---

## 4. Estado de fuentes y pendientes de validación

| Elemento | Estado |
|---|---|
| Paleta oficial (10 colores) | **Aplicada exactamente** (sección 3 del brief). Sombras/brillos derivados de esa paleta. |
| Diseño de Kiara | Basado en la hoja de modelo (frente/perfiles/tras) y la imagen de grupo proporcionadas. |
| **PDF «Biblia de personajes»** (págs. 2, 8, 18, 23, 24) | **No estaba disponible en el entorno** → no se consultó. Personalidad deducida del brief (alegre, curiosa). |
| **Linterna** (pág. 18) | **Diseño provisional** (cuerpo azul-gris, banda mostaza, botón coral). Validar contra la biblia. |
| **Voz** | **PISTA PROVISIONAL** (espeak-ng `es-419`, voz sintética). Sustituir por actriz o TTS de calidad: grabar `assets/voice/line_01.wav`… y ejecutar `python3 audio/voice.py --from-wavs`; el lip-sync y la mezcla se recalculan. |
| Risa «¡Ja, ja, ja!» | Clip añadido para la acción «Kiara ríe» (no estaba en el guion como diálogo). |
| Música | Original, sintetizada por código (sin derechos de terceros). |
| Motor | Blender (por indicación expresa), en lugar de Remotion. El SVG articulado permite migrar a React/Remotion. |
