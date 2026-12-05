#!/usr/bin/env python3
"""Generador de los 4 PDF de Puerto A&M.
Uso: python3 build.py  (requiere node + playwright + pdfunite)
Cada docXX.html contiene solo los capítulos (<section class="chapter">).
Este script agrega portada, índice automático y renderiza a PDF.
"""
import re, subprocess, pathlib, html

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent
FECHA = "5 de diciembre de 2026"
VERSION = "1.0"

DOCS = [
    ("doc01", "doc-01", "01", "01_Puerto_AM_Guia_Practica_de_Seguridad.pdf",
     "Guía práctica de seguridad",
     "APIs, autenticación, permisos y protección razonable del ecosistema financiero",
     "art_shield"),
    ("doc02", "doc-02", "02", "02_Puerto_AM_Guia_OpenRouter_API.pdf",
     "Guía completa de OpenRouter",
     "Crear API keys, entender costos y conectar modelos de IA con n8n y OpenCode",
     "art_router"),
    ("doc03", "doc-03", "03", "03_Puerto_AM_Guia_Completa_OpenCode.pdf",
     "OpenCode: instalación, uso y seguridad",
     "Un agente de programación complementario para revisar y mantener las automatizaciones",
     "art_terminal"),
    ("doc04", "doc-04", "04", "04_Puerto_AM_Sistema_de_Trabajo_Multiagente.pdf",
     "Ecosistema colaborativo de agentes de IA",
     "Claude Code, ChatGPT y OpenCode trabajando sobre un mismo proyecto, sin conflictos",
     "art_network"),
]

ART = {
"art_shield": '''<svg viewBox="0 0 170 90" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="#183153" stroke-width=".25" opacity=".45">
<circle cx="118" cy="45" r="42"/><circle cx="118" cy="45" r="30"/><circle cx="118" cy="45" r="18"/><line x1="0" y1="45" x2="170" y2="45"/></g>
<path d="M118 22 L136 29 V45 C136 57 128 64 118 68 C108 64 100 57 100 45 V29 Z" fill="#FFFFFF" stroke="#B5172F" stroke-width=".8"/>
<rect x="111" y="42" width="14" height="11" rx="1.5" fill="#B5172F"/><path d="M114 42 v-4 a4 4 0 0 1 8 0 v4" fill="none" stroke="#B5172F" stroke-width="1"/>
<g fill="#F3F1EA" stroke="#E5E7EB" stroke-width=".3"><rect x="14" y="18" width="22" height="14" rx="2"/><rect x="40" y="18" width="22" height="14" rx="2"/><rect x="14" y="36" width="22" height="14" rx="2"/><rect x="40" y="36" width="22" height="14" rx="2"/></g>
<rect x="14" y="54" width="48" height="14" rx="2" fill="#FBEDEF" stroke="#B5172F" stroke-width=".3"/><path d="M62 61 H100" stroke="#0866FF" stroke-width=".5" stroke-dasharray="1.5 1.5"/></svg>''',
"art_router": '''<svg viewBox="0 0 170 90" preserveAspectRatio="xMidYMid meet"><g stroke="#0866FF" stroke-width=".5" fill="none">
<path d="M30 45 C60 45 60 15 90 15"/><path d="M30 45 C60 45 60 35 90 35"/><path d="M30 45 C60 45 60 55 90 55"/><path d="M30 45 C60 45 60 75 90 75"/></g>
<circle cx="30" cy="45" r="9" fill="#0866FF"/><text x="30" y="47.5" font-size="6" text-anchor="middle" fill="#fff" font-family="Inter" font-weight="700">API</text>
<g fill="#FFFFFF" stroke="#E5E7EB" stroke-width=".4"><rect x="90" y="9" width="58" height="12" rx="6"/><rect x="90" y="29" width="58" height="12" rx="6"/><rect x="90" y="49" width="58" height="12" rx="6"/><rect x="90" y="69" width="58" height="12" rx="6"/></g>
<g font-family="Inter" font-size="4.5" fill="#183153"><text x="96" y="16.5">Modelo económico</text><text x="96" y="36.5">Modelo rápido</text><text x="96" y="56.5">Modelo avanzado</text><text x="96" y="76.5">Modelo programación</text></g>
<circle cx="143" cy="15" r="2" fill="#B5172F"/></svg>''',
"art_terminal": '''<svg viewBox="0 0 170 90" preserveAspectRatio="xMidYMid meet"><rect x="20" y="10" width="130" height="70" rx="5" fill="#171717"/>
<circle cx="29" cy="17" r="1.6" fill="#B5172F"/><circle cx="35" cy="17" r="1.6" fill="#E5E7EB"/><circle cx="41" cy="17" r="1.6" fill="#E5E7EB"/>
<g font-family="DejaVu Sans Mono" font-size="4.6" fill="#E5E7EB"><text x="28" y="32">$ opencode</text><text x="28" y="41" fill="#8FB6FF">› revisa automation/parsers/bbva.py</text>
<text x="28" y="50" fill="#9CA3AF">  leer   ✓ permitido</text><text x="28" y="58" fill="#9CA3AF">  editar ? preguntar</text><text x="28" y="66" fill="#F08A9A">  git push ✗ denegado</text></g>
<rect x="28" y="70" width="3" height="5" fill="#0866FF"/></svg>''',
"art_network": '''<svg viewBox="0 0 170 90" preserveAspectRatio="xMidYMid meet"><g stroke="#0866FF" stroke-width=".5"><line x1="85" y1="45" x2="40" y2="20"/><line x1="85" y1="45" x2="130" y2="20"/><line x1="85" y1="45" x2="85" y2="80"/></g>
<g stroke="#E5E7EB" stroke-width=".4" stroke-dasharray="1.5 1.5"><line x1="40" y1="20" x2="130" y2="20"/><line x1="40" y1="20" x2="85" y2="80"/><line x1="130" y1="20" x2="85" y2="80"/></g>
<circle cx="85" cy="45" r="12" fill="#183153"/><text x="85" y="47" font-size="4.5" text-anchor="middle" fill="#fff" font-family="Inter" font-weight="700">Viridiana</text>
<g fill="#FFFFFF" stroke="#0866FF" stroke-width=".6"><circle cx="40" cy="20" r="9"/><circle cx="130" cy="20" r="9"/><circle cx="85" cy="80" r="8"/></g>
<g font-family="Inter" font-size="3.6" text-anchor="middle" fill="#183153"><text x="40" y="21.5">Claude Code</text><text x="130" y="21.5">ChatGPT</text><text x="85" y="81.5">OpenCode</text></g>
<rect x="74" y="58" width="22" height="7" rx="1.5" fill="#FBEDEF" stroke="#B5172F" stroke-width=".3"/><text x="85" y="62.8" font-size="3.4" text-anchor="middle" fill="#B5172F" font-family="Inter">repositorio</text></svg>''',
}


