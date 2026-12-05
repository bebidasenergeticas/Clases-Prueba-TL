# Ejemplo n8n + OpenRouter (sanitizado)
1. n8n → Workflows → Import from file → `n8n_openrouter_ejemplo_sanitizado.json`.
2. Crea una credencial **Header Auth**: Name `Authorization`, Value `Bearer <tu clave PUERTO_AM_N8N>`.
3. Asigna la credencial al nodo "OpenRouter (HTTP Request)" y ejecuta con "Test workflow".
4. Respuesta esperada en `choices[0].message.content`: JSON con "Insumos de cocina".
Alternativa recomendada si tu versión lo tiene: nodo **Basic LLM Chain** + sub-nodo **OpenRouter Chat Model**
con credencial OpenRouter.
No contiene claves ni datos reales. No se importó ni ejecutó en ninguna instancia real de Puerto A&M.
