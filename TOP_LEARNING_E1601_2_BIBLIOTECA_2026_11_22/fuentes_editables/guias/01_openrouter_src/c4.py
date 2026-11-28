# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-arquitectura-segura">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 4 · Arquitectura segura</p>
    <h1 class="chapter-title">Navegador → backend → OpenRouter: dónde vive el secreto</h1>
    <p class="lead">El navegador de cualquiera puede inspeccionarse. Por eso la API key vive <strong>solo en el backend</strong>, y el navegador habla únicamente con <strong>tu</strong> servidor. También aclaramos qué pasa con la privacidad de tus datos.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 30 min</span><span><b>Dificultad</b> Intermedia</span><span><b>Necesitas</b> Una carpeta de proyecto y, opcional, Git</span></div>
  </header>

  <h2>Por qué no se llama a OpenRouter desde la página</h2>
  <p>Una página web (frontend) es código que se descarga al navegador de cada visitante. Cualquier persona puede abrirlo con <kbd>F12</kbd> y leer lo que haya dentro, incluida una clave. Hay tres razones prácticas para no llamar a OpenRouter desde allí:</p>
  <ol>
    <li><strong>La clave quedaría a la vista.</strong> Quien la copie gasta tu cupo y puede dejar tu chat sin servicio.</li>
    <li><strong>GitHub Pages no guarda secretos ni ejecuta Python.</strong> <span class="tag en-clase"></span> El profesor lo mostró: su landing publicada contestaba solo con respuestas predefinidas porque la IA necesita un backend.</li>
    <li><strong>Puede fallar por CORS.</strong> OpenRouter lista «CORS» entre las causas del error 400: el navegador bloquea llamadas entre dominios que no lo permiten.</li>
  </ol>
''')
    h.append(src("https://openrouter.ai/docs/api_reference/errors-and-debugging", "openrouter.ai/docs/api_reference/errors-and-debugging"))
    h.append(fig("flujo_seguro_api_key.svg",
                 "Dos paneles. Incorrecto: clave en el código del frontend, pegada en un chat o en un .env subido a GitHub; cualquiera puede leerla. Correcto: el navegador llama a tu backend, que lee la clave de una variable de entorno y es el único que habla con OpenRouter. Si se expone, se revoca.",
                 "Incorrecto frente a correcto. Esta es la única arquitectura que usan las cinco guías."))
    h.append('''
  <h2>Dónde sí y dónde no guardar la clave</h2>
''')
    h.append(table("Lugares comunes y su veredicto", ["Lugar", "¿Es seguro?", "Por qué"], [
        ["Chat de clases, prompt de un agente, correo, WhatsApp", ("no", "No"), "Queda en historiales, transcripciones y capturas; viaja a terceros."],
        ["Código del frontend (HTML, JS, CSS)", ("no", "No"), "Cualquiera lo lee con F12."],
        ["Repositorio de GitHub (incluido un <code>.env</code> subido)", ("no", "No"), "Público o no, queda en el historial; borrar no basta."],
        ["Variables <code>NEXT_PUBLIC_</code> o compiladas al navegador", ("no", "No"), "Se publican dentro del código de la página."],
        ["<code>.env</code> local en el backend, ignorado por Git", ("ok", "Sí"), "Solo existe en tu computadora."],
        ["Variable de entorno de la terminal o de tu plataforma (tipo Secret)", ("ok", "Sí"), "Solo la lee el proceso del servidor."],
    ]))
    h.append('''
  <h2>Los tres archivos de la práctica</h2>
  <p>Se leen en orden: el <code>.env</code> contiene tu clave real (solo en tu máquina), el <code>.env.example</code> es la plantilla <strong>vacía</strong> que sí se sube, y el <code>.gitignore</code> impide que Git recoja el primero. Son los mismos del kit de referencia, probados el 23/11/2026.</p>
''')
    h.append(code(".env.example", '''# Copia este archivo como .env y llena los valores SOLO en tu computadora.
