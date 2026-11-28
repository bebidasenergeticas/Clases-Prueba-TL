# 00 · Auditoría cruzada y cambios respecto a lo explicado en clase

**Biblioteca E1601.2 · Top Learning** · Clase: domingo 22/11/2026 · Verificación técnica de las guías: 23/11/2026 · **Auditoría cruzada (Agente H): 28/11/2026**
Profesor: Kevin Daniel Martínez Orozco. Alumnos solo por código (A–J). Proyecto ficticio Puerto A&M: todo dato empresarial es **SIMULACIÓN ACADÉMICA**.

> Este documento es una guía complementaria del profesor basada en la clase; no sustituye materiales institucionales autorizados de Top Learning. Las aclaraciones se redactan con respeto: en una sesión de más de tres horas es normal simplificar o hablar de memoria, y casi todas las afirmaciones matizadas eran simplificaciones razonables para principiantes.

---

## 1. Resumen ejecutivo

- **Qué se auditó:** los cinco PDF (`pdftotext -layout` completo, renders de las páginas modificadas) contra `00_MAPA_DE_FUENTES_Y_CRONOLOGIA.md`, `00_INDICE_DE_PROMPTS.md`, `research/*.md`, `evidencias_qa/dashboard_kpis_pruebas.md` y, para citas, la transcripción y el chat.
- **Veredicto:** la biblioteca es **coherente y segura**. Sin nombres de alumnos, sin claves reales, sin URL personales de alumnos, sin afirmaciones de que Pages ejecute Python, de que Vercel lea el Excel de una laptop o de que un enlace publicado pruebe algo de punta a punta, y sin pedidos/reservas «confirmados» sin escritura validada. Los 29 mensajes del profesor y P01–P25 están cubiertos; los 24 prompts largos del índice (P03–P24 y Anexos A/B) aparecen **íntegros** en la guía maestra (comparación automática de texto normalizado).
- **Defectos encontrados y corregidos (severidad media):** 1) una cifra inventada en la guía 05 («doce indicadores»; el prompt pide 10); 2) contradicción entre guías: la 05 afirmaba como hecho que la clave de OpenRouter «se muestra una sola vez» (3 lugares + índice de prompts) mientras la 01 lo marca PENDIENTE DE COMPROBAR (la documentación lo dice solo para claves de gestión); 3) la guía 05 no indicaba que la clave en Vercel va como variable de tipo **Secret** ni advertía la condición **no comercial / «Your Content»** del plan Hobby; 4) la guía 02 decía «variables de entorno cifradas» sin mencionar el tipo Secret ni la condición Hobby; 5) la guía 03 tenía una **página casi vacía** (p. 69: un solo recuadro huérfano) que el QA previo no detectó; 6) hueco de numeración en la guía 01 (P-OR-01, 02, **04**…07, sin 03); 7) el reporte `QA_05` contenía nombres de pila de asistentes.
- **Mejora de referencias cruzadas:** la guía 05 (y refuerzos en 01–04) ahora remite a **capítulo concreto** de las otras guías (≈ 40 referencias).
- **PDF recompilados (5/5), 0 advertencias de WeasyPrint, 0 enlaces internos rotos:** 01 (69 pp.), 02 (81 pp.), 03 (**76 pp.**, antes 77), 04 (81 pp.), 05 (140 pp.).
- **Comprobaciones nuevas del 28/11/2026:** los cuatro conjuntos de límites gratuitos citados (OpenRouter, GitHub Pages, Vercel Hobby, Supabase Free) siguen coincidiendo con las páginas oficiales; 150 de 152 URL externas de los PDF respondieron HTTP 200 (las 2 restantes son `x.com/karpathy` y `karpathy.medium.com`, inaccesibles desde este entorno y ya rotuladas «no abiertas / PENDIENTE DE COMPROBAR» en la guía 05).
- **Seguridad de la fuente de la clase:** ver §5 (claves pegadas en prompts; contraseña de base de datos escrita por el agente). **Recomendación: rotar/revocar** las claves usadas en la sesión.

---

## 2. Aclaraciones técnicas posteriores respecto a lo explicado en clase

Los minutos son aproximados (la transcripción trae marcas cada 5 min; los números de línea `L` están en `00_MAPA…` §4). Las «fuentes oficiales» se verificaron el 23/11/2026 y, las marcadas ✓28/11, se re-consultaron el 28/11/2026.

