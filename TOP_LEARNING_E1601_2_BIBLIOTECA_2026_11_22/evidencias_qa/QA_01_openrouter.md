# QA · Guía 01 — OpenRouter desde cero

**PDF:** `01_OPENROUTER_DESDE_CERO_E1601_2.pdf` · **Fuente:** `fuentes_editables/guias/01_openrouter.html` (generada con `fuentes_editables/guias/01_openrouter_src/main.py` + módulos `c0…c9.py`; ejecutar `python3 main.py` y luego `build.py`).
**Compilación:** 28/11/2026 · WeasyPrint 70 · A4 · PDF etiquetado, texto seleccionable, metadatos (título, autor, palabras clave), fuentes Inter / JetBrains Mono embebidas.

## Resultado de `build.py`
- **Páginas: 69** (objetivo orientativo 30–45; ver «Extensión»).
- Advertencias de WeasyPrint: **0**. Enlaces internos rotos: **0**. Imágenes sin `alt`: 0. Páginas casi vacías: ninguna.
- 16 URL externas únicas, todas oficiales de OpenRouter (`evidencias_qa/render/01_OPENROUTER_DESDE_CERO_E1601_2/enlaces_externos.txt`). **No se verificó su respuesta HTTP una por una**: el contenido citado se contrastó con las páginas `.md` oficiales el 23/11/2026 (ver `research/openrouter.md`).

## Contenido (capítulos de la §5 del megaprompt)
| # | Capítulo | Págs. aprox. |
|---|---|---|
| — | Portada, contenido, «Cómo usar esta guía» (etiquetas, tarjeta roja, qué se verificó) | 1–5 |
| 01 | Qué es OpenRouter (proveedor, modelo, endpoint, token, web vs API, no se «instala») | 6–10 |
| 02 | Registro y API key (nombre, límite, caducidad, revocación, rotación, «si ya la expusiste», correcciones de clase) | 11–16 |
| 03 | Modelos gratuitos en vivo (`:free`, `openrouter/free`, límites oficiales, 429, foto del 23/11/2026, advertencia de respaldo de pago) | 17–23 |
| 04 | Arquitectura segura (`.env`, `.env.example`, `.gitignore`, privacidad: API en nube ≠ local, ZDR) | 24–28 |
| 05 | Tutorial: Python, `curl.exe`, PowerShell; backend FastAPI de Puerto A&M; prompt P09 | 29–37 |
| 06 | Dos asistentes + `soul.md` A (dentro de P08) y B (Anexo B completo); P08 | 38–48 |
| 07 | Diagnóstico: matrices por HTTP y por síntoma, 401 reales, tarjetas de error, P14 y P12 | 49–56 |
| 08 | Ejercicio respaldada/no respaldada con registros, P10, 6 prácticas graduadas | 57–62 |
| — | Checklist, mini evaluación (6) con soluciones, índices, referencias, glosario, rescate, créditos | 63–69 |

Prompts íntegros incluidos: **P08 (P-OR-02, con `soul_analista.md` completo), P09 (P-OR-01), P14 (P-OR-04), P12 (P-OR-05), P10 (P-OR-06)** y el **Anexo B completo (P-OR-03)**; P17 referenciado (publicado en el índice de prompts y la guía maestra). Tarjetas de error E-OR-01…07; ejercicios X-OR-01…06.

## Revisión visual (Read sobre PNG)
Revisadas: portada, TOC (2 págs.), «Cómo usar», apertura de cap. 1, págs. 9–12 (arquitectura, cap. 2), 17–23 (cap. 3: tablas, código, terminal, figura de fallback), 31 y 37 (código/terminal), 42 y 48 (prompt P08 y Anexo B), 49, 52, 53 (tablas HTTP, 401, tarjetas), 61 (ejercicios), 64, 67, 68, 69 (quiz, glosario, rescate, créditos) y las hojas de contactos. Una pasada por todas las miniaturas tras cada compilación (iteraciones: 6 compilaciones completas).

