#!/usr/bin/env python3
"""Ensambla 04_supabase.html a partir de parts/*.html y directivas de código.
Directivas:
  @@SQL file a-b | titulo@@   -> pre.code con lineas a-b del SQL (comentarios largos reajustados)
  @@PY file a-b | titulo@@    -> pre.code de Python con lineas a-b
  @@ENV@@                      -> .env.example
"""
import re, sys, html, textwrap, glob, os
R = "/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/fuentes_editables"
HERE = os.path.dirname(os.path.abspath(__file__))
MAXC = 88

SQL_KW = set("""create table if not exists primary key default references on delete cascade not null check
index alter enable row level security revoke all from grant select insert update delete to for using with
policy drop exists and or in as when then else end between set null function returns trigger language
security definer invoker begin return declare integer text uuid date time timestamptz numeric after
each row execute procedure raise exception if is true false count join where order by desc limit
restrictive coalesce public usage unique view replace make_interval""".split())

def hl_sql(line):
    # separa comentario
    m = re.match(r"^(.*?)(--.*)$", line)
    code, com = (m.group(1), m.group(2)) if m and not re.search(r"'[^']*--[^']*'", line) else (line, "")
    out = []
    # tokens: strings, words, numbers, other
    for tok in re.findall(r"'[^']*'|\w+|\s+|.", code):
        e = html.escape(tok, quote=False)
        if tok.startswith("'") and tok.endswith("'") and len(tok) >= 2:
            out.append('<span class="s">%s</span>' % e)
        elif re.fullmatch(r"\w+", tok) and tok.lower() in SQL_KW:
            out.append('<span class="k">%s</span>' % e)
        elif re.fullmatch(r"\d+", tok):
            out.append('<span class="n">%s</span>' % e)
        else:
            out.append(e)
    s = "".join(out)
    if com:
        s += '<span class="c">%s</span>' % html.escape(com, quote=False)
    return s

PY_KW = set("""def class return import from as if else elif for in not and or is None True False try except raise
with lambda yield pass while break continue assert del global nonlocal""".split())

def hl_py_block(lines):
    text = "\n".join(lines)
    out = []
    i = 0
    n = len(text)
    while i < n:
        if text.startswith('"""', i):
            j = text.find('"""', i + 3)
            j = n if j < 0 else j + 3
            out.append('<span class="c">%s</span>' % html.escape(text[i:j], quote=False)); i = j
        elif text[i] == '#':
            j = text.find("\n", i); j = n if j < 0 else j
            out.append('<span class="c">%s</span>' % html.escape(text[i:j], quote=False)); i = j
        elif text[i] in "\"'":
            q = text[i]; j = i + 1
            while j < n and text[j] != q and text[j] != "\n":
                if text[j] == "\\": j += 1
                j += 1
            j = min(j + 1, n)
            out.append('<span class="s">%s</span>' % html.escape(text[i:j], quote=False)); i = j
        elif re.match(r"[A-Za-z_]", text[i]):
            m = re.match(r"[A-Za-z_0-9]+", text[i:]); w = m.group(0)
            out.append('<span class="k">%s</span>' % w if w in PY_KW else html.escape(w, quote=False)); i += len(w)
        elif text[i].isdigit():
            m = re.match(r"\d+", text[i:]); out.append('<span class="n">%s</span>' % m.group(0)); i += len(m.group(0))
        else:
            out.append(html.escape(text[i], quote=False)); i += 1
    return "".join(out)

def wrap_comments(lines, maxc=MAXC):
    res = []
    for ln in lines:
        if len(ln) > maxc and ln.lstrip().startswith("--"):
            ind = ln[:len(ln) - len(ln.lstrip())]
            body = ln.lstrip()[2:].strip()
            # banner de guiones: recortar
            if set(body) <= set("-= "):
                res.append(ln[:maxc]); continue
            # rellenos tipo "-- titulo -----" : quitar el relleno
            body = re.sub(r"\s*-{5,}\s*$", " ------", body) if re.search(r"-{5,}\s*$", body) else body
            if len(ind) + 3 + len(body) <= maxc:
                res.append(ind + "-- " + body); continue
            for w in textwrap.wrap(body, maxc - len(ind) - 3):
                res.append(ind + "-- " + w)
        else:
            res.append(ln)
    return res

