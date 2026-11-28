# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="chapter" id="cap-cuenta-key">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 2 · Cuenta y seguridad</p>
    <h1 class="chapter-title">Crea tu cuenta y tu API key sin exponerla</h1>
    <p class="lead">Una key bien creada tiene <strong>nombre, límite y caducidad</strong>, se copia una sola vez a un lugar secreto y se puede <strong>revocar</strong> en un minuto. Aquí aprendes cada paso, y qué hacer si algo sale mal.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 25 min</span><span><b>Dificultad</b> Básica</span><span><b>Necesitas</b> Navegador y un correo que controles</span></div>
  </header>

  <h2>Registro de la cuenta</h2>
  <p><span class="tag en-clase"></span> El profesor entró a OpenRouter con su cuenta de Google «en un clic». Cada quien puede elegir el método que la pantalla de registro ofrezca.</p>
''')
    h.append(steps([
        ("Abre OpenRouter", "Escribe <code>openrouter.ai</code> en tu navegador. No descargues ningún programa.", "la página de inicio con los botones <span class=\"ui\">Sign in</span> y <span class=\"ui\">Sign up</span>."),
        ("Pulsa Sign up y elige cómo entrar", "Elige uno de los métodos que ofrezca la pantalla. Usa un correo que controles y que tenga verificación en dos pasos.", "una cuenta nueva o tu panel si ya existía."),
        ("Confirma tu correo si te lo piden", "Abre el mensaje de verificación y sigue el enlace. No compartas códigos con nadie.", "la sesión iniciada, con tu nombre o correo arriba a la derecha."),
    ]))
    h.append('''  <p><span class="tag pendiente"></span> En esta producción no se pudo abrir el formulario de registro (el widget de inicio de sesión no cargó en el entorno de trabajo). <strong>No se confirma</strong> qué métodos ofrece hoy (Google, GitHub o correo) ni qué ocurre exactamente si entras con Google o con GitHub. Lo razonable es que tu cuenta de OpenRouter quede asociada a esa identidad; verifícalo en tu pantalla.</p>
  <p><span class="tag complemento"></span> Si entras con Google o GitHub, protege primero <em>esa</em> cuenta (verificación en dos pasos): quien la controle, controla tu OpenRouter. La guía 02 (cap. 2) explica el 2FA de GitHub.</p>

  <h2>Encuentra la sección de claves</h2>
  <p>La documentación indica que las claves se administran en <code>openrouter.ai/keys</code>. Desde la página principal también llegas con <span class="ui">Get API key</span>. Requiere sesión iniciada, por eso aquí no hay captura real: usa este esquema para ubicarte.</p>
''')
    h.append(src("https://openrouter.ai/docs/api_reference/authentication", "openrouter.ai/docs/api_reference/authentication"))
    h.append(fig("esquema_openrouter_crear_api_key.svg",
                 "Esquema genérico: menú lateral con Claves de API, botón Crear clave, ventana con nombre y límite opcional, y un panel que muestra la clave una sola vez con botón Copiar.",
                 "Los seis puntos del esquema. La pantalla real puede incluir además un campo de <strong>caducidad</strong> (en clase apareció) y un selector de reinicio del límite.",
                 cls="figure", schematic=True, credit="Esquema original · Ilustración esquemática"))
    h.append('''
  <h2>Decide nombre, límite y caducidad</h2>
  <p>Estas tres decisiones convierten una llave maestra en una llave con tope. Tómalas <em>antes</em> de pulsar Crear.</p>
''')
    h.append(table("Qué decir en cada campo", ["Campo", "Qué dice la documentación", "En clase", "Práctica recomendada"], [
        ["<strong>Nombre</strong>", "Libre: sirve para saber en qué app se usa.", "«clase E1601.2»", "<code>puerto-am-demo</code>"],
        ["<strong>Límite de crédito</strong>", "Se recomienda en <em>cada</em> clave; agotado el límite, las peticiones se rechazan. Puede reiniciarse a diario, semana o mes.", "Con saldo: monto personalizado. Sin saldo: sin límite.", "El mínimo que permita la pantalla. Si no hay opción, apóyate en la caducidad."],
        ["<strong>Caducidad</strong>", "Las claves pueden expirar y <strong>no se puede alargar</strong> después: se crea otra.", "Recomendó 7 días para pruebas.", "<span class=\"tag complemento\"></span> 7 días para la práctica."],
    ]))
    h.append(src2([("https://openrouter.ai/docs/api_reference/authentication", "openrouter.ai/docs/api_reference/authentication"),
                   ("https://openrouter.ai/docs/guides/overview/auth/security-settings", "openrouter.ai/docs/guides/overview/auth/security-settings")]))
    h.append('<p class="small">La documentación lo dice sin rodeos: «We recommend setting a credit limit on every key. A key with no limit lets a leaked key or a runaway agent spend your entire balance, including any auto top-ups.» Un «agente desbocado» es un programa en bucle que llama a la API sin parar.</p>\n')
    h.append('''
  <h2>Copia, guarda y no la vuelvas a pegar</h2>
  <ol class="steps">
    <li><p class="step-title">Crea la clave y quédate en esa pantalla</p><p>Pulsa <span class="ui">Create key</span> (o el botón equivalente). Aparece la clave completa, que empieza por <code>sk-or-v1-</code>.</p><p class="expect">la clave visible con un botón <span class="ui">Copy</span>.</p></li>
    <li><p class="step-title">Pégala directamente en tu archivo <code>.env</code></p><p>Abre el <code>.env</code> de tu proyecto con el Bloc de notas o con tu editor y escribe la línea <code>OPENROUTER_API_KEY=</code> seguida de la clave. Guarda. <strong>No</strong> la pegues en un chat «para que el agente lo haga».</p><p class="expect">una sola línea en <code>.env</code>, sin comillas ni espacios.</p></li>
    <li><p class="step-title">Guarda una copia en un gestor de contraseñas (opcional)</p><p>Si no la guardas y la pierdes, no pasa nada grave: creas otra.</p></li>
  </ol>
  <p><span class="tag en-clase"></span> El profesor dijo que la clave «solo se puede ver una vez». <span class="tag pendiente"></span> La documentación lo afirma literalmente solo para las claves de <em>gestión</em>; para las normales, compruébalo en tu pantalla y copia la clave en el momento.</p>