| # | Afirmación o práctica en clase (min ≈) | Aclaración | Fuente oficial (URL · fecha) | Dónde se trata |
|---|---|---|---|---|
| 1 | Pegar la API key de OpenRouter dentro del prompt de OpenCode, «solo para la demo» (01:11); el profesor mismo la llamó «mala práctica» | La clave vive solo en `.env` / variables de entorno del backend; nunca en chats, prompts, frontend ni repositorio. Decir «es de prueba» al modelo no hace segura la práctica | https://openrouter.ai/docs/api_reference/authentication · https://docs.github.com/en/rest/authentication/keeping-your-api-credentials-secure · 23/11/2026 | 01 cap. 2 y 5; 05 cap. 4 y 11.3; P09 |
| 2 | Volver a pegar la clave en Claude Code, «porque a veces la API no viaja en datos» (02:50) | Misma práctica insegura. En Vercel la clave se define como variable de tipo **Secret** y se vuelve a desplegar; si ya se pegó en un chat, se rota | https://vercel.com/docs/environment-variables ✓28/11 · https://vercel.com/docs/environment-variables/rotating-secrets · 23/11/2026 | 03 cap. 7; 05 cap. 7.4, 9.4, 11.3 |
| 3 | «Sin expiración y sin límite no hay riesgo de nada» si la cuenta no tiene fondos (01:08) | Incluso una clave de demostración merece caducidad (p. ej. 7 días, que el profesor recomendó) y límite; sin fondos no es riesgo cero | https://openrouter.ai/docs/api_reference/limits ✓28/11 · 23/11/2026 | 01 cap. 2; 05 cap. 11.3 |
| 4 | «La clave solo se puede ver una vez» (01:12) | La documentación lo afirma literalmente solo para **claves de gestión**; para las normales, cópiala al crearla y, si la pierdes, crea otra y revoca la anterior. *(Corregido en la guía 05 para igualar a la 01)* | https://openrouter.ai/docs/guides/overview/auth/management-api-keys · 23/11/2026 | 01 cap. 2; 05 cap. 4 y 11.3 |
| 5 | «Con API la IA corre en un servidor local y no entrena con tus datos» (01:14) | Una API en la nube (incluso vía OpenRouter) **no** es procesamiento local ni garantiza por sí sola no retención/entrenamiento: depende de políticas del router y del proveedor del modelo concreto (**PENDIENTE DE COMPROBAR** por modelo) | https://openrouter.ai/docs/guides/privacy/data-collection · https://openrouter.ai/docs/guides/features/zdr · 23/11/2026 | 01 cap. 4; 04 cap. 8 y 12; 05 cap. 9.3 y 11.3 |
| 6 | «La API es una llave segura encriptada» / «OpenRouter te da los modelos de ChatGPT gratis» / «una key de ChatGPT o Claude sirve igual» (01:13) | Una API key es una credencial secreta, no un cifrado. Los gratuitos son modelos específicos y limitados; cada proveedor tiene su API; una suscripción de chat no es una API | https://openrouter.ai/docs/faq · https://openrouter.ai/api/v1/models (foto del 23/11/2026) | 01 cap. 1; 05 cap. 11.3–11.4 |
| 7 | `soul.md` «restringirá el acceso a datos confidenciales» (01:25) | Es texto de instrucciones (convención del proyecto: un Markdown que el backend inyecta como mensaje `system`). No reemplaza autenticación, autorización por usuario ni RLS; lo confidencial no debe llegar al prompt | https://supabase.com/docs/guides/database/postgres/row-level-security · 23/11/2026 | 01 cap. 6; 04 cap. 7; 05 cap. 4 y 11.3 |
| 8 | «Markdown es el lenguaje de los modelos»; «soul.md es un system prompt» (01:04) | Markdown es solo un formato de texto; `soul.md` no es estándar universal ni función garantizada de las plataformas | — (convención del proyecto) | 05 cap. 4.2 y 11.3; 01 cap. 6 |
| 9 | «Windows bloquea la lectura si el Excel está abierto» (00:50) | Fue la causa observada en ese código; depende del modo de lectura (copia temporal, solo lectura) y del programa. No es universal | — (observación de clase; el kit simula el bloqueo con `PermissionError`) | 05 cap. 3 y 11.2 |
| 10 | Copiar una fila subió los pedidos de 360 a 361 (00:51) | Duplicar filas altera ventas: IDs únicos, validación y pruebas contables (el kit detecta duplicados) | `evidencias_qa/dashboard_kpis_pruebas.md` (pytest 26/26, 23/11/2026) | 05 cap. 3.6 |
| 11 | «Si lo despliego, todos verán el dashboard con los datos que cambien en mi computadora» (00:52) | Solo si el backend sigue corriendo en esa computadora (local o túnel). GitHub Pages no ve tu Excel; para datos vivos hace falta base de datos en la nube y un backend operativo. El profesor lo matizó después (01:34) | https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages · 23/11/2026 | 02 cap. 9; 03 cap. 11; 05 cap. 9 y 11.2 |
| 12 | Con una base en la nube el dashboard «jamás deja de estar alimentado» (01:34) | Hay latencia, límites de plan y pausas (p. ej. Supabase Free pausa tras 1 semana de inactividad ✓28/11) | https://supabase.com/pricing ✓28/11 | 04 cap. 2.6 y 11; 05 cap. 11.1 |
| 13 | Varios Excel: «no hay límite técnico; nada más le dices que sincronice»; «no te va a dañar tus Excel» (00:56–01:00) | Requiere diseño, esquemas homogéneos y pruebas; «no dañará» solo si el acceso es de lectura (el prompt original incluía un formulario que escribe) | — | 05 P07, 11.2 |
| 14 | Dashboard público: «cualquiera ya puede ocupar mi dashboard y mi IA» (02:14); «si alguien encuentra el link… elimino el repositorio» (03:02) | «Difícil de encontrar» no es seguridad; borrar el repositorio no revoca claves ni deshace una exposición. Un dashboard con datos reales y sin autenticación no se publica | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository · 23/11/2026 | 02 cap. 9; 05 cap. 5, 8 y 11.2 |
| 15 | GitHub «no puede ejecutar Python ni guardar la clave» → «con la IA desplegada igual» en Pages (02:24) | Correcto el límite: Pages sirve estáticos. La IA necesita un backend aparte (Vercel u otro) con la clave en variables de entorno. Un enlace publicado no prueba funcionamiento de punta a punta | https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ✓28/11 (límites) | 02 cap. 9; 03 cap. 3 y 10; 05 cap. 6 y 9 |
| 16 | «No puedes desplegar con ChatGPT o Claude», «es imposible con una sola herramienta», «ninguna IA te añade una API o base de datos» (02:17–02:20) | Absolutos: existen otras bases de datos, routers y plataformas integradas, y el propio Claude Code ejecutó pasos de despliegue en clase. Lo esencial (alojamiento, datos y credenciales tuyas) sí es válido | https://openrouter.ai/docs/faq · https://code.claude.com/docs/en/sub-agents | 03 cap. 3.2; 05 cap. 11.4 |
| 17 | Cifras de planes de memoria: Supabase «50 000 usuarios, 500 MB, 5 GB, 1 GB, Pro $25», «70 mensuales», «más de 600 modelos» (01:59–02:20) | Coinciden con la página de precios del 23/11 y del 28/11 (Free: 50 000 MAU, 500 MB, 5 GB egress, 1 GB archivos, 2 proyectos activos). Aun así: cambian; consulta la página el día que decidas | https://supabase.com/pricing ✓28/11 · https://openrouter.ai/pricing | 04 cap. 2.6; 05 cap. 11.1 |
| 18 | «Abro Supabase y ya hay memoria»; «la API request de Supabase es lo mismo que la de OpenRouter» (02:00, 02:15) | Abrir el panel no crea tablas, RLS ni conexión. Son dos usos distintos de «API» (llamar a datos vs. llamar a un modelo) | https://supabase.com/docs/guides/getting-started/api-keys · 23/11/2026 | 04 cap. 1.3; 05 cap. 8 y 11.4 |
| 19 | «Los modelos ya programan mucho mejor que la mayoría de los programadores»; «la mayoría se está quedando sin trabajo» (00:15–00:20) | Opinión general sin medición; el propio profesor dijo no saber si era verdad. Depende de la tarea, la supervisión y las pruebas | — | 05 cap. 2.2 y 11.1 |
| 20 | «Escribir el prompt en inglés ahorra ~20 % de tokens» (00:42) | Cifra no generalizable: depende del tokenizador y del texto. Puedes escribir instrucciones en inglés y pedir la salida en español; mide con tu modelo | — | 05 cap. 2.2 y 11.1 |
| 21 | «Hacer un dashboard es lo más fácil del mundo» (00:17) | Un prototipo sí; un dashboard confiable (datos reales, permisos, pruebas independientes) no. Por eso la guía 05 incluye la auditoría de KPIs | `evidencias_qa/dashboard_kpis_pruebas.md` | 05 cap. 2.2 y 3.5 |
| 22 | «La interfaz de OpenCode y Claude Code es exactamente la misma» (00:30) | Simplificación: difieren en capacidades, planes y herramientas (p. ej. subagentes) | https://code.claude.com/docs/en/sub-agents · https://opencode.ai/docs/providers | 05 cap. 11.4 |
| 23 | Enlace de túnel de Cloudflare compartido por un alumno como «muy buen despliegue» (02:02) | Probablemente un túnel temporal a un equipo, no un alojamiento permanente (inferido; la URL se omite por privacidad) | — | 02 cap. 4; 05 cap. 5 y 11.2 |
| 24 | `opencode auth list` como diagnóstico de modelos vacíos (03:06) | Pertenece a OpenCode (no a `gh auth`); **no aparece** en la página CLI vigente consultada: comprobar `opencode --help` y usar `/connect` y `/models` | https://opencode.ai/docs/providers · 23/11/2026 | 05 P25 y 11.4 |
| 25 | «Si GitHub te restringe, crea una cuenta nueva» (02:28) | La causa no se verificó; documenta el aviso, consulta soporte y evita cuentas nuevas para saltar restricciones | — | 02 cap. 10 (E12); 05 cap. 8 y 11.4 |
| 26 | Backend en Vercel, plan gratuito para «lanzar» el restaurante (02:50–03:13) | **Novedad útil para el grupo:** Vercel Hobby es solo para uso personal o no comercial y, en Hobby, los Términos permiten usar «Your Content» para entrenar modelos de IA de Vercel: no subir datos reales de clientes (Términos actualizados 19/10/2026, re-leídos 28/11) | https://vercel.com/legal/terms ✓28/11 · https://vercel.com/docs/plans/hobby ✓28/11 | 03 cap. 12; 02 cap. 9.2 y 05 cap. 7.4 *(añadido en esta auditoría)* |
| 27 | Pregunta de Alumna D (03:13): ¿Vercel es como GitHub?; ¿ya no necesito hosting?; ¿la liga no es profesional? (la grabación termina a media respuesta) | GitHub guarda código (y Pages publica estáticos); Vercel despliega la aplicación incluido el backend; ambos dan URL gratuita para demos; una liga «profesional» requiere dominio propio | https://vercel.com/docs/git/vercel-for-github | 03 cap. 3.2 y 12.2; 05 cap. 8 |
| 28 | Hitos de Karpathy (2017 «Software 2.0», feb. 2025 «vibe coding», jun. 2025 «Software 3.0»); «Bem Mats», «ingeniería agéntica» | Los tres hitos y su redacción exacta **no se pudieron abrir** (x.com y medium.com no accesibles); «Bem Mats» y «ingeniería agéntica» no se identificaron. Se rotulan PENDIENTE DE COMPROBAR | https://x.com/karpathy · https://karpathy.medium.com/software-2-0-a64152b37c35 (no abiertas el 23 ni el 28/11) | 05 cap. 2.1 y 11.4 |

