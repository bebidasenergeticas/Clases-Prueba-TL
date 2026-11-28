# -*- coding: utf-8 -*-
"""Ayudantes para generar el HTML de la Guía 01 (OpenRouter). Ver main.py."""
import html
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
INDICE = (ROOT / "00_INDICE_DE_PROMPTS.md").read_text(encoding="utf-8")
DIAG = "../../recursos_visuales/diagramas/"
CAP = "../../recursos_visuales/capturas/"


def esc(s):
    return html.escape(s, quote=False)


def extraer(heading_prefix, fence_tag="text", nth=0):
    """Devuelve el nth bloque ````<fence_tag> que sigue al encabezado que empieza por heading_prefix."""
    i = INDICE.index("\n" + heading_prefix)
    sub = INDICE[i:]
    pat = re.compile(r"````" + fence_tag + r"\n(.*?)\n````", re.S)
    m = list(pat.finditer(sub))[nth]
    return m.group(1)


def prompt_box(pid, title, tool, diff, tiempo, text, foot="", cls=""):
    return (f'<div class="prompt-box {cls}" id="{pid}">\n  <div class="prompt-head">\n'
            f'    <span class="prompt-id">{pid}</span>\n    <span class="prompt-title">{esc(title)}</span>\n'
            f'    <span class="prompt-meta"><b>Herramienta:</b> {tool} &nbsp;·&nbsp; <b>Dificultad:</b> '
            f'<span class="diff {diff}"></span> &nbsp;·&nbsp; <b>Tiempo:</b> {tiempo}</span>\n  </div>\n'
            f'<pre>{esc(text)}</pre>\n' + (f'  <p class="prompt-foot">{foot}</p>\n' if foot else "") + '</div>\n')


def colorear(text, lang="py"):
    out = []
    for ln in text.split("\n"):
        e = esc(ln)
        if lang in ("py", "ps", "env", "json") and re.match(r"\s*#", ln):
            e = f'<span class="c">{e}</span>'
        out.append(e)
    return "\n".join(out)


def code(fname, text, lang="py"):
    return f'<pre class="code" data-file="{fname}">{colorear(text.strip(chr(10)), lang)}</pre>\n'


def terminal(bar, text):
    """text: líneas; prefijo 'PS> ' = prompt+comando, '! ' = error, '+ ' = ok, '# ' = comentario, resto = salida."""
    out = []
    for ln in text.strip("\n").split("\n"):
        if ln.startswith("PS> "):
            out.append(f'<span class="p">PS C:\\puerto-am&gt;</span> <span class="k">{esc(ln[4:])}</span>')
        elif ln.startswith("$ "):
            out.append(f'<span class="p">$</span> <span class="k">{esc(ln[2:])}</span>')
        elif ln.startswith("! "):
            out.append(f'<span class="err">{esc(ln[2:])}</span>')
        elif ln.startswith("+ "):
            out.append(f'<span class="ok">{esc(ln[2:])}</span>')
        elif ln.startswith("# "):
            out.append(f'<span class="c">{esc(ln)}</span>')
        else:
            out.append(f'<span class="o">{esc(ln)}</span>')
    return f'<div class="terminal">\n  <div class="term-bar">{bar}</div>\n<pre>' + "\n".join(out) + '</pre>\n</div>\n'


def src(url, shown=None, verified="verificado 23/11/2026"):
    shown = shown or url.replace("https://", "")
    return (f'<div class="sources"><span class="label">Fuente oficial</span>\n'
            f'  <a class="src" href="{url}">{shown}</a>\n  <span class="verified">{verified}</span></div>\n')


def src2(items):
    """items: lista de (url, mostrado)."""
    a = "\n".join(f'  <a class="src" href="{u}">{s}</a>' for u, s in items)
    return f'<div class="sources"><span class="label">Fuentes oficiales</span>\n{a}\n  <span class="verified">verificado 23/11/2026</span></div>\n'


