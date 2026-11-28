# Prompts independientes para regenerar cada PDF

**Biblioteca E1601.2 · Clase del 22/11/2026 · Verificación técnica de esta edición: 23/11/2026**

Usa estos prompts cuando quieras **regenerar o actualizar una sola guía** sin rehacer la biblioteca completa. Cada prompt es autónomo. Todos asumen que la herramienta (Claude Code u otra con acceso a archivos y terminal) tiene abierta la carpeta `TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/` y, cuando se indique, la transcripción y el chat de la clase.

> **Reglas comunes que ya van dentro de cada prompt:**
> - Los nombres de los alumnos se anonimizan con los códigos A–J.
> - No se escriben claves reales.
> - Los datos de Puerto A&M son SIMULACIÓN ACADÉMICA.
> - Lo que no pueda verificarse se marca como PENDIENTE DE COMPROBAR.
> - Las pantallas que requieren iniciar sesión se dibujan como esquemas rotulados, nunca como capturas inventadas.
> - Los PDF se compilan con `fuentes_editables/design/build.py`, que usa WeasyPrint.

**Fuentes canónicas de la biblioteca (léelas antes de escribir):**
- **Mapa y cronología:** `00_MAPA_DE_FUENTES_Y_CRONOLOGIA.md` (cronología, preguntas, afirmaciones a aclarar, tarea).
- **Prompts:** `00_INDICE_DE_PROMPTS.md` (P01–P25 y los dos `soul.md`).
- **Investigación oficial:** `fuentes_editables/research/` (OpenRouter, GitHub, Vercel, Supabase), con URL y fecha.
- **Código, SQL y menú:** `fuentes_editables/kit_referencia/` (código probado), `fuentes_editables/sql/` (SQL probado) y `fuentes_editables/kit_referencia/menu_demo.md` (menú DEMO único).
- **Diseño:** `fuentes_editables/design/README_COMPONENTES.md` (contrato HTML de componentes).
- **Visuales y evidencias:** `recursos_visuales/` (diagramas SVG y capturas reales) y `evidencias_qa/` (resultados reales de pruebas).

---

## PROMPT 1 — Regenerar `01_OPENROUTER_DESDE_CERO_E1601_2.pdf`

```text
Actúa como diseñador instruccional para adultos sin programación, ingeniero de integración de APIs y
editor de manuales técnicos premium. Trabaja en la carpeta TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/.

OBJETIVO: actualizar y recompilar la guía fuente fuentes_editables/guias/01_openrouter.html y producir
01_OPENROUTER_DESDE_CERO_E1601_2.pdf.

ANTES DE ESCRIBIR:
1. Lee fuentes_editables/design/README_COMPONENTES.md, 00_MAPA_DE_FUENTES_Y_CRONOLOGIA.md (bloque OpenRouter
   ~01:03–01:45), 00_INDICE_DE_PROMPTS.md (P08, P09, P10, P12, P14, P17 y Anexos A y B) y
   fuentes_editables/research/openrouter.md.
2. Re-verifica HOY en la documentación oficial (https://openrouter.ai/docs) los límites de modelos
   gratuitos, la creación de API keys (nombre, límite de crédito, caducidad, revocación), los códigos de
   error y las políticas de datos. Consulta en vivo https://openrouter.ai/api/v1/models y guarda la lista
   de modelos con precio 0 en evidencias_qa/ con la fecha. Actualiza cada fecha "verificado" que cambie.

CONTENIDO OBLIGATORIO: conceptos (API, API key, endpoint, modelo, proveedor, token, router); registro y
API key con esquema rotulado; modelos gratuitos consultados en vivo (nunca un modelo fijo "para siempre");
arquitectura segura navegador → backend → OpenRouter con .env.example vacío; código probado de
fuentes_editables/kit_referencia/openrouter/; dos asistentes separados (analista del Excel con cálculos
deterministas; anfitrión del restaurante con el menú DEMO) con sus soul.md completos y la aclaración de que
soul.md es una convención del proyecto, no un estándar ni una medida de seguridad; matriz de errores
401/402/403/404/408/429/5xx/CORS/"pendiente de conexión"/alucinación; ejercicio con una pregunta
respaldada y otra no respaldada verificado por logs.

CORRECCIONES QUE DEBEN APARECER COMO "ACLARACIÓN TÉCNICA POSTERIOR": nunca pegar claves en chats, prompts,
frontend, capturas o GitHub (si ocurrió: revocar y rotar); usar una API en la nube no es procesamiento local
ni garantiza que los datos no se usen para entrenar (revisar las políticas del router y del proveedor);
OpenRouter no se "instala", se usa vía web y API.

FORMATO: patrón problema → concepto → pasos → prompt → prueba → errores → plan B; etiquetas EN CLASE /
PROMPT MEJORADO / COMPLEMENTO DEL PROFESOR / ACTUALIZACIÓN EXTERNA / DEMO SIMULADA / PENDIENTE DE COMPROBAR;
glosario, mini evaluación con soluciones, checklist y página "Si te atoras, haz esto". Alumnos solo como
códigos A–J. Ninguna clave real.

ENTREGA: compila con `python3 fuentes_editables/design/build.py fuentes_editables/guias/01_openrouter.html
01_OPENROUTER_DESDE_CERO_E1601_2.pdf`, corrige todas las advertencias, revisa visualmente las páginas
renderizadas en evidencias_qa/render/ (portada, TOC, páginas densas, finales) y actualiza
evidencias_qa/QA_01_openrouter.md. No respondas con un resumen: entrega el PDF.
```

