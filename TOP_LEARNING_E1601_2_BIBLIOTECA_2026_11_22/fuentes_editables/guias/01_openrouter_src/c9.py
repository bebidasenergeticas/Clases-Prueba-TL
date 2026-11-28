# -*- coding: utf-8 -*-
from lib import *

GLOS = [
    ("API", "Application Programming Interface", "Puerta por la que un programa pide algo a otro servicio. Aquí: tu backend le pide una respuesta al modelo."),
    ("API key", "clave de API", "Cadena secreta que identifica tu cuenta ante la API. Empieza por <code>sk-or-v1-</code>. Solo en el backend."),
    ("Archivo <code>.env</code>", "", "Archivo de texto con variables como <code>OPENROUTER_API_KEY=</code>. Vive en tu computadora y <strong>nunca</strong> se sube a GitHub."),
    ("Backend", "servidor", "Programa que corre en tu máquina o en la nube, guarda los secretos y habla con OpenRouter."),
    ("Backoff exponencial", "espera creciente", "Reintentar esperando cada vez más (1 s, 2 s, 4 s…) para no saturar al servicio."),
    ("Contexto", "context length", "Máximo de tokens (entrada + salida) que un modelo maneja en una petición."),
    ("CORS", "", "Regla del navegador que bloquea llamadas entre dominios no autorizados. Se evita llamando al backend, no a OpenRouter."),
    ("Endpoint", "punto de acceso", "Dirección a la que se envía una petición, como <code>/api/v1/chat/completions</code>."),
    ("Frontend", "", "La página que ve la persona (HTML, CSS y JavaScript). Cualquiera puede leer su código."),
    ("JSON", "", "Formato de texto para intercambiar datos: llaves, claves y valores. Así viajan peticiones y respuestas."),
    ("Modelo", "", "El «cerebro» concreto, con un ID <code>laboratorio/nombre</code>."),
    ("OpenRouter", "", "Servicio con un punto de acceso único a cientos de modelos. No se instala."),
    ("Proveedor", "provider", "Empresa que hospeda y ejecuta un modelo. Puede haber varios para un mismo modelo."),
    ("Rate limit", "límite de tasa (429)", "Tope de peticiones por minuto o por día. Al superarlo, el servicio responde 429."),
    ("Router", "", "«Modelo» especial que elige otro por ti, como <code>openrouter/free</code>."),
    ("<code>soul.md</code>", "", "Convención del proyecto: archivo Markdown con las reglas del asistente que el backend envía como mensaje <code>system</code>. No es un estándar."),
    ("Token", "", "Unidad de texto en que el modelo lee, escribe y cobra."),
    ("Variable de entorno", "", "Valor que el sistema entrega a un programa al arrancar, sin escribirlo en el código."),
    ("ZDR", "Zero Data Retention", "Opción para que no haya almacenamiento rutinario de prompts y respuestas; puede limitar los modelos disponibles."),
]


