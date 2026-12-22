"""Estación 8: cierre. Bóveda blindada con puerta circular y un amanecer adentro: termina un periodo, empieza otro."""
import math

import numpy as np

from detalles import arbolito, basamento, luminaria, maceta, rejilla, tornillos
from utilidades import Pieza, circ, rrect


def cierre():
    p = Pieza('cierre')
    basamento(p, 9.6, 5.9)
    W, D, zc = 8.7, 3.9, -.62
    zf, zt = zc + D / 2, zc - D / 2
    y0, yt = .24, 6.05
    CY, RP = 3.05, 2.18                                     # centro y radio de la puerta
    p.extru([rrect(W - .5, yt - y0, .05, 2, 0, (yt + y0) / 2), circ(RP + .26, 48, 0, CY)], .5, 'grafitoMedio', .02, (0, 0, zf - .52))
    for s in (-1, 1):
        p.caja((s * (W / 2 - .85), y0, zc - .26), (1.2, yt - y0, D - .54), 'grafitoMedio', .03, base=True)
    p.caja((0, y0, zt + .55), (W - .5, yt - y0, .6), 'grafitoMedio', .03, base=True)
    p.caja((0, yt - .5, zc - .3), (W - .5, .5, D - .6), 'grafitoMedio', .03, base=True)
    p.caja((0, y0, zc - .3), (W - .5, .35, D - .6), 'grafitoMedio', .03, base=True)
    # sillares almohadillados en frente, costados y fondo
    filas, hs = 11, (yt - y0) / 11
    for j in range(filas):
        y = y0 + hs * (j + .5)
        for s in (-1, 1):
            for x, w in ([(3.10, .74), (3.86, .74)] if j % 2 else [(3.29, 1.12), (4.04, .38)]):
                p.caja((s * x, y, zf + .03), (w - .035, hs - .035, .16), 'grafito', .035)
            z0, z1, n = zt, zf - .05, 4
            cortes = [z0 + (z1 - z0) * q / n for q in range(n + 1)] if j % 2 else [z0] + [z0 + (z1 - z0) * (q + .5) / n for q in range(n)] + [z1]
            for a, b in zip(cortes, cortes[1:]):
                p.loseta((s * (W / 2 - .25), y, (a + b) / 2), b - a - .035, hs - .035, 'grafito', .21, .035, (0, s * 90, 0))
        for q in range(6):
            p.loseta((-3.6 + 1.44 * q, y, zt + .25), 1.40, hs - .035, 'grafito', .05, .03, (0, 180, 0))
    # placa blindada con remaches alrededor del vano
    sq = 5.42
    p.extru([rrect(sq, sq + .1, .16, 4, 0, CY + .02), circ(RP + .22, 56, 0, CY)], .16, 'acero', .025, (0, 0, zf - .02), umbral=30)
    for i in range(11):
        t = -2.52 + 5.04 * i / 10
        for q in ((t, CY + 2.59), (t, CY - 2.55), (2.57, CY + .02 + t), (-2.57, CY + .02 + t)):
            p.esfera((q[0], q[1], zf + .14), (.045, .045, .024), 'cromo', 8, 2)
    # bocel del vano: anillos escalonados con alojamientos de pernos
    p.torno([(RP + .28, -.05), (RP + .28, .10), (RP + .26, .16), (RP + .22, .20), (RP + .12, .20), (RP + .10, .14), (RP + .05, .14), (RP + .02, .10), (RP + .02, -.60)], 'cromo', 64, (0, CY, zf + .06), 'z', umbral=35)
    for i in range(24):
        a = 2 * math.pi * i / 24
        p.cil((math.sin(a) * (RP + .17), CY + math.cos(a) * (RP + .17), zf + .255), .035, .018, 'grafito', 10, .005, 'z')
    # túnel y diorama de amanecer
    zb = zt + .86
    Lz = zf - .5 - zb
    p.torno([(2.10, Lz), (2.10, 1.26), (1.98, 1.20), (1.98, 1.08), (2.06, 1.04), (2.06, .68), (1.98, .64), (1.98, .54), (2.06, .50), (2.06, .14), (1.98, .10), (1.98, 0)], 'acero', 56, (0, CY, zb), 'z', umbral=35)
    p.torno([(RP + .06, Lz + .12), (2.08, Lz)], 'acero', 56, (0, CY, zb), 'z')
    for z in (.32, .86, 1.5):
        p.torno([(2.09, z + .05), (2.0, z + .03), (2.0, z - .03), (2.09, z - .05)], 'luzBlanca', 56, (0, CY, zb), 'z', umbral=60)
    p.cil((0, CY, zb - .10), 2.12, .06, 'azulClaro', 56, 0, 'z')
    p.extru(circ(1.02, 48, 0, CY - .42), .04, 'luzBlanca', .01, (0, 0, zb - .02))
    p.anillo((0, CY - .42, zb - .025), 1.10, 1.22, .03, 'luzBlanca', 48, .006, 'z')
    p.anillo((0, CY - .42, zb - .030), 1.34, 1.40, .03, 'luzBlanca', 48, .006, 'z')
    for i in range(13):
        a = math.radians(-6 + 192 * i / 12)
        p.caja((1.62 * math.cos(a), CY - .42 + 1.62 * math.sin(a), zb - .02), (.22, .035, .03), 'luzBlanca', .010, r=(0, 0, math.degrees(a)))

    def loma(y, am, f, fa, z, m):
        P = [(-1.99 + 3.98 * i / 28, y + am * math.sin(f * i / 28 * math.pi + fa) + am * .4 * math.sin(2.3 * f * i / 28 * math.pi)) for i in range(29)]
        B = [(2.02 * math.cos(t), 2.02 * math.sin(t)) for t in np.linspace(math.pi + math.asin(-y / 2.02), 2 * math.pi - math.asin(-y / 2.02), 20)]
        P = [(a, b) for a, b in P if a * a + b * b < 1.98 ** 2]
        p.extru([(a, CY + b) for a, b in B + P[::-1]], .10, m, .018, (0, 0, z), umbral=40)
    loma(-.52, .20, 2.2, .4, zb + .06, 'azulClaro')
    loma(-.80, .16, 2.9, 2.0, zb + .26, 'esmeraldaClara')
    loma(-1.08, .13, 2.4, 3.6, zb + .48, 'esmeralda')
    for i, x in enumerate((-1.1, -.75, .55, .95, 1.2)):
        arbolito(p, (x, CY - 1.12 - .05 * (i % 2), zb + .62), .42, .15, 44, i)
    # bisagra: placas y pernos fijos
    hx = -(RP + .34)
    for e in (-1, 1):
        p.caja((hx - .10, CY + e * .95, zf + .22), (.42, .62, .16), 'acero', .03)
        tornillos(p, [(hx - .22 + .22 * a, CY + e * .95 + b * .22, zf + .30) for a in (0, 1) for b in (-1, 1)], .032, 'cromo')
        for q in (-.24, .24):
            p.cil((hx, CY + e * .95 + q - .08, zf + .40), .115, .16, 'cromo', 20, .015)
    p.cil((hx, CY - 1.42, zf + .40), .060, 2.84, 'grafito', 16, .015)
    # escalinata, bolardos, macetones y arbotantes
    for k in range(3):
        p.caja((0, .24, zf + .72 - .17 * k), (4.6 - .3 * k, .10 * (k + 1), .50), 'porcelana' if k % 2 == 0 else 'blanco', .018, base=True)
    for s in (-1, 1):
        q = (s * 2.75, .24, zf + .80)
        p.cil(q, .13, .10, 'grafito', 20, .02)
        p.cil((q[0], .34, q[2]), .085, .62, 'acero', 20, .02)
        p.cil((q[0], .94, q[2]), .075, .12, 'luzBlanca', 20, .02)
        p.cil((q[0], 1.05, q[2]), .10, .05, 'acero', 20, .018)
        luminaria(p, (s * 3.48, 4.75, zf + .11), L=.30, esc=1.3)
        maceta(p, (s * 3.75, .24, zf + .75), .24, .34, 'grafitoMedio', 'acero', 'agave', s + 5)
    # cornisa, reloj de cierre y azotea técnica
    p.caja((0, yt, zc), (W + .24, .14, D + .24), 'acero', .035, 2, base=True)
    p.caja((0, yt + .13, zc), (W + .02, .22, D + .02), 'grafito', .03, base=True)
    p.caja((0, yt + .34, zc), (W + .16, .08, D + .16), 'acero', .025, base=True)
    for i in range(26):
        p.caja((-W / 2 + .1 + (W - .2) * i / 25, yt - .07, zf + .06), (.14, .13, .14), 'acero', .015)
    with p.en((0, yt + .40, zf - .15)):
        arco = [(.80 * math.cos(t), .72 + .78 * math.sin(t)) for t in np.linspace(.05, math.pi - .05, 22)]
        p.extru([(-1.25, -.02), (1.25, -.02), (1.12, .16), (.80, .22), (.74, .62)] + arco + [(-.74, .62), (-.80, .22), (-1.12, .16)], .42, 'grafito', .035, (0, 0, -.16), umbral=35)
        p.anillo((0, .74, .24), .56, .66, .08, 'cromo', 48, .018, 'z')
        p.cil((0, .74, .24), .57, .03, 'blanco', 48, 0, 'z')
        for i in range(12):
            a, g = 2 * math.pi * i / 12, i % 3 == 0
            p.caja((.47 * math.sin(a), .74 + .47 * math.cos(a), .275), (.030 if g else .016, .10 if g else .06, .010), 'grafito', .002, r=(0, 0, -math.degrees(a)))
        for a, L, w in ((-4, .40, .030), (0, .26, .042)):       # faltan instantes para las doce
            with p.en((0, .74, .29 + (.006 if a else 0)), (0, 0, -a)):
                p.caja((0, L / 2 - .05, 0), (w, L, .010), 'azulProfundo', .003)
        p.cil((0, .74, .28), .04, .03, 'cromo', 14, .008, 'z')
    for s in (-1, 1):
        p.caja((s * 2.7, yt + .40, zc - .3), (1.4, .42, 1.3), 'acero', .04, base=True)
        rejilla(p, (s * 2.7, yt + .825, zc - .3), 1.2, 1.1, 9, r=(-90, 0, 0))
        p.cil((s * 1.2, yt + .40, zc - 1.0), .16, .34, 'grafitoMedio', 16, .02)
        p.torno([(.17, .34), (.26, .38), (.24, .46), (0, .52)], 'acero', 16, (s * 1.2, yt + .40, zc - 1.0), umbral=50)
        with p.en((s * 4.0, yt - .55, zf + .14), (18, -s * 28, 0)):          # cámara de vigilancia
            p.caja((0, 0, .12), (.10, .10, .28), 'blanco', .02)
            p.cil((0, 0, .25), .035, .03, 'goma', 12, .006, 'z')
            p.tubo([(0, .05, .05), (0, .14, .02), (0, .16, -.08)], .014, 'grafito', 6, 3)

    # ---------- puerta: hija con eje vertical a la izquierda ----------
    h = Pieza('cierre_puerta', p, (hx, CY, zf + .40))
    ox, oz, R = -hx, -.40, RP - .015                        # centro del disco respecto al eje
    h.torno([(0, -.46), (R - .22, -.46), (R - .19, -.43), (R - .19, -.24), (R - .10, -.20), (R - .10, -.02), (R, .02), (R, .12), (R - .03, .15), (R - .16, .15)], 'acero', 64, (ox, 0, oz + .06), 'z', umbral=35)
    h.torno([(R - .16, .15), (R - .20, .10), (R - .46, .10), (R - .50, .15), (R - .54, .18), (R - .62, .18), (R - .66, .13), (.92, .13), (.88, .17), (.80, .20), (.74, .17), (.70, .13), (0, .13)], 'grafito', 64, (ox, 0, oz + .06), 'z', umbral=35)
    h.anillo((ox, 0, oz + .20), R - .60, R - .52, .05, 'cromo', 64, .012, 'z')
    h.anillo((ox, 0, oz + .20), .74, .86, .06, 'cromo', 48, .014, 'z')
    for i in range(12):                                     # pernos radiales con guías y bielas
        with h.en((ox, 0, oz + .06), (0, 0, 30 * (i + .5))):
            h.cil((R - .30, 0, -.32), .070, .30, 'cromo', 16, .015, 'x')
            h.caja((R - .33, 0, .13), (.20, .17, .10), 'acero', .018)
            h.cil((R - .47, 0, .15), .045, .34, 'cromo', 14, .010, 'x')
            h.cil((.86, 0, .16), .030, R - .47 - .86, 'cromo', 10, 0, 'x')
            h.cil((.94, 0, .165), .058, .055, 'azul', 14, .010, 'z')
    for i in range(24):
        a = 2 * math.pi * i / 24
        h.esfera((ox + (R - .08) * math.sin(a), (R - .08) * math.cos(a), oz + .21), (.030, .030, .018), 'cromo', 8, 3)
    # volante de cinco radios
    h.torno([(.34, 0), (.34, .10), (.24, .14), (.20, .26), (.16, .30), (.16, .36), (.10, .40), (0, .41)], 'cromo', 32, (ox, 0, oz + .185), 'z', umbral=35)
    for i in range(5):
        a = 2 * math.pi * i / 5 + math.pi / 2
        c, s = math.cos(a), math.sin(a)
        h.tubo([(ox + .12 * c, .12 * s, oz + .50), (ox + .40 * c, .40 * s, oz + .54), (ox + .66 * c, .66 * s, oz + .50)], [.040, .030, .034], 'cromo', 10, 4)
        h.tubo([(ox + .64 * c, .64 * s, oz + .50), (ox + .82 * c, .82 * s, oz + .50)], [.030, .036, .042], 'azulProfundo', 10, 2)
        h.esfera((ox + .84 * c, .84 * s, oz + .50), .056, 'cromo', 12, 8)
    h.toro((ox, 0, oz + .50), .62, .034, 'cromo', 48, 10, eje='z')
    # diales de combinación
    for s in (-1, 1):
        cx = ox + s * 1.18
        h.cil((cx, -.52, oz + .185), .17, .055, 'acero', 28, .010, 'z')
        h.cil((cx, -.52, oz + .24), .125, .07, 'grafito', 24, .012, 'z')
        for i in range(12):
            a = 2 * math.pi * i / 12
            h.caja((cx + .148 * math.sin(a), -.52 + .148 * math.cos(a), oz + .242), (.010, .022, .008), 'blanco', 0, r=(0, 0, -math.degrees(a)))
        h.cil((cx, -.52, oz + .31), .05, .05, 'cromo', 16, .010, 'z')
    # brazos de bisagra
    for e in (-1, 1):
        h.cil((0, e * .95 - .135, 0), .118, .27, 'acero', 20, .015)
        h.extru([(0, e * .95 - .12), (.60, e * .95 - .12), (1.25, e * .62 - .10), (1.25, e * .62 + .10), (.60, e * .95 + .12), (0, e * .95 + .12)], .14, 'acero', .025, (0, 0, -.05), umbral=35)
        tornillos(h, [(.42, e * .95, .088), (.78, e * .87, .088), (1.10, e * .70, .088)], .040, 'cromo')