---

## 3. Qué funcionó en clase, qué fue demo y qué quedó en proceso

| Pieza | Estado el 22/11/2026 | Evidencia en las fuentes | Qué NO se puede afirmar |
|---|---|---|---|
| Dashboard local con Excel DEMO (≈364 filas, 360 pedidos, ventas ≈117 000) | **Funcionó en local** | KPIs mostrados ≈00:43; edición del Excel reflejada tras cerrar el archivo; 360→361 por fila duplicada | Que las cifras estuvieran auditadas (la auditoría independiente es de esta biblioteca, 23/11) ni que el bloqueo de Excel sea universal |
| Chat de IA en el dashboard + clave OpenRouter | **Éxito parcial / demo insegura** | Total de ventas y ticket «correctos» según el profesor; no supo «el último pedido»; «fail to fetch» por reinicio del servidor; clave pegada en el prompt | Que resistiera datos confidenciales ni que la práctica de pegar la clave sea recomendable |
| Landing local con menú DEMO y `soul.md` | **Funcionó en local, sin memoria** | El agente aceptó «10 tostadas de atún» y al siguiente mensaje las olvidó | Que guardara reservas o pedidos |
| Dashboard y landing en GitHub Pages | **Solo estático** (demo) | Varios enlaces `github.io`; el chat de la landing del profesor usaba respuestas predefinidas | Que Pages ejecutara IA o Python; que el dashboard publicado leyera el Excel |
| Memoria con Supabase | **No lograda en clase** | OpenCode abrió Supabase sin poder operarlo; «credencial no válida» y «crear organización» | Que existieran tablas, RLS, conexión o historial |
| Proyecto Supabase creado por Claude Code | **Narrado, no mostrado** | El profesor dijo que el agente lo creó | Que funcionara la conexión |
| Rediseño costero con Claude Code | **Demo visual en la pantalla del profesor** | «Peces animados» y menú inventado por el agente | Que todos lo reprodujeran |
| Backend de IA en Vercel | **En proceso** | «El último link todavía no sirve»; luego «les va a pedir iniciar sesión» | Que el sistema estuviera terminado de punta a punta |
| n8n y panel administrativo financiero | **No realizado** (nivel 2) | Retirado a las 01:44:17 | Que alguien lo implementara |
| Reservas y pedidos guardados | **No demostrado** | — | Cualquier «confirmado» |

