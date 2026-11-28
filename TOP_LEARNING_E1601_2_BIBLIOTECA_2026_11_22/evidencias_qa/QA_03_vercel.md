# QA · PDF 03 — Vercel: despliegue desde cero

Fecha: 23/11/2026 (producción) · PDF: `03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2.pdf` · Fuente: `fuentes_editables/guias/03_vercel.html` (generada por partes; el HTML final es autosuficiente).

## Resultado de compilación
- **76 páginas** (77 antes de la auditoría cruzada del 28/11/2026) (A4), 14 capítulos + índices, checklist, mini evaluación (6 preguntas con soluciones), glosario (27 términos), referencias, página «Si te atoras» y créditos.
- `build.py`: 0 advertencias de WeasyPrint, 0 enlaces internos rotos, 0 `<img>` sin `alt`, 0 páginas casi vacías; 59 entradas de TOC (2 páginas); 37 URL externas únicas.
- Metadatos: título, autor (Kevin Daniel Martínez Orozco · Top Learning), 76 páginas, texto seleccionable.
- **Extensión: 76 páginas, por encima del rango orientativo de 30–45.** Causa: cubre todos los imprescindibles (≈25 temas) y el sistema visual no parte callouts, tarjetas, figuras ni pasos (≈20 % de aire). Se redujo de 89 a 77 (recortes de capturas, fusión de tarjetas de error de 14 a 12, capítulos `cont`, tablas con anchos explícitos). Si se quiere un PDF más corto, candidatos a quitar: P-VC-02 (rediseño, solo contexto), capítulo 14 y referencias.

## Qué se revisó visualmente (Read sobre renders)
Portada y TOC; «Cómo usar»; capítulo 1 (timeline, tabla de estado, aclaraciones); capítulo 2 (tabla de conceptos); capítulo 3 (tabla 5 columnas); código de `app.py` (2 bloques con partición); tarjetas de error; tablas de resultados reales; tabla Hobby; guion de pruebas; prompts P-VC-03/P-VC-04 (tabla con cabecera repetida); checklist, mini evaluación y créditos. Además las 4 hojas de contactos (`evidencias_qa/render/03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2/`).

## Defectos corregidos durante la iteración
1. TOC de 3 páginas con una línea huérfana → `no-toc` en h2 menores (2 páginas).
2. Tablas con anchos parciales mal repartidas (WeasyPrint ignora anchos parciales) → anchos explícitos en todas las columnas; se detectó y corrigió un fallo propio (la expresión regular también tocaba `<thead>`).
3. Capturas reales a 100 % de ancho (≈40 % de página) → recortes (`*_recorte.png`, marcados «Recorte» en el pie); la captura de FastAPI se retiró.
4. Encabezado «Aclaraciones técnicas posteriores» huérfano y caption de tabla separada de su tabla → saltos de página puntuales.
5. Mini evaluación empezando a pie de página con una sola pregunta → capítulo en página nueva.
6. Citas entrecomilladas que no eran literales («que la API viaje») → reformuladas; preguntas de alumnos parafraseadas, sin comillas.
7. URL larga de Supabase que partía la palabra en el recuadro de fuentes → texto abreviado.
8. Se creó un SVG nuevo (`recursos_visuales/diagramas/vercel_excel_local_vs_function.svg`, con alt en `ALT_TEXT.md` añadido al final). **Aviso:** si alguien vuelve a ejecutar `design/gen_diagramas.py`, `ALT_TEXT.md` se regenera y esa entrada se perderá (el SVG no se toca); script de origen en el scratchpad (`v3/gen_excel_fn.py`).

## Defectos restantes (menores)
- Varias páginas con 25–45 % de espacio en blanco al final de capítulo o antes de un bloque no partible (p. ej. fin del capítulo 1, tras «Cómo usar»).
- Bloques de código de `app.py` se parten entre páginas (comportamiento `.split`).
- El prompt se hard-wrapa a 86 columnas; el texto copiado conserva saltos de línea a mitad de frase (inocuo para el modelo).
- Los prompts originales (P21, P22, P24) conservan los acentos graves de Markdown (`…`) tal como están en `00_INDICE_DE_PROMPTS.md`.

## Verificación de texto (pdftotext)
- Sin nombres de alumnos (solo Alumna D, Alumna E, Alumna H, Participante G); sin URL de alumnos, trycloudflare, codespaces ni `*.github.io` personales; sin `sk-or-v1` reales; sin TODO/lorem. «confirmad*» aparece solo en advertencias («no digas confirmado sin escritura validada»). `{{VARIABLES}}` solo en prompts y explicadas en la tabla del capítulo 13.
- El enlace histórico del profesor se menciona sin URL («ejemplo histórico de la clase; puede no estar disponible»).

## Verificado vs. pendiente
- Verificado en esta producción: renders y texto del PDF; 4 URL de Vercel respondieron 200 (fastapi, environment-variables, deployment-protection, legal/terms) vía `curl` el 28/11/2026 (las 37 URL externas salen de `research/vercel.md`, leídas el 23/11/2026; no se volvió a comprobar cada una). Los resultados de pruebas citados son los **reales y locales** de `evidencias_qa/vercel_pruebas.md`.
- **PENDIENTE DE COMPROBAR** (marcado en el PDF): ningún despliegue real en Vercel; respuesta real de un modelo de OpenRouter con clave válida; `GET /api/chat` (405 vs 404) en Vercel; causa real del login en clase / valor por defecto de Deployment Protection; sintaxis de `curl.exe` en Windows; `VITE_`; condiciones legales de Hobby («Your Content»), ejemplos de uso justo, precios de dominios y DNS concreto; rate limiting del endpoint; persistencia con Supabase desde Vercel.
- No hay capturas con sesión: pantallas internas son esquemas rotulados; las 3 capturas reales son recortes de páginas públicas (registro, variables de entorno, Deployment Protection; esta última es la documentación, no la pantalla de login).
- Prompts nuevos P-VC-03 (auditar credenciales) y P-VC-05 (auditar despliegue) son COMPLEMENTO DEL PROFESOR y no se ejecutaron contra Claude Code; P21/P22/P24 se copiaron íntegros de `00_INDICE_DE_PROMPTS.md` (IDs en esta guía: P-VC-01, P-VC-02, P-VC-04).
