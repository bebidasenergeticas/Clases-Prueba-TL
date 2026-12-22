"""Estación 1: tienda «Comercial Don Beto». Ejes de three: x derecha, y arriba, +z al frente. Origen en el centro de la base."""
import math

import numpy as np

from detalles import (articulo, az, bajante, barandal, costal, estante, guacal, guirnalda, hoja_curva, losetas, luminaria,
                      maceta, rejilla, tornillos, ventanal)
from utilidades import Pieza, circ, rrect

A = np.array


def tienda():
    p = Pieza('tienda')
    ZF = 1.7                      # cara exterior de la fachada
    # --- banqueta: guarnición, losetas con junta
    p.extru(rrect(9.9, 5.9, .18, 4), .12, 'grafitoMedio', .02, (0, 0, .02), 'xz')
    p.extru(rrect(9.74, 5.74, .14, 4), .09, 'porcelana', .02, (0, .10, .02), 'xz')
    losetas(p, -4.8, 4.8, 1.82, 2.84, .178, 12, 2, 'blanco', .022, .02, alterna='porcelana')
    rejilla(p, (-4.2, .205, 2.33), .5, .26, 6, 'grafito', 'acero', (-90, 0, 0))
    # --- cascarón: fachada con vanos, costados, fondo, entrepiso
    HV, HP = (-1.42, .92, 4.36, 2.42), (2.62, .20, 1.86, 3.14)      # vitrina y puerta (cx, y0, w, h)
    V2 = [(-3.42, 4.72, .92, 1.02), (3.42, 4.72, .92, 1.02)]
    caja = lambda q: rrect(q[2], q[3], 0, 1, q[0], q[1] + q[3] / 2)
    fach = [rrect(8.4, 5.72, 0, 1, 0, .2 + 2.86), caja(HV), [(HP[0] - .93, .2005), (HP[0] + .93, .2005), (HP[0] + .93, 3.34), (HP[0] - .93, 3.34)]] + [caja(q) for q in V2]
    p.extru(fach, .24, 'porcelana', .02, (0, 0, ZF - .24), umbral=30)
    for s in (-1, 1):
        lat = [rrect(4.2, 5.72, 0, 1, -.62, .2 + 2.86), rrect(.95, 1.15, 0, 1, -1.5, 2.2), rrect(.95, 1.15, 0, 1, -1.5, 5.0)]
        p.extru(lat, .22, 'porcelana', .02, (4.2 - .22 if s > 0 else -4.2, 0, 0), 'zy', umbral=30)
        with p.en((s * 4.2, 0, -1.5), (0, s * 90, 0)):
            ventanal(p, 0, 1.63, .95, 1.15, 0, filas=3)
            ventanal(p, 0, 4.43, .95, 1.15, 0, filas=3)
            with p.en((0, 1.66, .06)):
                barandal(p, .98, 1.1, paso=.12, rizo=False)
    p.caja((0, .2, -2.6), (8.4, 5.72, .22), 'porcelana', .02, base=True)
    p.caja((0, 3.94, -.5), (8.0, .16, 4.1), 'porcelana', .02, base=True)
    p.caja((0, 4.30, ZF + .02), (8.52, .10, .14), 'blanco', .025)
    # --- zócalo de azulejo
    for i in range(38):
        x = -4.2 + 8.4 * (i + .5) / 38
        if abs(x - HP[0]) < 1.05:
            continue
        for j in range(3):
            m = 'azul' if (i + j) % 2 else 'blanco'
            p.loseta((x, .20 + .212 * (j + .5), ZF), .210, .204, m, .028, .008)
            p.loseta((x, .20 + .212 * (j + .5), ZF + .028), .076, .076, 'blanco' if m == 'azul' else 'azulProfundo', .006, .004, (0, 0, 45))
            for sx in (-1, 1):
                for sy in (-1, 1):
                    p.placa((x + sx * .078, .20 + .212 * (j + .5) + sy * .076, ZF + .0285), .028, .028, 'blanco' if m == 'azul' else 'azulProfundo', (0, 0, 45))
    for x0, x1 in ((-4.2, HP[0] - 1.05), (HP[0] + 1.05, 4.2)):
        p.caja(((x0 + x1) / 2, .862, ZF + .03), (x1 - x0, .055, .10), 'azulProfundo', .018)
    for s in (-1, 1):             # pilastras de esquina
        p.caja((s * 4.06, .84, ZF + .03), (.34, 4.95, .10), 'blanco', .02, base=True)
        for y in (1.0, 5.62):
            p.caja((s * 4.06, y, ZF + .045), (.42, .12, .15), 'blanco', .025)
    # --- vitrina
    cx, y0, w, h = HV
    p.extru([caja((cx, y0, w, h)), caja((cx, y0 + .085, w - .17, h - .17))], .22, 'azulProfundo', .014, (0, 0, ZF - .17))
    for i in (1, 2):
        p.caja((cx - w / 2 + w * i / 3, y0 + h / 2, ZF - .06), (.06, h - .16, .10), 'azulProfundo', .012)
    p.caja((cx, y0 + h * .77, ZF - .06), (w - .16, .055, .09), 'azulProfundo', .012)
    p.caja((cx, y0 + h / 2, ZF - .07), (w - .15, h - .15, .02), 'vidrio', 0)
    p.caja((cx, y0 - .03, ZF + .06), (w + .22, .07, .24), 'blanco', .02)
    for a, b, y in ((cx, w, y0 + h), (HP[0], HP[2], 3.34)):       # cortina metálica enrollada
        p.caja((a, y + .13, ZF + .07), (b + .20, .30, .20), 'acero', .03)
        for k in range(4):
            p.caja((a, y - .045 - k * .062, ZF - .005), (b - .06, .056, .030), 'acero', .012)
        p.caja((a, y - .045 - 4 * .062 + .01, ZF - .005), (b - .06, .05, .05), 'grafito', .01)
        tornillos(p, [(a + s * (b / 2 + .06), y + .13 + e * .09, ZF + .17) for s in (-1, 1) for e in (-1, 1)], .018)
        for s in (-1, 1):
            p.caja((a + s * (b / 2 - .015), (y + .3) / 2 + .1, ZF - .01), (.045, y - .35, .06), 'grafitoMedio', .008)
    # --- puerta de madera y vidrio, dos hojas con antepecho
    for s in (-1, 1):
        a = HP[0] + s * .435
        p.extru([rrect(.80, 2.52, 0, 1, a, 1.50), rrect(.56, 1.42, .03, 2, a, 1.90)], .075, 'madera', .014, (0, 0, ZF - .16))
        p.caja((a, 1.90, ZF - .12), (.58, 1.44, .016), 'vidrio', 0)
        p.caja((a, 1.90, ZF - .115), (.030, 1.42, .05), 'madera', .006)
        p.caja((a, 1.90, ZF - .115), (.56, .030, .05), 'madera', .006)
        for y in (.52, .88):
            p.caja((a, y, ZF - .085), (.54, .26, .024), 'madera', .012)
        p.tubo([(a - s * .33, 1.50, ZF - .08), (a - s * .33, 1.52, ZF - .02), (a - s * .33, 1.80, ZF - .02), (a - s * .33, 1.82, ZF - .08)], .014, 'acero', 7, 3)
        p.caja((a - s * .33, 1.38, ZF - .08), (.05, .10, .012), 'acero', .004)
        for y in (.55, 1.5, 2.5):
            p.cil((a + s * .405, y, ZF - .075), .016, .10, 'acero', 7, .003)
    p.extru([rrect(HP[2], 3.14, 0, 1, HP[0], 1.775), rrect(HP[2] - .13, 3.02, 0, 1, HP[0], 1.71)], .20, 'azulProfundo', .012, (0, 0, ZF - .19))
    p.caja((HP[0], 2.80, ZF - .10), (HP[2] - .12, .06, .10), 'azulProfundo', .01)
    p.caja((HP[0], 3.03, ZF - .12), (HP[2] - .14, .42, .016), 'vidrio', 0)
    with p.en((HP[0] - .435, 2.12, ZF - .085)):             # letrero colgado con cordón
        p.extru(rrect(.36, .18, .03, 3), .02, 'esmeralda', .006)
        p.extru(rrect(.31, .13, .02, 2), .004, 'blanco', .001, (0, 0, .019), bt=0)
        p.caja((0, .022, .024), (.20, .022, .004), 'esmeraldaProfunda', 0)
        p.caja((0, -.023, .024), (.12, .022, .004), 'azul', 0)
        p.tubo([(-.13, .09, .01), (0, .20, .004), (.13, .09, .01)], .005, 'blanco', 4)
    p.caja((HP[0], .19, ZF + .10), (2.05, .10, .42), 'grafitoMedio', .03, base=True)
    p.caja((HP[0], .285, ZF + .10), (1.2, .018, .30), 'goma', .006, base=True)
    # --- interior
    p.caja((0, .19, .1), (7.9, .05, 2.8), 'madera', 0, base=True)
    losetas(p, -3.9, 3.9, -1.0, 1.4, .235, 12, 4, 'blanco', .014, .012, .004, alterna='azulClaro')
    p.caja((0, .2, -1.05), (7.95, 3.75, .06), 'blanco', 0, base=True)
    p.caja((0, 3.90, .25), (7.95, .03, 2.5), 'blanco', 0)
    for x0, x1, zz in ((-3.85, -1.35, -.80), (-1.25, .95, -.80)):    # anaqueles
        for x in (x0, x1):
            p.caja((x, .24, zz), (.05, 3.25, .40), 'madera', .008, base=True)
        for j in range(6):
            y = .34 + j * .56
            p.caja(((x0 + x1) / 2, y, zz), (x1 - x0, .035, .40), 'madera', .008)
            p.caja(((x0 + x1) / 2, y + .005, zz + .205), (x1 - x0, .05, .012), 'azul' if j % 2 else 'esmeralda', .003)
            if j < 5:         # el último nivel queda tras el toldo
                estante(p, x0 + .05, x1 - .05, y + .018, zz + .08, 11 * j + int(x0 * 7) + 50)
    with p.en((2.05, .235, -.66)):                                    # refrigerador
        p.caja((0, 0, 0), (1.05, 2.45, .72), 'azulProfundo', .05, 2, base=True)
        p.caja((0, 1.18, .355), (.90, 1.86, .03), 'blanco', .01)
        p.caja((0, 1.18, .378), (.78, 1.72, .012), 'luzBlanca', 0)
        for j in range(4):
            p.caja((0, .38 + j * .43, .42), (.80, .016, .12), 'acero', .003)
            for i in range(7):
                articulo(p, 2, -.33 + i * .11, .388 + j * .43, .42, 200 + i // 2 + j * 9)
        p.extru([rrect(.92, 1.90, .03, 2, 0, 1.18), rrect(.78, 1.74, .02, 2, 0, 1.18)], .05, 'acero', .01, (0, 0, .49))
        p.caja((0, 1.18, .51), (.80, 1.76, .010), 'vidrio', 0)
        p.tubo([(.40, .95, .54), (.40, .96, .58), (.40, 1.42, .58), (.40, 1.43, .54)], .014, 'cromo', 6, 2)
        p.caja((0, 2.28, .365), (.96, .22, .03), 'azul', .008)
        p.caja((0, 2.28, .385), (.62, .07, .008), 'blanco', .002)
    for k, (yy, zz) in enumerate(((.98, .66), (.72, 1.10))):          # exhibidor escalonado de vitrina
        p.caja((-1.42, .235, zz), (4.2, yy, .40), 'madera', .012, base=True)
        estante(p, -3.45, (.65, -.95)[k], .235 + yy, zz + .02, 300 + k * 17, tipos=(1, 3, 0, 4))
    for i, (g, m) in enumerate((('blanco', 'azul'), ('cabello', 'esmeralda'), ('madera', 'azulClaro'))):
        costal(p, (-.62 + .50 * i, .955, 1.13), .20, .34, 'carton', g, i + 3, m)
    with p.en((-2.86, 2.62, .95), (0, 20, 0)):                        # piñata de siete picos
        p.esfera((0, 0, 0), .22, 'azul', 16, 10)
        for i in range(7):
            with p.en((0, 0, 0), (0, 0, 360 * i / 7 - 73)):
                for q in range(4):
                    r0, r1 = .105 * (1 - q / 4), .105 * (1 - (q + 1) / 4)
                    p.torno([(0, .17 + q * .075), (r0 + .012, .17 + q * .075), (r1 + .004, .17 + (q + 1) * .075), (0, .17 + (q + 1) * .075)], ('blanco', 'esmeralda', 'azulClaro', 'azul')[(q + i) % 4], 10)
                for q in range(3):
                    p.tubo([(0, .46, 0), (.012 * (q - 1), .55, .012), (.026 * (q - 1), .62, 0)], .006, 'blanco', 4, 2)
        p.tubo([(0, .2, 0), (0, 1.2, 0)], .005, 'blanco', 4)
    for x in (-2.6, -.4, 2.4):                                        # lámparas colgantes
        p.tubo([(x, 3.9, .55), (x, 3.42, .55)], .010, 'grafito', 5)
        p.torno([(0, 3.38), (.05, 3.39), (.185, 3.26), (.20, 3.26), (.19, 3.28), (.06, 3.42), (.03, 3.42), (0, 3.43)], 'grafito', 18, (x, 0, .55), umbral=45)
        p.esfera((x, 3.31, .55), .075, 'luzBlanca', 12, 8)
    # --- toldo de franjas, con faldón ondulado y brazos
    n, W = 16, 8.55
    for i in range(n):
        x0 = -W / 2 + W * i / n

        def f(u, v, x0=x0):
            x = x0 + W / n * u
            if v < .72:
                t = v / .72
                return (x, 4.12 - .78 * t - .10 * math.sin(math.pi * t), ZF + .10 + 1.12 * t)
            t = (v - .72) / .28
            return (x, 3.34 - (.20 + .085 * math.sin(math.pi * u)) * t, ZF + 1.22 + .012 * math.sin(3 * t))
        p.lamina(lambda u, v, f=f: f(1 - u, v), 6, 9, 'azul' if i % 2 == 0 else 'blanco', .016)
    p.tubo([(-W / 2, 3.335, ZF + 1.20), (W / 2, 3.335, ZF + 1.20)], .022, 'acero', 8)
    p.tubo([(-W / 2, 4.12, ZF + .10), (W / 2, 4.12, ZF + .10)], .040, 'acero', 10)
    for x in (-3.9, -1.3, 1.3, 3.9):
        p.tubo([(x, 3.62, ZF + .03), (x, 3.44, ZF + .62), (x, 3.325, ZF + 1.19)], .017, 'acero', 6)
        p.esfera((x, 3.44, ZF + .62), .032, 'acero', 8, 6)
        p.caja((x, 3.62, ZF + .04), (.10, .16, .05), 'acero', .01)
    # --- marquesina del rótulo: placa plana 5 x .9 en y=5.2, z=2.6
    p.caja((0, 5.2, ZF + .42), (5.30, 1.18, .84), 'azulProfundo', .04, 2)
    p.extru([rrect(5.34, 1.22, .05, 3, 0, 5.2), rrect(5.02, .92, .02, 2, 0, 5.2)], .10, 'acero', .018, (0, 0, 2.52))
    p.caja((0, 5.2, 2.575), (5.04, .94, .05), 'azul', 0)
    tornillos(p, [(sx * 2.59, 5.2 + sy * .53, 2.615) for sx in (-1, 1) for sy in (-1, 1)] + [(0, 5.2 + sy * .535, 2.615) for sy in (-1, 1)], .022)
    for x in (-1.75, 0, 1.75):
        luminaria(p, (x, 5.79, 2.42), L=.40, esc=1.15)
    for s in (-1, 1):                                                  # ménsulas
        p.extru([(ZF, 4.60), (ZF + .75, 4.60), (ZF + .70, 4.52), (ZF + .18, 4.42), (ZF, 4.30)], .10, 'grafito', .012, (s * 2.35 - .05, 0, 0), 'zy')
    # ventanas del segundo nivel con balconcito y flores
    for q in V2:
        ventanal(p, q[0], q[1], q[2], q[3], ZF, cols=2, filas=2)
        p.extru([rrect(q[2] + .26, q[3] + .24, .02, 1, q[0], q[1] + q[3] / 2), rrect(q[2], q[3], 0, 1, q[0], q[1] + q[3] / 2)], .06, 'blanco', .016, (0, 0, ZF - .01))
        with p.en((q[0], q[1] - .04, ZF + .26)):
            barandal(p, 1.06, .36, paso=.10)
            for s in (-1, 1):
                for y in (.35, .03):
                    p.tubo([(s * .52, y, 0), (s * .52, y, -.27)], .010, 'grafito', 5)
            p.caja((0, .0, -.12), (1.08, .03, .28), 'grafito', .008)
            p.caja((0, .02, -.12), (.86, .14, .17), 'azul', .02, base=True)
            for i in range(30):
                x = -.40 + .80 * az(i, 3)
                hoja_curva(p, (x, .15, -.12), i * 2.4, .16 + .06 * az(i, 4), .07, 'hoja', .6, .75, 2, .008)
                if i % 3 == 0:
                    p.esfera((x, .28 + .05 * az(i, 6), -.10 + .08 * (az(i, 5) - .5)), .030, ('blanco', 'azulClaro')[i % 2], 7, 5)
    # --- cornisa con modillones y pretil con albardilla
    p.caja((0, 5.90, -.44), (8.62, .10, 4.50), 'blanco', .025)
    p.caja((0, 5.99, -.44), (8.80, .09, 4.68), 'porcelana', .03)
    for i in range(30):
        p.caja((-4.18 + 8.36 * i / 29, 5.80, ZF + .055), (.10, .12, .12), 'blanco', .014)
    for s in (-1, 1):
        p.caja((s * 4.14, 6.03, -.44), (.16, .30, 4.44), 'porcelana', .015, base=True)
        p.caja((s * 4.14, 6.32, -.44), (.24, .06, 4.52), 'blanco', .018, base=True)
    for z in (1.70, -2.58):
        p.caja((0, 6.03, z), (8.12, .30, .16), 'porcelana', .015, base=True)
        p.caja((0, 6.321, z), (8.04, .06, .24), 'blanco', .018, base=True)
    losetas(p, -4.05, 4.05, -2.48, 1.60, 6.03, 12, 6, 'grafitoMedio', .02, .018, .005)
    # --- azotea: tinaco, tendedero, domo, gas, antena
    with p.en((2.75, 6.05, -1.45)):
        for sx in (-1, 1):
            for sz in (-1, 1):
                p.caja((sx * .42, 0, sz * .42), (.16, .30, .16), 'acero', .012, base=True)
        p.extru(rrect(1.15, 1.15, .06, 2), .08, 'grafitoMedio', .015, (0, .30, 0), 'xz')
        P = [(0, .38), (.56, .38), (.60, .42)]
        for k in range(5):
            y = .46 + k * .165
            P += [(.60, y), (.625, y + .03), (.625, y + .09), (.60, y + .12)]
        P += [(.58, 1.30), (.42, 1.44), (.24, 1.50), (.24, 1.54), (.27, 1.55), (.27, 1.60), (.22, 1.63), (0, 1.64)]
        p.torno(P, 'goma', 28, umbral=42)
        p.tubo([(.0, .46, .60), (0, .46, .78), (0, .10, .82), (0, .03, 1.4), (.0, .03, 2.6)], .026, 'acero', 7, 3)
        p.tubo([(-.60, 1.22, 0), (-.80, 1.22, 0), (-.82, .6, 0), (-.82, .03, 0), (-.82, .03, -1.0)], .022, 'acero', 7, 3)
        p.cil((-.0, .40, .70), .045, .11, 'azul', 8, .01)
    with p.en((-1.15, 6.05, -.95)):                                    # tendedero
        for s in (-1, 1):
            p.tubo([(s * 1.75, 0, 0), (s * 1.75, 1.18, 0)], .026, 'acero', 8)
            p.tubo([(s * 1.75, 1.14, -.45), (s * 1.75, 1.14, .45)], .020, 'acero', 7)
            p.cil((s * 1.75, 0, 0), .10, .05, 'grafito', 10, .01)
        for z in (-.40, 0, .40):
            p.tubo([(-1.75, 1.15, z), (-.6, 1.105, z), (.6, 1.105, z), (1.75, 1.15, z)], .006, 'blanco', 4, 3)

        def sabana(x0, w, h, z, m, k):
            p.lamina(lambda u, v: (x0 + w * u + .015 * math.sin(5 * v), 1.112 - h + h * v + .012 * math.sin(math.pi * u), z + (.045 * math.sin(7 * u + k) + .02 * math.sin(15 * u)) * (1 - v)), 14, 7, m, .010)
            for u in (.04, .5, .96):
                p.caja((x0 + w * u, 1.105, z), (.018, .065, .026), 'madera', .003)
        sabana(-1.55, 1.15, .82, .40, 'tela', 0)
        sabana(-.20, .62, .52, .40, 'telaAzul', 2)
        sabana(.65, .80, .70, 0, 'telaVerde', 1)
        sabana(-1.3, .55, .45, 0, 'azulClaro', 4)
        for x0, m in ((.62, 'tela'), (1.12, 'telaAzul')):               # camisetas
            s = [(-.10, 0), (-.17, -.02), (-.27, -.16), (-.19, -.21), (-.155, -.16), (-.16, -.50), (.16, -.50), (.155, -.16), (.19, -.21), (.27, -.16), (.17, -.02), (.10, 0), (.05, -.05), (-.05, -.05)]
            p.extru([(x0 + .12 + a, 1.12 + b) for a, b in s], .022, m, .008, (0, 0, .39), umbral=70)
    with p.en((-3.35, 6.05, .75)):                                     # domo
        p.extru([rrect(.90, .90, .04, 2), rrect(.76, .76, .03, 2)], .16, 'acero', .014, (0, 0, 0), 'xz')
        p.lamina(lambda u, v: ((u - .5) * .82, .15 + .20 * math.sin(math.pi * u) * math.sin(math.pi * v), (.5 - v) * .82), 8, 8, 'vidrioAzul', .014)
    with p.en((1.15, 6.05, .95)):                                      # tanque de gas
        p.torno([(0, .05), (.15, .06), (.20, .12), (.205, .55), (.16, .66), (.06, .69), (.06, .74), (0, .74)], 'acero', 18, umbral=50)
        p.anillo((0, 0, 0), .15, .18, .07, 'grafito', 18, .008)
        p.anillo((0, .66, 0), .11, .125, .12, 'grafito', 18, .004)
        p.tubo([(0, .74, 0), (.10, .78, .02), (.25, .40, .02), (.3, .03, .1), (1.2, .03, .3)], .012, 'azul', 6, 4)
    p.tubo([(3.75, 6.05, .9), (3.75, 7.35, .9)], .018, 'acero', 6)     # antena
    for k, L in enumerate((.62, .52, .44, .36, .28)):
        p.tubo([(3.75 - L / 2, 7.30, .60 + k * .15), (3.75 + L / 2, 7.30, .60 + k * .15)], .008, 'acero', 5)
    p.tubo([(3.75, 7.30, .52), (3.75, 7.30, 1.28)], .010, 'acero', 5)
    for s in (-1, 1):                                                  # papel picado: postes y dos guirnaldas
        p.tubo([(s * 4.14, 6.35, 1.70), (s * 4.14, 7.32, 1.70)], .022, 'grafito', 7)
        p.esfera((s * 4.14, 7.34, 1.70), .040, 'acero', 10, 7)
    guirnalda(p, (-4.14, 7.26, 1.70), (4.14, 7.26, 1.70), .42, .40, .44)
    guirnalda(p, (-4.05, 7.22, 1.62), (2.75, 7.66, -1.45), .40, .36, .38, 2)
    # --- instalaciones de costado y fachada trasera
    for s in (-1, 1):
        bajante(p, s * 4.28, .85, .2, 5.80, 'blanco')
    with p.en((4.21, 1.5, .25), (0, 90, 0)):
        p.caja((0, 0, .06), (.42, .62, .14), 'acero', .02)
        p.cil((0, .10, .13), .13, .06, 'vidrio', 16, .01, 'z')
        p.cil((0, .10, .12), .11, .03, 'blanco', 16, .004, 'z')
        p.tubo([(0, .3, .05), (0, 4.2, .05)], .022, 'grafitoMedio', 6)
        p.tubo([(0, -.3, .05), (0, -1.25, .05)], .022, 'grafitoMedio', 6)
        for y in (.9, 2.1, 3.3):
            p.caja((0, y, .05), (.09, .03, .05), 'grafito', .005)
    rejilla(p, (-4.21, 3.3, .3), .6, .36, 7, r=(0, -90, 0))
    with p.en((0, 0, -2.72), (0, 180, 0)):
        p.caja((1.8, .2, .0), (1.05, 2.3, .06), 'grafitoMedio', .015, base=True)
        p.caja((1.8, .26, .03), (.90, 2.16, .04), 'azulProfundo', .015, base=True)
        p.esfera((1.45, 1.3, .08), .035, 'acero', 8, 6)
        for x in (-2.4, -.4):
            p.caja((x, 2.2, .01), (1.0, 1.1, .04), 'azulProfundo', .012)
            p.caja((x, 2.2, .03), (.86, .96, .02), 'ventana', 0)
            p.caja((x, 2.2, .045), (.03, .96, .02), 'azulProfundo', .004)
        rejilla(p, (3.2, 4.9, .01), .9, .6, 9)
    # --- banqueta viva: huacales, macetas
    p.caja((-2.95, .20, 2.10), (1.75, .34, .52), 'madera', .012, base=True)
    for i, (m, r, fo) in enumerate((('esmeraldaClara', .055, 1), ('hoja', .062, 1.35), ('blanco', .060, .9))):
        guacal(p, (-3.52 + i * .60, .55, 2.12), .54, .46, .17, m, r, i + 1, (14, 0, 0), fo)
    maceta(p, (HP[0] + 1.32, .2, 2.28), .25, .42, 'azul', 'blanco', 'sansevieria', 2)
    maceta(p, (HP[0] - 1.32, .2, 2.28), .25, .42, 'azul', 'blanco', 'blanco', 5)
    maceta(p, (-4.35, .2, 2.12), .20, .30, 'blanco', 'azul', 'agave', 3)
    return p