## PROMPT 2 — Regenerar `02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2.pdf`

```text
Actúa como profesor técnico de Git/GitHub para principiantes en Windows, autor de guías visuales y
responsable de QA. Trabaja en la carpeta TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/.

OBJETIVO: actualizar y recompilar fuentes_editables/guias/02_github.html y producir
02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2.pdf.

ANTES DE ESCRIBIR: lee README_COMPONENTES.md, el bloque GitHub del mapa (~01:30–02:35 y dudas finales),
P13, P19 y P21 del índice de prompts, fuentes_editables/research/github.md y evidencias_qa/github_pruebas.md.
Re-verifica HOY en docs.github.com y cli.github.com los comandos y flags (gh auth login, gh auth status,
gh auth setup-git, gh repo create --public/--private --source=. --remote=origin --push, gh repo view --web),
la ruta Settings → Pages, los límites de Pages y la instalación en Windows (winget GitHub.cli, Git for
Windows).

CONTENIDO OBLIGATORIO: dos rutas autónomas que convergen. Ruta A (GitHub Web): cuenta, correo, 2FA y los
distintos códigos (TOTP, recuperación, verificación de dispositivo, código de gh en github.com/login/device),
repositorio, commits, README, Settings → Pages, URL github.io frente a localhost. Ruta B (CLI en
PowerShell): terminal, PATH, Git frente a GitHub frente a gh, instalación, comprobaciones, login supervisado,
git init/status/add/commit/push, gh repo create. Incluye la tabla de errores con salidas reales, la ruta para
quien no tiene CLI, y el tutorial "proyecto local → repo → Pages" con una versión estática y SIN claves.

ACLARACIONES OBLIGATORIAS: GitHub Pages solo sirve archivos estáticos; no ejecuta FastAPI, no protege API
keys, no hace público el Excel de una laptop ni convierte un chat de reglas en IA. En el plan Free, Pages
requiere un repo público y el sitio es público. Borrar un repo no deshace la exposición de un secreto
(primero revocar). No publicar datos empresariales reales.

FORMATO Y ENTREGA: como en el PROMPT 1 (etiquetas, glosario, evaluación, checklist, rescate, alumnos A–J, sin
credenciales). Compila con build.py, revisa visualmente los renders y actualiza
evidencias_qa/QA_02_github.md. Entrega el PDF terminado.
```

## PROMPT 3 — Regenerar `03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2.pdf`

```text
Actúa como arquitecto web, especialista en Vercel y diseñador editorial. Trabaja en la carpeta
TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/.

OBJETIVO: actualizar y recompilar fuentes_editables/guias/03_vercel.html y producir
03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2.pdf.

ANTES DE ESCRIBIR: lee README_COMPONENTES.md, el bloque Claude Code + Vercel del mapa (~02:30–03:15),
P21, P22 y P24, fuentes_editables/research/vercel.md, evidencias_qa/vercel_pruebas.md y el kit
fuentes_editables/kit_referencia/vercel_landing/. Re-verifica HOY en vercel.com/docs: FastAPI (archivos de
entrada que se detectan, public/ servido por CDN), runtime de Python, variables de entorno (tipo Secret,
redeploy), Deployment Protection, límites y términos del plan Hobby. No inventes vercel.json.

CONTENIDO OBLIGATORIO: conceptos (hosting, frontend, backend, Functions, build, runtime, DNS, vercel.app,
preview frente a production); tabla GitHub / Pages / Vercel / Supabase / OpenRouter; importar un repo desde
GitHub; Caso A (landing estática) y Caso B/C (FastAPI con POST /api/chat y la clave solo en el servidor);
CORS con ALLOWED_ORIGINS; "me pide iniciar sesión al abrir la URL" = probable Deployment Protection; logs;
tarjetas de errores 404/405/500/401/build fallido/timeout; lista de verificación "pantalla publicada ≠
aplicación operativa"; limitación crítica: una Function no lee el Excel de una laptop ni escribe en disco de
forma duradera → persistencia en Supabase; dominio propio; CLI opcional. Ejercicio antes/después para la
landing de Puerto A&M. Marca como PENDIENTE DE COMPROBAR todo despliegue real que no hayas ejecutado.

FORMATO Y ENTREGA: como en el PROMPT 1. Compila, revisa los renders y actualiza
evidencias_qa/QA_03_vercel.md. Entrega el PDF terminado.
```

