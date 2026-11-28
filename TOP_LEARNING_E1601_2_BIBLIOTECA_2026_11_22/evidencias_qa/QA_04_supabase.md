# QA — PDF 04 · Supabase: memoria y bases de datos

**PDF:** `04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2.pdf` · **81 páginas** · 2,0 MB · compilado con `build.py` (WeasyPrint 70) el 23/11/2026.
**Fuente HTML:** `fuentes_editables/guias/04_supabase.html` (generado a partir de `fuentes_editables/guias/_fuentes_04/`: `parts/*.html` + `asm.py`, que inserta el SQL y el Python desde los archivos probados).
**Renders:** `evidencias_qa/render/04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2/` (p-01…p-81, contactos_01…04, enlaces_externos.txt).

## Resultado de compilación
- Advertencias de WeasyPrint: **0**. Enlaces internos rotos: **0**. `<img>` sin alt: 0. Páginas casi vacías: ninguna.
- TOC: 93 entradas; índices cortos de prompts (2: P18, P23), errores (11: E-SB-01…11) y ejercicios (9: X-SB-01…09).
- **Enlaces externos: 20 únicos, todos HTTP 200** (comprobados con curl el 23/11/2026; lista en `enlaces_externos.txt`).

## Extensión (advertencia)
El encargo orientaba 35–50 páginas; el PDF tiene **81**. Causa: el sistema visual es muy aireado (~270 palabras/página; unas 21 000 palabras de contenido, con ~380 líneas de SQL y 4 bloques de Python impresos íntegros). Se recortó de 98 a 81 páginas (se eliminaron duplicados, se fusionaron aperturas de capítulo con `chapter cont` y se quitaron huérfanos); bajar más implicaría quitar SQL probado, tarjetas de error o ejercicios exigidos.

## Verificación de contenido (qué se ejecutó de verdad)
| Verificación | Resultado |
|---|---|
| El SQL impreso en el PDF se extrajo del HTML (`pre.code[data-file]`) y se comparó con los archivos de `sql/` (sin comentarios ni espacios) | Idéntico: 00, 01 (líneas 35-109), 02, 04, 05 |
| 00 impreso + `00b_prueba_simple_aislamiento.sql` en PostgreSQL 16.15 local | **7 PASS / 0 FAIL** |
| 00 → 01 → 02 impresos + `03_pruebas_aislamiento.sql` | **57 PASS / 0 FAIL** |
| 01 + 02 originales (instalación limpia) + 03 | **57 PASS / 0 FAIL** |
| Salida de la consulta de verificación de 02 (5 tablas, `t`, políticas 3/3/2/2/2) y de 00 (2 tablas, `t`) | Reproducida; es la que se imprime en la guía |
| `04_ejercicio_b_resumen_dashboard.sql` (nuevo): como `service_role` devuelve totales por día; como `authenticated` → `permission denied for function` | Probado local |
| `05_importacion_csv_catalogo.sql` (nuevo) + `\copy`: CSV correcto 3 filas; id duplicado → 23505; precio "abc" → 22P02; precio negativo → 23514; sin filas parciales | Probado local |
| Extractos de `memoria.py` impresos: comparación AST con el original (sin docstrings) — `check_ast.py` | **Todas IGUAL** (8 funciones) |
| Control negativo 49/57 y resto de escenarios E1–E5 | Citados de `evidencias_qa/supabase_sql_pruebas.md` (no re-ejecutados todos; E2/E3 sí) |

Archivos nuevos creados para esta guía: `sql/04_ejercicio_b_resumen_dashboard.sql`, `sql/05_importacion_csv_catalogo.sql`, `sql/datos_catalogo_demo_ejemplo.csv`, `recursos_visuales/capturas/supabase_dashboard_signin_recorte.png` (recorte real de la captura de sign-in para omitir la reseña de terceros; sigue siendo captura real, sin cuenta).

## QA visual (con Read sobre los PNG)
Revisado: portada, TOC (3 pp.), 4 hojas de contactos completas, p. 28-29 y 33 (bloques SQL), 39 (resultados de verificación y tabla), 78 (glosario), 80 (rescate) y 81 (créditos). Iteraciones: 3 rondas de compilación y medición automática de relleno por página.
Defectos corregidos: 7 páginas con 1–3 líneas huérfanas (fuente oficial o fila de tabla sola), figura de arquitectura que dejaba media página vacía (ahora `narrow`), páginas de índice desbordadas, líneas de SQL >90 columnas (reajustadas sin cambiar el código; verificado por ejecución), comentarios de SQL >88 caracteres reajustados.

## Verificación de texto (`pdftotext`)
Sin nombres de alumnos (se buscaron los nombres que aparecen en la transcripción y usuarios/URLs personales), sin `sk-or-v1-`, `eyJ…` ni claves reales, sin TODO/lorem. Las apariciones de «confirmado» son del estado `confirmado` del esquema, del rechazo probado y de la regla «nunca confirmado sin escritura validada». Las variables `{{…}}` de P18/P23 se explican en tablas.

## Defectos restantes
- Páginas con relleno bajo (<60 %) son finales de capítulo (pp. 10, 25, 42, 75, 77, 79); sin huecos intermedios graves.
- Algunas tarjetas de error y tablas empiezan cerca del final de página y saltan a la siguiente (comportamiento del sistema).
- Los comentarios del SQL van sin acentos (como los archivos probados; se explica en la guía).

## PENDIENTE DE COMPROBAR (marcado en la guía)
1. Todo contra un **proyecto Supabase real** (SQL Editor, Data API, JWT firmados, anonymous sign-ins, Logs); no hubo cuenta. Pantallas con sesión → esquemas rotulados, sin capturas inventadas.
2. Etiquetas exactas de New project, Connect / Settings > API Keys, Authentication > Anonymous.
3. Botón «Google» en sign-in (la captura de hoy muestra GitHub, ChatGPT, SSO y correo).
4. Ventana de restauración de proyectos pausados (1 año en texto vs 90 días en imagen de la doc) y tiempo de reactivación.
5. Región recomendable desde México (no figura en la lista) y latencia real.
6. `pg_cron`, limpieza de usuarios anónimos en `auth.users` real, importación CSV desde el panel, llamada de la función del ejercicio B por la Data API real.
7. Recuperación de cuenta ante «credencial no válida» (causa: hipótesis).
