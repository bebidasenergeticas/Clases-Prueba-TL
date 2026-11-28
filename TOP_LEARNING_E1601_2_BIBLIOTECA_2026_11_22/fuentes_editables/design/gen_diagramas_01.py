#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gen_diagramas_01.py — Diagramas SVG extra de la Guía 01 (OpenRouter).
Uso: python3 gen_diagramas_01.py   (escribe en <raiz>/recursos_visuales/diagramas/ y añade alt a ALT_TEXT.md)"""
from pathlib import Path
from svgkit import *

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "recursos_visuales" / "diagramas"
ALT = {}


def done(svg, name):
    svg.save(OUT / f"{name}.svg")
    ALT[name] = (svg.title, svg.desc)


def ciclo_vida_api_key():
    s = Svg(800, 440, "Ciclo de vida de una API key",
            "Cinco pasos en fila: 1 crear la clave con nombre, límite de crédito y caducidad; 2 copiarla una sola vez a tu archivo .env o a las variables "
            "de entorno del servidor; 3 usarla solo desde el backend; 4 revisar su uso y su estado; 5 rotarla antes de que caduque creando una nueva, "
            "moviendo la aplicación y deshabilitando la anterior. Debajo, una rama roja: si la clave se expone en un chat, en el frontend o en GitHub, "
            "se revoca de inmediato, se crea otra y se revisa el uso.")
    s.text(16, 30, "Ciclo de vida de una API key", 20, 800, MID)
    s.text(16, 50, "Tú decides cuándo nace, dónde vive y cuándo muere", 13.5, 500, SOFT)
    steps = [("1", "Crear", "Nombre, límite de crédito y caducidad corta.", VIO),
             ("2", "Guardar", "Pégala solo en .env o en variables del servidor.", TEAL),
             ("3", "Usar", "Solo el backend la lee y la envía a OpenRouter.", BLUE),
             ("4", "Revisar", "Mira uso, límite restante y fecha de caducidad.", ORA),
             ("5", "Rotar", "Crea otra, mueve la app y deshabilita la vieja.", VIO)]
    w, h, gap = 142, 150, 14
    for i, (n, t, b, c) in enumerate(steps):
        x = 16 + i * (w + gap)
        s.rect(x, 80, w, h, WHITE, c, 2.4, 14)
        s.rect(x, 80, w, 38, c, None, 0, 14)
        s.rect(x, 104, w, 14, c, None, 0, 0)
        s.circle(x + 22, 99, 12, WHITE)
        s.text(x + 22, 104, n, 14, 800, c, "middle")
        s.text(x + 42, 105, t, 16, 700, WHITE)
        s.para(x + 12, 146, b, w - 24, 13.5, 400, INK, lh=18)
        if i < 4:
            s.arrow([(x + w + 1, 155), (x + w + gap - 1, 155)], SOFT, 2.6, head=8)
    # Rama roja
    s.rect(16, 258, 768, 164, REDS, RED, 1.8, 14)
    s.icon_warn(44, 288, 13, RED)
    s.text(66, 294, "Si la clave se expone (chat, frontend, GitHub, captura)", 16, 800, REDD)
    items = [("1", "Revócala YA", "En el panel de claves: deshabilitar o archivar."),
             ("2", "Crea otra", "Con límite y caducidad. Escríbela solo en .env."),
             ("3", "Revisa el uso", "¿Hubo peticiones que no hiciste tú?"),
             ("4", "Borrar no basta", "Borrar el repo no revoca: quien la vio ya pudo copiarla.")]
    cw = 176
    for i, (n, t, b) in enumerate(items):
        x = 32 + i * (cw + 10)
        s.rect(x, 316, cw, 92, WHITE, RED, 1.4, 10)
        s.circle(x + 20, 336, 11, RED)
        s.text(x + 20, 341, n, 13.5, 800, WHITE, "middle")
        s.para(x + 38, 341, t, cw - 46, 14, 700, REDD, lh=17)
        s.para(x + 12, 372 if len(wrap(t, cw - 46, 14, 700)) == 1 else 388, b, cw - 24, 13, 400, INK, lh=16.5)
    done(s, "ciclo_vida_api_key")


def fallback_modelos_free():
    s = Svg(800, 530, "Fallback seguro entre modelos gratuitos",
            "Flujo vertical. Una petición del backend va al modelo principal gratuito. Si responde 200 con texto, se entrega. Si devuelve 429 o 5xx, se espera "
            "con retroceso exponencial y se reintenta; si sigue fallando se pasa al siguiente modelo de respaldo, que también debe terminar en :free. "
            "Si todos fallan, la aplicación responde en modo sin IA y lo rotula. A la derecha, una advertencia roja: un modelo de respaldo de pago se cobra "
            "aunque el primero fuera gratuito. Los errores 401, 402 y 403 no se reintentan.")
    s.text(16, 30, "Fallback seguro: solo entre modelos gratuitos", 20, 800, MID)
    s.text(16, 50, "Reintentar con calma, cambiar de modelo y, si todo falla, decirlo", 13.5, 500, SOFT)
    bx, bw, bh = 16, 440, 62
    rows = [("1", "Modelo principal :free", "OPENROUTER_MODEL  (por defecto openrouter/free)", VIO),
            ("2", "¿200 con texto?  →  entregar la respuesta", "Revisa también errores escondidos dentro de un 200.", TEAL),
            ("3", "¿429, 408 o 5xx?  →  esperar y reintentar", "Respeta Retry-After; si no, 1 s, 2 s, 4 s (con azar).", ORA),
            ("4", "¿Sigue fallando o 404?  →  siguiente :free", "Lista de respaldo: solo IDs que terminan en :free.", BLUE),
            ("5", "¿Todos fallaron?  →  «Modo sin IA»", "Respuesta local rotulada. Nunca finjas IA conectada.", RED)]
    for i, (n, t, b, c) in enumerate(rows):
        y = 78 + i * (bh + 20)
        s.rect(bx, y, bw, bh, WHITE, c, 2.2, 12)
        s.circle(bx + 24, y + bh / 2, 13, c)
        s.text(bx + 24, y + bh / 2 + 5, n, 14, 800, WHITE, "middle")
        s.text(bx + 48, y + 26, t, 15, 700, MID)
        s.text(bx + 48, y + 46, b, 12.5, 400, SOFT)
        if i < 4:
            s.arrow([(bx + bw / 2, y + bh + 1), (bx + bw / 2, y + bh + 19)], SOFT, 2.4, head=8)
    # panel derecho
    s.rect(484, 78, 300, 190, REDS, RED, 2, 14)
    s.icon_warn(510, 106, 13, RED)
    s.text(532, 112, "Ojo con el dinero", 16, 800, REDD)
    s.para(500, 140, "Un modelo de respaldo SIN :free se cobra a su propio precio, aunque el primero fuera gratuito.", 268, 13.5, 600, REDD, lh=18)
    s.para(500, 206, "Para no gastar: respaldo solo con :free, o usa openrouter/free por sí solo.", 268, 13.5, 400, INK, lh=18)
    s.rect(484, 284, 300, 150, WHITE, RED, 1.6, 14, dash="6 4")
    s.text(500, 310, "No se reintentan", 15, 800, REDD)
    s.para(500, 334, "401 y 403: clave o permisos.  402: créditos o límite de la clave.  400: petición mal formada. Reintentar no los arregla: se informa.", 268, 13, 400, INK, lh=17)
    s.pill(400, 494, "Nunca imprimas la clave en los registros", 12.5, TEALS, TEAL, TEAL, 700, h=24)
    done(s, "fallback_modelos_free")


if __name__ == "__main__":
    ciclo_vida_api_key()
    fallback_modelos_free()
    alt = OUT / "ALT_TEXT.md"
    txt = alt.read_text(encoding="utf-8")
    for name, (t, d) in ALT.items():
        marker = f"## {name}.svg"
        block = f"\n{marker}\n\n**Título:** {t}\n\n**Descripción:** {d}\n"
        if marker in txt:
            import re
            txt = re.sub(rf"\n## {re.escape(name)}\.svg\n.*?(?=\n## |\Z)", block.rstrip("\n") + "\n", txt, flags=re.S)
        else:
            txt = txt.rstrip("\n") + "\n" + block
    alt.write_text(txt, encoding="utf-8")
    print("ok", list(ALT))