Estado reproducido de forma idéntica en las cinco guías (03 cap. 1.2; 04 cap. 1.5; 05 cap. 12.1).

---

## 4. Resultados de los tests A–H

### A · Fidelidad documental — **APROBADO**
- **Mensajes del profesor (29):** 29/29 ubicados. Prompts C-01…C-05, C-07…C-16, C-18…C-20, C-22, C-23 (20) → P01–P19 del índice (C-08/C-09 → P11; C-15/C-16 → P17; C-18/19/20/22 → P18); C-29 → P25 (ficha de comando). Enlaces: C-06 (OpenRouter, 01:05) y C-17 (Supabase, 02:02) aparecen en el relato de la guía 05; C-21, C-24…C-28 son enlaces históricos del profesor, rotulados «ejemplo histórico; puede no estar disponible» (sin reproducir enlaces de alumnos). Se contrastaron las 29 marcas `HH:MM:SS` con el índice, el mapa y la guía 05: 25 aparecen con su hora exacta; las 4 restantes son enlaces (C-06, C-17, C-21, C-24) que se tratan por contexto (hora aproximada, «enlaces históricos del profesor»).
- **P01–P25:** P21–P24 (dictados oralmente) y P20 se marcan RECONSTRUCCIÓN PEDAGÓGICA. **Comparación automática** de cada prompt fenceado del índice contra el HTML de cada guía: P03–P24 y Anexo A/B íntegros en la 05; P08, P09, P10, P12, P14, Anexo A y B en la 01; P13, P19, P21 en la 02; P21, P22, P24 en la 03; P18, P23 en la 04. Las únicas diferencias son los marcadores `<<<…>>>` / `<…>` que mi normalización eliminó (no son defectos). P02 se conserva como «TRUNCADO, NO USAR» (no se completa).
- **Preguntas críticas de alumnos:** 25 mensajes del chat (S-01…S-25) y 23 preguntas orales (MAPA §5) cubiertos en el capítulo de preguntas de la 05; códigos Alumna A–J y Participante G usados, ninguna omisión. La pregunta final de Alumna D (¿Vercel es como GitHub?) queda respondida en la 03 y la 05, anotando que la grabación termina a media respuesta. El Alumno J («pidió hablar tras la grabación») no se detalla.
- **Promesas de cierre y tarea:** presentes en 05 cap. 12.2 (revisar PDF, practicar, tener sesión iniciada en GitHub/Supabase, subir evidencia al muro sin datos sensibles, preguntas por el muro, próxima clase = despliegues desde cero, n8n y bases en nivel 2).
- **Corrección aplicada:** «dashboard con doce indicadores» (05 cap. 3.5) no estaba en la transcripción y contradice el prompt (10 indicadores) → eliminado «doce».

