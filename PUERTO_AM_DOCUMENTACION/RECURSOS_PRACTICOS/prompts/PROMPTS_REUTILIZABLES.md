# Prompts reutilizables — Puerto A&M
Copia el bloque completo. Sustituye lo que está entre <>.

## 1. Incorporar a Claude Code al proyecto
Vas a trabajar en el repositorio PUERTO-AM-AI. Antes de hacer cualquier cambio: lee AGENTS.md, knowledge/CONTEXTO_MAESTRO.md, knowledge/ESTADO_ACTUAL.md, coordination/TASKS.md y el último bloque de coordination/HANDOFF.md. Después resume en 8 viñetas: objetivo, estado actual, tareas abiertas, reglas que no puedes romper y qué información te falta. No modifiques archivos todavía.

## 2. Incorporar a OpenCode al proyecto
Usa el agente "consulta". Lee AGENTS.md (o CLAUDE.md si no existe), knowledge/CONTEXTO_MAESTRO.md y coordination/HANDOFF.md. Explícame qué tarea quedó lista para revisión, qué archivos involucra y qué pruebas existen. No edites ni ejecutes comandos.

## 3. Incorporar a ChatGPT al proyecto
Te comparto (adjuntos o por el conector autorizado de GitHub) los archivos AGENTS.md, knowledge/CONTEXTO_MAESTRO.md, knowledge/ESTADO_ACTUAL.md y coordination/TASKS.md del proyecto PUERTO-AM-AI. Actúa como investigador y coordinador. Resume el proyecto, identifica contradicciones entre documentos y propone las 3 siguientes tareas con criterio de aceptación. No asumas que puedes ver archivos que no te compartí.

## 4. Auditar una automatización de n8n
Revisa el workflow <automation/n8n/archivo.json>. Entrega una tabla con: nodo | qué hace | riesgo (credenciales en texto, webhook sin autenticación, datos sensibles en logs, falta de manejo de errores) | recomendación. No inventes nodos que no estén en el archivo.

## 5. Revisar código
Revisa los cambios de la rama <rama> respecto a main (git diff). Busca errores de lógica, cálculos no reproducibles, manejo de fechas y montos, credenciales expuestas y falta de pruebas. Clasifica cada hallazgo como Crítico / Importante / Menor, cita archivo y línea, y no modifiques archivos.

## 6. Investigar una integración
Investiga cómo integrar <servicio> con n8n para <objetivo>. Usa solo documentación oficial y cita los enlaces. Distingue entre hechos verificados, inferencias y lo que no pudiste confirmar. Entrega: opciones, costo, permisos necesarios, riesgos y una especificación técnica breve para Claude Code.

## 7. Realizar pruebas
Ejecuta las pruebas existentes relacionadas con <módulo> usando solo datos de tests/synthetic-data/. Reporta: pruebas ejecutadas, resultado, fallas con su causa probable y pruebas que faltan. No cambies código para que las pruebas pasen sin explicarlo.

## 8. Documentar cambios
Actualiza coordination/CHANGELOG.md con los cambios de esta sesión (una línea por cambio con ID de tarea) y knowledge/ESTADO_ACTUAL.md solo si cambió el estado de un componente, indicando la evidencia.

## 9. Transferir una tarea
Prepara la transferencia de la tarea <T-xxx>. Agrega un bloque arriba en coordination/HANDOFF.md con: fecha, agente, objetivo, tarea realizada, archivos modificados, decisiones, pruebas y resultado, problemas, pendientes, riesgos, próximo paso y aprobaciones necesarias. Cambia el estado en TASKS.md a EN REVISIÓN.

## 10. Actualizar el contexto
Compara knowledge/CONTEXTO_MAESTRO.md y knowledge/ESTADO_ACTUAL.md con el código actual y los últimos 5 bloques de HANDOFF.md. Propón (sin aplicar) las actualizaciones necesarias como lista de cambios, y señala información duplicada entre archivos.

## 11. Detectar inconsistencias financieras
Analiza <tests/synthetic-data/archivo.csv>. Detecta duplicados, montos negativos inesperados, fechas fuera de periodo, cargos/abonos invertidos y diferencias de comisión. Escribe un script reproducible que lo detecte, muestra el resultado y explica cada hallazgo. La IA no decide el cuadre: solo señala excepciones para revisión humana.

## 12. Proteger información sensible
Revisa todo el repositorio en busca de información sensible: claves (sk-or-, sb_secret_, service_role, tokens), RFC, CLABE, números de cuenta, nombres reales de proveedores o datos de estados de cuenta reales. Entrega la lista de archivos y líneas sin mostrar el valor completo del secreto, y propone cómo moverlos fuera del repositorio.
