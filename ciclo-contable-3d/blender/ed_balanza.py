"""Estación 5: balanza de comprobación. Observatorio con pórtico hexástilo y cúpula giratoria con ranura de vidrio."""
import math

import numpy as np

from detalles import arbolito, balaustrada, columna, losetas, ventanal
from utilidades import Pieza, rrect


def balanza():
    p = Pieza('balanza')
    p.extru(rrect(9.6, 5.9, .2, 4), .14, 'grafitoMedio', .02, (0, 0, 0), 'xz')
    for k in range(4):                                    # crepidoma: cuatro gradas
        p.extru(rrect(8.9 - .34 * k, 5.5 - .30 * k, .06, 2, 0, -.06), .115, 'porcelana' if k % 2 else 'blanco', .014, (0, .135 + .112 * k, 0), 'xz')
    y0 = .58
    W, D, zc, H = 7.3, 3.3, -.90, 3.05
    zf = zc + D / 2
    # cella: muros con sillares insinuados
    p.caja((0, y0, zc), (W, H, D), 'porcelana', .03, base=True)
    for k in range(6):
        y = y0 + .26 + k * .47
        for s in (-1, 1):
            a, b = ((.40, .62) if k % 2 else (.62, .40))
            p.loseta((s * (3.62 - a / 2), y, zf), a - .02, .445, 'blanco', .022, .012)
            p.loseta((s * (3.62 - a - b / 2), y, zf), b - .02, .445, 'porcelana', .022, .012)
    p.caja((0, y0, zc), (W + .16, .20, D + .16), 'grafitoMedio', .025, base=True)
    # puerta de bronce azul con casetones y ventanas laterales con frontón
    p.extru([rrect(1.62, 2.30, .02, 1, 0, y0 + 1.15), rrect(1.36, 2.17, .01, 1, 0, y0 + 1.08)], .14, 'blanco', .025, (0, 0, zf - .02))
    for s in (-1, 1):
        p.caja((s * .335, y0 + 1.08, zf + .02), (.65, 2.14, .06), 'azulProfundo', .012)
        for i in range(4):
            p.extru([rrect(.50, .42, .01, 1, s * .335, y0 + .33 + i * .50), rrect(.40, .32, .01, 1, s * .335, y0 + .33 + i * .50)], .022, 'azul', .007, (0, 0, zf + .048), fondo=False, bt=0)
            p.esfera((s * .335, y0 + .33 + i * .50, zf + .052), (.05, .05, .022), 'acero', 10, 5)
        p.toro((s * .09, y0 + 1.05, zf + .085), .055, .011, 'acero', 16, 6, eje='z')
        with p.en((s * 2.10, y0 + .55, zf)):
            ventanal(p, 0, 0, .85, 1.55, 0, 'azulProfundo', filas=3, macizo=True)
            p.extru([(-.55, 1.62), (.55, 1.62), (.55, 1.70), (0, 1.94), (-.55, 1.70)], .12, 'blanco', .02, (0, 0, -.02))
        with p.en((s * W / 2, y0 + .55, zc), (0, s * 90, 0)):
            for i in (-1, 1):
                ventanal(p, i * .85, 0, .85, 1.55, 0, 'azulProfundo', filas=3, macizo=True)
    with p.en((0, y0 + .55, zc - D / 2), (0, 180, 0)):
        for i in range(5):
            ventanal(p, -2.6 + 1.3 * i, 0, .80, 1.55, 0, 'azulProfundo', filas=3, macizo=True)
    # pórtico hexástilo
    zp = 1.98
    for i in range(6):
        columna(p, -2.70 + 1.08 * i, zp, y0, H - .02, .205)
    for s in (-1, 1):
        columna(p, s * 2.70, zp - .84, y0, H - .02, .205, 14)
    losetas(p, -3.0, 3.0, zf + .10, 2.32, y0 - .006, 8, 2, 'blanco', .012, .02, .005, alterna='azulClaro')
    # entablamento: arquitrabe, friso con triglifos, cornisa con dentículos
    ye = y0 + H - .02
    pd, zm = zp + .28 - (zf - .1), (zp + .28 + zf - .1) / 2
    p.caja((0, ye, zm), (6.10, .20, pd), 'blanco', .02, base=True)
    p.caja((0, ye + .19, zm), (6.02, .26, pd - .06), 'porcelana', .012, base=True)
    p.caja((0, ye, zc), (W + .10, .44, D + .10), 'porcelana', .02, base=True)
    for i in range(16):
        for q in (-1, 0, 1):
            p.caja((-2.88 + 5.76 * i / 15 + q * .042, ye + .315, zm + pd / 2 - .02), (.032, .20, .035), 'azulProfundo', 0)
    for i in range(46):
        p.caja((-3.02 + 6.04 * i / 45, ye + .475, zm + pd / 2 + .02), (.075, .065, .09), 'blanco', 0)
    p.caja((0, ye + .505, zm + .03), (6.46, .10, pd + .30), 'blanco', .025, base=True)
    p.caja((0, ye + .44, zc), (W + .34, .12, D + .34), 'blanco', .03, base=True)
    # frontón con tímpano hundido y balanza en relieve
    yb, hf, hw = ye + .605, .98, 3.18
    tri = lambda e, b: [(-hw + e * 3.3, yb + b), (hw - e * 3.3, yb + b), (0, yb + hf - e * 1.02)]
    p.extru([tri(0, 0), tri(.135, .10)], .52, 'blanco', .02, (0, 0, zm + pd / 2 - .42))
    p.extru(tri(.10, .06), .06, 'azul', 0, (0, 0, zm + pd / 2 - .18))
    zt = zm + pd / 2 - .09
    p.caja((0, yb + .10, zt), (.40, .05, .05), 'acero', .01, base=True)
    p.torno([(.03, 0), (.022, .30), (.035, .33), (.0, .37)], 'acero', 10, (0, yb + .15, zt), umbral=60)
    p.tubo([(-.72, yb + .42, zt), (-.35, yb + .46, zt), (0, yb + .47, zt), (.35, yb + .46, zt), (.72, yb + .42, zt)], .018, 'acero', 7, 3)
    for s in (-1, 1):
        for e in (-1, 1):
            p.tubo([(s * .70, yb + .42, zt), (s * .70 + e * .16, yb + .20, zt)], .007, 'acero', 4)
        p.torno([(0, 0), (.10, .012), (.17, .05), (.175, .06), (0, .05)], 'acero', 16, (s * .70, yb + .155, zt), umbral=60)
    # techo del pórtico: dos aguas con juntas alzadas
    for s in (-1, 1):
        ang, largo = math.degrees(math.atan2(hf, hw)), math.hypot(hf, hw) + .05
        with p.en((s * hw / 2, yb + hf / 2 + .035, zm - .05), (0, 0, -s * ang)):
            p.caja((0, 0, 0), (largo, .05, pd + .36), 'acero', .012)
            for i in range(11):
                p.caja((-largo / 2 + largo * (i + .5) / 11, .035, 0), (.045, .04, pd + .38), 'acero', .010)
    p.tubo([(0, yb + hf + .075, zm - pd / 2 - .2), (0, yb + hf + .075, zm + pd / 2 + .16)], .055, 'acero', 10)
    for x, y in ((-hw + .05, yb + .10), (hw - .05, yb + .10), (0, yb + hf + .10)):          # acróteras
        p.torno([(.09, 0), (.10, .03), (.05, .06), (.08, .14), (.05, .22), (0, .26)], 'blanco', 14, (x, y, zm + pd / 2 + .02), umbral=60)
    # azotea con balaustrada y tambor
    yr, zd, R = ye + .56, -.92, 1.62
    balaustrada(p, (-W / 2, zc - D / 2 + .02), (W / 2, zc - D / 2 + .02), yr)
    for s in (-1, 1):
        balaustrada(p, (s * W / 2, zf - .02), (s * W / 2, zc - D / 2 + .02), yr)
    p.torno([(R + .16, 0), (R + .16, .10), (R + .06, .14), (R + .04, .16), (R + .04, .74), (R + .12, .80), (R + .16, .90), (R + .02, .94), (0, .94)], 'porcelana', 56, (0, yr, zd), umbral=40)
    for i in range(16):
        a = 360 * (i + .5) / 16
        with p.en((0, yr, zd), (0, a, 0)):
            p.caja((0, .16, R + .05), (.11, .60, .07), 'blanco', .012, base=True)
        with p.en((0, yr, zd), (0, a + 11.25, 0)):
            p.extru([rrect(.40, .46, .03, 2, 0, .46), rrect(.32, .38, .02, 2, 0, .46)], .05, 'acero', .008, (0, 0, R + .02), fondo=False)
            p.placa((0, .46, R + .045), .34, .40, 'ventana')
    # cúpula giratoria con ranura de observación
    yd, rd, gap = yr + .94, R + .02, 15.5
    p.torno([(rd + .05, 0), (rd + .07, .03), (rd + .07, .10), (rd + .02, .13)], 'cromo', 56, (0, yd, zd), umbral=50)
    T = np.linspace(0, math.pi / 2, 13)
    fuera = [(max(.02, rd * math.cos(t)), .12 + rd * math.sin(t)) for t in T]
    dentro = [(max(.02, (rd - .05) * math.cos(t)), .12 + (rd - .05) * math.sin(t)) for t in T][::-1]
    p.torno(fuera + dentro, 'acero', 40, (0, yd, zd), cerrado=True, umbral=32, arco=360 - 2 * gap, a0=gap)
    for i in range(12):                                   # costillas
        a = math.radians(gap + 6 + (360 - 2 * gap - 12) * i / 11)
        q = rd + .012
        p.tubo([(q * math.cos(t) * math.sin(a), yd + .12 + q * math.sin(t), zd + q * math.cos(t) * math.cos(a)) for t in np.linspace(0, math.pi / 2 - .06, 10)], .022, 'cromo', 6)
    gx = rd * math.sin(math.radians(gap))
    qq = math.sqrt(rd * rd - gx * gx)
    for s in (-1, 1):                                     # rieles de la ranura
        L = [(math.cos(t) * (qq + e), math.sin(t) * (qq + e)) for e, U in ((.085, np.linspace(-.02, math.pi * .62, 16)), (-.06, np.linspace(math.pi * .62, -.02, 16))) for t in U]
        p.extru([(zd + a, yd + .12 + b) for a, b in L], .07, 'azulProfundo', .010, (s * gx - .035, 0, 0), 'zy', umbral=40)
    g = lambda q, t0, t1: (lambda u, v: ((2 * u - 1) * gx, yd + .12 + q * math.sin(math.radians(t0 + (t1 - t0) * v)), zd + q * math.cos(math.radians(t0 + (t1 - t0) * v))))
    p.lamina(g(qq + .035, 3, 46), 2, 10, 'vidrioAzul', .016)
    p.lamina(g(qq + .060, 50, 112), 4, 14, 'azul', .030)
    for k in range(5):
        t = math.radians(56 + 12 * k)
        p.caja((0, yd + .12 + (qq + .08) * math.sin(t), zd + (qq + .08) * math.cos(t)), (gx * 2, .05, .02), 'azulProfundo', .006, r=(-math.degrees(t), 0, 0))
    # telescopio que mira por la ranura
    with p.en((0, yd + .20, zd - .1), (56, 0, 0)):
        p.cil((0, .2, 0), .15, 1.05, 'porcelana', 24, .02)
        p.cil((0, 1.22, 0), .185, .22, 'azulProfundo', 24, .02)
        p.anillo((0, 1.43, 0), .13, .19, .05, 'cromo', 24, .010)
        for y in (.42, .9):
            p.torno([(.15, y), (.168, y + .012), (.168, y + .05), (.15, y + .062)], 'cromo', 24, umbral=60)
    p.torno([(.10, 0), (.12, .03), (.06, .07), (.035, .16), (.055, .20), (.02, .28), (.006, .55), (0, .56)], 'cromo', 14, (0, yd + .14 + rd, zd), umbral=60)
    # jardín bajo de costados
    for s in (-1, 1):
        p.caja((s * 4.50, .13, -.3), (.46, .16, 4.6), 'grafitoMedio', .02, base=True)
        p.placa((s * 4.50, .294, -.3), .38, 4.5, 'goma', (-90, 0, 0))
        for i, zz in enumerate((1.6, .3, -1.0, -2.2)):
            arbolito(p, (s * 4.50, .27, zz), .80 - .12 * (i % 2), .27, 84, s + zz)
