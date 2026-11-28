# Biblioteca visual E1601.2 · Clase del 22/11/2026

**Top Learning · Grupo E1601.2 — Inteligencia Artificial · Semana 13/28 · Módulo *Vibe Coding y Análisis de Datos***
**Tema:** Fundamentos de vibe coding y creación de dashboards con prompts
**Profesor:** Kevin Daniel Martínez Orozco — Profesor de Inteligencia Artificial Aplicada y Automatización
**Fecha de la clase:** domingo 22/11/2026 (sesión extendida de ~3 h 15 min) · **Verificación técnica:** 23/11/2026

> Esta es una guía complementaria del profesor basada en la clase. No sustituye los materiales institucionales autorizados de Top Learning. Todos los datos de Puerto A&M (Excel, menú, ventas, pedidos, reservas) son **SIMULACIÓN ACADÉMICA**.

---

## Los cinco PDF

| # | Archivo | Págs. | Para qué sirve |
|---|---|---|---|
| 05 | [`05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf`](05_GUIA_MAESTRA_CLASE_COMPLETA_E1601_2_2026_11_22.pdf) | 140 | **Documento central.** Incluye:<br>• la clase en orden cronológico y las dos prácticas (dashboard conectado a Excel; landing con agente);<br>• **todos los prompts P01–P25 mejorados e íntegros**;<br>• las preguntas del grupo, la matriz de fallos y las rutas de rescate de 15 minutos;<br>• qué funcionó, qué fue demo y qué quedó en proceso, y la tarea. |
| 01 | [`01_OPENROUTER_DESDE_CERO_E1601_2.pdf`](01_OPENROUTER_DESDE_CERO_E1601_2.pdf) | 69 | Incluye:<br>• cuenta y API key protegida (límite, caducidad, revocación);<br>• modelos gratuitos consultados en vivo;<br>• arquitectura segura navegador → backend → OpenRouter;<br>• los dos asistentes con sus `soul.md` y el diagnóstico de errores 401/402/404/429/5xx. |
| 02 | [`02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2.pdf`](02_GITHUB_WEB_Y_CLI_DESDE_CERO_E1601_2.pdf) | 81 | Dos rutas que convergen: **GitHub Web**, sin terminal, y **GitHub CLI** en PowerShell. Incluye:<br>• 2FA y los cuatro tipos de código;<br>• cómo publicar en GitHub Pages y qué *no* puede hacer Pages;<br>• errores E1–E20 con salidas reales. |
| 03 | [`03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2.pdf`](03_VERCEL_DESPLIEGUE_DESDE_CERO_E1601_2.pdf) | 76 | Incluye:<br>• landing estática y FastAPI con `POST /api/chat`;<br>• variables de entorno tipo Secret y redeploy;<br>• CORS, Deployment Protection y logs;<br>• por qué una pantalla publicada no es una aplicación operativa;<br>• por qué Vercel no lee el Excel de tu laptop. |
| 04 | [`04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2.pdf`](04_SUPABASE_MEMORIA_Y_BASES_DE_DATOS_E1601_2.pdf) | 81 | Incluye:<br>• PostgreSQL, claves publishable y secret;<br>• SQL probado de conversaciones, mensajes, pedidos y reservas;<br>• RLS con pruebas de aislamiento (57/57);<br>• memoria por turnos para el agente;<br>• pedidos y reservas como «solicitud DEMO». |

### Ruta de lectura recomendada

**05 Guía maestra → 01 OpenRouter → 02 GitHub → 03 Vercel → 04 Supabase**

Este orden sigue la secuencia técnica real del proyecto:
1. Entender la clase y construir en local.
2. Darle IA al chat con la clave protegida en el backend.
3. Versionar y publicar la parte estática.
4. Desplegar el backend.
5. Añadir memoria persistente.

Si te perdiste en un punto concreto de la clase, ve directo a la sección **«Si te perdiste en la clase: rutas de 15 minutos»** al final de la Guía 05.

---

## Archivos de control y trazabilidad

| Archivo | Contenido |
|---|---|
| `00_MAPA_DE_FUENTES_Y_CRONOLOGIA.md` | Fuentes verificadas, cronología de 65 filas, afirmaciones que requieren aclaración, preguntas del grupo (anonimizadas A–J), promesas y tarea, puntos de interrupción. |
| `00_INDICE_DE_PROMPTS.md` | P01–P25: fuente literal, propósito, requisitos, **prompt mejorado para copiar y pegar**, pruebas de aceptación, problemas y reparación. Anexos con los dos `soul.md`. |
| `00_AUDITORIA_Y_CAMBIOS_RESPECTO_A_CLASE.md` | Aclaraciones técnicas posteriores con fuente oficial, qué fue éxito / demo / en proceso, resultados de los tests de calidad y pendientes. |
| `PROMPTS_INDEPENDIENTES_POR_PDF.md` | Cinco prompts autónomos para regenerar cada PDF por separado. |

## Carpetas

| Carpeta | Contenido |
|---|---|
| `fuentes_editables/guias/` | HTML fuente de cada guía, con sus generadores: `01_openrouter_src/`, `_fuentes_04/` y `05_src/`. |
| `fuentes_editables/design/` | Sistema visual:<br>• `theme.css`;<br>• `build.py`, el compilador WeasyPrint que genera la TOC, los marcadores y los renders de QA;<br>• la plantilla y `README_COMPONENTES.md`;<br>• los generadores de diagramas. |
| `fuentes_editables/research/` | Investigación en documentación oficial (OpenRouter, GitHub, Vercel, Supabase), con URL y fecha, más los hechos clave de la clase y el inventario del chat (anonimizado). |
| `fuentes_editables/kit_referencia/` | Código **probado**:<br>• `dashboard/` (Excel DEMO, FastAPI, KPIs, 26 tests);<br>• `openrouter/`;<br>• `vercel_landing/`;<br>• `supabase_memoria/`;<br>• `github_pages_demo/`;<br>• `menu_demo.md/json`. |
| `fuentes_editables/sql/` | SQL de Supabase probado en PostgreSQL 16, con esquema, RLS y pruebas de aislamiento. |
| `recursos_visuales/diagramas/` | Diagramas SVG originales con `ALT_TEXT.md`. |
| `recursos_visuales/capturas/` | Capturas **reales** de páginas públicas sin sesión, tomadas el 23/11/2026, y del kit local. Las pantallas que requieren sesión se muestran como esquemas rotulados «Ilustración esquemática». |
| `evidencias_qa/` | Resultados reales de las pruebas, reportes `QA_0X_*.md`, renders de las páginas y hojas de contactos. |

## Advertencias para quien publique esta biblioteca

- **Nada de esto prueba un despliegue real.** No se realizaron despliegues reales en Vercel ni Supabase, ni llamadas exitosas a OpenRouter con una clave válida. Todo eso está marcado como **PENDIENTE DE COMPROBAR** dentro de las guías.
- **Los límites cambian.** Los modelos gratuitos, los precios y los límites citados son una foto del 23/11/2026; consulta las fuentes oficiales enlazadas.
- **No publiques las fuentes de la clase.** La transcripción y el chat originales no forman parte de la biblioteca porque contienen nombres de alumnos.
