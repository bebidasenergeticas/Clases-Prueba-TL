# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-dos-asistentes">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 6 · Dos asistentes, dos <code>soul.md</code></p>
    <h1 class="chapter-title">El analista del dashboard y el anfitrión del restaurante</h1>
    <p class="lead">Puerto A&amp;M necesita <strong>dos</strong> asistentes distintos: uno que explica cifras del Excel sin inventar ninguna, y otro que atiende clientes con un menú ficticio. Mezclarlos es la causa de muchas respuestas absurdas.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 60 min</span><span><b>Dificultad</b> Intermedia a avanzada</span><span><b>Necesitas</b> Backend funcionando (capítulo 5)</span></div>
  </header>

  <h2>Dos trabajos, dos reglas</h2>
  <p>Comparten el mismo mecanismo (el backend llama a OpenRouter con un <code>system</code>) pero resuelven problemas opuestos.</p>
''')
    h.append(table("Asistente A frente a asistente B <span class=\"sim-badge\">Simulación académica</span>", ["Aspecto", "A · Analista del dashboard", "B · Anfitrión de la landing"], [
        ["<strong>Quién lo usa</strong>", "Dueño o gerente que mira indicadores.", "Cliente que visita la página."],
        ["<strong>Fuente de verdad</strong>", "El Excel, ya calculado por el backend (<code>DATOS_VERIFICADOS</code>).", "El menú DEMO de 20 platillos (<code>menu_demo.json</code>)."],
        ["<strong>Quién calcula</strong>", "<strong>El código</strong> (sumas, márgenes, tickets). El modelo no hace aritmética.", "<strong>El código</strong> calcula el subtotal; el modelo solo recomienda."],
        ["<strong>Riesgo principal</strong>", "Inventar cifras o revelar datos confidenciales.", "Decir «confirmado» sin que exista un registro real."],
        ["<strong>Si no hay dato</strong>", "«No tengo ese dato en el Excel cargado.»", "«Eso no lo tengo en el menú demo.»"],
        ["<strong>Archivo</strong>", "<code>backend/soul_analista.md</code>", "<code>backend/soul.md</code>"],
        ["<strong>Prompt que lo crea</strong>", "P-OR-02 (P08 del índice)", "P17 del índice de prompts (ver abajo)"],
    ]))
    h.append('''
  <h2>Qué es <code>soul.md</code> y qué no</h2>
  <p><span class="tag en-clase"></span> La <strong>Alumna D</strong> preguntó en el chat (01:04:04): «¿Qué es un soulmd?». El profesor lo explicó como el «alma» del agente, una especie de <em>system prompt</em>.</p>
  <p><span class="tag aclaracion"></span> Es correcto en espíritu, con un matiz: <code>soul.md</code> es una <strong>convención de este proyecto</strong>, no un estándar de OpenRouter, OpenCode ni de los modelos. Es un archivo de texto en Markdown que <strong>tu backend</strong> lee y envía como mensaje <code>system</code>. Si el código no lo carga, no existe para el modelo. Lo hace así:</p>
''')
    h.append(code("Lo que realmente viaja a OpenRouter", '''mensajes = [
    {"role": "system",    "content": <texto de soul.md>},       # las reglas
    {"role": "user",      "content": "¿Qué platillos tienen?"}, # historial + pregunta
]''', "py"))
    h.append(callout("warning", "Un soul.md no es seguridad",
                     "No reemplaza la autenticación, la autorización por usuario ni las reglas de acceso a datos (RLS). Lo confidencial se filtra <strong>antes</strong> de construir el prompt: un modelo al que no le das un dato no puede revelarlo."))
    h.append('''
  <h2>Asistente A · analista del dashboard</h2>
  <p><span class="tag en-clase"></span> Pedido original (chat 01:03:28): agregar al dashboard «un chat de Inteligencia Artificial, pero con una regla estricta de que solo este basado en los datos de el dashboard y de el excel […] y si no hay informacion no la invente, dale un buen soulmd». En clase contestó bien el total de ventas y el ticket promedio, pero no pudo dar «el último pedido» y mostró un «fail to fetch» por un reinicio del servidor.</p>
  <h3>La arquitectura que evita inventar cifras</h3>
''')
    h.append(steps([
        ("El código calcula", "El backend arma <code>DATOS_VERIFICADOS</code>: KPIs, series por mes, top de productos, metas y calidad de datos. Incluye herramientas de consulta puntual como <code>ultimo_pedido()</code> (por fecha, no «los primeros registros»).", None),
        ("El modelo solo redacta", "Recibe el <code>soul_analista.md</code> como <code>system</code>, los datos verificados y la pregunta. No calcula.", None),
        ("El backend verifica", "Comprueba que las cifras de la respuesta existan en los datos. Si no, descarta la respuesta del modelo.", None),
        ("Hay respaldo honesto", "Sin clave, o ante 401/402/404/429/5xx, responde con cifras calculadas y rotula «Modo sin IA». Nunca finge estar conectado.", None),
    ]))
    h.append('''  <p><span class="tag actualizacion"></span> Estado del kit de referencia: <code>kit_referencia/dashboard</code> implementa el flujo base (el backend calcula los KPIs y solo envía <em>agregados</em> y <code>soul_financiero.md</code> al modelo; sin clave responde 503 explícito). Sus pruebas automáticas (26, con proveedor simulado) pasan. El paso de verificación de cifras y las herramientas puntuales son parte del prompt de abajo, no del kit.</p>
