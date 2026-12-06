"""Genera los 7 workflows de n8n de la práctica (Puerto A&M, Semana 15).
Uso: python3 tests/generar_workflows.py  (desde la carpeta de la semana)."""
import json, uuid, os

OUT = os.path.join(os.path.dirname(__file__), "..", "workflows")
uid = lambda: str(uuid.uuid4())

def node(name, typ, ver, pos, params, **kw):
    n = {"parameters": params, "id": uid(), "name": name, "type": typ, "typeVersion": ver, "position": pos}
    n.update(kw); return n

def trigger(pos=(0, 300)):
    return node("Ejecutar prueba manual", "n8n-nodes-base.manualTrigger", 1, list(pos), {})

def sticky(content, pos, w=360, h=260, color=None):
    p = {"content": content, "height": h, "width": w}
    if color: p["color"] = color
    return node("Nota " + uid()[:6], "n8n-nodes-base.stickyNote", 1, list(pos), p)

def assign(name, value, typ="string"):
    return {"id": uid(), "name": name, "value": value, "type": typ}

def setn(name, pos, fields, keep=False):
    p = {"mode": "manual", "assignments": {"assignments": fields}, "options": {}}
    if keep: p["includeOtherFields"] = True
    return node(name, "n8n-nodes-base.set", 3.4, list(pos), p)

def cond(left, op, right=None, typ="string"):
    c = {"id": uid(), "leftValue": left, "operator": {"type": typ, "operation": op}}
    if right is not None: c["rightValue"] = right
    else: c["operator"]["singleValue"] = True
    return c

def conds(clist, comb="and"):
    return {"options": {"caseSensitive": False, "leftValue": "", "typeValidation": "loose", "version": 2},
            "conditions": clist, "combinator": comb}

def ifn(name, pos, clist, comb="and"):
    return node(name, "n8n-nodes-base.if", 2.2, list(pos), {"conditions": conds(clist, comb), "looseTypeValidation": True, "options": {"ignoreCase": True}})

def filtern(name, pos, clist, comb="and"):
    return node(name, "n8n-nodes-base.filter", 2.2, list(pos), {"conditions": conds(clist, comb), "looseTypeValidation": True, "options": {"ignoreCase": True}})

def switchn(name, pos, rules, fallback):
    vals = [{"conditions": conds(cl, "or"), "renameOutput": True, "outputKey": key} for key, cl in rules]
    return node(name, "n8n-nodes-base.switch", 3.2, list(pos),
                {"rules": {"values": vals}, "looseTypeValidation": True,
                 "options": {"ignoreCase": True, "fallbackOutput": "extra", "renameFallbackOutput": fallback}})

def coden(name, pos, js):
    return node(name, "n8n-nodes-base.code", 2, list(pos), {"jsCode": js})

def merge(name, pos, by_field=None):
    if by_field:
        p = {"mode": "combine", "combineBy": "combineByFields", "fieldsToMatchString": by_field, "options": {}}
    else:
        p = {"mode": "combine", "combineBy": "combineByPosition", "options": {}}
    return node(name, "n8n-nodes-base.merge", 3, list(pos), p)

def wf(name, nodes, edges):
    conns = {}
    for src, dst, *rest in edges:
        out = rest[0] if len(rest) > 0 else 0
        inp = rest[1] if len(rest) > 1 else 0
        c = conns.setdefault(src, {"main": []})["main"]
        while len(c) <= out: c.append([])
        c[out].append({"node": dst, "type": "main", "index": inp})
    names = {n["name"] for n in nodes}
    for s, d, *_ in edges: assert s in names and d in names, (s, d)
    return {"name": name, "nodes": nodes, "pinData": {}, "connections": conns, "active": False,
            "settings": {"executionOrder": "v1"}, "tags": [], "meta": {"templateCredsSetupCompleted": True}}

M = "={{ $json.mensaje }}"
T = "Ejecutar prueba manual"
SOL = lambda msg, cid="C001", cli="Laura Demo", canal="web": [assign("cliente_id", cid), assign("cliente", cli), assign("mensaje", msg), assign("canal", canal)]

