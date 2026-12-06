# E1601.2 · Nivel 2 · Semana 15 — De agentes de IA a sistemas de automatización

| Archivo | Uso |
|---|---|
| `E1601_2_Nivel_2_Agentes_y_Automatizacion.html` | Presentación (abrir en Chrome; funciona sin conexión a internet) |
| `E1601_2_Nivel_2_Agentes_y_Automatizacion_respaldo.pdf` | Respaldo estático (sin animaciones ni laboratorio interactivo) |
| `GUIA_PRIVADA_PROFESOR_E1601_2.md` | Solo para el profesor |
| `workflows/*.json` | 7 workflows progresivos para n8n (sin credenciales, inactivos) |
| `Puerto_AM_Workflows_Semana15.zip` | Paquete de workflows para alumnos |
| `tests/` | Generador y validador estructural |

**Controles:** `← →` · `F` pantalla completa · `N` notas · laboratorio en la diapositiva 11 (LAB).

**Regenerar o validar:** `python3 tests/generar_workflows.py && python3 tests/validar_workflows.py`

**Estado de verificación:** los JSON se validaron estructuralmente (conexiones, nombres, ausencia de credenciales) y se simularon las reglas del Switch. **No se importaron ni ejecutaron en una instancia de n8n.** Haz una prueba de importación antes de la clase. Versiones de nodo usadas: set 3.4, if 2.2, filter 2.2, switch 3.2, merge 3, code 2 (requiere n8n ≥ 1.6x reciente).

Todos los datos son ficticios.
