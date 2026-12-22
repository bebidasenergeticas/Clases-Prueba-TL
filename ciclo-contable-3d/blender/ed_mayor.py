"""Estación 4: libro mayor. Archivo de cajoneras en planta baja y losas apiladas que giran, una por cuenta."""
import math

from detalles import arbolito, az, basamento, hoja_curva, losetas, rejilla, ventanal
from utilidades import Pieza, rrect


def cajon(p, w, h, z=0, abierto=0.0, mat='porcelana', sem=1):
    """Frente de cajón de archivo: tablero, jaladera de concha y tarjetero; si está abierto muestra sus carpetas."""
    with p.en((0, 0, z + abierto)):
        p.extru(rrect(w, h, .03, 2), .05, mat, .014, bt=0)
        p.extru([rrect(w - .12, h - .12, .02, 1), rrect(w - .15, h - .15, .02, 1)], .006, 'acero', 0, (0, 0, .048), fondo=False)
        p.extru([rrect(.36, .15, .012, 1, 0, h * .17), rrect(.31, .10, .006, 1, 0, h * .17)], .016, 'acero', .004, (0, 0, .05), fondo=False, bt=0)
        p.placa((0, h * .17, .054), .31, .10, 'papel')
        p.placa((-.03, h * .17, .055), .18, .018, ('azul', 'esmeralda')[int(az(sem) * 2)])
        p.lamina(lambda u, v: (.13 * math.cos(math.pi * (1 - u)) * (1 - .15 * v), -h * .11 - .075 * math.sin(math.pi * u) * (1 - v), .05 + .055 * math.sin(math.pi * v / 2) * math.sin(math.pi * u) ** .5), 6, 2, 'acero', .010)
        if abierto:
            for s in (-1, 1):
                p.caja((s * (w / 2 - .05), -.02, -abierto / 2), (.025, h * .72, abierto + .1), 'acero', .004)
            p.caja((0, -h * .36, -abierto / 2), (w - .1, .02, abierto + .1), 'acero', 0)
            for i in range(int(abierto / .055)):
                m = ('carton', 'papel', 'azulClaro', 'carton', 'papel', 'esmeraldaClara')[i % 6]
                y = h * .36 + .03 * az(i, sem)
                p.caja((0, y / 2 - h * .17, -.05 - i * .055), (w - .18, y + h * .30, .014), m, 0, r=(-7, 0, 0))
                p.caja((-w * .28 + w * .14 * (i % 5), y + .01, -.075 - i * .055), (.13, .07, .012), m, 0, r=(-7, 0, 0))


