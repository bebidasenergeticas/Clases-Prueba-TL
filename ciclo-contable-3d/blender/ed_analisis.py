"""Estación 2: análisis. Laboratorio de documentos: un escáner-edificio con un objetivo monumental y dos alas de vidrio."""
import math

import numpy as np

from detalles import arbolito, az, basamento, maceta, rejilla, tornillos
from utilidades import Pieza, circ, rrect


def ala(p, s):
    """Ala de laboratorio: tres niveles de losa delgada, muro cortina transparente y mesas con papeles."""
    x0, x1, z0, z1 = 3.02, 4.62, -2.35, 1.35
    cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    n, h = 3, 1.46
    with p.en(esc=(s, 1, 1)):
        for k in range(n + 1):
            y = .24 + k * h
            p.extru(rrect(w + (.14 if k in (0, n) else .04), d + (.14 if k in (0, n) else .04), .10, 3, cx, cz), .11, 'porcelana' if k else 'grafito', .022, (0, y, 0), 'xz')
        p.caja((x0 + .06, .30, cz), (.10, n * h, d - .1), 'blanco', 0, base=True)
        for k in range(n):
            y = .35 + k * h
            al = h - .11
            p.placa((cx, y + al / 2, z1 - .05), w - .06, al, 'vidrio')
            p.placa((x1 - .05, y + al / 2, cz), d - .10, al, 'vidrio', (0, 90, 0))
            for i in range(4):
                p.caja((x0 + .10 + (w - .15) * i / 3, y, z1 - .03), (.030, al, .055), 'acero', 0, base=True)
            for i in range(8):
                p.caja((x1 - .03, y, z0 + .05 + (d - .1) * i / 7), (.055, al, .030), 'acero', 0, base=True)
            p.caja((cx, y + .30, z1 - .032), (w - .06, .022, .045), 'acero', 0)
            p.caja((x1 - .032, y + .30, cz), (.045, .022, d - .08), 'acero', 0)
            # interior: plafón luminoso, mesa, archivos y hojas en revisión
            for i in range(3):
                p.caja((cx, y + al - .03, z0 + .7 + i * 1.15), (w * .62, .022, .16), 'luzBlanca', .004)
            for q, z in enumerate((.72, -.55, -1.75)):
                if k == 1 and q == 0:
                    for b in range(3):      # estante de carpetas
                        p.caja((cx, y + .06 + b * .34, z), (1.1, .025, .30), 'acero', 0, base=True)
                        for i in range(11):
                            hh = .20 + .07 * az(i, b + q)
                            p.caja((cx - .5 + i * .098, y + .085 + b * .34, z), (.06, hh, .22), ('azul', 'blanco', 'esmeralda', 'azulClaro', 'papel')[int(az(i, b * 3 + 1) * 5)], 0, base=True)
                    continue
                p.caja((cx, y + .50, z), (1.05, .035, .46), 'blanco', .008)
                for e in (-1, 1):
                    p.caja((cx + e * .46, y, z), (.03, .50, .40), 'acero', 0, base=True)
                for i in range(3):
                    p.caja((cx - .34 + i * .30, y + .522 + .004 * i, z + .04), (.20, .006, .28), 'papel', 0, r=(0, 14 * (az(i, q + k) - .5), 0))
                p.caja((cx + .34, y + .62, z - .08), (.26, .18, .02), 'grafito', .006, r=(-10, -20, 0))
                p.placa((cx + .335, y + .62, z - .067), .22, .14, 'luzAzul' if (q + k) % 2 else 'luzVerde', (-10, -20, 0))
        # azotea: barandilla, equipos y celdas solares
        y = .35 + n * h
        for i in range(3):
            with p.en((cx - .02, y + .20, -1.75 + i * .72), (-24, 0, 0)):
                p.caja((0, 0, 0), (1.15, .035, .56), 'azulProfundo', .008)
                for a in range(1, 4):
                    p.caja((-.575 + 1.15 * a / 4, .019, 0), (.012, .006, .54), 'acero', 0)
                p.caja((0, .019, 0), (1.12, .006, .012), 'acero', 0)
        p.caja((cx, y, .72), (.90, .34, .66), 'acero', .035, base=True)
        rejilla(p, (cx, y + .345, .72), .74, .52, 7, r=(-90, 0, 0))
        rejilla(p, (cx, y + .17, 1.052), .66, .22, 4)


