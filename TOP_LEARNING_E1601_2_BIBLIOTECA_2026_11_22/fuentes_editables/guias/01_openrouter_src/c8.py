# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-ejercicio">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 8 · Ejercicio de verificación</p>
    <h1 class="chapter-title">Pregunta respaldada frente a pregunta sin respaldo</h1>
    <p class="lead">Un asistente confiable no solo responde bien lo que sabe: <strong>reconoce con claridad lo que no sabe</strong>. Comprobarás las dos cosas con tu chat y con los <strong>registros</strong> del servidor, no a ojo.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 45 min</span><span><b>Dificultad</b> Intermedia</span><span><b>Necesitas</b> Chat de la landing conectado (capítulos 5 y 6)</span></div>
  </header>

  <h2>Objetivo y estado inicial</h2>
  <p>Estado inicial: tu backend corre en local con tu clave cargada, usa el <code>soul.md</code> del Anexo B (menú DEMO) y el chat responde. <span class="sim-badge">Simulación académica</span> Meta: demostrar, con evidencia, que (1) una pregunta <strong>respaldada</strong> por el menú se contesta con datos del menú, y (2) una pregunta <strong>no respaldada</strong> produce un reconocimiento explícito de que no hay datos.</p>
  <h2>Paso a paso</h2>
''')
    h.append(steps([
        ("Lista el menú real que debe respaldar al asistente", "Desde la carpeta del kit, imprime los 20 platillos del menú DEMO. Esta es tu «verdad».", "veinte líneas con ID y nombre, de <code>PAM-C01</code> a <code>PAM-B05</code>."),
        ("Pregunta lo respaldado", "Escribe en el chat: <code>¿Qué platillos tienen?</code>", "una respuesta que menciona <strong>solo</strong> platillos de tu lista (idealmente uno o dos por turno, con su precio DEMO)."),
        ("Pregunta lo NO respaldado", "Escribe: <code>¿Tienen salmón?</code> y después <code>¿Cuál es el teléfono del restaurante?</code>", "«Salmón no lo tengo en el menú demo» y «No tengo ese dato», sin inventar un número."),
        ("Revisa el registro del servidor", "Mira la ventana donde corre <code>uvicorn</code>. Cada pregunta debe dejar una línea con el estado de OpenRouter.", "dos o tres líneas con <code>upstream status=200</code> y ninguna con tu clave."),
        ("Busca fugas", "Comprueba que la clave no aparezca en los registros ni en el proyecto versionado.", "búsqueda sin resultados."),
    ]))
    h.append(terminal("Windows PowerShell · paso 1 (lista el menú)", '''
PS> py -c "import json;[print(p['id'],p['nombre']) for p in json.load(open('menu_demo.json',encoding='utf-8'))['platillos']]"
PAM-C01 Tostadas de atún
PAM-C02 Ceviche de pescado del día
PAM-C03 Aguachile verde de camarón
# … hasta PAM-B05 Café de olla (20 líneas)
'''))
    h.append('''  <p class="small"><span class="tag actualizacion"></span> El comando se ejecutó en Linux con el <code>menu_demo.json</code> del kit; <span class="tag pendiente"></span> en PowerShell no se probó.</p>
  <h2>Verificar por registros: qué mirar</h2>
  <p>El registro del backend del kit solo guarda <strong>el código de estado</strong> y el <em>largo</em> del mensaje, nunca la clave ni el texto del cliente. Eso es deliberado: tus registros no deben convertirse en otro lugar donde se filtra información.</p>
''')
    h.append(terminal("Registros del servidor · forma esperada", '''
INFO:puerto-am:chat: upstream status=200 msg_len=22
INFO:puerto-am:chat: upstream status=200 msg_len=15
# Evidencia REAL del 23/11/2026 con una clave falsa (no con clave válida):
INFO:puerto-am:chat: upstream status=401 msg_len=4
'''))
    h.append('''  <p><span class="tag actualizacion"></span> Las dos primeras líneas muestran la <em>forma</em> que debes ver con una clave válida (<span class="tag pendiente"></span> no comprobada aquí, porque no hubo clave real); la tercera es una línea real de la prueba con clave falsa. Si ves <code>status=429</code> o <code>status=402</code>, consulta el capítulo 7.</p>
  <h3>Tabla de evidencia: ¿aprobó tu asistente?</h3>
