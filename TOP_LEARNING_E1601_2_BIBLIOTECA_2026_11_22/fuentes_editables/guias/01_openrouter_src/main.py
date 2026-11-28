# -*- coding: utf-8 -*-
"""Genera guias/01_openrouter.html a partir de los módulos c0..c9. Uso: python3 main.py"""
import importlib
from pathlib import Path
HERE = Path(__file__).resolve().parent
head = '''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenRouter desde cero · Top Learning E1601.2</title>
<meta name="description" content="Guía 01: cuenta y API key seguras en OpenRouter, modelos gratuitos consultados en vivo, petición de prueba en Python y PowerShell, y conexión del chat del restaurante y del dashboard de Puerto A&amp;M.">
<meta name="keywords" content="OpenRouter, API key, modelos gratuitos, :free, 429, soul.md, backend, Puerto A&amp;M, E1601.2, Top Learning">
</head>
<body data-guide-title="OpenRouter desde cero">
'''
import sys
sys.path.insert(0, str(HERE))
parts = [head]
for m in ("c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"):
    parts.append(importlib.import_module(m).build())
parts.append("\n</body></html>\n")
out = HERE.parent / "01_openrouter.html"
out.write_text("\n".join(parts), encoding="utf-8")
print("escrito", out, out.stat().st_size, "bytes")