# Reglas de intención (orden = prioridad). Palabras en minúsculas; ignoreCase activado.
QUEJA = ["queja", "reclamo", "molest", "mal servicio", "frío", "frio"]
RESERVA = ["reserv", "mesa para", "apartar"]
PEDIDO = ["pedir", "pedido", "ordenar", "para llevar", "domicilio"]
PRECIO = ["precio", "cuesta", "costo", "cuánto", "cuanto", "menú", "menu"]
rule = lambda words: [cond(M, "contains", w) for w in words]

def save(fname, w):
    with open(os.path.join(OUT, fname), "w", encoding="utf-8") as f:
        json.dump(w, f, ensure_ascii=False, indent=2)

# ---------- 01 ----------
n = [trigger(),
     setn("Solicitud del cliente", (240, 300), SOL("Quiero conocer los precios del menú")),
     setn("Resultado estructurado", (480, 300), [
         assign("cliente_id", "={{ $json.cliente_id }}"),
         assign("resumen", "={{ $json.cliente }} escribió por {{ $json.canal }}: \"{{ $json.mensaje }}\""),
         assign("longitud_mensaje", "={{ $json.mensaje.length }}", "number"),
         assign("recibido_en", "={{ $now.toISO() }}"),
         assign("estado", "recibido")]),
     sticky("## 01 · Anatomía de un workflow\n**Trigger → Entrada → Salida**\n\n1. Pulsa *Execute workflow*.\n2. Abre cada nodo: compara **INPUT** y **OUTPUT**.\n3. Cambia el `mensaje` y vuelve a ejecutar.\n\nUn nodo **recibe items JSON, opera y devuelve items JSON**.", (-40, -40), 560, 300),
     sticky("### Pregunta\n¿Qué campos son *datos fijos* y cuáles son *expresiones* `{{ }}`?", (560, 120), 300, 160, 6)]
save("01_Puerto_AM_Anatomia_Workflow.json", wf("01 · Puerto A&M · Anatomía de un workflow", n,
     [(T, "Solicitud del cliente"), ("Solicitud del cliente", "Resultado estructurado")]))

# ---------- 02 ----------
n = [trigger(),
     setn("Solicitud", (240, 300), SOL("Quiero conocer los precios")),
     ifn("IF · ¿Pregunta por precios?", (480, 300), [cond(M, "contains", "precio")]),
     setn("Respuesta comercial", (760, 180), [assign("ruta", "comercial"), assign("respuesta", "Con gusto te compartimos nuestro menú y precios.")], keep=True),
     setn("Atención general", (760, 420), [assign("ruta", "general"), assign("respuesta", "Gracias por escribirnos. Un miembro del equipo revisará tu mensaje.")], keep=True),
     sticky("## 02 · Primera decisión con IF\nRegla literal: el mensaje **contiene \"precio\"**.\n\nPrueba en *Solicitud → mensaje*:\n- `Quiero conocer los precios` → TRUE\n- `Quiero presentar una queja` → FALSE\n- `¿Cuánto cuesta el menú?` → **FALSE** ⚠\n\nEl 3.er caso SÍ pregunta por precios, pero no contiene la palabra. La regla compara texto, no entiende significado.", (-40, -60), 520, 340),
     sticky("### Más adelante\nUn agente de IA podría clasificar la **intención semántica** y devolver `{\"intencion\":\"precios\"}`. El IF seguiría decidiendo la ruta, pero sobre un dato ya interpretado.", (1000, 220), 340, 200, 5)]
save("02_Puerto_AM_Decisiones_IF.json", wf("02 · Puerto A&M · Decisiones con IF", n,
     [(T, "Solicitud"), ("Solicitud", "IF · ¿Pregunta por precios?"),
      ("IF · ¿Pregunta por precios?", "Respuesta comercial", 0), ("IF · ¿Pregunta por precios?", "Atención general", 1)]))

# ---------- 03 ----------
outs = [("Quejas", QUEJA, "queja", "Lamentamos lo ocurrido. Un responsable revisará tu caso.", True),
        ("Reservaciones", RESERVA, "reservacion", "Con gusto registramos tu solicitud de reservación.", True),
        ("Pedidos", PEDIDO, "pedido", "Recibimos tu solicitud de pedido. Confirmaremos disponibilidad.", False),
        ("Precios", PRECIO, "precios", "Te compartimos nuestro menú con precios actualizados.", False)]
n = [trigger(), setn("Solicitud", (240, 400), SOL("Quiero reservar una mesa para 4")),
     switchn("Switch · Clasificar mensaje", (480, 400), [(o[0], rule(o[1])) for o in outs], "Otros")]