def shot(fname, url, alt, caption, credit, cls="screenshot"):
    return (f'<figure class="{cls}">\n  <div class="shot-frame">\n'
            f'    <div class="browser-bar"><span class="dots"></span><span class="url">{url}</span></div>\n'
            f'    <img src="{CAP}{fname}" alt="{alt}">\n  </div>\n'
            f'  <figcaption><span class="shot-badge">Captura real</span>{caption}'
            f'<span class="credit">{credit}</span></figcaption>\n</figure>\n')


def fig(fname, alt, caption, cls="figure", schematic=False, credit="Diagrama original · Top Learning E1601.2"):
    c = cls + (" schematic inline-label" if schematic else "")
    return (f'<figure class="{c}">\n  <img src="{DIAG}{fname}" alt="{alt}">\n'
            f'  <figcaption>{caption}<span class="credit">{credit}</span></figcaption>\n</figure>\n')


def tag(k):
    return f'<span class="tag {k}"></span>'


def callout(kind, title, body):
    return f'<aside class="callout {kind}"><p class="callout-title">{title}</p><p>{body}</p></aside>\n'


def steps(items):
    out = ['<ol class="steps">']
    for t, body, exp in items:
        out.append(f'  <li>\n    <p class="step-title">{t}</p>\n    <p>{body}</p>\n' + (f'    <p class="expect">{exp}</p>\n' if exp else "") + '  </li>')
    out.append("</ol>\n")
    return "\n".join(out)


def error_card(eid, title, err, cause, test, fix):
    return (f'<div class="error-card" id="{eid}">\n  <div class="error-head"><span class="error-id">{eid}</span>'
            f'<span class="error-title">{title}</span></div>\n  <dl>\n'
            f'    <div><dt class="e-error">Error</dt><dd>{err}</dd></div>\n'
            f'    <div><dt class="e-cause">Causa probable</dt><dd>{cause}</dd></div>\n'
            f'    <div><dt class="e-test">Prueba</dt><dd>{test}</dd></div>\n'
            f'    <div><dt class="e-fix">Reparación</dt><dd>{fix}</dd></div>\n  </dl>\n</div>\n')


def exercise(xid, title, level, ini, acc, sal, diag):
    return (f'<div class="exercise" id="{xid}">\n  <div class="exercise-head"><span class="exercise-id">{xid}</span>'
            f'<span class="exercise-title">{title}</span><span class="exercise-level">{level}</span></div>\n'
            f'  <div class="exercise-body"><dl>\n    <dt>Estado inicial</dt><dd>{ini}</dd>\n'
            f'    <dt>Acciones</dt><dd>{acc}</dd>\n    <dt>Salida esperada</dt><dd>{sal}</dd>\n'
            f'    <dt>Diagnóstico</dt><dd>{diag}</dd>\n  </dl></div>\n</div>\n')


def table(caption, head, rows, widths=None, cls="table"):
    h = "".join(f"<th>{c}</th>" for c in head)
    body = []
    for r in rows:
        tds = []
        for c in r:
            if isinstance(c, tuple):
                tds.append(f'<td class="{c[0]}">{c[1]}</td>')
            else:
                tds.append(f"<td>{c}</td>")
        body.append("<tr>" + "".join(tds) + "</tr>")
    cap = f"<caption>{caption}</caption>" if caption else ""
    return f'<table class="{cls}">{cap}<thead><tr>{h}</tr></thead><tbody>\n' + "\n".join(body) + "\n</tbody></table>\n"


def kit_lines(relpath, ranges):
    """Extrae rangos (a, b) 1-based inclusivos de un archivo del kit; los separa con una línea de comentario."""
    lines = (ROOT / "fuentes_editables" / "kit_referencia" / relpath).read_text(encoding="utf-8").split("\n")
    out = []
    for n, (a, b) in enumerate(ranges):
        if n:
            out.append("# […]")
        out += lines[a - 1:b]
    return "\n".join(out)
