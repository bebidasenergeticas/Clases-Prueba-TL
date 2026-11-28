# QA · PDF 05 — Guía maestra de la clase completa

Fecha de producción y QA: 23–28/11/2026 · Archivo: `05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf` · **140 páginas** (A4), texto seleccionable, PDF etiquetado, metadatos (autor Kevin Daniel Martínez Orozco · Top Learning).

Fuente: `fuentes_editables/guias/05_guia_maestra.html` (generado). Fuentes reproducibles: `fuentes_editables/guias/05_src/` (`build_05.py`, `head.html`, fragmentos `f00…f15_*.html`). El script inyecta los prompts P01–P25 desde `00_INDICE_DE_PROMPTS.md` y el menú desde `kit_referencia/menu_demo.json`. Compilación: `python3 05_src/build_05.py && cd design && python3 build.py ../guias/05_guia_maestra.html ../../05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf`.

## Resultado de la compilación
- Advertencias de WeasyPrint: **0**. Enlaces internos rotos: **0**. Imágenes sin `alt`: 0. Páginas casi vacías (detector de `build.py`): ninguna.
- 29 URLs externas únicas (lista en `evidencias_qa/render/05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22/enlaces_externos.txt`).
- TOC con números de página (3 págs.), marcadores PDF. Los 24 prompts con caja y la ficha P25 se localizan por el «Mapa de prompts» (con enlaces) y por el índice corto `toc-mini`; los encabezados `h2` de P01–P25 están marcados `no-toc` para que la TOC no pase de 3 páginas.

## Cobertura de la especificación (§9 + PROMPT 5)
Mensaje del profesor (firmado, redactado a partir de promesas reales) · objetivos · ruta de lectura 05→01→02→03→04 · línea de tiempo (SVG + tabla de 17 intervalos) · fundamentos (Karpathy, hitos, opiniones marcadas, metaprompting + receta + plantilla) · Práctica 1 (paso 0, P02/P03, KPIs reales del kit, auditoría, pruebas de edición, bloqueo sin universalizar, refactor, varios Excel) · chat anclado, soul.md, OpenRouter, P08–P13 · Práctica 2 (MVP sin n8n por 01:44:17, P04/P05 con SVG n8n, P14–P17, menú DEMO completo de 20 platillos, pruebas, memoria, estado realizado/previsto) · memoria con Supabase y Pages (P18–P20) · Claude Code/Vercel (P21–P24) · soporte y P25 · preguntas A–J · arquitectura de 4 niveles + tabla de responsabilidades con analogía · matriz de 16 fallos priorizada + flujo + 6 tarjetas de error · aclaraciones técnicas · apéndice éxito/demo/proceso · tarea prometida · prácticas, checklist, autoevaluación (6 preguntas con soluciones), rúbrica · referencias · glosario · 6 rutas de rescate de 15 min (00:27, 00:50, 01:11, 01:44, 02:09, 02:35/03:06) · créditos.

## Qué revisé visualmente
- Las **6 hojas de contactos** completas (versión de 146 págs. y, tras los arreglos, la hoja final) y portada, TOC (3 págs.), último de rescate y créditos.
- Páginas sueltas (≥ 25 a 55–75 dpi, en montajes): 1, 2–3, 9, 13–15, 18, 21, 23, 27–32, 43–47, 52, 56, 60, 64, 77–79, 108–113, 121–122, 127–128, 136–137, 145–146.
- Detector automático de huecos (último píxel de contenido por página) tras cada compilación.

## Defectos corregidos
1. **Texto copiable corrupto (defecto del sistema visual):** JetBrains Mono con ligaduras hacía que `pdftotext` extrajera `}}` como `{}` y `//` como `{/` (rompe copiar/pegar de prompts con `{{VARIABLES}}` y URL). Se añadió al final de `design/theme.css` una regla que desactiva `liga` y `calt` solo en monoespaciada. Resultado: 0 apariciones de `{}`; `https://` y `{{PUERTO}}` se extraen bien. **Impacto cruzado:** las otras 4 guías compiladas antes de este cambio conservan el defecto; conviene recompilarlas.
2. Huecos grandes por figuras que no cabían (línea de tiempo, n8n, arquitectura 4 niveles, flujo seguro de API key, modelo de datos, localhost/Pages/Vercel, flujo de depuración): pasaron a `figure narrow`.
3. Páginas casi vacías por colas de 1–2 filas de tabla o de un ejercicio (caps. 3, 5, 9, 12, referencias, glosario): se compactaron textos y se reordenó; ya no hay páginas con < 10 % de contenido salvo finales de capítulo.
4. Etiquetas de campos de prompt empezaban en minúscula tras la negrita: se capitalizan automáticamente; se eliminó «Cuándo usarlo» (redundante) y los campos vacíos de P02.
5. TOC de 4 a 3 páginas (prompts `no-toc`).
6. Se descartó (y borró) una captura propia de la landing mínima del kit porque mostraba un menú de 3 platillos distinto del menú DEMO único.