### B · Exactitud — **APROBADO** (con una corrección)
- **KPIs en la guía 05 vs `dashboard_kpis_pruebas.md`:** ventas $116,860 ✓; pedidos únicos 154 ✓; ticket $758.83 ✓; margen 65.8 % (0.6584) ✓; unidades 688 ✓; costos $39,921 ✓; utilidad $76,939 ✓; crecimiento marzo/febrero −17.8 % ✓; cumplimiento de metas 96.6 % ($116,860/$121,000) ✓; 403 líneas, 20 canceladas y 22 devueltas excluidas ✓; 26 pytest ✓; libro dorado (850 / 330 / 520 / 2 pedidos) ✓; ejemplo de producto «Tostadas de atún» 46 uds. × $145 = $6,670 ✓. Las cifras de clase (≈364 filas, 360/361 pedidos, ≈117 mil) se presentan como cifras de la demostración, no como referencia.
- **Límites (comprobados el 23/11 y de nuevo el 28/11/2026 contra la página oficial):** OpenRouter `:free` 20/min y 50/día (<10 créditos) o 1 000/día (≥10) → https://openrouter.ai/docs/api_reference/limits (guías 01 y 05, coinciden); GitHub Pages 1 GB sitio, 100 GB/mes blando, 10 builds/h, despliegue 10 min → https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits (guía 02); Vercel Hobby: función 300 s, 1 000 000 invocaciones, 100 GB Fast Data Transfer, logs 1 h, no comercial → https://vercel.com/docs/plans/hobby y /docs/functions/limitations (guía 03); Supabase Free: 50 000 MAU, 500 MB, 5 GB egress, 1 GB archivos, 2 proyectos activos, pausa a 1 semana → https://supabase.com/pricing (guía 04). Todas las cifras llevan URL y «verificado 23/11/2026» en su caja de fuente.
- **Corrección aplicada:** el prompt P09 (índice y guía 05) decía «PENDIENTE DE COMPROBAR las cifras de cuota; no se citan aquí» pese a que la 01 y la propia 05 las citan → ahora remite a 01 cap. 3 con las cifras y «PENDIENTE DE COMPROBAR que sigan vigentes».

