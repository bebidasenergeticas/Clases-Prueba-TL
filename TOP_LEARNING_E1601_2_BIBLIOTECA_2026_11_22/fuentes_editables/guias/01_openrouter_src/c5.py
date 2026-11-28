# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-tutorial">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 5 · Práctica</p>
    <h1 class="chapter-title">Tu primera petición y la conexión con Puerto A&amp;M</h1>
    <p class="lead">Primero harás <strong>una</strong> petición a un modelo gratuito desde Python y desde PowerShell. Después verás cómo un <strong>backend</strong> (FastAPI) la hace por tu chat sin mostrar la clave al navegador.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 60 min</span><span><b>Dificultad</b> Intermedia</span><span><b>Necesitas</b> Windows, Python 3.11+, tu API key en un lugar seguro</span></div>
  </header>

  <h2>Prepara la carpeta y el entorno</h2>
  <p>Todo lo que sigue ocurre en una carpeta de práctica. Un <em>entorno virtual</em> (<code>.venv</code>) es una caja propia de Python para este proyecto: no ensucia el resto de tu computadora.</p>
''')
    h.append(terminal("Windows PowerShell · preparar el proyecto", '''
PS> mkdir puerto-am-openrouter; cd puerto-am-openrouter
PS> py --version
Python 3.13.x
PS> py -m venv .venv
PS> .venv\\Scripts\\Activate.ps1
PS> pip install requests
# Para el backend de la sección 5.5 añadirás: pip install fastapi uvicorn httpx
'''))
    h.append('''  <p class="small"><span class="tag pendiente"></span> Comandos de PowerShell tomados del README del kit; <strong>no se ejecutaron en Windows</strong>. Si <code>py</code> no responde, prueba <code>python --version</code>. Si PowerShell bloquea la activación del entorno, ejecuta una vez <code>Set-ExecutionPolicy -Scope CurrentUser RemoteSigned</code> (o usa <code>cmd</code> con <code>.venv\\Scripts\\activate.bat</code>).</p>
  <p>Guarda tu clave en esta ventana sin escribirla en el comando (ver capítulo 4):</p>
''')
    h.append(terminal("Windows PowerShell · definir la clave solo en esta ventana", '''
PS> $env:OPENROUTER_API_KEY = Read-Host "Pega tu clave y pulsa Enter"
'''))
    h.append('''
  <h2>Tres caminos hacia la misma respuesta</h2>
  <p>Una petición a OpenRouter es un envío HTTP con tres ingredientes: <strong>la dirección</strong> (<code>/chat/completions</code>), <strong>tu clave</strong> en la cabecera <code>Authorization</code> y un <strong>cuerpo JSON</strong> con el <code>model</code> y la lista de <code>messages</code>. El mensaje <code>system</code> da las reglas; el <code>user</code>, la pregunta.</p>
  <h3>Camino A · Python (recomendado)</h3>
''')
    h.append(code("chat_minimo.py", (ROOT / "fuentes_editables/kit_referencia/openrouter/chat_minimo.py").read_text(encoding="utf-8")))
    h.append(terminal("Windows PowerShell · ejecutar", '''
PS> python chat_minimo.py "¿Qué platillos tienen?"
# Salida esperada con clave válida (forma; el texto lo genera el modelo y varía):
Modelo usado: <ID del modelo que respondió>
<respuesta en español, de una o dos frases>
'''))
    h.append('''  <p><span class="tag actualizacion"></span> <strong>Qué se comprobó:</strong> el 23/11/2026, este script se ejecutó (a) contra OpenRouter con una clave <em>falsa</em>, que devolvió <code>HTTP 401: {"error":{"message":"User not found.","code":401}}</code>, y (b) contra un servidor simulado local que devolvió 200 y mostró «Modelo usado» y el texto. <span class="tag pendiente"></span> La respuesta 200 <strong>real</strong> de un modelo gratuito depende de tu clave: es el ejercicio X-OR-03.</p>
  <h3>Camino B · <code>curl.exe</code> de Windows</h3>
  <p>Windows 10 y 11 incluyen <code>curl.exe</code>. Para evitar problemas de comillas en PowerShell, escribe el JSON en un archivo y envíalo con <code>@</code>.</p>
''')
    h.append(code("body.json", '''{
  "model": "openrouter/free",
  "messages": [
    {"role": "system", "content": "Eres un asistente de un restaurante ficticio (DEMO). Responde breve."},
    {"role": "user", "content": "¿Qué platillos tienen?"}
  ],
  "max_tokens": 200
}''', "json"))
    h.append(terminal("Windows PowerShell · curl.exe", '''