edges = [(T, "Solicitud"), ("Solicitud", "Switch · Clasificar mensaje")]
for i, (key, _, intent, resp, rev) in enumerate(outs + [("Otros", None, "otros", "Gracias por escribirnos. ¿En qué podemos ayudarte?", False)]):
    nm = f"Respuesta · {key}"
    n.append(setn(nm, (800, 100 + i * 160), [assign("intencion", intent), assign("requiere_revision_humana", rev, "boolean"), assign("respuesta", resp)], keep=True))
    edges.append(("Switch · Clasificar mensaje", nm, i))
n += [sticky("## 03 · Clasificación con Switch\n**IF = 2 caminos · Switch = N caminos.**\n\n**Prioridad explícita** (gana la 1.ª regla que coincide):\n1. Quejas  2. Reservaciones  3. Pedidos  4. Precios  5. Otros (fallback)\n\nPrueba:\n- `Tengo una queja del servicio`\n- `Quiero reservar una mesa para 4`\n- `Quiero pedir dos ceviches`\n- `¿Cuánto cuesta el menú?`\n- `Hola, buenas tardes`\n- `Quiero reservar, pero tengo una queja` → Quejas", (-80, -60), 520, 420),
      sticky("### ¿Por qué quejas primero?\nUn cliente molesto que también quiere reservar necesita atención humana antes que una respuesta automática.", (1100, 120), 300, 180, 3)]
save("03_Puerto_AM_Clasificacion_Switch.json", wf("03 · Puerto A&M · Clasificación con Switch", n, edges))

# ---------- 04 ----------
JS_CLI = "return [\n  { json: { cliente_id: 'C001', nombre: 'Laura Demo' } },\n  { json: { cliente_id: 'C002', nombre: 'Mario Prueba' } },\n];"
JS_CRM = "// ¡Orden distinto a propósito!\nreturn [\n  { json: { cliente_id: 'C002', segmento: 'nuevo', pedidos_previos: 0 } },\n  { json: { cliente_id: 'C001', segmento: 'cliente frecuente', pedidos_previos: 5 } },\n];"
n = [trigger((0, 260)),
     setn("Datos del cliente", (260, 160), [assign("cliente_id", "C001"), assign("nombre", "Laura Demo"), assign("canal", "WhatsApp simulado")]),
     setn("Datos del CRM", (260, 360), [assign("cliente_id", "C001"), assign("segmento", "cliente frecuente"), assign("pedidos_previos", 5, "number")]),
     merge("Merge · Combinar por posición", (540, 260)),
     setn("Perfil enriquecido", (800, 260), [assign("perfil", "={{ $json.nombre }} · {{ $json.segmento }} · {{ $json.pedidos_previos }} pedidos")], keep=True),
     coden("Clientes (orden A)", (260, 720), JS_CLI),
     coden("CRM (orden B)", (260, 900), JS_CRM),
     merge("Merge · Por posición (RIESGO)", (560, 680)),
     merge("Merge · Por cliente_id (CORRECTO)", (560, 940), "cliente_id"),
     sticky("## 04 · Enriquecimiento con Merge\nCombinar por **posición**: item 1 + item 1, item 2 + item 2.\nFunciona aquí porque cada rama trae **un solo** item del mismo cliente.", (180, -60), 520, 180),
     sticky("## Prueba de riesgo ⚠\nLas dos listas tienen **orden distinto**.\n- *Por posición*: Laura recibe el segmento de Mario → **dato incorrecto sin error**.\n- *Por cliente_id*: cada registro se une con su par.\n\nRegla: si existe un identificador común, combina por campo.", (860, 640), 380, 300, 3)]
save("04_Puerto_AM_Combinacion_Merge.json", wf("04 · Puerto A&M · Combinación con Merge", n,
     [(T, "Datos del cliente"), (T, "Datos del CRM"),
      ("Datos del cliente", "Merge · Combinar por posición", 0, 0), ("Datos del CRM", "Merge · Combinar por posición", 0, 1),
      ("Merge · Combinar por posición", "Perfil enriquecido"),
      (T, "Clientes (orden A)"), (T, "CRM (orden B)"),
      ("Clientes (orden A)", "Merge · Por posición (RIESGO)", 0, 0), ("CRM (orden B)", "Merge · Por posición (RIESGO)", 0, 1),
      ("Clientes (orden A)", "Merge · Por cliente_id (CORRECTO)", 0, 0), ("CRM (orden B)", "Merge · Por cliente_id (CORRECTO)", 0, 1)]))

