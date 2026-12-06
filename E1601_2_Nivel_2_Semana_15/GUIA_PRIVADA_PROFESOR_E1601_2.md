# Guía privada del profesor · E1601.2 · Nivel 2 · Semana 15
**Uso interno. No compartir con alumnos.** · 6 dic 2026

## Ritmo sugerido (≈ 2 h)
| Bloque | Tiempo |
|---|---|
| Presentación (12 diapositivas + LAB) | 15–20 min |
| Workflows 01–03 | 35 min |
| Workflows 04–05 | 25 min |
| Workflow 06 + reto Facturación | 30 min |
| Workflow 07 (vista previa) + evaluación | 10 min |

**Importar:** en n8n, `···` → *Import from File* (o arrastra el `.json` al canvas) → **Execute workflow**. Ningún workflow necesita credenciales y todos se importan inactivos.
**Presentación:** `←/→` navegar · `F` pantalla completa · `N` notas (ábrelas solo en tu pantalla, no en la que compartes en Meet).

---

## 01 · Anatomía
- **Explica:** trigger → items JSON → salida.
- **Abre:** *Resultado estructurado*. **Muestra:** las expresiones `{{ $json.mensaje }}` y `{{ $json.mensaje.length }}`.
- **Modifica:** `mensaje` en *Solicitud del cliente*.
- **Pregunta:** «¿Qué campo cambió solo, sin que lo tocáramos?» → `longitud_mensaje`, `resumen`.
- **Error intencional:** renombra `mensaje` a `msj` en el primer nodo → `resumen` queda vacío o con `undefined` y `.length` da error. **Corrección:** el nombre debe coincidir exactamente.
- **Concepto:** un nodo lee el output del anterior por nombre de campo.

## 02 · IF
- **Abre:** *IF · ¿Pregunta por precios?* **Muestra:** `contains "precio"` y la opción de ignorar mayúsculas.
- **Casos:** `Quiero conocer los precios` → true · `Quiero presentar una queja` → false · `¿Cuánto cuesta el menú?` → **false** (fallo didáctico).
- **Pregunta:** «¿El cliente preguntó por precios? ¿Por qué falló?» → la regla es literal, no semántica.
- **Error intencional:** activa *case sensitive* y escribe `PRECIOS` → false. **Corrección:** ignorar mayúsculas o normalizar con `.toLowerCase()`.
- **Concepto:** un agente de IA podría devolver `intencion` y el IF seguiría decidiendo sobre ese dato.

## 03 · Switch
- **Abre:** *Switch · Clasificar mensaje*. **Muestra:** el orden de las reglas = prioridad (Quejas → Reservaciones → Pedidos → Precios → fallback *Otros*).
- **Caso clave:** `Quiero reservar, pero tengo una queja` → **Quejas**: gana la primera regla que coincide.
- **Pregunta:** «¿Cuándo IF y cuándo Switch?» → IF: sí/no; Switch: 3 o más rutas.
- **Error intencional:** arrastra la regla *Precios* al primer lugar → `¿Cuánto cuesta reservar?` cambia de ruta. **Corrección:** restaurar el orden.
- **Concepto:** la prioridad es una decisión de negocio explícita.

## 04 · Merge
- **Abre:** *Merge · Combinar por posición* → *Perfil enriquecido*.
- **Luego:** bloque inferior. Compara **RIESGO** (Laura recibe `segmento: nuevo`, que es de Mario) contra **CORRECTO** (por `cliente_id`).
- **Pregunta:** «¿n8n marcó error?» → **No**. El dato está mal y la ejecución termina en verde.
- **Error intencional:** en *CRM (orden B)* cambia `C001` por `c001` → el Merge por campo ya no encuentra pareja. **Corrección:** normalizar identificadores.
- **Concepto:** si existe un identificador común, combina por campo.

