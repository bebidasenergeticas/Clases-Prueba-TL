"""chat_minimo.py - la peticion MAS SIMPLE a OpenRouter (Puerto A&M, DEMO).

Uso (PowerShell, en la carpeta del proyecto):
    $env:OPENROUTER_API_KEY = "<tu clave, escrita por ti>"   # solo en ESTA ventana
    python chat_minimo.py "Que platillos tienen?"

La clave se lee SOLO de la variable de entorno. Este script nunca la imprime.
"""
import os
import sys

import requests

URL = os.environ.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1") + "/chat/completions"
MODELO = os.environ.get("OPENROUTER_MODEL", "openrouter/free")
CLAVE = os.environ.get("OPENROUTER_API_KEY", "").strip()

if not CLAVE:
    sys.exit("Falta OPENROUTER_API_KEY. Defínela en tu terminal; no la pegues en ningún chat.")

pregunta = " ".join(sys.argv[1:]) or "Responde en una frase: ¿qué es una API?"
cuerpo = {
    "model": MODELO,
    "messages": [
        {"role": "system", "content": "Eres un asistente de un restaurante ficticio (DEMO). Responde breve."},
        {"role": "user", "content": pregunta},
    ],
    "max_tokens": 200,
}
resp = requests.post(URL, headers={"Authorization": f"Bearer {CLAVE}"}, json=cuerpo, timeout=60)

if resp.status_code != 200:                       # 401, 402, 404, 429, 5xx ...
    print(f"HTTP {resp.status_code}: {resp.text[:300]}")
    sys.exit(1)

datos = resp.json()
print("Modelo usado:", datos.get("model"))        # con openrouter/free cambia de una vez a otra
print(datos["choices"][0]["message"]["content"])
