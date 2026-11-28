# -*- coding: utf-8 -*-
from lib import *

MOD = {"text+image->text": "texto + imagen → texto", "text->text": "texto → texto",
       "text+image+video->text": "texto + imagen + video → texto",
       "text+image+audio+video->text": "texto + imagen + audio + video → texto"}


def tabla_free():
    d = json.load(open(ROOT / "evidencias_qa" / "openrouter_modelos_free_2026-11-23.json", encoding="utf-8"))
    rows = []
    for m in d["modelos"]:
        i = m["id"]
        if not (i.endswith(":free") or i == "openrouter/free"):
            continue
        nota = []
        if i == "openrouter/free":
            nota.append("router: elige uno al azar")
        if "preview" in i:
            nota.append("preview")
        if m.get("expiration_date"):
            nota.append("caduca " + m["expiration_date"])
        if "reasoning" in i:
            nota.append("razonamiento")
        rows.append([f"<code>{i}</code>", ("num", f'{m["context_length"]:,}'.replace(",", " ")), MOD.get(m["modality"], m["modality"]), ", ".join(nota) or "—"])
    return table("Modelos de texto con precio 0 y sufijo :free (foto del 23/11/2026, ≈ 07:45 UTC)", ["ID del modelo", "Contexto (tokens)", "Entrada → salida", "Nota"], rows)