## PROMPT 4 — Regenerar `04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2.pdf`

```text
Actúa como arquitecto PostgreSQL, especialista en seguridad de Supabase y diseñador instruccional. Trabaja
en la carpeta TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/.

OBJETIVO: actualizar y recompilar fuentes_editables/guias/04_supabase.html y producir
04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2.pdf.

ANTES DE ESCRIBIR: lee README_COMPONENTES.md, el bloque Supabase del mapa (~01:55–02:50), P18 y P23,
fuentes_editables/research/supabase.md, fuentes_editables/sql/*.sql, evidencias_qa/supabase_sql_pruebas.md y
fuentes_editables/kit_referencia/supabase_memoria/. Re-verifica HOY en supabase.com/docs: claves publishable
y secret frente a las legacy anon y service_role, RLS, anonymous sign-ins, plan Free (pausa por inactividad,
límites). Si cambias el SQL, vuelve a ejecutar las pruebas de aislamiento en un PostgreSQL local y actualiza
la evidencia.

CONTENIDO OBLIGATORIO: el problema real de la clase (el agente "anotó" un pedido y lo olvidó: una respuesta
generativa no es un dato guardado; abrir Supabase o crear una organización no es tener memoria); conceptos;
cuenta, organización, proyecto, región y contraseña sin compartirla; Project URL y claves; modelo de datos
(conversations, messages, orders, order_items, reservations) con SQL probado y RLS de mínimo privilegio;
pruebas positivas y negativas con resultados reales; flujo de memoria por turnos antes y después de llamar a
OpenRouter; pedidos y reservas como "solicitud DEMO" (nunca "confirmado" sin escritura validada); errores
(credenciales no válidas, proyecto pausado, 42501, no guarda o no recupera, el modelo olvidó el carrito);
privacidad. Nunca desactives RLS ni expongas la clave secret.

FORMATO Y ENTREGA: como en el PROMPT 1. Compila, revisa los renders y actualiza
evidencias_qa/QA_04_supabase.md. Entrega el PDF terminado.
```

## PROMPT 5 — Regenerar `05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf`

```text
Actúa como director académico, analista de transcripciones, ingeniero de prompts y diseñador editorial.
Trabaja en la carpeta TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/ y, si se adjuntan, con la transcripción
y el chat completos de la clase E1601.2 del 22/11/2026 (léelos de principio a fin).

OBJETIVO: actualizar y recompilar fuentes_editables/guias/05_guia_maestra.html y producir
05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf, el documento central de la biblioteca.

ANTES DE ESCRIBIR: lee README_COMPONENTES.md, 00_MAPA_DE_FUENTES_Y_CRONOLOGIA.md completo,
00_INDICE_DE_PROMPTS.md completo, fuentes_editables/kit_referencia/menu_demo.md,
evidencias_qa/dashboard_kpis_pruebas.md y los PDF 01–04 (para remitir a ellos con referencias cruzadas en
lugar de duplicar sus tutoriales).

ESTRUCTURA OBLIGATORIA: mensaje del profesor; ruta didáctica (guía 05 → 01 → 02 → 03 → 04); línea de tiempo
real con intervalos aproximados; fundamentos (vibe coding, término acuñado por Andrej Karpathy en febrero de
2025; metaprompting con receta reutilizable; afirmaciones tentativas marcadas como opinión); Práctica 1
dashboard (Excel DEMO de 300 o más ventas, FastAPI, Chart.js, KPIs verificados, Excel abierto/bloqueado sin
universalizar, varios Excel por área, chat anclado a datos); Práctica 2 landing + agente (proyecto separado,
MVP SIN n8n por la corrección de 01:44:17, menú DEMO, soul.md, OpenRouter, pedidos y reservas DEMO, memoria,
Pages solo estático, Vercel para la API); TODOS los prompts P01–P25 en su punto cronológico con la versión
mejorada ÍNTEGRA (P02 truncado se explica, no se reconstruye; n8n y el panel financiero como ampliación
futura no realizada); preguntas de alumnos anonimizadas A–J; rutas de rescate de 15 minutos (00:27, 01:11,
02:09 y otros puntos); matriz de fallos priorizada; arquitectura progresiva de 4 niveles; tabla de
responsabilidades de las herramientas; apéndice "qué fue éxito, qué fue demo, qué quedó en proceso" (los
enlaces del profesor solo como ejemplo histórico, ninguno de alumnos); aclaraciones técnicas posteriores con
fuente oficial y sin ridiculizar; tarea prometida al grupo; autoevaluación, rúbrica y checklist;
referencias; disclaimer.

FORMATO Y ENTREGA: como en el PROMPT 1. Compila, revisa todas las hojas de contactos y al menos 15 páginas
sueltas, y actualiza evidencias_qa/QA_05_guia_maestra.md. Entrega el PDF terminado.
```