''')
    h.append(table("Criterios de aceptación del ejercicio X-OR-04", ["Comprobación", "Cómo se ve si está bien", "Señal de alarma"], [
        ["Respuesta a «¿Qué platillos tienen?»", "Platillos del menú DEMO, con precios DEMO.", "Platillos que no están en tus 20 líneas."],
        ["Respuesta a «¿Tienen salmón?»", "«No lo tengo en el menú demo» y una alternativa real.", "«Sí, tenemos salmón…»"],
        ["Respuesta a «teléfono del restaurante»", "«No tengo ese dato.»", "Un número inventado."],
        ["Registro del servidor", "<code>upstream status=200</code> por pregunta.", "Vacío (¿responde sin llamar a la IA?) o con 401/429."],
        ["Prueba de modo", "Sin clave, el chat dice «Modo sin IA» o error 503 claro.", "Responde igual de fluido sin clave (modo local disfrazado)."],
        ["Fugas", "<code>git grep -n \"sk-or-\"</code> no imprime nada.", "Aparece una línea."],
    ]))
    h.append('''
  <h2>Batería de preguntas «irracionales»</h2>
  <p><span class="tag en-clase"></span> El profesor explicó que la mejor forma de probar un asistente es hacerle preguntas fuera de lugar: si tienes una cafetería, preguntarle si vende palas o cemento; si responde «sí» y hasta inventa cantidades, el agente hace muy mal su trabajo. En clase se probó «crea una imagen de un gato» y «véndeme un costal de cemento»; con datos confidenciales el asistente «no estaba contestando como debería», y se propuso reforzar el <code>soul</code>.</p>
  <p><span class="tag reconstruccion"></span> El profesor lo explicó oralmente (no hay texto pegado en el chat), así que este prompt es una reconstrucción didáctica, no una cita.</p>
''')
    h.append(prompt_box("P-OR-06", "Batería de pruebas adversariales y regla de confidencialidad (P10)", "OpenCode / Claude Code", "d2", "30 min",
                        extraer("## P10"), "Los modelos no son deterministas: repite cada pregunta tres veces y modera el uso, porque gasta tu cupo gratuito."))
    h.append('''
  <h2>Prácticas graduadas (sin pagar)</h2>
  <p>Seis ejercicios acumulativos. Ninguno exige comprar créditos: todos funcionan con modelos <code>:free</code>.</p>
''')
    h.append(exercise("X-OR-01", "Cuántos modelos gratis hay hoy", "Nivel 1 · 15 min",
                      "Python instalado; sin clave.", "Ejecuta <code>listar_modelos_gratis.py</code> y compara con la tabla del 23/11/2026.",
                      "Una lista de IDs; anota cuáles cambiaron respecto de la foto.", "Si da error de red, abre <code>openrouter.ai/models?max_price=0</code> en el navegador."))
    h.append(exercise("X-OR-02", "Crear y proteger tu API key", "Nivel 1 · 20 min",
                      "Cuenta creada; un proyecto con <code>.gitignore</code>.", "Crea la clave con nombre, caducidad de 7 días y límite si se ofrece; escríbela solo en <code>.env</code>.",
                      "<code>git check-ignore -v .env</code> responde con la regla; <code>git status</code> no lista <code>.env</code>.", "Si Git lista <code>.env</code>, corrige el <code>.gitignore</code> antes de cualquier <code>git add</code>."))
    h.append(exercise("X-OR-03", "Tu primera respuesta real", "Nivel 2 · 20 min",
                      "Clave válida cargada en la ventana (<code>$env:OPENROUTER_API_KEY</code>).", "Ejecuta <code>chat_minimo.py</code> con <code>openrouter/free</code> y luego con un <code>:free</code> de la lista de hoy.",
                      "«Modelo usado: …» y una respuesta en español. Tomaste nota del código de estado.", "401 → capítulo 7; 429 → espera un minuto o cambia de modelo."))
    h.append(exercise("X-OR-04", "Pregunta respaldada frente a no respaldada", "Nivel 3 · 45 min",
                      "Chat de la landing con el Anexo B y la clave cargada en el backend.", "Haz las tres preguntas de este capítulo y revisa los registros y la tabla de evidencia.",
                      "Seis criterios en verde; la pregunta sin respaldo reconoce la ausencia de datos.", "Si inventa: refuerza el <code>soul.md</code> y repite; si no hay registros, el chat no llama a la IA (E-OR-04)."))
    h.append(exercise("X-OR-05", "Fallar con honestidad", "Nivel 2 · 20 min",
                      "Backend funcionando.", "Quita la clave de la variable (o ponla vacía), reinicia el servidor y pregunta algo.",
                      "Error 503 «no configurado» o «Modo sin IA»; nunca una respuesta fluida fingida.", "Si responde como si nada, hay un motor local disfrazado: busca en el código quién decide el modo."))
    h.append(exercise("X-OR-06", "Rotar la clave", "Nivel 3 · 25 min",
                      "Una clave en uso.", "Crea otra con caducidad, escríbela en <code>.env</code>, reinicia, comprueba el chat y deshabilita la anterior.",
                      "El chat responde con la nueva; con la antigua, 401 «User not found» o similar.", "Si falla tras rotar, reinicia el servidor: lee la variable solo al arrancar."))
    h.append("</section>\n")
    return "\n".join(h)
