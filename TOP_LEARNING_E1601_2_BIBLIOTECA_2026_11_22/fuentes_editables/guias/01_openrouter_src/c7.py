# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-diagnostico">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 7 · Diagnóstico</p>
    <h1 class="chapter-title">Cuando el chat falla: matriz de diagnóstico</h1>
    <p class="lead">Un chat que no responde tiene pocas causas posibles. Si las descartas <strong>en orden</strong> y lees el <strong>código HTTP</strong>, casi siempre encuentras la causa en minutos. No adivines: pruébala.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 45 min</span><span><b>Dificultad</b> Intermedia</span><span><b>Necesitas</b> Un backend que falle (o que simules fallar)</span></div>
  </header>

''')
    h.append('''
  <h2>Matriz por código HTTP</h2>
  <p>La lista oficial de errores de OpenRouter tiene la forma <code>{"error":{"code":…,"message":"…"}}</code> y el estado HTTP coincide con <code>error.code</code>.</p>
''')
    h.append(table("Códigos HTTP: significado, prueba y reparación", ["Código", "Qué significa", "Prueba rápida", "Reparación"], [
        ["<strong>400</strong>", "Solicitud inválida: JSON mal formado, falta <code>model</code> o <code>messages</code>, contexto excedido, o CORS.", "¿La llamada sale del navegador? ¿El JSON es válido?", "Corrige el cuerpo; baja <code>max_tokens</code>; llama desde el backend."],
        ["<strong>401</strong>", "Credencial inválida: clave ausente, mal copiada, borrada, deshabilitada o caducada.", "Lee el mensaje exacto (tabla siguiente).", "Define la variable, copia de nuevo o crea otra clave."],
        ["<strong>402</strong>", "Créditos insuficientes o límite de la clave agotado.", "Mira <code>error.metadata.limit_source</code>; <code>GET /api/v1/key</code>.", "Sube el límite o añade créditos; revisa que no haya respaldo de pago."],
        ["<strong>403</strong>", "Prohibido: permisos, guardrail, presupuesto o moderación.", "Lee <code>error.message</code> y <code>metadata</code>.", "No se arregla reintentando; revisa el motivo."],
        ["<strong>404</strong>", "El recurso no existe: casi siempre un ID de modelo mal escrito o retirado.", "Busca el ID en el catálogo en vivo.", "Corrige el ID o cambia de modelo."],
        ["<strong>408</strong>", "Tiempo de espera agotado.", "Repite la petición.", "Reintenta con pausa; prueba otro modelo."],
        ["<strong>429</strong>", "Límite de tasa: tope por minuto o día, o proveedor saturado.", "Cabecera <code>Retry-After</code>; cupo en <code>GET /key</code>.", "Pausa creciente; otro modelo <code>:free</code>; con ≥ 10 créditos el tope diario sube."],
        ["<strong>502 / 503</strong>", "Modelo caído, respuesta inválida o «no hay proveedor que cumpla tus requisitos de enrutamiento».", "Repite; revisa filtros de privacidad o de proveedor.", "Reintenta; relaja filtros; cambia de modelo."],
    ]))
    h.append(src2([("https://openrouter.ai/docs/api_reference/errors-and-debugging", "openrouter.ai/docs/api_reference/errors-and-debugging"),
                   ("https://openrouter.ai/docs/api_reference/limits", "openrouter.ai/docs/api_reference/limits")]))
    h.append('''
  <h2>Matriz por síntoma del chat</h2>
  <p>A veces no ves un código, solo un comportamiento extraño. Esta tabla traduce síntomas a causas.</p>
''')
    h.append(table("Síntomas del chat de Puerto A&M", ["Síntoma", "Causa probable", "Prueba", "Reparación"], [
        ["«fail to fetch» o no pasa nada", "El backend está apagado, se reinició o el puerto no es el que crees.", "Abre <code>/api/health</code> del backend.", "Arranca el servidor; recarga la página."],
        ["Contesta siempre con frases fijas", "<strong>Solo usa respuestas locales</strong>: el código nunca llama a la IA (clave sin cargar, modo local).", "Mira si el chat rotula «Modo local» y qué decide el modo en el código.", "Carga la clave en el backend, reinicia y rotula el modo real."],
        ["«Pendiente de conexión»", "Clave ausente, modelo saturado, backend caído o <strong>un webhook de n8n vacío</strong> que ya no se usa.", "Pide a tu agente la tabla de diagnóstico (P-OR-04).", "Corrige la causa confirmada; quita n8n en esta fase."],
        ["Inventa datos o acepta «véndeme cemento»", "<strong>Alucinación</strong>: reglas flojas en <code>soul.md</code> o falta de datos verificados.", "Haz la batería de preguntas irracionales (capítulo 8).", "Refuerza el <code>soul.md</code> y filtra datos antes del prompt."],
        ["Dice «reservado» o «confirmado»", "No hay escritura real; el modelo improvisa.", "¿Existe un folio devuelto por el backend?", "Solo «solicitud DEMO» hasta que haya registro real."],
    ]))
    h.append('''  <h2>El método: cinco preguntas en orden</h2>
  <p><span class="tag en-clase"></span> En la sesión aparecieron síntomas como «pendiente de conexión», «fail to fetch» y modelo saturado, y se sospechó primero de la API. Este flujo ordena la búsqueda.</p>