def analisis():
    p = Pieza('analisis')
    basamento(p, 9.6, 5.9)
    R, CY = 2.02, 3.42
    ala(p, 1)
    ala(p, -1)
    # cuerpo de porcelana con vano circular, junta perimetral y tapa posterior
    p.extru([rrect(6.04, 6.10, 1.15, 10, 0, 3.27), circ(R + .28, 64, 0, CY)], 1.05, 'porcelana', .10, (0, 0, .62), umbral=32, seg=3)
    p.extru(rrect(5.90, 5.96, 1.10, 10, 0, 3.27), .07, 'grafito', 0, (0, 0, .56), umbral=32)
    p.extru(rrect(6.04, 6.10, 1.15, 10, 0, 3.27), 1.35, 'porcelana', .05, (0, 0, -.78), umbral=32)
    p.extru(rrect(5.90, 5.96, 1.10, 10, 0, 3.27), .07, 'grafito', 0, (0, 0, -.845), umbral=32)
    p.extru(rrect(6.04, 6.10, 1.15, 10, 0, 3.27), 1.50, 'porcelana', .10, (0, 0, -2.34), umbral=32, seg=3)
    # --- objetivo: barril escalonado, bisel azul, anillo de luz, estrías de enfoque
    zf = 1.67
    p.torno([(R + .30, -.08), (R + .30, .10), (R + .24, .17), (R + .13, .17), (R + .11, .13), (R + .04, .13), (R + .02, .17), (R + .02, .60), (R - .02, .66), (R - .14, .68), (R - .20, .62), (R - .20, .40), (R - .26, .36), (R - .30, .10), (R - .36, .06), (R - .40, -.55)], 'cromo', 72, (0, CY, zf), 'z', umbral=32)
    p.torno([(R + .025, .26), (R + .055, .28), (R + .055, .44), (R + .025, .46)], 'azul', 72, (0, CY, zf), 'z', umbral=50)
    for i in range(72):                                    # estrías del aro de enfoque
        a = 360 * i / 72
        if i % 6:
            with p.en((0, CY, zf), (0, 0, a)):
                p.caja((R + .055, 0, .36), (.035, .07, .13), 'grafito', 0)
    p.torno([(R - .205, .52), (R - .23, .50), (R - .23, .44), (R - .205, .42)], 'luzAzul', 72, (0, CY, zf), 'z', umbral=60)
    for i in range(48):                                    # graduación
        a = 2 * math.pi * i / 48
        g = i % 4 == 0
        p.caja((math.sin(a) * (R + .185), CY + math.cos(a) * (R + .185), zf + .172), (.016 if g else .009, .085 if g else .05, .006), 'azulProfundo' if g else 'grafito', 0, r=(0, 0, -math.degrees(a)))
    for i in range(8):
        a = math.radians(22.5 + 45 * i)
        p.cil((math.sin(a) * (R + .275), CY + math.cos(a) * (R + .275), zf + .09), .030, .03, 'cromo', 10, .007, 'z')
    # interior: anillos de lente, diafragma de nueve hojas y pupila
    p.torno([(R - .40, .02), (R - .50, .0), (R - .52, -.10), (R - .64, -.12), (R - .66, -.22), (R - .80, -.24), (R - .82, -.34)], 'grafito', 64, (0, CY, zf), 'z', umbral=32)
    p.torno([(R - .505, -.02), (R - .515, -.06)], 'luzAzul', 64, (0, CY, zf), 'z')
    for i in range(9):
        with p.en((0, CY, zf - .33 - .004 * i), (0, 0, 40 * i)):
            p.extru([(.34, -.30), (1.02, -.72), (1.24, -.22), (1.18, .34), (.52, .26)], .012, 'acero', .004, (0, 0, 0), bt=0)
    p.cil((0, CY, zf - .52), 1.24, .10, 'goma', 40, 0, 'z')
    p.torno([(.40, 0), (.34, .05), (.20, .09), (0, .11)], 'luzAzul', 32, (0, CY, zf - .43), 'z', umbral=60)
    T = np.linspace(0, 1, 9)                               # menisco de cristal
    p.torno([((R - .20) * math.cos(t * math.pi / 2) if t < 1 else 0, .44 + .40 * math.sin(t * math.pi / 2)) for t in T], 'vidrioAzul', 56, (0, CY, zf), 'z', umbral=60)
    # barra de exploración que cruza el objetivo
    p.caja((0, CY, zf + .92), (2 * R + .28, .07, .09), 'acero', .02)
    p.caja((0, CY - .037, zf + .92), (2 * R - .2, .012, .05), 'luzVerde', .003)
    for s in (-1, 1):
        p.extru(rrect(.26, .52, .08, 4), .50, 'azulProfundo', .03, (s * (R + .16), CY, zf + .47))
        tornillos(p, [(s * (R + .16), CY + e * .17, zf + .965) for e in (-1, 1)], .032, 'cromo')
        # carriles de la barra
        p.caja((s * (R + .16), CY, zf + .44), (.10, 1.7, .08), 'cromo', .015)
    # tablero de estado, tornillería y juntas de panel
    for i, m in enumerate(('luzVerde', 'luzVerde', 'luzAzul')):
        p.cil((-2.36 + i * .20, 5.82, 1.665), .062, .03, 'acero', 16, .006, 'z')
        p.cil((-2.36 + i * .20, 5.82, 1.69), .042, .018, m, 14, .005, 'z')
    rejilla(p, (2.18, 5.80, 1.665), .72, .30, 5)
    for x, y in ((-2.60, .88), (2.60, .88), (-2.72, 5.35), (2.72, 5.35)):
        p.cil((x, y, 1.665), .045, .018, 'acero', 12, .006, 'z')
        p.caja((x, y, 1.685), (.06, .012, .004), 'grafito', 0, r=(0, 0, 35))
    # --- boca de entrada y banda transportadora con documentos
    p.extru([rrect(2.30, .92, .12, 4, 0, .80), rrect(1.96, .60, .06, 3, 0, .80)], .22, 'azulProfundo', .025, (0, 0, 1.58))
    p.placa((0, .80, 1.69), 1.98, .62, 'goma')
    for i in range(12):
        p.caja((-.90 + 1.80 * i / 11, .86, 1.72), (.135, .46, .012), 'vidrioAzul', 0, r=(5 * math.sin(i), 0, 0))
    p.caja((0, .53, 2.24), (1.90, .09, 1.18), 'grafito', .03)
    p.caja((0, .578, 2.24), (1.70, .022, 1.16), 'goma', .006)
    for i in range(9):
        p.tubo([(-.94, .532, 1.72 + i * .13), (.94, .532, 1.72 + i * .13)], .036, 'cromo', 8)
    for s in (-1, 1):
        p.caja((s * .97, .60, 2.24), (.07, .15, 1.22), 'acero', .015)
        for z in (1.90, 2.66):
            p.caja((s * .84, .24, z), (.07, .26, .07), 'acero', .012, base=True)
            p.cil((s * .84, .235, z), .07, .025, 'goma', 12, .005)
        p.cil((s * .99, .70, 2.70), .035, .03, 'luzVerde', 12, .006)
    for i, (x, z, g) in enumerate(((-.38, 2.46, -4), (.34, 2.20, 6))):
        with p.en((x, .592 + .003 * i, z), (0, g, 0)):
            p.lamina(lambda u, v: ((u - .5) * .52, .006 + .012 * math.sin(math.pi * u), (.5 - v) * .70), 6, 1, 'papel', .006)
            for k in range(4):
                p.caja((-.05 if k else -.12, .022, -.24 + k * .11), (.30 if k else .18, .003, .028), ('azul', 'grafitoMedio', 'grafitoMedio', 'esmeralda')[k], 0)
    # --- azotea: faldón técnico, mástil con sensores y antena parabólica
    p.extru(rrect(3.2, 2.2, .3, 6, 0, -.8), .16, 'grafitoMedio', .03, (0, 6.28, 0), 'xz')
    p.extru(rrect(2.9, 1.9, .24, 6, 0, -.8), .20, 'acero', .03, (0, 6.42, 0), 'xz')
    for s in (-1, 1):
        rejilla(p, (s * .9, 6.64, -.8), .8, 1.3, 9, r=(-90, 0, 0))
    p.cil((0, 6.60, -.8), .15, .12, 'grafito', 20, .02)
    p.cil((0, 6.70, -.8), .050, .74, 'cromo', 14, .01)
    for y in (6.98, 7.20):
        p.torno([(.05, 0), (.16, .02), (.16, .06), (.05, .08)], 'azul', 24, (0, y, -.8), umbral=50)
    p.esfera((0, 7.50, -.8), .085, 'luzAzul', 16, 10)
    with p.en((1.05, 6.62, .02), (0, 28, 0)):
        p.cil((0, 0, 0), .10, .22, 'acero', 16, .015)
        with p.en((0, .42, .04), (52, 0, 0)):
            p.torno([(0, -.06), (.12, -.05), (.30, .02), (.40, .12), (.40, .135), (.30, .045), (.12, -.02), (0, -.03)], 'blanco', 32, umbral=60)
            for i in range(3):
                a = 2 * math.pi * i / 3
                p.tubo([(.36 * math.cos(a), .11, .36 * math.sin(a)), (0, .36, 0)], .009, 'acero', 5)
            p.cil((0, .33, 0), .035, .08, 'azul', 12, .008)
    # fachada posterior
    with p.en((0, 0, -2.34), (0, 180, 0)):
        p.extru([rrect(1.5, 2.2, .12, 4, 0, 1.36), rrect(1.32, 2.04, .06, 3, 0, 1.32)], .08, 'acero', .015, (0, 0, -.01))
        p.placa((0, 1.32, .02), 1.34, 2.06, 'ventana')
        p.caja((0, 1.32, .03), (.04, 2.04, .04), 'acero', .008)
        for i in range(3):
            rejilla(p, (-1.5 + 1.5 * i, 4.6, .01), 1.1, .7, 9)
    for s in (-1, 1):
        maceta(p, (s * 1.62, .24, 2.42), .22, .32, 'azul', 'blanco', 'agave' if s > 0 else 'blanco', s + 3)
        p.extru(rrect(1.3, .62, .08, 3, s * 3.72, 2.12), .22, 'grafitoMedio', .02, (0, .235, 0), 'xz')
        p.placa((s * 3.72, .458, 2.12), 1.2, .52, 'goma', (-90, 0, 0))
        for i in range(3):
            arbolito(p, (s * (3.28 + .44 * i), .44, 2.12), .72, .24, 80, s * 4 + i)