PS> curl.exe https://openrouter.ai/api/v1/chat/completions -H "Authorization: Bearer $env:OPENROUTER_API_KEY" -H "Content-Type: application/json" -d "@body.json"
# Con una clave FALSA (verificado 23/11/2026, curl contra el servicio real):
{"error":{"message":"User not found.","code":401}}
# Sin cabecera Authorization (verificado 23/11/2026):
{"error":{"message":"No cookie auth credentials found","code":401}}
'''))
    h.append('''  <p class="small">El mismo comando contra un servidor simulado local devolvió HTTP 200 con un JSON de la forma de abajo. En PowerShell clásico, <code>curl</code> a secas es un alias de otro comando: escribe siempre <code>curl.exe</code>.</p>
  <h3>Camino C · <code>Invoke-RestMethod</code> de PowerShell</h3>
''')
    h.append(code("peticion.ps1", '''$cuerpo = @{
  model = "openrouter/free"
  messages = @(
    @{ role = "system"; content = "Eres un asistente de un restaurante ficticio (DEMO). Responde breve." },
    @{ role = "user";   content = "¿Qué platillos tienen?" }
  )
  max_tokens = 200
} | ConvertTo-Json -Depth 5

$r = Invoke-RestMethod -Uri "https://openrouter.ai/api/v1/chat/completions" -Method Post `
  -Headers @{ Authorization = "Bearer $env:OPENROUTER_API_KEY" } `
  -ContentType "application/json; charset=utf-8" -Body $cuerpo

