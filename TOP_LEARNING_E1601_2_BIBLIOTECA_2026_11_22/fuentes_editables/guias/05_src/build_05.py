#!/usr/bin/env python3
"""Ensambla 05_guia_maestra.html a partir de fragmentos HTML (f*.html) y de los
prompts de 00_INDICE_DE_PROMPTS.md (marcadores @@P01@@ ... @@P25@@).
Uso: python3 build_05.py   (escribe ../05_guia_maestra.html)"""
import html, re, sys
from pathlib import Path

HERE = Path(__file__).parent
R = HERE.parents[2]
INDEX = (R / "00_INDICE_DE_PROMPTS.md").read_text(encoding="utf-8").split("\n")

# ------------------------------------------------------------ parser del índice
def split_sections():
    secs, infence, cur = {}, False, None
    for l in INDEX:
        if l.startswith("````") or l.startswith("```"):
            infence = not infence
        if not infence and re.match(r"## P\d\d ·", l):
            cur = l[3:6]
            secs[cur] = [l]
        elif not infence and l.startswith("## "):
            cur = None
        elif cur:
            secs[cur].append(l)
    return secs

SECS = split_sections()

def esc(s): return html.escape(s, quote=False)

def inline(s):
    """Markdown mínimo -> HTML (negritas, código, cursiva simple)."""
    parts = re.split(r"(`[^`]+`)", s)
    out = []
    for p in parts:
        if p.startswith("`") and p.endswith("`") and len(p) > 2:
            out.append("<code>" + esc(p[1:-1]) + "</code>")
        else:
            t = esc(p)
            t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
            t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
            out.append(t)
    return "".join(out)

TAGFIX = [
    (r"<strong>ACLARACIÓN TÉCNICA POSTERIOR(?: \(([^)]*)\))?\.?</strong>\.?", lambda m: '<span class="tag aclaracion"></span>' + (f"<em>({m.group(1)})</em> " if m.group(1) else "")),
    (r"<strong>ACLARACIÓN TÉCNICA POSTERIOR:?</strong>:?", lambda m: '<span class="tag aclaracion"></span>'),
]
def tagify(h):
    for pat, rep in TAGFIX:
        h = re.sub(pat, rep, h)
    return h

def parse(pid):
    lines = SECS[pid]
    title = lines[0][3:].split("·", 1)[1].strip()
    bullets, fences, extra = [], [], []
    i = 1
    cur = None
    infence, fbuf, ftype = False, [], ""
    while i < len(lines):
        l = lines[i]
        if l.startswith("````") or l.startswith("```"):
            if not infence:
                infence, fbuf, ftype = True, [], l.strip("`")
            else:
                fences.append((ftype, "\n".join(fbuf)))
                infence = False
            i += 1; continue
        if infence:
            fbuf.append(l); i += 1; continue
        if l.startswith("- **"):
            m = re.match(r"- \*\*(.+?):?\*\*:?\s*(.*)", l)
            cur = [m.group(1).rstrip(":"), m.group(2)]
            bullets.append(cur)
        elif l.startswith("  ") and cur is not None and l.strip():
            cur[1] += " " + l.strip()
        elif l.strip() in ("", "---"):
            if l.strip() == "---": cur = None
        elif l.startswith("**[PROMPT") or l.startswith("**[COMANDOS"):
            cur = None
        elif l.startswith("###") or l.startswith("|"):
            cur = None  # tabla de rescate de P20: va aparte
        else:
            cur = None
            extra.append(l)
        i += 1
    return title, bullets, fences, extra

def cap(v):
    for i, ch in enumerate(v):
        if ch.isalpha():
            return v[:i] + ch.upper() + v[i+1:]
        if ch in "`*«(":
            return v
    return v

def get(bullets, key):
    for k, v in bullets:
        if k.lower().startswith(key.lower()):
            return v
    return ""

def diff_class(txt):
    n = txt.count("★")
    return f"d{max(1, min(3, n))}"

def tool_of(first):
    seg = first.split("·")[-1].strip()
    seg = re.sub(r"\*\*|`", "", seg)
    return seg