''')
    h.append(shot("kit_dashboard_chat_sin_key.png", "http://127.0.0.1:8000 (kit local)",
                  "Panel Asistente financiero del kit con la pregunta ¿Cómo va el margen bruto? y un aviso rojo: IA no configurada, falta OPENROUTER_API_KEY y OPENROUTER_MODEL en el entorno del servidor; las cifras siguen disponibles.",
                  "Fallar con honestidad: sin clave, el asistente <strong>dice</strong> que no está configurado en lugar de inventar una respuesta. <span class=\"sim-badge\">Simulación académica</span>",
                  "Kit de referencia ejecutado en local · capturada el 23/11/2026"))
    h.append(prompt_box("P-OR-02", "Chat de IA anclado a los datos del Excel, con soul.md analista (P08)", "OpenCode / Claude Code", "d3", "45 min",
                        extraer("## P08"),
                        "Antes de pegarlo: el prompt ya incluye <strong>íntegro</strong> el <code>soul_analista.md</code> (Anexo A del índice de prompts), en la sección «ARCHIVO». No pegues ninguna clave."))
    h.append('''
  <h2>Asistente B · anfitrión y vendedor del restaurante</h2>
  <p><span class="tag en-clase"></span> Pedido original (chat 01:53:30): un «buen soulmd» para hacer reservaciones, tomar pedidos y «ser completamente autónomo», con un menú costero que «antoje». <span class="tag aclaracion"></span> «Autónomo» no significa que pueda <em>confirmar</em>. En clase el asistente dijo «Okay, anotado en tu pedido» y en el turno siguiente no recordaba los platillos: una respuesta generativa <strong>no es</strong> un pedido guardado.</p>
  <div class="comparison">
    <div class="compare-col bad"><h4>Respuesta que engaña</h4><div class="compare-body"><p class="small">«¡Listo, tu reserva está confirmada!»<br>(sin escritura real en ningún sistema)</p></div></div>
    <div class="compare-col good"><h4>Respuesta honesta (DEMO)</h4><div class="compare-body"><p class="small">«Tengo tu solicitud DEMO lista; aún no está guardada.»<br>Solo cuando el backend devuelve un folio: «Solicitud DEMO registrada, folio …».</p></div></div>
  </div>
  <p>Por eso el anfitrión solo prepara <strong>solicitudes DEMO</strong> y el subtotal lo calcula el código. El <code>soul.md</code> completo (Anexo B) lleva el menú de 20 platillos, las reglas de reservación y la regla estricta sobre la palabra «confirmado».</p>
  <p><span class="tag prompt-mejorado"></span> <strong>P17</strong> es el prompt que pide a tu agente crear <code>backend/soul.md</code>, validar solicitudes contra el menú y calcular el subtotal en código. Por extensión se publica íntegro en el <code>00_INDICE_DE_PROMPTS.md</code> y en la guía maestra (05); aquí tienes el <code>soul.md</code> que ese prompt instala. La escritura real de pedidos y reservas llega con Supabase (guía 04, cap. 9 y P18).</p>
  <p class="small"><span class="tag pendiente"></span> El kit <code>vercel_landing</code> incluye una versión <em>breve</em> de <code>soul.md</code> y no procesa los bloques <code>&lt;&lt;SOLICITUD&gt;&gt;</code> ni guarda pedidos: eso lo implementa el prompt P17/P18 y no se probó en esta producción.</p>
''')
    h.append('''
  <h2>El <code>soul.md</code> del analista (Anexo A)</h2>
  <p>Es el texto que el prompt P-OR-02 manda guardar como <code>backend/soul_analista.md</code>: identidad («Marea BI»), regla de oro de la fuente de verdad, definiciones contables que calcula el backend, qué sí y qué no hace, confidencialidad, estilo y ejemplos. Se publica <strong>completo y sin recortes</strong> dentro de P-OR-02 (sección «ARCHIVO <code>backend/soul_analista.md</code>»), para que tengas un solo texto que copiar.</p>
  <p><span class="tag complemento"></span> Nombre de archivo: el prompt usa <code>soul_analista.md</code>; el kit de referencia del dashboard lo llama <code>soul_financiero.md</code>. Es el mismo concepto.</p>
''')
    h.append('''
  <h2>El <code>soul.md</code> del anfitrión con el menú DEMO (Anexo B)</h2>
  <p>Guárdalo como <code>backend/soul.md</code>. El menú de 20 platillos es <span class="tag demo"></span> y se mantiene idéntico en todas las guías (fuente única: <code>kit_referencia/menu_demo.json</code>). Si existe ese JSON, que el backend construya la sección «MENÚ DEMO» desde él.</p>
''')
    h.append(prompt_box("P-OR-03", "soul.md · Anfitrión y vendedor de Puerto A&M (Anexo B)", "archivo <code>backend/soul.md</code>", "d2", "10 min",
                        extraer("## Anexo B", "markdown"), "Convención del proyecto. No sustituye autenticación ni reglas de acceso a datos."))
    h.append("</section>\n")
    return "\n".join(h)
