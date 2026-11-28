#!/usr/bin/env python3
"""Extrae los bloques SQL impresos en 04_supabase.html y los ejecuta en PostgreSQL local
con la emulacion de Supabase + las baterias de pruebas del repositorio."""
import re, subprocess, sys, os
from bs4 import BeautifulSoup
R = "/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/fuentes_editables"
S = R + "/sql"
soup = BeautifulSoup(open(R + "/guias/04_supabase.html", encoding="utf-8").read(), "html.parser")
files = {}
for pre in soup.select("pre.code[data-file]"):
    name = pre["data-file"]
    m = re.match(r"^(\d\d_[a-z_0-9]+\.sql)", name)
    if m:
        files.setdefault(m.group(1), []).append(pre.get_text())
out = {}
for k, v in files.items():
    out[k] = "\n".join(v) + "\n"
    open(f"/tmp/claude-0/-workspace-Clases-Prueba-TL/fc61acbe-61be-5e5a-9f79-91c1a835bdb5/scratchpad/g04/sqltest/impreso_{k}", "w").write(out[k])
print("archivos impresos:", {k: len(v.splitlines()) for k, v in out.items()})

def norm(sql):
    sql = re.sub(r"--[^\n]*", "", sql)
    return re.sub(r"\s+", "", sql).replace(",", ", ").replace(" ", "")
for k, txt in out.items():
    orig = open(f"{S}/{k}", encoding="utf-8").read()
    skip = {"00_primera_practica_simple.sql": 15, "01_schema_memoria.sql": 34}.get(k, 0)
    if k.startswith("02_"): skip = 0
    orig = "\n".join(orig.split("\n")[skip:])
    print(k, "codigo igual (sin comentarios ni espacios):", norm(orig) == norm(txt))

def psql(db, sql=None, f=None, cwd=None):
    cmd = ["su", "postgres", "-c", f"cd {cwd or S} && psql -X -q -d {db} " + ("-v ON_ERROR_STOP=1 " if True else "") + ("-f " + f if f else "")]
    return subprocess.run(cmd, input=sql, capture_output=True, text=True)

def run_scenario(db, steps):
    subprocess.run(["su", "postgres", "-c", f"psql -q -c 'drop database if exists {db}' -c 'create database {db}'"], capture_output=True)
    for kind, arg in steps:
        if kind == "stdin":
            r = psql(db, sql=open(arg).read() if os.path.exists(arg) else arg)
        else:
            r = psql(db, f=arg)
        if r.returncode != 0 or "ERROR" in r.stderr:
            print("  ERROR en", arg[:60], r.stderr[-400:])
            return None
        last = r.stdout
    return last

emu = f"{S}/_emulacion_supabase_SOLO_PARA_PRUEBAS_LOCALES.sql"
tmp = "/tmp/claude-0/-workspace-Clases-Prueba-TL/fc61acbe-61be-5e5a-9f79-91c1a835bdb5/scratchpad/g04/sqltest/"
# E1: 00 impreso + 00b
o = run_scenario("g04v1", [("stdin", emu), ("stdin", out["00_primera_practica_simple.sql"]), ("file", "00b_prueba_simple_aislamiento.sql")])
print("E1 (00 impreso + 00b):", [l for l in (o or "").splitlines() if "PASS /" in l])
# E2: 01 + 02 impresos + 03
o = run_scenario("g04v2", [("stdin", emu), ("file", "01_schema_memoria.sql"), ("file", "02_rls_politicas.sql"), ("file", "03_pruebas_aislamiento.sql")])
print("E2 (archivos originales 01+02 + 03, instalacion limpia):", [l for l in (o or "").splitlines() if "PASS /" in l])
# E3: 00 -> 01 -> 02 -> 03
o = run_scenario("g04v3", [("stdin", emu), ("stdin", out["00_primera_practica_simple.sql"]), ("stdin", out["01_schema_memoria.sql"]), ("stdin", out["02_rls_politicas.sql"]), ("file", "03_pruebas_aislamiento.sql")])
print("E3 (00->01->02 impresos + 03):", [l for l in (o or "").splitlines() if "PASS /" in l])
# verificacion final de RLS (salida de 02 impreso)
r = psql("g04v2", sql=out["02_rls_politicas.sql"])
print("Salida verificacion 02 impreso:\n", r.stdout)
r = psql("g04v1", sql=out["00_primera_practica_simple.sql"])
print("Salida verificacion 00 impreso:\n", r.stdout)
# ejercicios B y CSV impresos
steps = [("stdin", emu), ("stdin", out["00_primera_practica_simple.sql"]), ("stdin", out["01_schema_memoria.sql"]), ("stdin", out["02_rls_politicas.sql"]), ("stdin", out["04_ejercicio_b_resumen_dashboard.sql"]), ("stdin", out["05_importacion_csv_catalogo.sql"])]
o = run_scenario("g04v4", steps)
print("E4 (04 y 05 impresos aplican sin error):", o is not None)