def build():
    h = []
    h.append('''<section class="chapter" id="cap-modelos-gratis">
  <header class="chapter-head">
    <p class="chapter-kicker">Parte 3 · Modelos gratuitos</p>
    <h1 class="chapter-title">Encuentra un modelo gratuito que exista hoy</h1>
    <p class="lead">La lista de modelos gratuitos <strong>cambia a diario</strong>. Aquí no te damos «el» modelo: te enseñamos a <strong>consultarla en vivo</strong>, a leer sus límites y a reaccionar ante un error 429.</p>
    <div class="chapter-meta"><span><b>Tiempo estimado</b> 40 min</span><span><b>Dificultad</b> Básica a intermedia</span><span><b>Necesitas</b> Navegador y, para el código, Python</span></div>
  </header>

  <h2>Qué significa «gratis» en OpenRouter</h2>
  <p>Hay dos maneras de usar un modelo sin gastar créditos:</p>
  <ul>
    <li><strong>Variante <code>:free</code>.</strong> Se añade el sufijo al ID del modelo, pero «only models that list one support it»: no todo modelo la tiene.</li>
    <li><strong>El router <code>openrouter/free</code>.</strong> Elige <em>al azar</em> un modelo gratuito disponible que soporte lo que pides, y no puedes controlar cuál. La respuesta trae el campo <code>model</code> con el que realmente respondió.</li>
  </ul>
''')
    h.append(src2([("https://openrouter.ai/docs/guides/routing/model-variants/free", "openrouter.ai/docs/guides/routing/model-variants/free"),
                   ("https://openrouter.ai/docs/guides/routing/routers/free-router", "openrouter.ai/docs/guides/routing/routers/free-router")]))
    h.append('''  <h3>Los límites oficiales de los modelos <code>:free</code></h3>
''')
    h.append('<div class="keep">' + table("Límites de uso gratuito (modelos con ID que termina en :free)", ["Créditos comprados (histórico)", "Peticiones por minuto", "Peticiones por día"], [
        ["Menos de 10", ("num", "20"), ("num", "50")], ["Al menos 10", ("num", "20"), ("num", "1 000")]]) + '</div>')
    h.append('''  <ul class="small">
    <li>El día se cuenta en <strong>UTC</strong> y el tope se comparte entre todos los modelos gratuitos de tu cuenta. Crear más claves <strong>no</strong> lo reinicia («Making additional accounts or API keys will not affect your rate limits»).</li>
    <li>Con saldo negativo puedes ver errores incluso con modelos gratuitos. El umbral de «10 créditos» es aproximado: la página oficial contiene un fragmento de plantilla sin rellenar; consulta la cifra vigente allí.</li>
  </ul>
''')
    h.append(src("https://openrouter.ai/docs/api_reference/limits", "openrouter.ai/docs/api_reference/limits"))
    h.append('''
  <h2>Búsqueda en la web, paso a paso</h2>
''')
    h.append(steps([
        ("Abre el catálogo filtrado por precio cero", "Entra a <code>openrouter.ai/models?max_price=0</code>. Verás solo modelos cuyo precio de entrada es gratis.", "una lista con «$0/M» en las columnas de precio."),
        ("Abre un modelo y lee su ficha", "Revisa <span class=\"ui\">Price</span> (Free), <span class=\"ui\">Context</span>, la tabla <span class=\"ui\">Providers</span> con su <span class=\"ui\">Uptime</span> y, si existe, la etiqueta de política de datos.", "la ficha de la figura siguiente."),
        ("Copia el ID exacto", "Usa el botón de copiar junto al ID (por ejemplo <code>google/gemma-4-31b-it:free</code>). Un guion o una letra de más produce un 404.", "el ID en tu portapapeles."),
    ]))
    h.append(src2([("https://openrouter.ai/docs/faq", "openrouter.ai/docs/faq  (filtro max_price=0)"), ("https://openrouter.ai/collections/free-models", "openrouter.ai/collections/free-models")]))
    h.append(shot("openrouter_03_modelo_free_gemma4.png", "https://openrouter.ai/google/gemma-4-31b-it:free",
                  "Ficha del modelo Google Gemma 4 31B (free) con modalidades, precio Free, contexto 262K, y la tabla de proveedores con Google AI Studio, latencia, rendimiento y uptime.",
                  "Ficha de un modelo gratuito: precio <em>Free</em>, contexto 262K, proveedor y <em>Uptime</em>. Es un ejemplo del día, no una recomendación.",
                  "Fuente: openrouter.ai · capturada el 23/11/2026"))
    h.append('''
  <h2>Consulta en vivo con código (sin clave)</h2>
  <p>El catálogo es público: no necesitas clave para leerlo. Este script, probado el 23/11/2026, lista los modelos gratuitos de texto ordenados por contexto.</p>
''')
    h.append(code("listar_modelos_gratis.py", (ROOT / "fuentes_editables/kit_referencia/openrouter/listar_modelos_gratis.py").read_text(encoding="utf-8")))
    h.append(terminal("Salida real · 23/11/2026", "PS> python listar_modelos_gratis.py\n" + (HERE / "salida_listar.txt").read_text(encoding="utf-8")))
    h.append('''  <p><span class="tag pendiente"></span> <strong>Versión PowerShell</strong> (sintaxis estándar; no ejecutada en Windows en esta producción):</p>
''')
    h.append(code("listar_gratis.ps1", '''(Invoke-RestMethod https://openrouter.ai/api/v1/models).data |
  Where-Object { ($_.id -like '*:free' -or $_.id -eq 'openrouter/free') -and $_.pricing.prompt -eq '0' } |
  Sort-Object context_length -Descending |
  Select-Object id, context_length''', "ps"))
    h.append('''  <p>Para saber si <em>un</em> modelo tiene proveedor activo ahora, consulta sus «endpoints» (también público). <span class="tag actualizacion"></span> Verificado con Gemma 4 31B: proveedor Google AI Studio, <code>uptime_last_1d: 100</code>; un ID inexistente devuelve 404.</p>
''')
    h.append(terminal("Windows PowerShell · disponibilidad en vivo", '''
PS> curl.exe https://openrouter.ai/api/v1/models/google/gemma-4-31b-it:free/endpoints
# Resultado del 23/11/2026 (resumen): proveedor "Google AI Studio", context_length 262144,
# pricing.prompt "0", uptime_last_1d 100. La cifra cambia cada día.
PS> curl.exe https://openrouter.ai/api/v1/models/foo/bar-inexistente:free/endpoints
{"error":{"message":"Not Found","code":404}}
'''))
    h.append('''
  <h2>La foto del 23/11/2026</h2>
  <p><span class="tag actualizacion"></span> Esto es lo que devolvió la consulta anterior el 23/11/2026 (≈ 07:45 UTC): <strong>477</strong> modelos de texto en el catálogo y <strong>15</strong> con precio cero; <strong>13</strong> cumplen «sufijo <code>:free</code> o router». Archivo completo en <code>evidencias_qa/openrouter_modelos_free_2026-11-23.json</code>.</p>
''')
    h.append(tabla_free())
    h.append(src("https://openrouter.ai/api/v1/models", "openrouter.ai/api/v1/models  (catálogo en vivo)"))
    h.append('''  <p class="small"><strong>Foto, no receta:</strong> varios de estos IDs habrán cambiado o caducado cuando leas esto; repite la consulta. Dos <em>previews</em> de audio (<code>google/lyria-3-…</code>) tienen precio 0 <strong>sin</strong> sufijo <code>:free</code>: no son para chat.</p>
''')
    h.append('''
  <h2>Cómo elegir sin casarte con un modelo</h2>
  <div class="checklist-box"><h3>Antes de fijar un modelo en <code>OPENROUTER_MODEL</code></h3>
    <ul class="checklist">
      <li>El ID termina en <code>:free</code> (o es <code>openrouter/free</code>) y sale en la consulta de <em>hoy</em>.</li>
      <li>Es de <strong>texto → texto</strong> (o acepta texto): no de audio, imagen o <em>embeddings</em>.</li>
      <li>Su contexto alcanza para tu <code>soul.md</code> + historial + pregunta.</li>
      <li>Tiene proveedor activo, buen <em>uptime</em> y ninguna fecha de caducidad cercana (<code>expiration_date</code>).</li>
      <li>Leíste su etiqueta de política de datos antes de enviar algo que no sea ficticio.</li>
    </ul>
  </div>
  <p><span class="tag complemento"></span> <code>openrouter/free</code> es cómodo para empezar, pero su calidad varía entre mensajes (cada respuesta puede venir de un modelo distinto): para un <code>soul.md</code> estricto conviene fijar un modelo concreto y probarlo.</p>

  <h2>Qué hacer ante un 429 (y por qué un fallback puede costarte dinero)</h2>
  <p>El 429 significa «estás limitado por tasa»: pasaste el tope por minuto o por día, o el proveedor está saturado (en clase: modelo «muy saturado»). Reacciona <strong>esperando y reintentando</strong>; si no se resuelve, pasa a otro modelo <strong>gratuito</strong>.</p>
''')
    h.append('''  <p><strong>Advertencia oficial:</strong> «Each model is billed at its own price, so a fallback to a paid model incurs charges even though the first model was <code>:free</code>.» Para no gastar, lista solo modelos <code>:free</code> en el respaldo, o usa <code>openrouter/free</code> por sí solo.</p>
''')
    h.append(src2([("https://openrouter.ai/docs/guides/routing/model-variants/free", "openrouter.ai/docs/guides/routing/model-variants/free"),
                   ("https://openrouter.ai/docs/guides/routing/model-fallbacks", "openrouter.ai/docs/guides/routing/model-fallbacks")]))
    h.append(fig("fallback_modelos_free.svg",
                 "Flujo vertical: modelo principal gratuito; entregar si hay respuesta 200; si hay 429, 408 o 5xx esperar y reintentar; si sigue fallando pasar al siguiente modelo gratuito; si todos fallan, responder en modo sin IA. Advertencia: un modelo de respaldo de pago se cobra aunque el primero fuera gratuito.",
                 "El orden de reacción del backend, con la advertencia sobre el costo."))
    h.append("</section>\n")
    return "\n".join(h)