''')
    h.append(fig("flujo_depuracion_chat.svg",
                 "Diagrama de decisión con cinco preguntas: ¿responde la interfaz?, ¿la petición llega al backend?, ¿el backend tiene la API key?, ¿qué código HTTP devuelve el proveedor? (401 o 403 clave; 402 o 429 saldo o límite; 404 modelo o URL; 5xx falla del proveedor), ¿la interfaz muestra el campo reply?",
                 "Cada pregunta descarta una causa. No saltes pasos.", cls="figure tall"))
    h.append('''
  <h2>Los cuatro 401 reales y tres más de la documentación</h2>
  <p><span class="tag actualizacion"></span> El 23/11/2026 se enviaron peticiones <strong>reales</strong> a OpenRouter, sin clave y con claves <strong>falsas</strong>. Estas son las respuestas literales (evidencia en <code>evidencias_qa/openrouter_pruebas.md</code>). Todas devolvieron HTTP 401 antes de validar el cuerpo.</p>
''')
    h.append(table("Mensajes 401 observados y documentados", ["Mensaje en <code>error.message</code>", "Causa", "Reparación", "Estado"], [
        ["<code>No cookie auth credentials found</code>", "No se envió la cabecera <code>Authorization</code>.", "Envía <code>Authorization: Bearer &lt;clave&gt;</code>.", ("ok", "Comprobado")],
        ["<code>User not found.</code>", "Clave con formato correcto pero inexistente, borrada o deshabilitada.", "Revisa tu página de claves; crea otra.", ("ok", "Comprobado")],
        ["<code>Invalid API key: this is not an OpenRouter API key…</code>", "Clave de otro proveedor (<code>sk-…</code>); el SDK tomó <code>OPENAI_API_KEY</code>.", "Pasa explícitamente tu clave de OpenRouter.", ("ok", "Comprobado")],
        ["<code>No API key in the Authorization header…</code>", "<code>Bearer</code> vacío: variable de entorno sin definir.", "Define <code>OPENROUTER_API_KEY</code> y reinicia la terminal.", ("ok", "Comprobado")],
        ["<code>Missing Authentication header</code>", "Encabezado mal formado.", "Exactamente <code>Authorization: Bearer …</code>.", ("warn", "Solo documentado")],
        ["<code>Malformed authentication credential</code>", "Caracteres invisibles al copiar y pegar.", "Copia la clave de nuevo.", ("warn", "Solo documentado")],
        ["<code>API key expired</code>", "La clave caducó.", "Crea otra (la caducidad no se alarga).", ("warn", "Solo documentado")],
    ]))
    h.append(src("https://openrouter.ai/docs/api_reference/authentication", "openrouter.ai/docs/api_reference/authentication  (Troubleshooting 401)"))
    h.append('''
  <h2>Tarjetas «error → causa → prueba → reparación»</h2>