def mayor():
    p = Pieza('mayor')
    basamento(p, 9.6, 5.9)
    W, D, H = 8.5, 5.0, 2.36
    p.caja((0, .24, -.05), (W + .16, .16, D + .16), 'grafito', .02, base=True)
    p.caja((0, .40, -.05), (W, H - .16, D), 'grafitoMedio', .03, base=True)
    zf = -.05 + D / 2
    # muros de cajones: frente (tres abiertos) y costados
    for i in range(6):
        for j in range(3):
            ab = {(1, 1): .50, (4, 2): .34, (4, 0): .16}.get((i, j), 0)
            m = 'azul' if (i, j) == (1, 1) else 'esmeralda' if (i, j) == (4, 2) else 'porcelana'
            with p.en((-3.35 + i * 1.34, .80 + j * .70, zf)):
                cajon(p, 1.29, .66, .005, ab, m, i * 7 + j)
    for s in (-1, 1):
        with p.en((s * W / 2, 0, -.05), (0, s * 90, 0)):
            for i in range(3):
                for j in range(3):
                    with p.en((-1.6 + i * 1.6, .80 + j * .70, .005)):
                        cajon(p, 1.54, .66, 0, .22 if (i, j, s) == (1, 1, 1) else 0, 'porcelana', i * 5 + j + 40)
    with p.en((0, 0, -.05 - D / 2), (0, 180, 0)):
        for i in range(6):
            ventanal(p, -3.35 + i * 1.34, .72, 1.05, 1.55, 0, 'acero', filas=3, repisa=None, macizo=True)
    p.caja((0, .24 + H, -.05), (W + .30, .10, D + .30), 'acero', .025, base=True)
    p.caja((0, .34 + H, -.05), (W + .44, .12, D + .40), 'porcelana', .035, 2, base=True)
    # escalera de archivo sobre riel
    p.tubo([(-4.2, 2.42, zf + .16), (4.2, 2.42, zf + .16)], .022, 'cromo', 8)
    for x in (-4.1, -1.4, 1.4, 4.1):
        p.tubo([(x, 2.42, zf), (x, 2.42, zf + .16)], .014, 'cromo', 6)
    with p.en((2.68, .25, zf + .50), (-8.5, 0, 0)):
        for s in (-1, 1):
            p.caja((s * .24, 0, 0), (.045, 2.30, .06), 'madera', .010, base=True)
            p.cil((s * .24 - .015, .03, 0), .045, .03, 'goma', 12, .005, 'x')
        for k in range(7):
            p.caja((0, .28 + k * .30, 0), (.46, .035, .09), 'madera', .008)
    # terraza del primer nivel
    y0 = .46 + H
    losetas(p, -W / 2 + .05, W / 2 - .05, -.05 - D / 2 + .05, -.05 + D / 2 - .05, y0 - .004, 12, 7, 'blanco', .012, .02, .005, alterna='porcelana')
    for s in (-1, 1):
        for zz in (-1.7, 1.55):
            p.extru(rrect(.62, .62, .06, 3, s * 3.55, zz), .26, 'grafitoMedio', .02, (0, y0, 0), 'xz')
            p.placa((s * 3.55, y0 + .263, zz), .54, .54, 'goma', (-90, 0, 0))
            arbolito(p, (s * 3.55, y0 + .24, zz), .78, .32, 110, s * 3 + zz)
    # losas giradas: cada nivel, una cuenta
    L, N, paso = 4.30, 5, .99
    col = ('azul', 'porcelana', 'esmeralda', 'porcelana', 'azul')
    for k in range(N):
        with p.en((0, y0 + k * paso, -.05), (0, 12 + k * 15, 0)):
            q = L - .06 * k
            p.extru(rrect(q, q, .34, 6), .26, col[k], .05, (0, .02, 0), 'xz', seg=2)
            p.extru(rrect(q - .30, q - .30, .24, 5), .03, 'grafito', 0, (0, -.008, 0), 'xz')
            g = q - .86
            p.extru(rrect(g, g, .16, 4), paso - .28, 'ventana', 0, (0, .275, 0), 'xz')
            for e in range(4):
                with p.en((0, .28, 0), (0, 90 * e, 0)):
                    for i in range(8):
                        p.caja((-g / 2 + .12 + (g - .24) * i / 7, 0, g / 2 + .015), (.035, paso - .29, .07), 'acero', 0, base=True)
                    p.caja((0, (paso - .29) * .62, g / 2 + .012), (g - .2, .03, .05), 'acero', .006)
                    p.caja((0, .11, q / 2 - .10), (q - .86, .22, .012), 'vidrio', 0)       # barandal de vidrio con pasamanos
                    p.caja((0, .23, q / 2 - .10), (q - .84, .022, .036), 'cromo', .006)
                    for i in range(4):
                        p.caja((-(q - .9) / 2 + (q - .9) * i / 3, .115, q / 2 - .10), (.022, .23, .026), 'cromo', 0)
                with p.en((0, .275, 0), (0, 90 * e + 45, 0)):                               # jardinera en la esquina
                    zz = q * .5 * 1.414 - .56
                    p.cil((0, 0, zz), .13, .13, 'blanco' if col[k] != 'porcelana' else 'grafitoMedio', 12, .015, r2=.15)
                    for i in range(9):
                        hoja_curva(p, (0, .12, zz), i * 2.4 + k, .22 + .06 * az(i, k), .085, 'hoja' if i % 3 else 'esmeralda', .6, .95, 3, .006)
    # remate: losa con lucernario
    with p.en((0, y0 + N * paso, -.05), (0, 12 + N * 15, 0)):
        q = L - .06 * N
        p.extru(rrect(q, q, .34, 6), .20, 'porcelana', .05, (0, .02, 0), 'xz', seg=2)
        p.extru(rrect(q - .3, q - .3, .24, 5), .03, 'grafito', 0, (0, -.008, 0), 'xz')
        p.extru([rrect(1.9, 1.9, .12, 3), rrect(1.7, 1.7, .1, 3)], .14, 'acero', .015, (0, .21, 0), 'xz')
        p.lamina(lambda u, v: ((u - .5) * 1.72, .33 + .16 * min(1, 2.2 * min(u, 1 - u)) * min(1, 2.2 * min(v, 1 - v)), (.5 - v) * 1.72), 10, 10, 'vidrioAzul', .014)
        for i in range(3):
            p.caja((-1.45, .21, -.7 + .7 * i), (.42, .20, .46), 'acero', .03, base=True)
            rejilla(p, (-1.45, .415, -.7 + .7 * i), .34, .38, 5, r=(-90, 0, 0))
