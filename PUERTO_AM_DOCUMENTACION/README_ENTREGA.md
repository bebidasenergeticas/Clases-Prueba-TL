# Puerto A&M — Documentación maestra de IA, seguridad y automatización
Preparado para: Viridiana Romero (administración financiera) · Asesor: Kevin Daniel Martínez Orozco
Versión 1.0 · 5 de diciembre de 2026

## Contenido
| Archivo | Páginas | Para qué |
|---|---|---|
| 01_Puerto_AM_Guia_Practica_de_Seguridad.pdf | 22 | Proteger cuentas, claves, n8n, Supabase y agentes; decisión de infraestructura |
| 02_Puerto_AM_Guia_OpenRouter_API.pdf | 19 | Crear API keys, costos, modelos, n8n, privacidad, errores |
| 03_Puerto_AM_Guia_Completa_OpenCode.pdf | 18 | Instalar y usar OpenCode con permisos seguros |
| 04_Puerto_AM_Sistema_de_Trabajo_Multiagente.pdf | 20 | Claude Code + ChatGPT + OpenCode sobre un mismo repositorio |
| RECURSOS_PRACTICOS/ | — | Plantillas listas para copiar (repositorio, OpenCode, n8n, prompts, checklist) |
| ARCHIVOS_FUENTE/ | — | HTML/CSS editables y generador (`python3 build.py`) |
| FUENTES_VERIFICADAS.md | — | Fuentes consultadas y pendientes de verificar |

## Orden de lectura sugerido
01 Seguridad → 02 OpenRouter → 04 Multiagente → 03 OpenCode.

## Advertencias
- Todos los ejemplos usan datos ficticios. Ninguna clave es real.
- No se modificó ninguna automatización, cuenta ni infraestructura real.
- Precios y planes cambian: verificar antes de presupuestar.
- Algunos puntos están marcados como "no verificado" (ver FUENTES_VERIFICADAS.md).

## Regenerar los PDF
Requiere Node.js + Playwright + pdfunite (poppler).
`cd ARCHIVOS_FUENTE && python3 build.py`