## Verificación de texto (pdftotext)
- Nombres y apellidos de todos los asistentes que figuran en la transcripción y el chat, `trycloudflare`, `codespaces`: **0**. Solo aparecen los enlaces del profesor `asternodelab.github.io` y `puerto-am-landing-eduvo1.vercel.app`, rotulados «ejemplo histórico; puede no estar disponible».
- Secretos (`sk-or-v1-…` reales, `eyJ…`, `ghp_`): **0** (solo patrones de búsqueda dentro de prompts).
- «confirmad»: todas las apariciones son reglas del soul/prompts («nunca digas confirmado») o ejemplos de lo que NO debe hacer el asistente.
- `TODO`/`lorem`: 0 (coincidencias de «todo» en castellano). Las `{{VARIABLES}}` son las de los prompts y están explicadas en «Convenciones».
- **Integridad de prompts:** de 658 líneas no triviales de los bloques de P01–P25, 648 aparecen idénticas en el PDF y las 10 restantes solo fallan por el encabezado/pie de página insertado en un salto de página (la primera mitad de la línea sí está). Los prompts se copiaron íntegros del índice, sin resumir.

## Evidencia usada y qué se verificó
- KPIs reales ($116,860; 154 pedidos; $758.83; 65.8 %; 26 pytest) de `evidencias_qa/dashboard_kpis_pruebas.md`; capturas reales `kit_dashboard_local.png` y `kit_dashboard_chat_sin_key.png`; `kit_excel_vista_previa.png` presentada como **render desde el archivo, no captura de Excel**.
- **Verificado por mí el 23/11/2026** sobre una copia del Excel del kit con `kpis.py`: cantidad 2→3 en F5 (+$45, unidades 689), pedido nuevo PED-0171 (ventas $117,195, pedidos 155, unidades 691) y `id_venta` repetido detectado sin doble conteo.
- Datos de OpenRouter, Supabase (57/57 RLS en emulación local), Vercel (kit local), GitHub y OpenCode citados de las notas de investigación y evidencias de la biblioteca (verificadas 23/11/2026).

## Defectos restantes y advertencias
- **Extensión: 140 págs. (orientación 70–110).** El exceso lo causan los 24 prompts íntegros (≈ 60 págs.) más las fichas; no se recortó contenido obligatorio. Hay varias páginas de cierre de capítulo con huecos de 40–65 % (11, 18, 43, 105–111) por figuras grandes o fin de capítulo.
- Dentro de cada prompt, el texto de la ficha repite el título del `h2` y el de la caja (aceptado para navegación).
- El cap. 5 y el cap. 3 muestran un `h2` numerado seguido inmediatamente del `h2` sin número del prompt (diseño intencional: la TOC lista el bloque, no el ID).

## PENDIENTE DE COMPROBAR (declarado en el PDF)
- Hitos de Karpathy (ensayo «Software 2.0» 2017; mensaje en X de feb. 2025; charla «Software 3.0» jun. 2025): **x.com y medium.com no eran accesibles desde el entorno**; se rotulan PENDIENTE DE COMPROBAR. «Bem Mats» y «ingeniería agéntica» no se identificaron.
- Bloqueo real de Excel en Windows (solo simulado); llamada real 200/402/429 a OpenRouter; despliegue real en Vercel; Supabase real; existencia y salida de `opencode auth list`; planes/precios/límites vigentes; nombres de modelos dichos en clase.
- Ningún prompt mejorado se ejecutó de punta a punta contra OpenCode o Claude Code.
- Las referencias cruzadas a las Guías 01–04 son por tema (no por capítulo) porque esas guías no existían al redactar; si sus capítulos tienen nombres fijos, convendría afinarlas.
- `supabase.com/pricing`, `openrouter.ai/pricing` y `docs/deployment-protection` están citados como páginas oficiales existentes (capturas del 23/11/2026), pero no se releyó su contenido para esta guía.
