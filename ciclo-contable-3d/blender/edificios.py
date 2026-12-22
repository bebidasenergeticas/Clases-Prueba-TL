"""Registro de los nueve edificios (un módulo por edificio) y sus animaciones."""
import importlib

MODELOS = {}
for _n in ('tienda', 'analisis', 'diario', 'mayor', 'balanza', 'ajustes', 'estados', 'cierre', 'nucleo'):
    try:
        MODELOS[_n] = getattr(importlib.import_module('ed_' + _n), _n)
    except ModuleNotFoundError as _e:
        print('edificio pendiente:', _e)


def animaciones(D):
    if 'nucleo' in MODELOS and 'nucleo' in D:
        importlib.import_module('ed_nucleo').animaciones(D)