# ---------- 05 ----------
JS_LIST = "// Un Code node puede devolver VARIOS items\nreturn [\n  { json: { cliente_id: 'C001', nombre: 'Laura Demo', segmento: 'prioritario', pedidos_previos: 12 } },\n  { json: { cliente_id: 'C002', nombre: 'Mario Prueba', segmento: 'frecuente', pedidos_previos: 5 } },\n  { json: { cliente_id: 'C003', nombre: 'Ana Ejemplo', segmento: 'nuevo', pedidos_previos: 0 } },\n];"
n = [trigger(),
     coden("Datos de clientes", (240, 300), JS_LIST),
     filtern("Filter · Clientes prioritarios", (480, 300), [cond("={{ $json.segmento }}", "equals", "prioritario"), cond("={{ $json.pedidos_previos }}", "gte", 10, "number")], "or"),
     setn("Preparar seguimiento", (720, 300), [assign("accion", "Llamada de seguimiento personalizada"), assign("responsable", "Gerencia de servicio")], keep=True),
     sticky("## 05 · Selección con Filter\nEntran **3 items**, salen solo los que cumplen:\n`segmento = prioritario` **O** `pedidos_previos ≥ 10`.\n\nMira el contador de items en cada conexión.\n\n**Descartado ≠ error.** Un registro que no pasa el filtro simplemente no continúa; la ejecución termina en verde. Activa *Settings → Always Output Data* o revisa el contador para distinguirlo.", (-40, -100), 560, 340),
     sticky("### Reto\nCambia la regla a `pedidos_previos ≥ 5`. ¿Cuántos clientes pasan ahora?", (760, 120), 280, 140, 6)]
save("05_Puerto_AM_Filtrado_Clientes.json", wf("05 · Puerto A&M · Filtrado de clientes", n,
     [(T, "Datos de clientes"), ("Datos de clientes", "Filter · Clientes prioritarios"), ("Filter · Clientes prioritarios", "Preparar seguimiento")]))

# ---------- 06 / 07 (núcleo compartido) ----------
def centro(x0=0, y0=0):
    P = lambda x, y: (x0 + x, y0 + y)
    ns = [node(T, "n8n-nodes-base.manualTrigger", 1, list(P(0, 400)), {}),
          setn("Solicitud", P(240, 300), SOL("Quiero reservar una mesa para el sábado")),
          setn("Datos del CRM", P(240, 520), [assign("cliente_id", "C001"), assign("segmento", "cliente frecuente"), assign("pedidos_previos", 5, "number")]),
          merge("Merge · Enriquecer por cliente_id", P(480, 400), "cliente_id"),
          ifn("IF · Validar mensaje", P(720, 400), [cond(M, "notEmpty"), cond("={{ ($json.mensaje || '').trim().length }}", "gte", 3, "number")]),
          setn("Mensaje inválido", P(980, 760), [assign("estado", "rechazado"), assign("requiere_revision_humana", False, "boolean"), assign("respuesta", "No pudimos leer tu mensaje. ¿Puedes escribirlo de nuevo?")], keep=True),
          switchn("Switch · Clasificar intención", P(980, 340), [("Quejas", rule(QUEJA)), ("Reservaciones", rule(RESERVA)), ("Pedidos", rule(PEDIDO)), ("Ventas", rule(PRECIO))], "Atención general")]
    es = [(T, "Solicitud"), (T, "Datos del CRM"),
          ("Solicitud", "Merge · Enriquecer por cliente_id", 0, 0), ("Datos del CRM", "Merge · Enriquecer por cliente_id", 0, 1),
          ("Merge · Enriquecer por cliente_id", "IF · Validar mensaje"),
          ("IF · Validar mensaje", "Switch · Clasificar intención", 0), ("IF · Validar mensaje", "Mensaje inválido", 1)]
    branches = [("Quejas", "queja", "pendiente", True, "Lamentamos lo ocurrido. Un responsable revisará tu caso hoy mismo."),
                ("Reservaciones", "reservacion", "pendiente", True, "Con gusto podemos registrar tu solicitud de reservación."),
                ("Pedidos", "pedido", "pendiente", True, "Recibimos tu solicitud de pedido. Confirmaremos disponibilidad."),
                ("Ventas", "ventas", "respondido", False, "Te compartimos nuestro menú con precios actualizados."),
                ("Atención general", "general", "respondido", False, "Gracias por escribirnos. ¿En qué podemos ayudarte?")]
    for i, (k, intent, est, rev, resp) in enumerate(branches):
        nm = f"Resultado · {k}"
        ns.append(setn(nm, P(1260, 100 + i * 150), [assign("cliente_id", "={{ $json.cliente_id }}"), assign("intencion", intent), assign("estado", est),
                   assign("requiere_revision_humana", rev, "boolean"), assign("respuesta", resp), assign("segmento", "={{ $json.segmento }}")]))
        es += [("Switch · Clasificar intención", nm, i), (nm, "Filter · ¿Requiere revisión humana?")]
    ns += [filtern("Filter · ¿Requiere revisión humana?", P(1540, 400), [cond("={{ $json.requiere_revision_humana }}", "true", None, "boolean")]),
           setn("Cola de revisión humana (simulada)", P(1780, 400), [assign("cola", "revision_humana"), assign("nota", "SIMULACIÓN: no se confirma ninguna reserva ni se envía ningún mensaje.")], keep=True)]
    es.append(("Filter · ¿Requiere revisión humana?", "Cola de revisión humana (simulada)"))
    return ns, es