### C · Seguridad y privacidad — **APROBADO**
- Búsqueda de nombres y apellidos de los 15 asistentes (incluidos nombres cortos buscados con límites de palabra para evitar falsos positivos como «tomar») en los 5 PDF y en todos los `.md` entregables: **0**. Único hallazgo: el reporte `QA_05_guia_maestra.md` listaba nombres de pila → **corregido**.
- URL personales de alumnos (`github.io` de alumnos, trycloudflare, codespaces, usuarios de GitHub): **0**. Solo aparecen `asternodelab.github.io` y `puerto-am-landing-eduvo1.vercel.app` del profesor, como ejemplo histórico (guía 05).
- Claves/tokens: solo prefijos de formato (`sk-or-v1-XXXXXXXX`, `sb_secret_…`, `sb_publishable_…`) y variables vacías; ningún JWT, `ghp_`, código 2FA ni valor real. Los hipervínculos externos de las cinco guías (123 únicos en 01–04 y 29 en 05) no contienen URL de alumnos.
- Nunca se recomienda pegar claves (los «pega tu clave» son `Read-Host`/`.env`, local y fuera del chat), desactivar RLS (todas las apariciones son prohibiciones o el control negativo 49/57), ni publicar datos reales (02 y 05 P13/P19 con «DETENTE si hay datos reales»).
- «confirmado/confirmada» (49 apariciones): todas en reglas negativas, estado `confirmado` del esquema, pruebas de rechazo o ejemplos de respuesta engañosa/honesta.

### D · Integridad de arquitectura — **APROBADO**
Todas las menciones de Python/FastAPI con GitHub Pages son negaciones (01 cap. 4; 02 cap. 9, E15; 03 cap. 3; 05 cap. 9). Ninguna guía afirma que Vercel lea el Excel de una laptop (03 cap. 11 «Tu Excel no existe para Vercel»; 05 cap. 9.1 «Lo que no puede ocurrir por arte de magia»). «Un enlace publicado no garantiza una app que funcione de extremo a extremo» está en 02, 03 (cap. 10, ocho comprobaciones) y 05. No se usan «datos simulados en JS» para fingir sincronización.

### E, F, G · Pruebas, pedagogía y PDF — **APROBADO con una corrección visual**
- Textos extraídos y TOC: 0 desajustes de TOC en 378 entradas con puntos guía; 0 páginas con texto vacío tras la corrección; fuentes embebidas; texto seleccionable; 308–470 enlaces internos por guía.
- **Corrección visual:** en la guía 03, p. 69 contenía un único recuadro «DIAGNÓSTICO» huérfano (~95 % vacía); se compactó el texto del ejercicio X-VC-03…05 y se redujo la figura (62 %): 77 → 76 páginas, sin huérfanos (revisado con Read sobre p. 66–69).
- Rutas de rescate de 15 minutos (00:27, 00:50, 01:11, 01:44, 02:09, 02:35/03:06) presentes en 05 cap. 14 (revisadas p. 136–139).