# NUNCA subas .env a GitHub ni pegues estas claves en chats, prompts o en el frontend.
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
# Opcional (modelos de respaldo, solo IDs que terminen en :free):
# OPENROUTER_FALLBACK_MODELS=
# Orígenes permitidos por CORS si el frontend vive en otro dominio:
# ALLOWED_ORIGINS=''', "env"))
    h.append(code(".gitignore", '''.env
.env.*
!.env.example
.venv/
venv/
__pycache__/
*.pyc''', "env"))
    h.append('''  <p>Los nombres de variable son iguales en todas las guías: <code>OPENROUTER_API_KEY</code>, <code>OPENROUTER_MODEL</code>, <code>ALLOWED_ORIGINS</code> (y, para la guía 04, <code>SUPABASE_URL</code>, <code>SUPABASE_PUBLISHABLE_KEY</code> y <code>SUPABASE_SECRET_KEY</code>, esta última solo en el servidor). En Vercel la clave se carga como variable tipo <em>Secret</em> y requiere un nuevo despliegue (guía 03, cap. 7).</p>
  <h3>Prueba observable: Git debe ignorar el <code>.env</code></h3>
''')
    h.append(terminal("Prueba verificada el 23/11/2026 (Git en Linux; mismo resultado esperado en Windows)", '''
PS> git check-ignore -v .env
.gitignore:1:.env	.env
PS> git add .
PS> git status --short
A  .env.example
A  .gitignore
# El .env NO aparece en la lista: Git lo ignora. Si apareciera, detente y revisa el .gitignore.
PS> git grep -n "sk-or-"
# (sin resultados) Si imprime una línea, hay una clave dentro de un archivo versionado.
'''))
    h.append('''  <p class="small muted">Prueba negativa que también se hizo: al versionar un archivo con una clave <em>falsa</em> (<code>sk-or-v1-XXXXXXXX</code>), <code>git grep</code> imprimió la línea y terminó con código 0; al quitarlo, no imprimió nada (código 1).</p>

  <h2>Escribir la clave en Windows sin dejar rastro</h2>
  <p>Hay dos formas seguras. Elige una; la A es la que usarán tus backends.</p>
  <div class="two-col">
    <div><h4>A · Editar el <code>.env</code> a mano</h4><p>En PowerShell, dentro de la carpeta del proyecto: <code>notepad .env</code>. Escribe <code>OPENROUTER_API_KEY=</code> y pega la clave. Guarda y cierra. El backend la lee al arrancar (por ejemplo con <code>python-dotenv</code>).</p></div>
    <div><h4>B · Variable solo de esta ventana</h4><p>Para scripts sueltos: <code>$env:OPENROUTER_API_KEY = Read-Host "Clave"</code> y pega la clave cuando la pida. Desaparece al cerrar la ventana. <em>No</em> la escribas dentro de la propia línea del comando: puede quedar en el historial.</p></div>
  </div>
  <p class="small"><span class="tag pendiente"></span> Los comandos de PowerShell siguen la sintaxis estándar; no se ejecutaron en Windows en esta producción. Si <code>Read-Host</code> muestra lo que escribes, no compartas pantalla en ese momento.</p>

  <h2>Privacidad: una API en la nube no es «local»</h2>
  <div class="comparison">
    <div class="compare-col bad"><h4>Lo que se dijo en clase</h4><div class="compare-body"><p class="small"><span class="tag en-clase"></span> Con API «la IA corre en un servidor local» y «las empresas usan API para que Anthropic no entrene con sus conversaciones».</p></div></div>
    <div class="compare-col good"><h4>Lo que dice la documentación</h4><div class="compare-body"><p class="small"><span class="tag aclaracion"></span> Con OpenRouter tu texto <strong>sale</strong> hacia OpenRouter y después hacia un proveedor. No es procesamiento local, y que no se entrene con tus datos depende de ajustes y de la política de ese proveedor.</p></div></div>
  </div>
  <h3>Qué documenta OpenRouter</h3>
  <ul>
    <li><strong>Prompts y respuestas:</strong> OpenRouter «does not store your prompts or responses, unless you opt in». Sí guarda metadatos (tokens, latencia) sin el contenido.</li>
    <li><strong>Entrenamiento por proveedores:</strong> en los ajustes de privacidad puedes permitir o no el enrutado a proveedores que «may train on your data (according to their own policies)», con ajustes separados para modelos de pago y gratuitos. «Wherever possible» se evita, «but there are exceptions».</li>
    <li><strong>Por petición:</strong> el parámetro <code>provider.data_collection: "deny"</code> excluye a proveedores que almacenan datos de forma no transitoria.</li>
    <li><strong>ZDR (Zero Data Retention):</strong> exige que no haya almacenamiento rutinario de prompts; algunos modelos pueden dejar de estar disponibles. Si no hay política clara, OpenRouter asume que el endpoint retiene y entrena.</li>
    <li>Si un filtro de privacidad deja sin proveedores a un modelo, la petición falla en lugar de enviarse. <span class="tag pendiente"></span> El código HTTP exacto en modelos gratuitos no se comprobó.</li>
  </ul>
''')
    h.append(src2([("https://openrouter.ai/docs/guides/privacy/data-collection", "openrouter.ai/docs/guides/privacy/data-collection"),
                   ("https://openrouter.ai/docs/guides/privacy/provider-logging", "openrouter.ai/docs/guides/privacy/provider-logging"),
                   ("https://openrouter.ai/docs/guides/features/zdr", "openrouter.ai/docs/guides/features/zdr")]))
    h.append('''  <p><span class="tag pendiente"></span> Los ajustes de privacidad y observabilidad requieren sesión: no se capturaron. En la tabla de precios, «Data Policy-Based Routing» figura como <em>No</em> para el plan gratuito; si tu cuenta no ofrece el interruptor, <strong>asume que no puedes impedir</strong> que un proveedor registre tus datos.</p>
  <p><strong>Reglas de oro:</strong> usa solo datos <span class="sim-badge">Simulación académica</span>; el <strong>backend</strong> elimina lo confidencial <em>antes</em> de construir el prompt; un <code>soul.md</code> no sustituye autenticación ni reglas de acceso; y no pidas ni envíes tarjetas, identificaciones, contraseñas o códigos de verificación.</p>
</section>
''')
    return "\n".join(h)