def build(key, cls, num, pdf, title, subtitle, art):
    body = (HERE / f"{key}.html").read_text(encoding="utf-8")
    RES = OUT / "RECURSOS_PRACTICOS"
    def inc(m):
        t = (RES / m.group(1)).read_text(encoding="utf-8")
        return f'<h4 class="fname"><code>{m.group(1).split("/")[-1]}</code></h4><pre class="long"><code>{html.escape(t)}</code></pre>'
    def prm(m):
        t = (RES / m.group(1)).read_text(encoding="utf-8")
        out = []
        for blk in t.split("\n## ")[1:]:
            h, _, b = blk.partition("\n")
            out.append(f'<div class="avoid-break"><h4>{html.escape(h)}</h4><pre><code>{html.escape(b.strip())}</code></pre></div>')
        return "".join(out)
    body = re.sub(r"<!--INCLUDE (\S+)-->", inc, body)
    body = re.sub(r"<!--PROMPTS (\S+)-->", prm, body)
    chapters = re.findall(r'<section class="chapter"[^>]*>\s*<div class="chapter-kicker">([^<]*)</div>\s*<h2>(.*?)</h2>(?:\s*<p class="lead">(.*?)</p>)?', body, re.S)
    toc = "".join(
        f'<li><div>{h2}<small>{re.sub("<[^>]+>", "", lead)[:95] if lead and len(chapters) <= 10 else ""}</small></div></li>'
        for _, h2, lead in chapters)
    doc = f'''<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><link rel="stylesheet" href="system.css">
<link rel="stylesheet" href="extra.css"><title>Puerto A&amp;M — {html.escape(title)}</title></head><body class="{cls}">
<section class="cover"><div class="wordmark">Puerto <span>A&amp;M</span></div><div class="docnum">{num}</div>
<div class="art">{ART[art]}</div><h1>{title}</h1><p class="subtitle">{subtitle}</p>
<div class="meta"><div><span class="k">Organización</span>Puerto A&amp;M</div><div><span class="k">Preparado para</span>Viridiana Romero · Administración financiera</div>
<div><span class="k">Asesor</span>Kevin Daniel Martínez Orozco</div><div><span class="k">Fecha</span>{FECHA}</div><div><span class="k">Versión</span>{VERSION}</div></div></section>
<section class="toc"><div class="chapter-kicker">Contenido</div><h2>Índice</h2><ol>{toc}</ol>
<div class="callout info"><div class="callout-title">Cómo leer esta guía</div><p>Cada tema sigue la misma ruta: <b>qué es → para qué sirve → cómo funciona → cómo se usa → cómo aplica a Puerto A&amp;M → errores a evitar → cómo comprobar que funciona</b>. Los ejemplos usan datos <b>ficticios</b>; ninguna cifra, credencial o nombre de proveedor corresponde a información real del restaurante.</p></div></section>
{body}</body></html>'''
    src = HERE / f"_{key}_full.html"
    src.write_text(doc, encoding="utf-8")
    subprocess.run(["node", str(HERE / "render.js"), str(src), str(OUT / pdf), f"{title}"], check=True)
    print("OK", pdf)


if __name__ == "__main__":
    import sys
    only = sys.argv[1:]
    for d in DOCS:
        if not only or d[0] in only:
            build(*d)