def reflow_code(ln):
    """Divide lineas de codigo SQL > 90 columnas sin cambiar su significado."""
    if len(ln) <= 90 or ln.lstrip().startswith("--"):
        return [ln]
    m = re.match(r"^(\s*)(.*?)\s+(--.*)$", ln)
    if m and not "'" in m.group(3):                      # comentario al final: pasa arriba
        return [m.group(1) + m.group(3)] + reflow_code(m.group(1) + m.group(2))
    m = re.match(r"^(\s*owner_id\s+)(uuid not null default auth\.uid\(\)) (references .*)$", ln)
    if m:
        return [m.group(1) + m.group(2), " " * len(m.group(1)) + m.group(3)]
    m = re.match(r"^(create index if not exists \S+)\s+(on .*)$", ln)
    if m:
        return [m.group(1), "  " + m.group(2)]
    m = re.match(r"^(grant .*?) (on (?:table|function) .*)$", ln)
    if m:
        return [m.group(1), "  " + m.group(2)]
    m = re.match(r"^(revoke .*?) (from .*)$", ln)
    if m:
        return [m.group(1), "  " + m.group(2)]
    m = re.match(r"^(\s*\(select count\(\*\) from pg_policies p) (where .*\) as politicas)$", ln)
    if m:
        return [m.group(1), m.group(1)[:len(m.group(1)) - len(m.group(1).lstrip())] + "  " + m.group(2)]
    return [ln]

LONGCODE = []
def sql_block(fname, a, b, title):
    path = f"{R}/sql/{fname}.sql"
    lines = open(path, encoding="utf-8").read().split("\n")
    seg = lines[a - 1:b]
    seg = wrap_comments(seg)
    seg = [x for l in seg for x in reflow_code(l)]
    for l in seg:
        if len(l) > 90: LONGCODE.append((fname, l))
    body = "\n".join(hl_sql(l) for l in seg)
    return f'<pre class="code" data-file="{html.escape(title)}">{body}</pre>'

def py_block(fname, a, b, title):
    path = f"{R}/kit_referencia/supabase_memoria/{fname}"
    lines = open(path, encoding="utf-8").read().split("\n")[a - 1:b]
    for l in lines:
        if len(l) > 90: LONGCODE.append((fname, l))
    return f'<pre class="code" data-file="{html.escape(title)}">{hl_py_block(lines)}</pre>'

def pyx_block(name, title):
    ext = open(os.path.join(HERE, "memoria_extracto.py"), encoding="utf-8").read()
    m = re.search(r"# >>> %s\n(.*?)# <<<" % re.escape(name), ext, re.S)
    lines = m.group(1).rstrip("\n").split("\n")
    for l in lines:
        if len(l) > 90: LONGCODE.append((name, l))
    return f'<pre class="code" data-file="{html.escape(title)}">{hl_py_block(lines)}</pre>'

def prompt_block(pid):
    idx = open("/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/00_INDICE_DE_PROMPTS.md", encoding="utf-8").read()
    m = re.search(r"^## %s ·.*?\n(.*?)(?=^## P\d\d ·|\Z)" % pid, idx, re.S | re.M)
    sec = m.group(1)
    f = re.search(r"````text\n(.*?)\n````", sec, re.S)
    raw = f.group(1).split("\n")
    out = []
    for l in raw:
        if not l.strip():
            out.append(""); continue
        mm = re.match(r"^(\s*(?:\d+\.|[-*]|[A-F]\.|-)\s+)", l)
        ind = " " * len(mm.group(1)) if mm else ""
        if len(l) <= 88:
            out.append(l)
        else:
            w = textwrap.wrap(l, 88, subsequent_indent=ind, break_long_words=False, break_on_hyphens=False)
            out.extend(w)
    return html.escape("\n".join(out), quote=False)

def env_block():
    lines = open(f"{R}/kit_referencia/supabase_memoria/.env.example", encoding="utf-8").read().split("\n")
    lines = [l for l in lines]
    out = []
    for l in lines:
        if l.startswith("#"):
            for w in textwrap.wrap(l[1:].strip(), 86) or [""]:
                out.append('<span class="c"># %s</span>' % html.escape(w, quote=False))
        else:
            out.append(html.escape(l, quote=False))
    return '<pre class="code" data-file=".env.example">' + "\n".join(out).strip() + '</pre>'

def expand(text):
    def r(m):
        kind, spec = m.group(1), m.group(2)
        main, title = [x.strip() for x in spec.split("|", 1)] if "|" in spec else (spec.strip(), "")
        if kind == "ENV": return env_block()
        if kind == "PROMPT": return prompt_block(main)
        if kind == "PYX": return pyx_block(main, title)
        f, rng = main.split()
        a, b = map(int, rng.split("-"))
        return sql_block(f, a, b, title) if kind == "SQL" else py_block(f, a, b, title)
    return re.sub(r"@@(SQL|PYX|PY|PROMPT|ENV)\s*([^@]*)@@", r, text)

if __name__ == "__main__":
    parts = sorted(glob.glob(os.path.join(HERE, "parts", "*.html")))
    doc = "\n".join(open(p, encoding="utf-8").read() for p in parts)
    doc = expand(doc)
    out = f"{R}/guias/04_supabase.html"
    open(out, "w", encoding="utf-8").write(doc)
    print("escrito", out, len(doc), "bytes;", "lineas >90 en codigo:", LONGCODE)