def prompt_html(pid):
    title, bullets, fences, extra = parse(pid)
    first = get(bullets, "ID")
    tool = tool_of(first)
    inst = re.sub(r"\*\*", "", first.split("·", 1)[1].rsplit("·", 1)[0].strip()) if "·" in first else ""
    inst = inst.split(" · ", 1)[0] if False else inst
    dif = diff_class(get(bullets, "Nivel de dificultad"))
    out = []
    tags = '<span class="tag en-clase"></span>'
    if pid not in ("P02", "P25"):
        tags += '<span class="tag prompt-mejorado"></span>'
    if pid in ("P06", "P07", "P10", "P20", "P21", "P22", "P23", "P24"):
        tags += '<span class="tag reconstruccion"></span>'
    if pid == "P05":
        tags += '<span class="tag pendiente"></span>'
    out.append(f'<h2 id="{pid}" class="no-toc">{pid} · {inline(title)}</h2>')
    out.append(f'<p class="small mb0">{tags}<strong>Cuándo y dónde:</strong> {inline(first.split("·",1)[1].strip() if "·" in first else first)}</p>')
    for key, label in (("Fuente literal breve", "Fuente"), ("Estado", "Estado"), ("Propósito", "Propósito"),
                       ("Requisitos previos", "Requisitos previos"),
                       ("Seguridad", "Seguridad"), ("Qué es `soul.md`", "Qué es soul.md"),
                       ("Qué contenía", "Qué contenía"), ("Qué NO se hace", "Qué NO se hace"),
                       ("Cuál copiaron", "Cuál copiaron los alumnos"), ("Variables sustituibles", "Variables"),
                       ("ACLARACIÓN TÉCNICA POSTERIOR (qué se cambia", "Qué se cambia y por qué")):
        v = get(bullets, key.replace("`", ""))
        if not v:
            for k, vv in bullets:
                if k.replace("`", "").lower().startswith(key.replace("`", "").lower()):
                    v = vv; break
        if v and pid == "P02" and key in ("Requisitos previos", "Variables sustituibles"):
            v = ""
        if v:
            v = cap(v)
            if key.startswith("ACLARACIÓN"):
                out.append(f'<p class="small"><span class="tag aclaracion"></span><strong>{label}.</strong> {tagify(inline(v))}</p>')
            else:
                out.append(f'<p class="small"><strong>{label}.</strong> {tagify(inline(v))}</p>')
    # P25: qué verifiqué
    if pid == "P25":
        v = get(bullets, "Qué verifiqué")
        # sub-bullets are merged into text; show as is
        if v: out.append(f'<p class="small"><strong>Qué se verificó el 23/11/2026 y qué no.</strong> {tagify(inline(v))}</p>')
    # caja del prompt
    for ftype, body in fences:
        if pid == "P25":
            lines_ = body.split("\n")
            pre = "\n".join(
                (f'<span class="c">{esc(x)}</span>' if x.strip().startswith("#") else f'<span class="p">PS&gt;</span> <span class="k">{esc(x)}</span>') if x.strip() else ""
                for x in lines_)
            out.append(f'<div class="terminal" id="{pid}-cmd"><div class="term-bar">Windows PowerShell · comandos de diagnóstico (no es un prompt)</div><pre>{pre}</pre></div>')
        else:
            out.append(
                f'<div class="prompt-box" id="{pid}-box"><div class="prompt-head"><span class="prompt-id">{pid}</span>'
                f'<span class="prompt-title">{inline(title).replace("<strong>","").replace("</strong>","")}</span>'
                f'<span class="prompt-meta"><b>Herramienta:</b> {esc(tool)} &nbsp;·&nbsp; <b>Dificultad:</b> <span class="diff {dif}"></span></span></div>'
                f'<pre>{esc(body)}</pre>'
                f'<p class="prompt-foot">Prompt mejorado completo, tal como está en el índice de prompts (00_INDICE_DE_PROMPTS.md). Sustituye cada <code>{{{{VARIABLE}}}}</code> antes de pegar. No incluye ninguna clave.</p></div>')
    if pid == "P02":
        out.append('<aside class="callout danger"><p class="callout-title">No uses este mensaje</p><p>No tiene versión mejorada ni se reconstruye: el fragmento perdido después de «Los filtros deberán actualizar» no se puede recuperar sin inventarlo. Usa <a href="#P03">P03</a>.</p></aside>')
    for key, label in (("Variante OpenCode vs Claude Code", "OpenCode o Claude Code"), ("Pruebas de aceptación", "Pruebas de aceptación"),
                       ("Resultado esperado", "Resultado esperado"), ("Problema frecuente", "Problema frecuente"),
                       ("Reparación", "Reparación")):
        v = get(bullets, key)
        if v and not (pid == "P02" and key.startswith("Variante")):
            out.append(f'<p class="small"><strong>{label}.</strong> {tagify(inline(cap(v)))}</p>')
    d = get(bullets, "Nivel de dificultad")
    if d:
        out.append(f'<p class="small muted mb0">Nivel de dificultad: {esc(d)}</p>')
    for e in extra:
        if e.strip():
            h = tagify(inline(e.strip()))
            out.append(f'<aside class="callout warning"><p>{h}</p></aside>' if "tag aclaracion" in h else f'<p class="small">{h}</p>')
    return "\n".join(out)

def menu_html():
    import json
    d = json.loads((R / "fuentes_editables/kit_referencia/menu_demo.json").read_text(encoding="utf-8"))
    cats = {c["id"]: c["nombre"] for c in d["categorias"]}
    out = []
    for cid, cname in cats.items():
        rows = [p for p in d["platillos"] if p["categoria"] == cid]
        out.append(f'<table class="table"><caption>{esc(cname)} <span class="sim-badge">Simulación académica</span></caption>'
                   '<thead><tr><th style="width:17mm">ID</th><th>Platillo y descripción</th><th style="width:26mm">Porción</th><th style="width:20mm" class="num">Precio MXN</th></tr></thead><tbody>')
        for p in rows:
            out.append(f'<tr><td class="nowrap"><code>{esc(p["id"])}</code></td><td><strong>{esc(p["nombre"])}.</strong> {esc(p["descripcion"])}</td><td>{esc(p["porcion"])}</td><td class="num">${p["precio_mxn"]}</td></tr>')
        out.append("</tbody></table>")
    return "\n".join(out)

def main():
    frags = sorted(HERE.glob("f[0-9][0-9]_*.html"))
    body = "\n".join(f.read_text(encoding="utf-8") for f in frags)
    def rep(m):
        pid = m.group(1)
        return prompt_html(pid)
    body = re.sub(r"@@(P\d\d)@@", rep, body)
    body = body.replace("@@MENU@@", menu_html())
    head = (HERE / "head.html").read_text(encoding="utf-8")
    out = head + "\n" + body + "\n</body>\n</html>\n"
    (HERE.parent / "05_guia_maestra.html").write_text(out, encoding="utf-8")
    print("OK", len(out), "bytes;", len(frags), "fragmentos")

main()