$r.model                          # modelo que respondió
$r.choices[0].message.content     # texto de la respuesta''', "ps"))
    h.append('''  <p class="small"><span class="tag pendiente"></span> Sintaxis estándar de PowerShell; <strong>no ejecutada en Windows</strong> en esta producción. Si te falla por acentos, usa el camino A o B.</p>
  <h3>Cómo se lee la respuesta</h3>
  <p>Una respuesta correcta es un JSON. Lo que te importa: <code>model</code> (con <code>openrouter/free</code> cambia), <code>choices[0].message.content</code> (el texto) y <code>usage</code> (tokens gastados). Un error llega con HTTP distinto de 200 y un cuerpo <code>{"error":{"code":…,"message":"…"}}</code>; <strong>pero un error durante la generación puede venir dentro de un 200</strong>: tu código siempre debe revisar el cuerpo.</p>
''')
    h.append(src("https://openrouter.ai/docs/api_reference/errors-and-debugging", "openrouter.ai/docs/api_reference/errors-and-debugging"))
    h.append('''  <h3>Prueba observable, resultado esperado y plan B</h3>
  <p><strong>Prueba observable:</strong> ejecuta el camino A; debes ver «Modelo usado:» y un texto. <strong>Resultado esperado:</strong> una respuesta breve en español (con <code>openrouter/free</code> el modelo puede cambiar cada vez). <strong>Si falla:</strong> lee el código HTTP y búscalo en la matriz del capítulo 7. <strong>Plan B:</strong> cambia <code>OPENROUTER_MODEL</code> por otro ID gratuito de la consulta en vivo, o repite más tarde si el proveedor está saturado.</p>

  <h2>El script robusto del kit</h2>
  <p>El archivo <code>test_openrouter.py</code> (y su gemelo <code>test_openrouter.js</code>) añade lo que un chat real necesita: tiempos de espera, reintentos con pausa creciente, respaldo entre modelos gratuitos y mensajes claros por cada código. Su código completo está en <code>kit_referencia/openrouter/</code>; aquí lo importante es su comportamiento.</p>
''')
    h.append('''  <p>Reglas que implementa, comprobadas el 23/11/2026 contra un <strong>servidor simulado local</strong> (no contra OpenRouter): 429 con <code>Retry-After</code> → espera y reintenta → 200; 404 → pasa al siguiente modelo; <strong>401, 402 y 403 → se detiene sin reintentar ni cambiar de modelo</strong>; 503 persistente ×3 → siguiente modelo; error dentro de un 200 → reintenta; todos fallan → error claro. Resultado: 9/9 casos «PASA». Eso valida la <em>lógica</em> del script, no el comportamiento real del servicio.</p>
  <p>Códigos de salida del script: <code>0</code> éxito · <code>1</code> agotado tras reintentos · <code>2</code> falta la clave · <code>3</code> error fatal de credenciales o permisos.</p>
''')
    h.append('''
  <h2>Prompt para que tu agente lo configure sin ver tu clave</h2>
  <p><span class="tag en-clase"></span> En clase el prompt decía «añade la api» y se pegó la clave en el chat. <span class="tag prompt-mejorado"></span> Esta versión pide al agente crear el <code>.env</code> vacío, elegir un modelo gratuito <strong>de hoy</strong> y manejar errores, sin que la clave pase por el chat. Las variables escritas <code>{{ASÍ}}</code> se sustituyen <strong>antes</strong> de pegar el prompt (incluidas las llaves).</p>
''')
    h.append(prompt_box("P-OR-01", "Conectar OpenRouter de forma segura con un modelo gratuito vigente (P09)", "OpenCode / Claude Code", "d2", "30 min",
                        extraer("## P09"),
                        "Antes de pegarlo: no contiene ninguna clave. Sustituye <code>{{CARPETA_PROYECTO}}</code>, <code>{{RUTA_BACKEND}}</code> y, si quieres, <code>{{MODELO_PREFERIDO}}</code>."))
    h.append('''
  <p><span class="tag en-clase"></span> Original literal (chat 01:11:06): «ES UNA API DE prueba , solamente para la demo, añade la api, y prueba que los modelos corran correctamente, quiero un modelo free de openrouter que si pueda copntestar correctamente y no se termine rapido el uso».</p>
  <p><strong>Prueba de aceptación:</strong> <code>.env</code> ignorado por Git y <code>.env.example</code> sin valores; <code>config/modelo_gratis.json</code> con fecha de hoy; una pregunta con respuesta real; con la clave vacía, «Modo sin IA»; búsqueda de secretos sin resultados. <strong>Si falla:</strong> «todos los modelos probados dieron 429» es un resultado honesto; repite más tarde.</p>
  <p class="small"><span class="tag pendiente"></span> Este prompt no se ejecutó de punta a punta contra OpenCode o Claude Code en esta producción. Sus criterios de aceptación son verificables por ti.</p>

  <h2>Integración en Puerto A&amp;M: el backend</h2>
  <p>El kit <code>vercel_landing</code> contiene un backend mínimo que sirve de ejemplo para la landing. Su lógica cabe en tres ideas: <strong>(1)</strong> lee la clave solo del entorno, <strong>(2)</strong> arma los mensajes con el <code>soul.md</code> como <code>system</code> y <strong>(3)</strong> traduce los errores del proveedor a respuestas claras para el chat. Piezas clave de <code>app.py</code>:</p>
''')
    h.append(code("app.py · POST /api/chat (recortado del kit)", kit_lines("vercel_landing/app.py", [(103, 108), (113, 123), (131, 140)])))
    h.append('''  <p>El navegador solo conoce <code>/api/chat</code> de <em>tu mismo</em> sitio; no hay claves en este archivo:</p>
''')
    h.append(code("public/app.js · el frontend (sin claves)", kit_lines("vercel_landing/public/app.js", [(1, 2), (12, 18)]), "py").replace('<span class="c">// ', '<span class="c">// '))
    h.append('''  <h3>Qué responde el backend ante cada situación</h3>
''')
    h.append(table("Mapa de errores de <code>/api/chat</code> (probado contra servidor simulado y con clave falsa real)", ["Situación del proveedor", "El backend responde", "Mensaje al chat"], [
        ["Sin variable <code>OPENROUTER_API_KEY</code>", "503 <code>chat_not_configured</code>", "«El asistente no está configurado…»"],
        ["401 o 403 de OpenRouter", "502 <code>upstream_auth</code>", "Revisa la variable de entorno."],
        ["402 de OpenRouter", "502 <code>upstream_credits</code>", "Falta crédito o se agotó el límite."],
        ["429 de OpenRouter", "429 <code>rate_limited</code>", "Espera un momento."],
        ["Otro error ≥ 400, JSON raro, red o tiempo agotado", "502 / 504", "Mensaje genérico, sin detalles internos."],
    ]))
    h.append('''  <p><span class="tag actualizacion"></span> Evidencia del 23/11/2026: con una clave falsa contra OpenRouter real el backend devolvió <code>502 upstream_auth</code> y el registro mostró solo <code>chat: upstream status=401 msg_len=4</code>; <code>grep</code> de la clave en los registros dio 0 coincidencias. Los demás casos se probaron con un servidor simulado. <span class="tag pendiente"></span> La respuesta de un modelo real y el despliegue en Vercel quedan pendientes (guía 03).</p>
  <h3>Arrancarlo en tu computadora</h3>
''')
    h.append(terminal("Windows PowerShell · backend local", '''
PS> pip install fastapi uvicorn httpx
PS> $env:OPENROUTER_API_KEY = Read-Host "Pega tu clave y pulsa Enter"
PS> $env:OPENROUTER_MODEL = "openrouter/free"
PS> uvicorn app:app --port 8000
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
# Abre http://127.0.0.1:8000 en el navegador. Esa dirección es SOLO tu computadora.
'''))
    h.append('''  <p class="small">El kit de la landing lee la <em>variable de entorno del sistema</em>, por eso la defines en la ventana antes de arrancar. El kit del dashboard, en cambio, carga un archivo <code>.env</code> con <code>python-dotenv</code>: allí copias <code>.env.example</code> a <code>.env</code> y lo editas a mano con <code>notepad .env</code>. En ningún caso pongas la clave dentro de <code>app.py</code>.</p>
</section>
''')
    return "\n".join(h)
