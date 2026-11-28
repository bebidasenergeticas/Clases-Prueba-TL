"""listar_modelos_gratis.py - consulta EN VIVO el catalogo publico (no necesita clave).

Uso:  python listar_modelos_gratis.py
Muestra los modelos de TEXTO con precio 0 y sufijo :free (o el router openrouter/free). La lista cambia a diario.
"""
import requests

r = requests.get("https://openrouter.ai/api/v1/models", timeout=30)
r.raise_for_status()
catalogo = r.json()["data"]

gratis = [
    m for m in catalogo
    if float(m["pricing"]["prompt"]) == 0 and float(m["pricing"]["completion"]) == 0
    and (m["id"].endswith(":free") or m["id"] == "openrouter/free")   # descarta previews de audio con precio 0
]
gratis.sort(key=lambda m: m.get("context_length") or 0, reverse=True)

print(f"Modelos en el catalogo: {len(catalogo)} | gratis (:free y router): {len(gratis)}")
for m in gratis:
    caduca = m.get("expiration_date") or "-"
    print(f"{m['id']:<55} contexto={m.get('context_length')!s:>8}  caduca={caduca}")
