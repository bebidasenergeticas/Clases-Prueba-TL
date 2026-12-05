# Configuración de OpenCode
- `opencode.jsonc`: copiar a la raíz del proyecto PUERTO-AM-AI.
- Conectar OpenRouter con `/connect` y elegir modelo con `/models`.
- La API key nunca va en este archivo. Si se usa por config: `"apiKey": "{env:OPENROUTER_API_KEY}"`.
- Sintaxis V2 (`permissions`, `shell`). No mezclar con ejemplos V1 (`permission`, `bash`).
- Pendiente de verificar en tu versión: valores de `mode` y bloque `providers`.
