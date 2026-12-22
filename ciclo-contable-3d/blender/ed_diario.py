"""Estación 3: libro diario. Un gran libro abierto de pie, con lomo metálico y páginas de porcelana."""
import math

import numpy as np

from detalles import arbolito, bajante, basamento, maceta, rejilla, tornillos, ventanal
from utilidades import Pieza, circ, rrect


def diario():
    p = Pieza('diario')
    basamento(p, 9.6, 5.8)
    # podio-vestíbulo acristalado
    p.caja((0, .24, .35), (8.9, .14, 3.5), 'grafito', .025, base=True)
    p.caja((0, .38, .35), (8.5, .72, 3.2), 'ventana', 0, base=True)
    for i in range(24):
        x = -4.2 + 8.4 * i / 23
        if abs(x) > .75:
            p.caja((x, .38, 1.98), (.045, .72, .10), 'acero', .008, base=True)
    for s in (-1, 1):
        for i in range(8):
            p.caja((s * 4.27, .38, -1.1 + 2.9 * i / 7), (.10, .72, .045), 'acero', .008, base=True)
    p.extru(rrect(9.1, 3.72, .10, 3, 0, .35), .17, 'porcelana', .03, (0, 1.08, 0), 'xz')
    # riel de luz que baña las páginas
    p.extru([rrect(8.8, .20, .06, 3, 0, 1.96), rrect(8.68, .10, .04, 3, 0, 1.96)], .045, 'acero', .008, (0, 1.24, 0), 'xz', bt=0)
    p.extru(rrect(8.7, .12, .05, 3, 0, 1.96), .02, 'luzBlanca', .004, (0, 1.245, 0), 'xz', bt=0)
    # acceso central con marquesina y escalera
    p.extru([rrect(1.42, .76, .02, 1, 0, .74), rrect(1.26, .68, .01, 1, 0, .70)], .20, 'acero', .012, (0, 0, 1.86))
    for s in (-1, 1):
        p.extru([rrect(.60, .66, .01, 1, s * .31, .70), rrect(.50, .56, .01, 1, s * .31, .70)], .04, 'azulProfundo', .006, (0, 0, 1.95))
        p.caja((s * .31, .70, 1.965), (.52, .58, .012), 'vidrio', 0)
        p.tubo([(s * .10, .58, 2.0), (s * .10, .59, 2.03), (s * .10, .84, 2.03), (s * .10, .85, 2.0)], .010, 'cromo', 6, 2)
    p.caja((0, 1.13, 2.22), (1.9, .06, .62), 'azul', .02)
    for k in range(3):
        p.caja((0, .24, 2.60 - .11 * k), (1.9, .05 * (k + 1), .20), 'grafitoMedio', .012, base=True)
    # bloques de páginas
    for s in (-1, 1):
        p.extru(rrect(4.0, 4.6, .035, 3, s * 2.2, 3.6), .11, 'porcelana', .018, (0, 0, 1.49), seg=2)       # página frontal lisa, cara en z=1.6
        for i in range(9):
            w = 3.94 + .020 * i + .012 * math.sin(i * 2.1)
            p.extru(rrect(w, 4.54 + .012 * math.sin(i * 1.7), .03, 2, s * (.24 + w / 2), 3.6), .085, 'blanco' if i % 2 else 'papel', .012, (0, 0, 1.438 - (i + 1) * .118))
        p.caja((s * 2.12, 3.6, .92), (3.72, 4.36, 1.05), 'ventana', 0)                                      # luz entre hojas

        def medianil(u, v, s=s):     # la hoja se curva hacia el lomo
            t = u if s < 0 else 1 - u
            return (s * (.205 - .165 * t ** .8), 1.30 + 4.6 * v, 1.545 - .62 * t ** 1.9)
        p.lamina(medianil, 10, 2, 'porcelana', .05)
        # pastas de laca azul con filete y esquineros
        p.extru(rrect(4.52, 5.12, .10, 5, s * 2.29, 3.72), .17, 'azul', .035, (0, 0, .16), seg=2)
        p.extru([rrect(4.10, 4.70, .06, 4, s * 2.29, 3.72), rrect(4.02, 4.62, .05, 4, s * 2.29, 3.72)], .012, 'acero', .004, (0, 0, .150), bt=.004)
        for e in (-1, 1):
            cx, cy = s * 4.55, 3.72 + e * 2.56
            p.extru([(cx, cy), (cx - s * .62, cy), (cx, cy - e * .62)], .205, 'acero', .02, (0, 0, .143))
            tornillos(p, [(cx - s * .13, cy - e * .13, .346), (cx - s * .36, cy - e * .09, .346), (cx - s * .09, cy - e * .36, .346)], .022)
    # lomo metálico con nervios y cabezadas
    p.torno([(.62, 1.18), (.66, 1.22), (.66, 6.30), (.62, 6.34), (0, 6.34)], 'acero', 40, (0, 0, .10), umbral=40)
    for y in (1.62, 2.72, 3.82, 4.92, 5.92):
        p.torno([(.655, y - .11), (.715, y - .075), (.735, y), (.715, y + .075), (.655, y + .11)], 'grafito', 40, (0, 0, .10), umbral=70)
        for k in range(9):
            a = math.radians(100 + 160 * k / 8)
            p.esfera((.735 * math.sin(a), y, .10 + .735 * math.cos(a)), .022, 'acero', 6, 4)
    for y in (1.33, 5.86):
        for k in range(9):
            p.caja((-.18 + .045 * k, y, .98), (.04, .09, .12), 'azul' if k % 2 else 'blanco', .012)

    def liston(u, v):                # separador esmeralda: baja por el medianil y cae sobre la marquesina
        corte = .10 * (1 - abs(2 * u - 1)) if v > .97 else 0
        return (.03 * math.sin(4.5 * v) + .115 * (2 * u - 1), 6.42 - 5.02 * v + corte,
                .62 + 1.02 * min(1, v * 9) ** .6 + .05 * math.sin(6 * v) + .30 * max(0, v - .82) / .18)
    p.lamina(lambda u, v: liston(1 - u, v), 4, 34, 'esmeralda', .018)
    # cuerpo posterior: nave de lectura con dos niveles de ventanas y azotea
    p.caja((0, 1.2, -1.12), (6.6, 3.5, 2.30), 'porcelana', .04, 2, base=True)
    p.caja((0, 4.66, -1.15), (6.84, .12, 2.46), 'blanco', .03, base=True)
    p.caja((0, .24, -1.12), (6.8, 1.0, 2.44), 'grafitoMedio', .03, base=True)
    with p.en((0, 0, -2.27), (0, 180, 0)):
        for i in range(5):
            for j in range(2):
                ventanal(p, -2.5 + 1.25 * i, 1.65 + j * 1.5, .92, 1.12, 0, 'acero', filas=2, macizo=True)
        p.caja((0, .24, .10), (1.1, .92, .06), 'azulProfundo', .015, base=True)
    for s in (-1, 1):
        with p.en((s * 3.3, 0, -1.12), (0, s * 90, 0)):
            for j in range(2):
                ventanal(p, 0, 1.65 + j * 1.5, 1.3, 1.12, 0, 'acero', cols=3, macizo=True)
        bajante(p, s * 3.36, -2.05, .24, 4.6, 'acero', .045)
        arbolito(p, (s * 2.4, 4.78, -1.3), .62, .26, 90, s + 2)
        p.extru(circ(.24, 6, s * 2.4, -1.3), .16, 'grafitoMedio', .02, (0, 4.77, 0), 'xz')
    rejilla(p, (.6, 4.80, -1.2), .9, .7, 8, r=(-90, 0, 0))
    # pluma fuente monumental, a espaldas del libro
    with p.en((4.15, .24, -2.0)):
        p.cil((0, 0, 0), .46, .20, 'grafito', 28, .04)
        p.torno([(.30, .20), (.36, .24), (.36, .50), (.27, .60), (.20, .62)], 'vidrioAzul', 28, umbral=45)
        p.torno([(.10, .34), (.165, .60), (.19, 1.2), (.205, 3.6), (.205, 3.62)], 'azulProfundo', 28, umbral=45)
        for y in (.98, 3.62, 3.80):
            p.torno([(.19, y), (.222, y + .02), (.222, y + .07), (.19, y + .09)], 'cromo', 28, umbral=45)
        p.torno([(.205, 3.88), (.205, 4.3), (.17, 5.2), (.125, 5.75), (.105, 5.80)], 'azul', 28, umbral=45)
        p.torno([(.105, 5.80), (.125, 5.86), (.095, 5.95), (.075, 6.02)], 'cromo', 28, umbral=45)
        p.lamina(lambda u, v: (.115 * (2 * v - 1) * (1 - .97 * u ** 1.6) * (1 + .55 * math.sin(math.pi * min(1, u * 1.6))), 5.98 + .74 * u, -.05 - .075 * (1 - u * .8) * (1 - (2 * v - 1) ** 2)), 10, 6, 'acero', .02)
        p.lamina(lambda u, v: (.115 * (2 * v - 1) * (1 - .97 * u ** 1.6) * (1 + .55 * math.sin(math.pi * min(1, u * 1.6))), 5.98 + .74 * u, .05 + .075 * (1 - u * .8) * (1 - (2 * v - 1) ** 2)), 10, 6, 'acero', .02)
        p.esfera((0, 6.28, .120), (.024, .024, .010), 'goma', 10, 5)
        p.caja((0, 6.46, .085), (.008, .34, .02), 'goma', 0)
    for i, x in enumerate((-3.9, -3.1, 3.1, 3.9)):
        maceta(p, (x, .24, 2.45), .17, .26, 'grafitoMedio', 'acero', 'agave' if i in (0, 3) else 'sansevieria', i + 1)
    for s in (-1, 1):
        maceta(p, (s * 1.35, .24, 2.5), .20, .30, 'azul', 'blanco', 'blanco', s + 4)
