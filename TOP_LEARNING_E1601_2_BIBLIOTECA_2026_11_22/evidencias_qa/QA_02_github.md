# QA · PDF 02 — GitHub Web y CLI desde cero

Fecha de compilación y QA: 23/11/2026 (con repaso final posterior). Entregable: `02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2.pdf`.
Fuente editable: `fuentes_editables/guias/02_github.html` (ensamblada desde fragmentos; los prompts P13, P19 y P21 se copiaron íntegros de `00_INDICE_DE_PROMPTS.md`, ajustando solo el salto de línea a ≤ 86 caracteres).

## Resultado de compilación
- **Páginas: 81** (más de la extensión orientativa de 30–45; ver «Desviación»).
- Advertencias de WeasyPrint: 0. Enlaces internos rotos: 0. `<img>` sin alt: 0. Páginas casi vacías: ninguna.
- 56 URL externas únicas (`render/02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2/enlaces_externos.txt`): las 56 respondieron HTTP 200 con `curl` el día del QA (incluye docs.github.com, cli.github.com, raw.githubusercontent.com y vercel.com).
- PDF etiquetado, metadatos (título, autor, asunto, palabras clave) correctos. Texto seleccionable.

## Contenido nuevo creado para esta guía
- Kit probado `fuentes_editables/kit_referencia/github_pages_demo/` (landing estática de Puerto A&M, sin claves, chat de reglas rotulado; JS verificado con `node --check`; servido con `python -m http.server` y HTTP 200; `git init`/commit y búsqueda de patrones de secreto: ninguna).
- Captura real de ese kit en localhost: `recursos_visuales/capturas/kit_github_demo_estatica_localhost.png`.
- Recortes (parte superior) de las capturas `github_*.png` como `*_recorte.png`; los originales se conservan.
- Tres SVG originales (`github_cuatro_codigos`, `flujo_gh_auth_login`, `flujo_local_a_pages`) generados con `design/gen_diagramas_guia02.py`; alt text añadido a `ALT_TEXT.md`.

## Revisión visual (render a 80 dpi, pares de páginas con Read)
Revisé portada, TOC (3 págs.), y todos los pares de páginas 7–82 de la versión intermedia, y volví a revisar tras los cambios: TOC final, págs. 14–15, 33–34, 72–77 y las últimas. Incluye páginas densas (tablas E1–E20, prompts largos P13/P19/P21), de código/terminal (capítulos 5–8, salidas reales), de tablas, figuras, esquemas y capturas, y las tres últimas (rescate, créditos).

Defectos encontrados y corregidos:
1. Leyendas de tabla (`caption`) huérfanas al pie de página → convertidas a `h4` previo.
2. Letras duplicadas en el quiz («A) A. …») → quitadas las letras manuales.
3. Tabla de errores con columna «Causa» estrecha y otras tablas con anchos erráticos → anchos en porcentaje.
4. Páginas casi vacías por desbordes de 1–3 líneas (págs. de checklist, glosario, aclaraciones, tutorial) → recortes de texto; ejercicios con `keep` para no partirse.
5. Figura «cuatro códigos» dejaba un hueco de ~35 % → tabla antes de la figura.
6. Comando `gh repo create` partido por el ancho del terminal → prompt `PS>` corto.
7. Ligaturas `=>` de JetBrains Mono (se veía «⇒») en `script.js` → funciones clásicas en el kit.
8. Opción 3 del instalador de Git: nombre inventado → corregido con el texto real de `install.iss` (copia local del instalador oficial). Citas de clase ajustadas a la literalidad (chat) o marcadas como normalizadas (transcripción).
9. Capturas recortadas para no consumir una página cada una.

## Verificación de texto (`pdftotext`)
- Nombres de alumnos, usuarios/URLs de alumnos (`*.github.io`, trycloudflare, codespaces): **0 coincidencias**. Solo códigos Alumna/Alumno A–J.
- Claves reales (`sk-or-v1-…`, `sb_secret_…`, `ghp_`, JWT): 0. Solo patrones citados en los prompts como cadenas de búsqueda y placeholders.
- «confirmad»: 0. «lorem»: 0. `{{…}}`: solo variables de los prompts, explicadas en el capítulo 11 (tabla «Variables sustituibles»).

## Qué se verificó de verdad y qué no
Verificado con ejecución (23/11/2026, Linux, git 2.43.0, gh 2.89.0; ver `github_pruebas.md`): `.gitignore` + `.env`, `git check-ignore`, `.gitignore` tardío + `git rm --cached`, `remote origin already exists`, push rechazado (remoto *bare* local), `Author identity unknown`, `gh` sin sesión (`gh auth status`, `gh repo create`), kit estático. Contraste de flags de `gh` con el manual en línea.

PENDIENTE DE COMPROBAR (marcado en el PDF):
- `gh auth login` real, texto exacto de éxito, creación real de repositorio, activación real de Pages, 2FA real (no se inició sesión en ninguna cuenta).
- Instalación en Windows real (winget, MSI, instalador de Git, PATH, `Get-Command`); flags exactos de `winget install --id Git.Git`.
- Textos exactos de error: nombre de repositorio ocupado, `--push` sin commits, `Permission to X denied`, mensaje de PowerShell en español, restricción temporal vista por el Alumno F.
- `gh api … /pages` (activar Pages por API), GitHub Desktop, afirmaciones sobre OpenCode/Claude Code (celular, planes, `opencode auth list`).
- Capturas de `github.com/signup`, `git-scm.com` y pantallas con sesión: no obtenidas; sustituidas por esquemas rotulados «Ilustración esquemática; la interfaz puede variar» y capturas reales de documentación pública.

## Defectos restantes
- **Extensión: 81 páginas** frente a 30–45 orientativas. La tipografía del sistema visual (~240 palabras/página, ~20 000 palabras de contenido) y el alcance pedido (dos rutas autónomas, E1–E20 con salidas reales, 3 prompts íntegros, tutorial, ejercicios, rúbrica) la elevan. Se recortó redundancia (−16 págs. respecto del primer borrador de 97); un recorte adicional exigiría quitar contenido requerido.
- Finales de capítulo con 25–55 % de página en blanco (págs. 20, 27, 37, 44, 47, 71, 78): inherentes a que cada capítulo empieza en página nueva.
- La TOC ocupa 3 páginas (incluye subtítulos h2).
- Algún bloque `.sources` con URL larga se parte en dos líneas (legible).