## Defectos corregidos
1. Longitud inicial 82 págs. → 69: se eliminaron capturas redundantes (límites, modelos gratis, privacidad, autenticación), la copia duplicada del `soul.md` del analista (ya íntegro dentro de P08), extractos de código repetidos y 3 tarjetas de error cubiertas por las matrices.
2. Huecos >35 % de página y tabla de 2 filas partida: tablas pequeñas envueltas en `.keep`; reordenado de capítulos 1, 3 y 7 (figura alta de depuración colocada tras las matrices); recortes para eliminar páginas con 1–2 elementos sueltos (fin de cap. 3, 4, 5 y «Cierre»).
3. Prefijos duplicados en la mini evaluación («A) A)», «1. P1») y texto que prometía un extracto de código eliminado.
4. Filtro del script de modelos gratis: excluye *previews* de audio con precio 0 sin `:free` (`google/lyria-3-*`), tras comprobarlo contra el catálogo en vivo.
5. Nota sobre las variables `{{ASÍ}}` de los prompts (sustituir antes de pegar, incluidas las llaves).

## Defectos restantes / limitaciones
- **Extensión 69 págs. (> 45 orientativas).** Motivo: los prompts íntegros solicitados (P08+soul A, P09, P10, P12, P14) y el `soul.md` B suman ≈ 17 págs. de texto monoespaciado, más código probado y matrices. Si el coordinador prefiere ≤ 50, mover P10/P12/P14 al índice de prompts y dejar referencias.
- Huecos de 37–44 % solo en finales de capítulo (págs. 10, 16, 19, 37, 62 y 67) y en la TOC; son consecuencia de que cada capítulo abre página nueva y de que figuras, callouts y tarjetas no se parten.
- Bloques de código largos (`chat_minimo.py`) se parten entre páginas (comportamiento `.split` del sistema visual).
- El pie de las páginas de P08/Anexo B muestra el título corrido en dos líneas (encabezado largo); cosmético.

## Verificación de texto (`pdftotext`)
- Nombres de alumnos: **0** (solo aparece el profesor, Kevin Daniel Martínez Orozco). Códigos A–J usados: Alumna D, Alumna H, Alumno F.
- `sk-or-v1-`: solo placeholders `XXXXXXXX…` / prefijo del formato; ninguna clave real.
- «confirmad…»: solo en reglas negativas del `soul.md`, tarjetas de error y ejemplos «respuesta que engaña / honesta».
- Sin `TODO`, `lorem`, trycloudflare, `*.github.io`, codespaces ni `vercel.app`. `{{…}}` solo como variables de los prompts, explicadas.

## Qué se verificó y qué no (23–28/11/2026)
**Verificado con ejecución real:**
- Catálogo público de modelos (477 de texto; 13 `:free`/router tras filtro) y `/models/{id}/endpoints` (200/404).
- Errores 401 reales con clave falsa y sin clave (sin cookie, «User not found.»), tanto con `curl` como con `chat_minimo.py`.
- `listar_modelos_gratis.py`, `chat_minimo.py` (nuevos en `kit_referencia/openrouter/`): 200 contra servidor simulado local, 401 contra OpenRouter real, salida 1 sin clave.
- `git check-ignore -v .env`, `git status --short`, `git grep -n "sk-or-"` (positivo y negativo) en un repositorio temporal.
- Lógica 429/404/402/403/503/200-con-error: 9/9 contra servidor simulado (`test_mock_errors.py`, no es OpenRouter).
**PENDIENTE DE COMPROBAR (marcado en el PDF):** respuesta 200 real de un modelo (exige clave válida; ejercicio X-OR-03); 402/403/429/5xx reales; registro Google/GitHub/correo y pantalla «Keys» (requieren sesión; esquema rotulado); ajustes de privacidad/ZDR; código HTTP al filtrar proveedores; «clave visible una sola vez» en claves normales; **todos los comandos PowerShell en Windows real**; `Invoke-RestMethod` con acentos; prompts P08–P14 contra OpenCode/Claude Code.
- Imágenes: 1 captura real (home), 1 captura real de ficha de modelo, 1 captura del kit local (asistente sin clave); esquemas rotulados «Ilustración esquemática». Nuevos SVG: `ciclo_vida_api_key.svg`, `fallback_modelos_free.svg` (alt en `ALT_TEXT.md`; generador `design/gen_diagramas_01.py`).