n, e = centro()
n += [sticky("## 06 · Centro de atención integrado\nSolicitud + CRM → **Merge** (por id) → **IF** valida → **Switch** clasifica → resultado estructurado → **Filter** envía a revisión humana solo lo que lo requiere.\n\nNada sale del workflow: **no se confirman reservas ni se envían mensajes**.", (180, -120), 620, 220),
      sticky("### Casos\n- `Quiero reservar una mesa para el sábado`\n- `Tengo una queja: la comida llegó fría`\n- `Quiero pedir dos ceviches`\n- `¿Cuánto cuesta el menú?`\n- `Hola, buenas tardes`\n- `ok` → Mensaje inválido", (1520, 560), 360, 260, 6)]
save("06_Puerto_AM_Centro_Atencion_Integrado.json", wf("06 · Puerto A&M · Centro de atención integrado", n, e))

n, e = centro(0, 0)
fut = [("AI Agent", "Interpretaría la intención semántica y elegiría herramientas. Requiere: nodo AI Agent + modelo."),
       ("Modelo de lenguaje", "OpenRouter / Anthropic / OpenAI. Requiere: credencial y API key (de pago)."),
       ("Memoria", "Contexto conversacional por cliente. Requiere: memoria Postgres/Supabase o equivalente."),
       ("Herramientas", "Consultar menú, disponibilidad y pedidos mediante sub-workflows o HTTP Request."),
       ("Supabase", "Registro persistente de solicitudes. Requiere: proyecto, tablas y credencial."),
       ("CRM", "Sustituiría el nodo simulado *Datos del CRM*. Requiere: API del CRM."),
       ("WhatsApp Business", "Canal real de entrada/salida. Requiere: cuenta Meta Business verificada y número."),
       ("Human-in-the-loop", "Aprobación humana antes de confirmar reservas o reembolsos (p. ej. Wait / Send and Wait).")]
for i, (t, d) in enumerate(fut):
    n.append(sticky(f"### 🔒 FUTURO · {t}\n{d}\n\n*No configurado hoy.*", (2100 + (i % 2) * 320, -120 + (i // 2) * 240), 300, 220, 7))
n += [sticky("## 07 · Arquitectura híbrida — FUTURA\n**Zona izquierda: funciona hoy sin credenciales** (igual que el 06).\n**Zona derecha (notas moradas): componentes futuros**, solo documentados.\n\nNo se incluyen nodos que requieran credenciales para que la práctica nunca falle.", (180, -120), 620, 220),
      sticky("### Dónde entraría el agente\nEntre *IF · Validar mensaje* y el *Switch*: el agente devolvería `intencion`, y el Switch dejaría de buscar palabras para leer ese campo.\n\n**La IA interpreta. El workflow coordina.**", (720, 620), 380, 220, 5)]
save("07_Puerto_AM_Arquitectura_Hibrida_FUTURA.json", wf("07 · Puerto A&M · Arquitectura híbrida (FUTURA)", n, e))
print("ok")
