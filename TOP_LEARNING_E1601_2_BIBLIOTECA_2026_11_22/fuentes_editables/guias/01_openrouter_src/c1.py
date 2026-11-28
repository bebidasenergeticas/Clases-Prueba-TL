# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-conceptos">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 1 · Conceptos</p>
    <h1 class="chapter-title">Qué es OpenRouter y cómo se habla con él</h1>
    <p class="lead">Antes de crear nada necesitas un mapa: <strong>quién es quién</strong> (proveedor, modelo, endpoint), <strong>qué cuesta</strong> y <strong>qué es una API</strong> frente a la página web.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 25 min</span><span><b>Dificultad</b> Básica</span><span><b>Necesitas</b> Solo un navegador</span></div>
  </header>

  <h2>El problema que resuelve</h2>
  <p>Cada laboratorio de inteligencia artificial publica sus modelos con una dirección, una cuenta y una clave distintas. Si tu chat quisiera probar tres modelos, tendrías que abrir tres cuentas. <strong>OpenRouter</strong> ofrece un solo punto de acceso: tú hablas con OpenRouter y él reparte la petición al modelo elegido. Su documentación lo resume así: «OpenRouter gives you access to hundreds of AI models through a single API endpoint».</p>
''')
    h.append(src("https://openrouter.ai/docs/quickstart"))
    h.append('''
  <h2>Interfaz web frente a API: dos puertas distintas</h2>
  <p>OpenRouter tiene una página donde tú, persona, exploras modelos y hasta chateas; y una <strong>API</strong> donde tu <em>programa</em> envía peticiones. Se confunden porque comparten dirección, pero funcionan con credenciales distintas.</p>
  <div class="comparison">
    <div class="compare-col neutral"><h4>Interfaz web</h4><div class="compare-body"><ul>
      <li>La usas tú, con el navegador.</li><li>Entras con tu <strong>sesión</strong> (cuenta).</li><li>Sirve para explorar modelos, ver precios y crear keys.</li><li>No hay nada que instalar.</li></ul></div></div>
    <div class="compare-col good"><h4>API</h4><div class="compare-body"><ul>
      <li>La usa tu <strong>código</strong> (backend).</li><li>Se identifica con una <strong>API key</strong> en la cabecera.</li><li>Sirve para que un chat responda dentro de tu app.</li><li>Tampoco se instala: es una dirección web.</li></ul></div></div>
  </div>
''')
    h.append(src("https://openrouter.ai/docs/faq", "openrouter.ai/docs/faq  (métodos de autenticación)"))
    h.append(shot("openrouter_01_home.png", "https://openrouter.ai",
                  "Página de inicio de OpenRouter con el buscador, el menú Models, Rankings, Docs, Chat y Pricing, y los botones Sign in y Sign up.",
                  "La página principal. Arriba a la derecha están <span class=\"ui\">Sign in</span> y <span class=\"ui\">Sign up</span>; la home también ofrece <span class=\"ui\">Get API key</span>.",
                  "Fuente: openrouter.ai · capturada el 23/11/2026 sin sesión iniciada"))
    h.append(callout("note", "OpenRouter no se «instala»",
                     "<span class=\"tag aclaracion\"></span> En la clase, otro participante comentó que no tenía «instalado» OpenRouter. No hace falta: es un sitio web más una API. Lo único que instalas es tu entorno de trabajo (Python, un editor, tu agente de código)."))
    h.append('''  <p><span class="tag en-clase"></span> En la sesión, el profesor abrió OpenRouter para <strong>crear una API key</strong>, escoger un <strong>modelo gratuito</strong> y conectar con él los dos proyectos de la clase: el dashboard de Puerto A&amp;M y la landing del restaurante.</p>
  <p><span class="tag complemento"></span> <strong>Analogía.</strong> Piensa en una agencia de viajes. Tú pides un destino (el <em>modelo</em>), la agencia (OpenRouter) contrata a la aerolínea que vuela hoy (el <em>proveedor</em>) y te cobra, o no, según la tarifa. Tu <em>API key</em> es el número de cliente: sirve para identificarte ante la agencia, no para entrar a la aerolínea.</p>

  <h2>Conceptos clave en una tabla</h2>
  <p>Estos diez términos aparecen en todo el documento. Léelos una vez; el glosario final los repite.</p>