### H · Contradicciones entre guías — **APROBADO tras 5 correcciones**
| Punto | Resultado |
|---|---|
| Variables de entorno | Idénticas en 01–05: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ALLOWED_ORIGINS`; variables opcionales (`OPENROUTER_FALLBACK_MODELS`, `UPSTREAM_TIMEOUT_S`, `MAX_OUTPUT_TOKENS`) solo en 01/03 y coinciden con el kit. Los nombres del `.env.example` del kit coinciden. |
| Ruta de claves de Supabase | 04 cap. 4.4 (botón *Connect* y *Settings → API Keys*, sin «Settings > API» legacy); 05 y 03 remiten a la 04. Sin contradicción. |
| Tipo Secret de Vercel | 03 cap. 7 (Config vs Secret, verificado ✓28/11) ✔. **05 lo omitía en el texto → añadido** (cap. 9.4, 7.4) y 02 decía «cifradas» → **corregido**. |
| Límites free de OpenRouter | Solo en 01 y 05; coinciden. Se corrigió la incoherencia interna de P09. |
| «Clave visible una sola vez» | **Contradicción 01 vs 05 → corregida** (05, índice de prompts, ruta de rescate y tabla de aclaraciones igualan a la 01). |
| Qué quedó terminado | Idéntico en 03 cap. 1.2, 04 cap. 1.5, 05 cap. 12.1 (ver §3). |
| Numeración de prompts | 01 usa P-OR-xx con la equivalencia al índice entre paréntesis (P09, P08, Anexo B, P14, P12, P10); 02 usa P-GH-13/19/21 (= P13/P19/P21); 03 usa P-VC-01/02/04 (= **P21/P22/P24**, indicado en la tabla de la p. 58) y P-VC-03/05 como COMPLEMENTO nuevo; 04 usa P18/P23 directos. **Hueco P-OR-03 corregido** (renumerado P-OR-03…06). |
| Referencias cruzadas | Antes: «por tema». **Ahora con capítulo concreto** (ej. «Guía 01, cap. 2», «Guía 03, cap. 7», «Guía 04, cap. 11»), ≈ 20 en la 05 y ≈ 20 en 01–04. |
| Fechas | Clase 22/11/2026 y verificación 23/11/2026 en las cinco portadas; única otra fecha: 19/10/2026 (Términos de Vercel). |

### Otros controles
- **Crédito y disclaimer:** «Kevin Daniel Martínez Orozco» en portada y créditos de las 5 guías; el aviso «guía complementaria del profesor… no sustituye materiales institucionales autorizados de Top Learning» está en las 5.
- **Ortografía (muestreo con detección de formas acentuadas/no acentuadas y revisión de contextos):** sin faltas en prosa; las formas sin acento detectadas son citas literales del chat (conservadas a propósito, con «sic» implícito) y comentarios dentro de código SQL/Python (declarado en la guía 04).
- **Etiquetas de contenido:** uso correcto en las muestras revisadas (EN CLASE = hechos de la sesión; ACLARACIÓN TÉCNICA POSTERIOR = matices; PENDIENTE DE COMPROBAR = lo no verificado). Se cambió una etiqueta ACTUALIZACIÓN EXTERNA → PENDIENTE DE COMPROBAR (clave «una sola vez») para alinearla con la fuente.

---

## 5. Incidencias de seguridad detectadas en las fuentes de la clase

No se reproduce ningún valor.

1. **Clave de OpenRouter pegada en el prompt de OpenCode** (≈01:11, transcripción L754–774) y en las dos aplicaciones de la práctica, y **de nuevo pegada en Claude Code** (≈02:50, L1900–1906). El texto del prompt y la sesión del agente quedan en el historial de las herramientas, en la pantalla compartida y en la grabación. **Recomendación: revocar y rotar esa clave** (y cualquier otra que un alumno haya pegado igual) desde el panel de claves de OpenRouter, crear una nueva con nombre, caducidad y límite, y guardarla solo en `.env`/variables Secret. Una clave sin fondos no es «riesgo nulo».
2. **Consejo de decirle al modelo «es una API de prueba» para que no se niegue** (L765): no es una medida de seguridad y puede inducir a omitir el rechazo legítimo del agente. Sustituido por configuración segura en P09.
3. **Contraseña de la base de datos de Supabase rellenada por el agente en el navegador** (L1872: «le está poniendo la región, la contraseña de la base de datos, el nombre del proyecto») y contraseña de la cuenta tecleada con la pantalla compartida (L1863). **Recomendación:** cambiar/rotar la contraseña de la base desde *Database settings* si fue visible o quedó en el historial del agente, y no dejar que un agente gestione contraseñas: las escribe la persona (cubierto en 04 cap. 3.5 y P18/P23).
4. **Dashboard publicado sin autenticación con una IA «que cualquiera puede ocupar»** (L1451–1455) y propuesta de «eliminar el repositorio» como remedio (L2032–2036): ver §2 #14. Si algún repositorio público contuvo datos reales o claves, **revocar claves y evaluar la fuga**; borrar el repositorio no basta.
5. En el chat de clase **no** aparecieron claves (búsqueda de `sk-`, `eyJ`, `AIza`, `ghp_`: 0).

---

## 6. Pendientes de comprobar (consolidado)

1. **Todo lo que exige cuenta/sesión real:** llamada 200/402/429 real de un modelo de OpenRouter con clave válida; registro y pantalla «Keys»; ajustes de privacidad/ZDR; `gh auth login` real, activación real de Pages, 2FA; despliegue real en Vercel (incl. `GET /api/chat` 405/404, causa del login visto en clase, valor por defecto de Deployment Protection); todo contra un **proyecto Supabase real** (SQL Editor, JWT, anonymous sign-ins, logs, `pg_cron`, importación CSV desde el panel).
2. **Windows real:** comandos PowerShell/`curl.exe`, `winget`, instalador de Git, bloqueo real de Excel (solo simulado), Chart.js desde jsDelivr (la CDN no es accesible desde el entorno de producción).
3. **Políticas de datos por modelo/proveedor** (OpenRouter, Vercel Hobby «Your Content», Supabase): condiciones exactas a revisar el día de uso.
4. **Hitos de Karpathy** (x.com, medium.com) y los términos «Bem Mats» / «ingeniería agéntica».
5. **OpenCode:** efecto exacto de `opencode auth list`; subida de Excel por OpenCode; «Claude desde el celular puede usar GitHub»; causa de la restricción temporal de GitHub vista por el Alumno F.
6. Ventana de restauración de proyectos Supabase pausados (1 año en el texto vs. 90 días en la imagen de la misma página), región recomendada desde México, tiempo de reactivación.
7. Ninguno de los prompts mejorados se ejecutó de punta a punta contra OpenCode o Claude Code (criterios de aceptación verificables, comprobación real pendiente).
8. Disponibilidad actual de los enlaces históricos del profesor (`asternodelab.github.io/...`, `puerto-am-landing-eduvo1.vercel.app`): no se consultaron ni se enlazan.

---

## 7. Defectos menores conocidos (no corregidos)

- **Extensión:** 69 / 81 / 76 / 81 / 140 páginas frente a las 30–50 orientativas del encargo (sistema visual aireado, prompts íntegros, SQL y Python impresos). Recortar exigiría quitar contenido pedido.
- **Huecos de 25–55 % al final de capítulo** (cada capítulo abre página nueva; callouts, tarjetas y figuras no se parten): p. ej. 01 pp. 10, 16, 19, 37, 62, 67; 02 pp. 20, 27, 37, 44, 47, 71, 78; 03 p. 68 (tras la corrección); 04 pp. 10, 25, 42, 75, 77, 79.
- **Bloques de código largos** (`app.py`, `chat_minimo.py`, SQL) se parten entre páginas (comportamiento `.split`).
- **Nombres de variable largos partidos en tablas estrechas** (p. ej. `SUPABASE_PUBLISHABL/E_KEY` en 03 p. 32 y 05 p. 110); cosmético.
- **Encabezado corrido en dos líneas** en las páginas de P08/Anexo B de la guía 01.
- **Acentos graves de Markdown** (`` ` ``) conservados en P21, P22 y P24 de la guía 03, tal como están en el índice.
- **Hard-wrap a 86 columnas** de los prompts: el texto copiado conserva saltos de línea a mitad de frase (inocuo para el modelo).
- **Comentarios SQL sin acentos** (como los archivos probados; declarado en la guía 04).
- **Citas normalizadas:** algunas frases del profesor en la 05 se muestran entre comillas como paráfrasis cortas de la transcripción (p. ej. «como no viaja en datos tenemos que ponerla también en Claude», forma abreviada de «…en nuestro propio Claude Code»); la transcripción automática tiene errores de reconocimiento y se declara en la guía.
- `ALT_TEXT.md` pierde la entrada del SVG de la guía 03 si se vuelve a ejecutar `design/gen_diagramas.py` (aviso ya consignado en `QA_03`).
- Las guías 01–04 conservan sus IDs locales de prompt (P-OR, P-GH, P-VC); no se unificaron con los P01–P25 para no reescribir las guías: la equivalencia está impresa en cada una.

---

## 8. Archivos modificados en esta auditoría

- **Guías (fuentes reales):** `guias/05_src/f03, f04, f06, f07, f08, f09, f10, f11, f13, f14` (+ `build_05.py`), `guias/01_openrouter_src/c2, c4, c5, c6, c7, c8`, `guias/_fuentes_04/parts/40, 80, 97, 98`, `guias/02_github.html`, `guias/03_vercel.html`; HTML regenerados.
- **Texto de prompts:** `00_INDICE_DE_PROMPTS.md` (P09: clave «una sola vez» y cifras de cuota).
- **PDF recompilados:** `01_OPENROUTER_…pdf`, `02_GITHUB_…pdf`, `03_VERCEL_…pdf`, `04_SUPABASE_…pdf`, `05_GUIA_MAESTRA_…pdf` (0 advertencias, 0 enlaces internos rotos, 150 de 152 URL externas con HTTP 200 —las 2 restantes son las de Karpathy—; renders de `evidencias_qa/render/` regenerados).
- **Reportes QA:** `QA_01` (numeración P-OR), `QA_03` (páginas), `QA_05` (sin nombres de pila).
- **No se hizo `git commit`.**
