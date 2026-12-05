# Fuentes verificadas — Puerto A&M
Fecha de verificación: 5 de diciembre de 2026. Consultadas mediante subagentes de investigación (lectura web) y consultas directas.

## Consultadas con éxito
| Fuente | Usada en |
|---|---|
| https://opencode.ai/docs | 03, 04 |
| https://opencode.ai/docs/permissions | 03 (sintaxis V2 de permisos) |
| https://opencode.ai/docs/providers | 03 (OpenRouter, /connect, /models) |
| https://opencode.ai/docs/rules (página "Instructions") | 03, 04 (AGENTS.md, respaldo CLAUDE.md) |
| https://opencode.ai/docs/config | 03, 04 (opencode.jsonc, agents, mcp.servers, update) |
| https://opencode.ai/download | 03 (plataformas; captura real) |
| https://openrouter.ai/ · /models · /pricing | 02 (capturas reales) |
| https://openrouter.ai/api/v1/models | 02, 03 (precios de modelos) |
| https://openrouter.ai/docs/quickstart · /api-reference/authentication · /api-reference/limits | 02 |
| https://openrouter.ai/docs/features/privacy-and-logging · /zdr · /provider-routing | 01, 02 |
| Página de errores de la documentación de OpenRouter | 02 |
| https://vercel.com/legal/terms (sección 4) · /docs/plans/hobby · /docs/limits/fair-use-guidelines | 01 |
| https://supabase.com/pricing · /docs/guides/platform/backups | 01 |
| https://supabase.com/docs/guides/api/api-keys · /docs/guides/database/postgres/row-level-security | 01 |
| https://code.claude.com/docs/en/overview · /memory | 03, 04 |
| https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository | 04 |
| Catálogo de nodos de una instancia n8n de práctica (vía MCP de n8n): nodos "OpenRouter Chat Model" y "Webhook" v2.2 | 01, 02 |

## No verificadas (inaccesibles desde el entorno de investigación) — confirmar manualmente
- https://docs.n8n.io/ (variables de entorno, seguridad, credencial OpenRouter, exportación CLI)
- https://modelcontextprotocol.io/introduction
- https://help.openai.com y https://developers.openai.com (conectores de GitHub, nombre/capacidades de "ChatGPT Work")
- https://opencode.ai/legal/privacy-policy, /docs/agents, /docs/mcp-servers, /console/models
- https://www.hostinger.com/ (no se consultó el plan concreto de Puerto A&M)
- https://openrouter.ai/privacy y https://learn.openrouter.ai/ (no consultadas)

## Hallazgos clave
- Vercel Hobby: "solo uso personal o no comercial" (Términos, sección 4).
- Supabase Free: 500 MB de BD, 2 proyectos activos, pausa tras 1 semana de inactividad, sin respaldos automáticos, logs de 1 día.
- OpenRouter: modelos :free con 20 rpm y 50/día (<10 créditos comprados) o 1,000/día; comisión 5.5% al comprar créditos (plan estándar).
- OpenCode documentado como V2: `permissions` (lista allow/ask/deny) y `shell`; V1 usaba `permission`/`bash`.