def build():
    h = []
    h.append('''<section class="chapter unnumbered" id="cierre">
  <header class="chapter-head">
    <p class="chapter-kicker">Cierre</p>
    <h1 class="chapter-title">Checklist, evaluación y qué sigue</h1>
    <p class="lead">Comprueba que dominas lo esencial antes de pasar a las guías de GitHub, Vercel y Supabase.</p>
  </header>
  <div class="checklist-box"><h3>Puedo…</h3>
    <ul class="checklist">
      <li>Explicar proveedor, modelo, endpoint y API key; crear una key con límite y caducidad y revocarla.</li>
      <li>Guardar la clave solo en <code>.env</code> o en variables del servidor, con <code>.gitignore</code> verificado.</li>
      <li>Consultar en vivo los modelos gratuitos y comprobar su disponibilidad.</li>
      <li>Hacer una petición desde Python y PowerShell o <code>curl.exe</code>; explicar el límite de los modelos <code>:free</code> y por qué un respaldo de pago cobra.</li>
      <li>Separar el asistente analista del asistente anfitrión, cada uno con su <code>soul.md</code>.</li>
      <li>Diagnosticar un chat usando el código HTTP, la matriz y los registros.</li>
      <li>Explicar por qué una API en la nube no es procesamiento local.</li>
    </ul>
  </div>

  <h2 class="no-toc">Mini evaluación</h2>
  <ol class="quiz">
    <li><p class="q">¿Dónde debe vivir tu API key de OpenRouter?</p><ul class="options"><li>En el archivo <code>app.js</code> de la página, para que el chat funcione.</li><li>En el <code>.env</code> o las variables de entorno del backend.</li><li>En el prompt del agente, para que la configure.</li></ul></li>
    <li><p class="q">¿Qué indica el sufijo <code>:free</code> en el ID de un modelo?</p><ul class="options"><li>Que el modelo siempre está disponible.</li><li>Que es la variante gratuita de ese modelo, con límites propios.</li><li>Que el modelo es de pago con descuento.</li></ul></li>
    <li><p class="q">Tu chat recibe un 429 con un modelo gratuito. ¿Qué haces?</p><ul class="options"><li>Crear varias claves nuevas para reiniciar el cupo.</li><li>Esperar con pausa creciente y, si sigue, probar otro modelo <code>:free</code>.</li><li>Pagar de inmediato un modelo caro.</li></ul></li>
    <li><p class="q">Pones un modelo <em>sin</em> <code>:free</code> como respaldo de uno gratuito. ¿Qué puede pasar?</p><ul class="options"><li>Nada: el primero es gratis, así que todo lo es.</li><li>Se cobra el respaldo a su propio precio si se usa.</li></ul></li>
    <li><p class="q">¿Qué es <code>soul.md</code>?</p><ul class="options"><li>Un estándar de OpenRouter que protege los datos.</li><li>Una convención del proyecto: Markdown que tu backend envía como mensaje <code>system</code>.</li><li>Un archivo que sustituye la autenticación.</li></ul></li>
    <li><p class="q">Usas OpenRouter con un modelo gratuito. ¿Tus datos se procesan en local?</p><ul class="options"><li>Sí, porque es una API.</li><li>No: salen hacia OpenRouter y un proveedor; revisa sus políticas.</li></ul></li>
  </ol>
  <div class="answers"><h3>Soluciones</h3><ol>
    <li><strong>B.</strong> La clave solo vive en el backend; el frontend y los chats son públicos o dejan rastro.</li>
    <li><strong>B.</strong> Es la versión gratuita, con contexto y límites propios; no todos los modelos la tienen.</li>
    <li><strong>B.</strong> Más claves no cambian tu cupo; la espera y el cambio entre gratuitos sí ayudan.</li>
    <li><strong>B.</strong> «Each model is billed at its own price»: un respaldo de pago cobra aunque el primero fuera gratuito.</li>
    <li><strong>B.</strong> Es una convención del proyecto y no reemplaza autenticación ni reglas de acceso.</li>
    <li><strong>B.</strong> Una API en la nube envía tu texto fuera; el no entrenamiento depende de ajustes y del proveedor.</li>
  </ol></div>

  <p class="small"><strong>Qué sigue:</strong> guía 02 (GitHub), guía 03 (Vercel), guía 04 (Supabase) y guía 05 (la clase completa). Al cerrar la clase del 22/11/2026, Vercel y Supabase seguían en proceso, sin prueba de punta a punta.</p>
</section>

<section class="chapter unnumbered" id="indices">
  <header class="chapter-head">
    <p class="chapter-kicker">Referencia</p>
    <h1 class="chapter-title">Índices, referencias y glosario</h1>
  </header>
  <nav class="toc-mini" data-auto="prompts" data-title="Índice de prompts de esta guía"></nav>
  <nav class="toc-mini" data-auto="errors" data-title="Índice de errores"></nav>
  <nav class="toc-mini" data-auto="exercises" data-title="Índice de ejercicios"></nav>

  <h2 class="no-toc">Referencias oficiales (verificadas el 23/11/2026)</h2>
''')
    refs = [("https://openrouter.ai/docs/quickstart", "Inicio rápido y endpoint"), ("https://openrouter.ai/docs/faq", "Preguntas frecuentes: créditos, modelos gratuitos, autenticación"),
            ("https://openrouter.ai/docs/api_reference/limits", "Límites de crédito y de tasa; <code>GET /api/v1/key</code>"),
            ("https://openrouter.ai/docs/api_reference/authentication", "API keys y errores 401"),
            ("https://openrouter.ai/docs/api_reference/errors-and-debugging", "Códigos de error y su forma"),
            ("https://openrouter.ai/docs/guides/routing/model-variants/free", "Variante <code>:free</code> y aviso de respaldo de pago"),
            ("https://openrouter.ai/docs/guides/routing/routers/free-router", "Router <code>openrouter/free</code>"),
            ("https://openrouter.ai/docs/guides/routing/model-fallbacks", "Respaldo entre modelos"),
            ("https://openrouter.ai/docs/guides/privacy/data-collection", "Recopilación de datos"),
            ("https://openrouter.ai/docs/guides/privacy/provider-logging", "Registro y entrenamiento por proveedores"),
            ("https://openrouter.ai/docs/guides/features/zdr", "Retención cero de datos (ZDR)"),
            ("https://openrouter.ai/docs/guides/overview/auth/security-settings", "Ajustes de seguridad de claves"),
]
    rows = [[f'<a class="src" href="{u}">{u.replace("https://", "")}</a>', d] for u, d in refs]
    h.append(table("Documentación oficial de OpenRouter citada en esta guía", ["Dirección", "Para qué sirve"], rows))
    h.append('''
  <h2 class="no-toc">Glosario</h2>
  <dl class="glossary">
''')
    for t, en, d in GLOS:
        e = f' <span class="en">({en})</span>' if en else ""
        h.append(f"    <div><dt>{t}{e}</dt><dd>{d}</dd></div>")
    h.append("  </dl>\n</section>\n")

    h.append('''<section class="rescue">
  <div class="rescue-head"><p class="rescue-kicker">Página de rescate</p><h2>Si te atoras, haz esto</h2><p>Casi siempre el problema es uno de cuatro. Pruébalos en este orden, un minuto cada uno.</p></div>
  <div class="rescue-block"><span class="meta">Paso 1 · 1 minuto</span><h3>¿Está encendido tu backend?</h3><ol><li>Abre <code>http://127.0.0.1:8000/api/health</code> (o tu puerto).</li><li>Si no carga, arranca <code>uvicorn app:app --port 8000</code> y recarga con <kbd>Ctrl</kbd>+<kbd>F5</kbd>.</li></ol></div>
  <div class="rescue-block"><span class="meta">Paso 2 · 2 minutos</span><h3>¿Llegó la clave al backend?</h3><ol><li>Comprueba que <code>OPENROUTER_API_KEY</code> está definida <em>en la misma ventana</em> donde arrancaste el servidor.</li><li>Reinicia el servidor: la lee solo al arrancar. Si dudas de la clave, crea otra con caducidad.</li></ol></div>
  <div class="rescue-block"><span class="meta">Paso 3 · 2 minutos</span><h3>¿Qué código HTTP devuelve?</h3><ol><li>Ejecuta <code>python chat_minimo.py "hola"</code> y lee el código.</li><li>401 → clave · 402 → créditos o límite · 404 → ID del modelo · 429 → espera o cambia de modelo · 5xx → repite luego.</li></ol></div>
  <div class="rescue-block"><span class="meta">Paso 4 · 2 minutos</span><h3>¿Existe hoy ese modelo?</h3><ol><li>Ejecuta <code>python listar_modelos_gratis.py</code> y copia un ID de <em>hoy</em> en <code>OPENROUTER_MODEL</code>.</li><li>Reinicia el servidor y prueba de nuevo.</li></ol></div>
  <div class="rescue-block"><span class="meta">Plan B</span><h3>Pide ayuda con un mensaje útil</h3><ol><li>Escribe: el <strong>código HTTP</strong>, el <strong>ID del modelo</strong>, la hora y lo que ya probaste.</li><li><strong>Nunca</strong> incluyas tu clave, ni en texto ni en captura. Si se te escapó, revócala primero.</li></ol></div>
</section>

<section class="credits">
  <h2>Créditos y aviso</h2>
  <p><strong>Autoría:</strong> Kevin Daniel Martínez Orozco — Profesor de Inteligencia Artificial Aplicada y Automatización. Grupo E1601.2 — Inteligencia Artificial, Top Learning.</p>
  <p><strong>Fechas:</strong> clase del 22/11/2026; verificación técnica del 23/11/2026.</p>
  <h3>Aviso</h3>
  <p>Esta guía complementaria del profesor se basa en la clase y <strong>no sustituye los materiales institucionales autorizados de Top Learning</strong>. Restaurante, menú, ventas, clientes y reservas de <strong>Puerto A&amp;M</strong> son una <strong>simulación académica</strong>. Los precios, límites, modelos y pantallas de las plataformas cambian a diario; consulta siempre la documentación oficial citada. Los esquemas ilustrativos están rotulados y pueden diferir de la interfaz real. Las capturas son de páginas públicas, sin sesión iniciada, tomadas el 23/11/2026.</p>
  <p>OpenRouter y las demás plataformas mencionadas pertenecen a sus respectivos titulares; no hay patrocinio ni respaldo de su parte. Ninguna clave real aparece en este documento: los valores <code>sk-or-v1-XXXXXXXX…</code> son falsos.</p>
  <div class="brand-foot"><span>Top Learning</span><span>E1601.2 · Inteligencia Artificial</span><span>23/11/2026</span></div>
</section>
''')
    return "\n".join(h)