## 05 · Filter
- **Muestra:** entran 3 items y sale 1 (Laura). Señala el contador de items en las conexiones.
- **Reto:** `pedidos_previos ≥ 5` → salen 2.
- **Pregunta:** «¿Mario y Ana causaron un error?» → No: fueron descartados.
- **Error intencional:** escribe `Prioritario` en los datos con *case sensitive* activado → sale 0 y el workflow queda verde. **Corrección:** ignorar mayúsculas o revisar los datos.
- **Concepto:** que un item sea descartado no es un fallo; revisa el contador de items.

## 06 · Centro integrado
- **Recorrido:** Solicitud + CRM → Merge por `cliente_id` → IF valida (no vacío y al menos 3 caracteres) → Switch con 5 rutas → resultado estructurado → Filter: solo pasa lo que `requiere_revision_humana` → cola simulada.
- **Casos:** ver la tabla. Con `ok` → *Mensaje inválido*.
- **Pregunta:** «¿Por qué Reservaciones requiere revisión humana y Ventas no?» → por el riesgo: comprometer una mesa real.
- **Concepto:** no se confirma nada real; el sistema solo deja la solicitud en cola.

## 07 · Arquitectura futura (5 min)
- La parte izquierda es igual al 06 y funciona sin credenciales. Las notas moradas son componentes futuros que aún no están configurados.
- **Muestra:** la nota «Dónde entraría el agente»: entre el IF y el Switch.

---

## Tabla rápida de casos (workflow 06 y LAB)
| Mensaje | Ruta esperada | Revisión humana |
|---|---|---|
| Quiero reservar una mesa | Reservaciones | Sí |
| Quiero conocer los precios | Ventas | No |
| ¿Cuánto cuesta el menú? | Ventas | No |
| Tengo una queja | Quejas | Sí |
| Quiero pedir dos ceviches | Pedidos | Sí |
| Hola, buenas tardes | Atención general | No |
| Quiero reservar, pero tengo una queja | Quejas (prioridad) | Sí |
| ok | Mensaje inválido | — |
| Necesito mi factura | Atención general → motiva el reto | No |

> En el workflow 02, `¿Cuánto cuesta el menú?` va a **FALSE** a propósito: la regla de ese workflow solo busca la palabra «precio».

---

## Evaluación de cierre
1. **¿Diferencia entre agente y workflow?** El agente persigue objetivos y decide pasos de forma adaptativa. El workflow ejecuta un proceso con reglas explícitas que se pueden inspeccionar. *Feedback:* si responden «uno es IA y el otro no», recuérdales que un workflow puede contener un agente.
2. **¿IF o Switch?** IF para una decisión binaria; Switch para 3 o más rutas con prioridad. *Feedback:* encadenar varios IF funciona, pero es más difícil de mantener.
3. **¿Qué resuelve Merge?** Une información de dos fuentes, como una solicitud y el CRM. *Feedback:* deben mencionar el riesgo de combinar por posición.
4. **¿Por qué un registro no continúa después de Filter?** Porque no cumplió la condición. Es un descarte, no un error. *Feedback:* se verifica con el contador de items.
5. **¿Por qué no delegar una operación financiera crítica a un LLM?** Su salida es probabilística: puede equivocarse en cálculos o inventar cifras, y no es reproducible ni auditable. Lo correcto es que el código calcule y la IA explique. *Feedback:* pide un ejemplo, como IVA o una conciliación.

## Reto final · «Facturación»
Sobre el **06**:
1. En *Switch · Clasificar intención* → *Add Routing Rule* → `mensaje` *contains* `factura` (agrega `RFC` o `facturar`) y renombra la salida como **Facturación**.
2. Ubícala **antes** de *Ventas*.
3. Duplica *Resultado · Ventas*, renómbralo *Resultado · Facturación*, asigna `intencion = facturacion` y `requiere_revision_humana = true`, y conéctalo a la nueva salida y al Filter.
4. Prueba con `Necesito mi factura del pedido` → debe ir a Facturación y llegar a la cola humana.

**Evidencia:** captura del OUTPUT y explicación oral de por qué la regla va antes de Ventas.

**Error frecuente:** olvidar conectar la nueva salida. El item «desaparece» sin error, igual que con Filter.
