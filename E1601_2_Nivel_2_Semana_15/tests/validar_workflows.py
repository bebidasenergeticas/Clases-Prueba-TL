"""Validación ESTRUCTURAL de los workflows (no es una ejecución real en n8n).
Comprueba: JSON válido, nombres únicos, conexiones a nodos existentes, sin credenciales,
inactivos, y simula las reglas del Switch del workflow 06 con los casos de prueba."""
import json, glob, os, sys
D = os.path.join(os.path.dirname(__file__), "..", "workflows")
ok = True
for f in sorted(glob.glob(os.path.join(D, "*.json"))):
    w = json.load(open(f, encoding="utf-8"))
    names = [n["name"] for n in w["nodes"]]
    errs = []
    if len(names) != len(set(names)): errs.append("nombres duplicados")
    for src, c in w["connections"].items():
        if src not in names: errs.append(f"origen inexistente {src}")
        for out in c["main"]:
            for t in out:
                if t["node"] not in names: errs.append(f"destino inexistente {t['node']}")
    if any("credentials" in n for n in w["nodes"]): errs.append("usa credenciales")
    if w.get("active"): errs.append("activo")
    if not any(n["type"] == "n8n-nodes-base.manualTrigger" for n in w["nodes"]): errs.append("sin Manual Trigger")
    print(("OK   " if not errs else "FAIL ") + os.path.basename(f), f"({len(w['nodes'])} nodos)", "; ".join(errs))
    ok &= not errs

w = json.load(open(os.path.join(D, "06_Puerto_AM_Centro_Atencion_Integrado.json"), encoding="utf-8"))
sw = next(n for n in w["nodes"] if n["type"].endswith(".switch"))
rules = [(r["outputKey"], [c["rightValue"].lower() for c in r["conditions"]["conditions"]]) for r in sw["parameters"]["rules"]["values"]]
fb = sw["parameters"]["options"]["renameFallbackOutput"]
def clasifica(m):
    if len(m.strip()) < 3: return "Mensaje inválido"
    for k, ws in rules:
        if any(x in m.lower() for x in ws): return k
    return fb
casos = {"Quiero reservar una mesa": "Reservaciones", "Quiero conocer los precios": "Ventas", "Tengo una queja": "Quejas",
         "Quiero pedir dos ceviches": "Pedidos", "Hola, buenas tardes": "Atención general", "¿Cuánto cuesta el menú?": "Ventas",
         "Quiero reservar, pero tengo una queja": "Quejas", "ok": "Mensaje inválido", "Necesito mi factura": "Atención general"}
for m, esp in casos.items():
    r = clasifica(m); print(("OK   " if r == esp else "FAIL ") + f"{m!r} → {r}"); ok &= r == esp
sys.exit(0 if ok else 1)
