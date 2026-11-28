# >>> cliente
def crear_cliente_usuario(
    jwt_usuario: str, env: Mapping[str, str] | None = None
):
    """Cliente que actua COMO EL USUARIO (rol authenticated). RLS ACTIVO."""
    if not jwt_usuario:
        raise CredencialesError("Falta el token de sesion del usuario")
    cfg = cargar_config(env)   # lee SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY
    from supabase import ClientOptions, create_client

    opciones = ClientOptions(
        headers={"Authorization": f"Bearer {jwt_usuario}"},
        auto_refresh_token=False,  # el backend no gestiona sesiones
        persist_session=False,
    )
    return create_client(cfg.url, cfg.publishable_key, opciones)
# <<<
# >>> conversacion
class Memoria:
    def obtener_o_crear_conversacion(
        self, conversation_id: str | None = None, channel: str = "web"
    ) -> str:
        """Devuelve el id de una conversacion DEL USUARIO (RLS la filtra)."""
        if conversation_id:
            r = _ejecutar(
                self.db.table("conversations").select("id")
                .eq("id", conversation_id).limit(1)
            )
            if r.data:
                return r.data[0]["id"]
        else:
            r = _ejecutar(
                self.db.table("conversations").select("id")
                .order("updated_at", desc=True).limit(1)
            )
            if r.data:
                return r.data[0]["id"]
        # owner_id lo pone la base de datos (default auth.uid())
        r = _ejecutar(self.db.table("conversations").insert({"channel": channel}))
        if not r.data:
            raise EscrituraNoVerificadaError("No se pudo crear la conversacion")
        return r.data[0]["id"]
# <<<
# >>> lectura_escritura
class Memoria:
    def ultimos_mensajes(self, conversation_id: str, n: int = 12) -> list[dict]:
        """Ultimos n mensajes, el mas antiguo primero."""
        if n < 1:
            return []
        r = _ejecutar(
            self.db.table("messages")
            .select("role,body,created_at")
            .eq("conversation_id", conversation_id)
            .order("created_at", desc=True)
            .limit(n)
        )
        return list(reversed(r.data or []))

    def guardar_turno(
        self, conversation_id: str, texto_usuario: str, texto_asistente: str
    ) -> int:
        """Guarda usuario + asistente en UNA sentencia y verifica 2 filas."""
        filas = [
            {"conversation_id": conversation_id, "role": "user",
             "body": texto_usuario[:4000]},
            {"conversation_id": conversation_id, "role": "assistant",
             "body": texto_asistente[:4000]},
        ]
        r = _ejecutar(self.db.table("messages").insert(filas))
        if not r.data or len(r.data) != 2:
            raise EscrituraNoVerificadaError(
                "El turno no quedo guardado; no lo des por recordado"
            )
        return len(r.data)
# <<<
# >>> contexto
def construir_mensajes_openrouter(
    system_prompt: str,
    historial: Sequence[Mapping[str, str]],
    nuevo_mensaje: str,
    max_caracteres: int = 6000,
) -> list[dict]:
    """system + historial reciente + mensaje nuevo (estilo chat-completions)."""
    validos = [
        {"role": m["role"], "content": m["body"]}
        for m in historial
        if m.get("role") in ("user", "assistant") and m.get("body")
    ]
    elegidos: list[dict] = []
    total = len(nuevo_mensaje)
    for m in reversed(validos):
        total += len(m["content"])
        if total > max_caracteres:
            break
        elegidos.append(m)
    elegidos.reverse()
    return [
        {"role": "system", "content": system_prompt},
        *elegidos,
        {"role": "user", "content": nuevo_mensaje},
    ]
# <<<
# >>> turno
def responder_turno(
    memoria: Memoria,
    llm: Callable[[list[dict]], str],
    system_prompt: str,
    texto_usuario: str,
    conversation_id: str | None = None,
    n_historial: int = 12,
) -> tuple[str, str]:
    """Un turno: conversacion -> leer ultimos N -> modelo -> guardar turno."""
    texto_usuario = (texto_usuario or "").strip()
    if not texto_usuario:
        raise MemoriaError("Mensaje vacio")
    cid = memoria.obtener_o_crear_conversacion(conversation_id)
    historial = memoria.ultimos_mensajes(cid, n_historial)
    mensajes = construir_mensajes_openrouter(system_prompt, historial, texto_usuario)
    respuesta = llm(mensajes)  # si falla, no se guarda nada
    memoria.guardar_turno(cid, texto_usuario, respuesta)
    return respuesta, cid
# <<<
# >>> reserva
class Memoria:
    def crear_solicitud_reserva_demo(
        self, personas: int, fecha: str, hora: str,
        conversation_id: str | None = None, notas: str | None = None,
    ) -> dict:
        """Crea una SOLICITUD DEMO ('solicitud_demo'). Devuelve la fila escrita."""
        fila = {"personas": personas, "fecha": fecha, "hora": hora}
        if conversation_id:
            fila["conversation_id"] = conversation_id
        if notas:
            fila["notas"] = notas[:500]
        r = _ejecutar(self.db.table("reservations").insert(fila))
        if not r.data:
            raise EscrituraNoVerificadaError("La solicitud de reserva no quedo guardada")
        return r.data[0]
# <<<
# >>> errores
def clasificar_error(exc: Exception) -> MemoriaError:
    """Traduce errores de supabase-py/PostgREST/red SIN copiar claves."""
    codigo = str(getattr(exc, "code", "") or "")
    texto = str(getattr(exc, "message", "") or exc).lower()
    estado = getattr(exc, "status", None) or getattr(exc, "status_code", None)
    if codigo == "42501" or "row-level security" in texto or "permission denied" in texto:
        return PermisoError(
            "Permiso denegado (42501): revisa grants y politicas RLS; no desactives RLS."
        )
    if (
        codigo in ("PGRST301", "PGRST303")
        or estado in (401, 403)
        or "invalid api key" in texto
        or "jwt" in texto
    ):
        return CredencialesError(
            "Credenciales invalidas o sesion caducada: "
            "vuelve a iniciar sesion / revisa claves."
        )
    if (
        isinstance(exc, (ConnectionError, TimeoutError, OSError))
        or estado in (502, 503, 504)
        or "timed out" in texto
    ):
        return ProyectoNoDisponibleError(
            "No se pudo contactar al proyecto "
            "(red, pausa por inactividad o mantenimiento)."
        )
    return MemoriaError(f"Error de base de datos ({type(exc).__name__}).")
# <<<