''')
    h.append(table("Vocabulario de OpenRouter (según su documentación vigente)", ["Término", "Qué es", "Ejemplo"], [
        ["<strong>OpenRouter</strong>", "Servicio con un punto de acceso único a cientos de modelos de IA de distintos laboratorios.", "<code>openrouter.ai</code>"],
        ["<strong>Proveedor</strong>", "Empresa que <em>hospeda y ejecuta</em> un modelo. Un mismo modelo puede tener varios; OpenRouter elige uno y cambia si falla.", "«Google AI Studio» para Gemma 4"],
        ["<strong>Modelo</strong>", "El «cerebro» concreto. Se identifica con un ID <code>laboratorio/nombre</code>.", "<code>google/gemma-4-31b-it:free</code>"],
        ["<strong>Endpoint</strong>", "Dirección web a la que tu programa envía la petición. En OpenRouter también nombra la pareja modelo + proveedor.", "<code>https://openrouter.ai/api/v1/chat/completions</code>"],
        ["<strong>API key</strong>", "Cadena secreta que identifica tu cuenta. Empieza por <code>sk-or-v1-</code>. Se envía en la cabecera <code>Authorization: Bearer …</code>.", "<code>sk-or-v1-XXXXXXXX…</code> (falsa)"],
        ["<strong>Token</strong>", "Trozo de texto (una palabra o parte de ella) en que el modelo lee y escribe. El precio se da por millón de tokens.", "Se cuentan tokens, no palabras"],
        ["<strong>Contexto</strong>", "Máximo de tokens (entrada + salida) que el modelo maneja en una petición.", "262 144 en Gemma 4 31B"],
        ["<strong>Router</strong>", "Un «modelo» especial que elige otro por ti.", "<code>openrouter/free</code>"],
        ["<strong>Variante <code>:free</code></strong>", "Sufijo del ID: la versión gratuita de un modelo, con su propio contexto y límites. No todos la tienen.", "<code>…-it:free</code>"],
        ["<strong>Créditos</strong>", "Saldo prepagado en dólares; cada petición de pago descuenta el suyo. Los modelos <code>:free</code> no consumen saldo.", "Cuenta sin créditos = solo modelos gratis"],
    ]))
    h.append(src2([("https://openrouter.ai/docs/faq", "openrouter.ai/docs/faq"), ("https://openrouter.ai/docs/api_reference/models", "openrouter.ai/docs/api_reference/models"),
                   ("https://openrouter.ai/docs/guides/routing/routers/free-router", "openrouter.ai/docs/guides/routing/routers/free-router")]))

    h.append('''
  <h2>Tokens, costo y límites sin letra chica</h2>
  <p>Los modelos de <strong>pago</strong> cobran por tokens: un precio por millón de tokens de entrada (tu pregunta más el <code>soul.md</code> y el historial) y otro por los de salida (la respuesta). Los modelos <strong>gratuitos</strong> tienen precio cero, pero un <strong>tope de peticiones</strong> (capítulo 3). Tu chat gasta tokens aunque el modelo sea gratis: por eso conviene limitar la longitud de la respuesta (<code>max_tokens</code>) y del historial.</p>
  <div class="comparison">
    <div class="compare-col bad"><h4>Lo que se dijo en clase</h4><div class="compare-body"><p class="small"><span class="tag en-clase"></span> OpenRouter «nos da acceso a los modelos de ChatGPT, pero no con suscripción, de forma gratuita».</p></div></div>
    <div class="compare-col good"><h4>Lo que muestra el catálogo hoy</h4><div class="compare-body"><p class="small"><span class="tag aclaracion"></span> Los modelos gratuitos del 23/11/2026 son de otros laboratorios (Google, NVIDIA, Baidu…). Los de OpenAI o Anthropic se pagan con créditos. Tu suscripción a ChatGPT o Claude <strong>no</strong> sirve como API key.</p></div></div>
  </div>
''')
    h.append(src2([("https://openrouter.ai/api/v1/models", "openrouter.ai/api/v1/models"), ("https://openrouter.ai/docs/faq", "openrouter.ai/docs/faq")]))
    h.append('''
  <h2>El mapa de la práctica y lo que pasó en clase</h2>
  <p>Todo el trabajo de esta guía se resume en un camino: el navegador habla con <strong>tu</strong> backend, y solo el backend habla con OpenRouter con la clave (figura al final).</p>
''')
    h.append('''  <p><span class="tag en-clase"></span> Así transcurrió el tramo de OpenRouter durante la sesión (minutos aproximados, reconstruidos de la transcripción):</p>
  <ol class="timeline approx">
    <li><span class="t-time">01:05</span><span class="t-title">Abrir la web y crear la key</span><p>Nombre, caducidad y límite de crédito. Se explicó que la clave se ve una sola vez.</p></li>
    <li><span class="t-time">01:11</span><span class="t-title">Prompt de conexión con modelo gratuito</span><p>Se pegó la clave en el chat del agente («solo para la demo»); el profesor la reconoció como mala práctica (se corrige aquí).</p></li>
    <li><span class="t-time">01:24</span><span class="t-title">Preguntas «irracionales»</span><p>Palas, cemento, «crea una imagen de un gato»: así se prueba que un asistente no inventa.</p></li>
    <li><span class="t-time">01:43</span><span class="t-title">«Pendiente de conexión»</span><p>Chat en modo local, modelo saturado o webhook vacío de n8n.</p></li>
  </ol>
''')
    h.append(fig("arquitectura_general.svg",
                 "Diagrama de izquierda a derecha: navegador y frontend en la zona pública; backend seguro con candado y la API key en variables de entorno en la zona privada; OpenRouter y Supabase como servicios externos. La clave nunca llega al navegador.",
                 "La arquitectura de toda la biblioteca. Esta guía construye el tramo <em>backend → OpenRouter</em>."))
    h.append("</section>\n")

    return "\n".join(h)