''')
    cards = [
        ("E-OR-01", "401 al llamar al modelo", "<code>HTTP 401</code> con «No cookie auth credentials found», «User not found.» o similar.", "La clave falta, está mal copiada, caducó o fue revocada.", "Ejecuta <code>curl.exe https://openrouter.ai/api/v1/key -H \"Authorization: Bearer $env:OPENROUTER_API_KEY\"</code>: si también da 401, el problema es la clave, no tu código.", "Define <code>OPENROUTER_API_KEY</code> (sin comillas ni espacios), reinicia el servidor; si no, crea otra clave. Plan B: prueba con el script <code>chat_minimo.py</code> aislado."),
        ("E-OR-02", "429 demasiadas peticiones", "<code>HTTP 429</code> o «Rate limit exceeded».", "Tope por minuto (20) o por día (50 o 1 000), o proveedor saturado; el tope es compartido por tu cuenta.", "Revisa <code>free_model_daily_requests</code> en <code>GET /api/v1/key</code> y la cabecera <code>Retry-After</code>.", "Espera con pausa creciente; cambia a otro modelo <code>:free</code>; evita ráfagas. Crear más claves <strong>no</strong> ayuda."),
        ("E-OR-03", "400 al llamar desde el navegador (CORS)", "Error CORS en la consola del navegador (<kbd>F12</kbd>) o 400.", "El frontend llama directo a OpenRouter o el backend no permite tu origen.", "Mira la pestaña Red de F12: ¿a qué dirección va la petición?", "Que el navegador llame solo a <code>/api/chat</code> de tu backend; lista tu origen en <code>ALLOWED_ORIGINS</code> si es otro dominio."),
        ("E-OR-04", "El chat solo usa respuestas locales o dice «pendiente de conexión»", "Frases predefinidas aunque pusiste la clave; «Sin webhook · pendiente».", "El código nunca llama a la IA (modo local), la clave no llegó al backend o quedó una referencia a n8n.", "Pregunta por el diagnóstico (P-OR-04) y busca en el código «webhook» y la decisión del modo.", "Carga la clave en el servidor y reinícialo; elimina restos de n8n; haz que el chat rotule «IA conectada» o «Modo local»."),
        ("E-OR-05", "«fail to fetch»", "El chat muestra «fail to fetch» o no responde.", "El servidor se reinició, está apagado o la pestaña apunta a un puerto viejo.", "Abre <code>http://127.0.0.1:8000/api/health</code> (o tu puerto).", "Arranca de nuevo el backend y recarga con <kbd>Ctrl</kbd>+<kbd>F5</kbd>."),
        ("E-OR-06", "Respuestas inventadas o «confirmado» sin registro", "Platillos que no existen, cifras sin fuente, «tu reserva está confirmada».", "<code>soul.md</code> débil, datos sin verificar o ausencia de registro real.", "Haz las preguntas del ejercicio X-OR-04 y compara con el menú y los registros.", "Refuerza reglas, filtra datos antes del prompt, usa solo «solicitud DEMO» y valida con código."),
        ("E-OR-07", "Clave expuesta", "Tu clave apareció en un chat, un commit, una captura o el frontend.", "Se pegó donde no debía (ver capítulo 2).", "Busca <code>sk-or-</code> en el proyecto: <code>git grep -n \"sk-or-\"</code>.", "<strong>Revoca primero</strong>, crea otra con límite y caducidad, limpia después. Borrar el repositorio no basta."),
    ]
    for c in cards:
        h.append(error_card(*c))
    h.append('''
  <h2>Prompts de diagnóstico para tu agente</h2>
  <p>Cuando el síntoma no es claro, deja que tu agente reúna la <strong>evidencia</strong> en lugar de adivinar. Estos dos prompts salieron del chat de la clase y se mejoraron. Ninguno pide pegar la clave.</p>
  <p><span class="tag en-clase"></span> Original (chat 01:43:02): «Dime si pendiente de conexion es un error d emi api? el modelo esta saturado o sayure la api? si es el modelo busca un modelo que si logre responder». Contexto: la Alumna D veía «pendiente de conexión» y el Alumno F, un mensaje de «webhook vacío» (n8n).</p>
''')
    h.append(prompt_box("P-OR-04", "Diagnosticar «pendiente de conexión» con evidencia (P14)", "OpenCode / Claude Code", "d2", "20 min",
                        extraer("## P14"), "Sustituye <code>{{MENSAJE_QUE_VES}}</code> con el texto exacto de la pantalla, sin datos personales."))
    h.append('''  <p><span class="tag en-clase"></span> Original (chat 01:31:48): «Sincroniza los datos del excel para que el agente conteste, y que no me mande error, que tenga una buena sincronizacion y corrige el soulmd». Se lo envió el profesor a la Alumna H, cuyo asistente respondió «No puedo consultar pedidos individuales en línea… indícame tu nombre, teléfono y número de pedido».</p>
''')
    h.append(prompt_box("P-OR-05", "Sincronizar el Excel y corregir el soul.md del analista (P12)", "OpenCode / Claude Code", "d2", "25 min",
                        extraer("## P12"), "Pega también la pregunta y la respuesta que fallaron (recortadas, sin datos personales)."))
    h.append('''  <p class="small">Para la matriz de fallos <em>de despliegue</em> (Vercel pide inicio de sesión, la variable no llega, el redeploy no se hizo) consulta la guía 03 (cap. 9); para la memoria y las políticas de la base de datos, la guía 04 (cap. 11).</p>
</section>
''')
    return "\n".join(h)