''')
    h.append(src("https://openrouter.ai/docs/guides/overview/auth/management-api-keys", "openrouter.ai/docs/guides/overview/auth/management-api-keys"))
    h.append('''
  <h2>Revisar, rotar y revocar</h2>
  <p>Una key tiene ciclo de vida. Revisa cuánto has usado, cámbiala antes de que caduque y desactívala en cuanto sospeches de ella.</p>
''')
    h.append(fig("ciclo_vida_api_key.svg",
                 "Cinco pasos: crear con nombre, límite y caducidad; guardar en .env; usar solo desde el backend; revisar uso y estado; rotar creando otra. Debajo, qué hacer si la clave se expone: revocar ya, crear otra, revisar el uso y recordar que borrar el repositorio no basta.",
                 "El ciclo completo de una clave y, en rojo, el protocolo de emergencia."))
    h.append(steps([
        ("Mira el estado de tu clave", "Desde la terminal puedes preguntar a OpenRouter por tu propia clave: devuelve límite, crédito restante, uso, si es gratuita, la fecha de caducidad y cuántas peticiones a modelos gratuitos llevas hoy.", None),
    ]))
    h.append(terminal("Windows PowerShell · estado de la clave", '''
PS> curl.exe https://openrouter.ai/api/v1/key -H "Authorization: Bearer $env:OPENROUTER_API_KEY"
# Con una clave FALSA (verificado 23/11/2026) el servicio contesta:
{"error":{"message":"User not found.","code":401}}
# Con una clave válida verás los campos: limit, limit_remaining, usage, is_free_tier, expires_at, free_model_daily_requests
'''))
    h.append(src("https://openrouter.ai/docs/api_reference/limits", "openrouter.ai/docs/api_reference/limits  (GET /api/v1/key)"))
    h.append('''  <p><strong>Rotar</strong> es crear una clave nueva con caducidad, mover tu aplicación a ella y después <em>deshabilitar</em> (reversible) o <em>archivar</em> (permanente) la anterior. La caducidad de una clave existente no se puede modificar.</p>

  <h2 id="si-ya-la-expusiste">Si ya la expusiste</h2>
  <p>Pegaste la clave en un chat, en un archivo del frontend, en una captura o en GitHub. Respira: lo que importa es lo que hagas en los próximos cinco minutos.</p>
''')
    h.append(steps([
        ("Revoca la clave ahora mismo", "Entra a <code>openrouter.ai/settings/keys</code>, localiza la clave y bórrala o desactívala. No esperes a «ver si pasa algo».", "la clave desaparecida o marcada como deshabilitada."),
        ("Crea otra clave con límite y caducidad", "Escríbela solo en tu <code>.env</code>. Reinicia tu servidor para que la lea.", None),
        ("Limpia el lugar donde se expuso", "Borra el mensaje, la captura o el commit. Pero recuerda: <strong>borrarlo no deshace la exposición</strong>; por eso el paso 1 es el importante.", None),
        ("Revisa el uso", "Mira si hay consumo que no reconoces. Si lo hay, avisa a quien administre tu cuenta.", None),
    ]))
    h.append(src("https://openrouter.ai/docs/api_reference/authentication", "openrouter.ai/docs/api_reference/authentication  (secret scanning)"))
    h.append(callout("info", "OpenRouter te avisa, pero no confíes en eso",
                     "OpenRouter es socio de GitHub Secret Scanning: si subes una clave a un repositorio público, puede notificarte. Es una red de seguridad, no un permiso para subirla."))
    h.append('''
  <h2>Lo que se hizo en clase y cómo se corrige</h2>
  <p><span class="tag aclaracion"></span> Sin juicios: la prisa de una demostración en vivo explica cada punto. Estos son los matices técnicos que esta biblioteca adopta.</p>
''')
    h.append(table("Cuatro frases de la sesión y su versión segura", ["Lo que se vio o se dijo", "Por qué conviene matizarlo", "Cómo hacerlo"], [
        ["Se pegó la clave en el prompt del agente «solo para la demo».", "El texto viaja al proveedor del modelo, queda en historiales y capturas, y el agente puede copiarlo a archivos.", "El agente crea <code>.env</code> vacío; <strong>tú</strong> escribes la clave en el archivo."],
        ["«Sin fondos no hay riesgo».", "Sin créditos no se gasta dinero, pero la clave puede agotar tu cupo diario gratuito, y si luego compras créditos o hay recarga automática, la misma clave gasta.", "Pon caducidad y, cuando haya saldo, límite de crédito."],
        ["«Sin expiración, sin límite».", "La documentación recomienda límite en cada clave y la caducidad no se puede alargar.", "7 días para la práctica; crea otra después."],
        ["«Si la subes, borra el repositorio».", "Quien la vio ya pudo copiarla; el escaneo de claves no es instantáneo.", "Revoca primero, borra después."],
    ]))
    h.append("</section>\n")
    return "\n".join(h)
