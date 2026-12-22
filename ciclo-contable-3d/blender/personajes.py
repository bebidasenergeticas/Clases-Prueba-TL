"""Personajes: Don Beto, la clienta y la contadora. Cuerpos y ropa con campos de distancia; accesorios con barridos y tornos."""
import math

import numpy as np

from organico import caps, cadena, elip, gira, inter, organico, rcaja, resta, union
from utilidades import Pieza, animar, circ, rot, rrect

A = np.array
CUELLO, HOMBRO_Y, CADERA_Y = 1.20, 1.09, .60


def sobre(f, x, y, z0=1.0, fuera=0.0):
    """Punto de la superficie de f visto de frente en (x, y)."""
    z = z0
    for _ in range(60):
        d = float(f(A([x, y, z], float)))
        z -= d * .8
        if abs(d) < 1e-4:
            break
    return (x, y, z + fuera)


# ---------- cabeza ----------
def craneo(ancho=1.0, mandibula=1.0, nariz=.055):
    def base(p):
        f = elip(p, (0, .47, -.02), (.385 * ancho, .39, .375))
        f = union(f, elip(p, (0, .295, .05), (.30 * ancho * mandibula, .245, .285)), .16)
        f = union(f, elip(p, (0, .245, .235), (.12, .075, .085)), .13)                     # barbilla
        for s in (-1, 1):
            f = union(f, elip(p, (s * .19 * mandibula, .30, .22), (.12, .11, .11)), .10)                # mejillas
            f = resta(f, elip(p, (s * .145, .445, .43), (.10, .10, .085)), .10)             # cuencas
        return f

    def cabeza(p):
        f = base(p)
        f = union(f, elip(p, (0, .375 - nariz * .25, .355 + nariz * .55), (nariz * 1.05, nariz * .85, nariz * 1.15)), .05)
        f = union(f, caps(p, (0, .36, .36), (0, .46, .335), nariz * .45, nariz * .25), .06)
        for s in (-1, 1):
            q = gira(p, (s * .385 * ancho, .385, -.03), rot(0, s * -22, s * -8))
            o = elip(q, (0, 0, 0), (.04, .092, .066))
            o = resta(o, elip(q, (s * .035, .012, .016), (.026, .055, .036)), .03)
            f = union(f, o, .035)
        f = union(f, caps(p, (0, -.10, -.035), (0, .16, -.02), .108, .105), .07)
        return f
    return base, cabeza


def ojos(h, cab, piel, pestanas=False, x=.142, y=.435, esc=1.0, iris='cabello'):
    for s in (-1, 1):
        z = sobre(cab, s * x, y)[2]
        with h.en((s * x, y, z - .032), (-3, s * 17, 0), esc):
            def casquete(k, ang, mat, n, a, gx=0, gy=0):        # calota concéntrica al globo: contorno siempre limpio
                with h.en(esc=(.074 * k, .092 * k, .055 * k)):
                    h.esfera((0, 0, 0), 1, mat, n, a, 0, ang, (90 + gx, gy, 0))
            casquete(1, 100, 'blanco', 20, 5, -4)
            casquete(1.018, 38, iris, 20, 3, 1, -s * 6)
            casquete(1.034, 24, 'goma', 16, 2, 1, -s * 6)
            casquete(1.055, 10.5, 'luzBlanca', 12, 1, -13, 13)
            casquete(1.055, 5, 'luzBlanca', 8, 1, 19, -15)
            h.esfera((0, .002, -.001), (.080, .098, .0615), piel, 18, 4, 0, 50, (9, 0, -s * 5))      # párpado superior
            h.esfera((0, -.004, -.004), (.079, .096, .058), piel, 18, 2, 145, 180, (-6, 0, 0))         # párpado inferior
            if pestanas:
                P = []
                for i in range(9):
                    a = math.radians(-78 + 156 * i / 8)
                    q = A([.082 * math.sin(a) * .93, .061 - .045 * (1 - math.cos(a)), .054 * math.cos(a)])
                    P.append(q)
                P.append(P[-1] + A([.022, .014, -.006])) if s > 0 else P.insert(0, P[0] + A([-.022, .014, -.006]))
                h.tubo(P, [.004, .009, .010, .009, .004], 'cabello', 5)


def ceja(h, cab, mat, s, pts, r):
    P = [sobre(cab, s * a, b, fuera=.008) for a, b in pts]
    h.tubo(P, r, mat, 7, 3, aplanar=.75)


def boca(h, cab, w=.075, y=.215, curva=.026, g=.0085, mat='cabello'):
    P = [sobre(cab, w * t, y + curva * t * t, fuera=.001) for t in np.linspace(-1, 1, 9)]
    h.tubo(P, [g * .6, g, g * 1.15, g, g * .6], mat, 6)
    for s in (-1, 1):
        h.esfera(P[0 if s < 0 else -1], g * 1.05, mat, 6, 4)


def lentes(h, cab, mat, x=.142, y=.43, rx=.112, ry=.104, r=.0095, cuadrados=False, ancho=1.0):
    z = sobre(cab, x, y)[2] + .052
    for s in (-1, 1):
        n = 28
        P = []
        for i in range(n):
            a = 2 * math.pi * i / n
            e = .62 if cuadrados else 1
            c, t = math.cos(a), math.sin(a)
            P.append(A([rx * math.copysign(abs(c) ** e, c), ry * math.copysign(abs(t) ** e, t), 0]))
        with h.en((s * x, y, z), (0, s * 11, 0)):
            h.tubo(P, r, mat, 6, cerrado=True)
        ex = s * (x + rx * .97)
        h.tubo([(ex, y + .035, z - .02), (s * .385 * ancho, y + .04, .12), (s * .405 * ancho, y + .025, -.03), (s * .392 * ancho, y - .04, -.10)], r * .85, mat, 5, 4)
    h.tubo([(-x + rx * .95, y + .03, z - .004), (0, y + .052, z + .012), (x - rx * .95, y + .03, z - .004)], r, mat, 6, 4)


# ---------- cabello por mechones ----------
CR = A([0, .47, -.03])


def radial(f, d, r0=.75):
    """Distancia desde el centro del cráneo hasta la superficie f en la dirección d (bisección desde afuera)."""
    d = d / np.linalg.norm(d)
    a, b = .05, r0
    for r_ in np.linspace(r0, .05, 60):
        if float(f(CR + d * r_)) < 0:
            a, b = r_, r_ + .0125
            break
    for _ in range(12):
        m = (a + b) / 2
        a, b = (m, b) if float(f(CR + d * m)) < 0 else (a, m)
    return a


def mechon(h, sup, puntos, ancho, mat, n=9, sec=6, alza=.0, grueso=.42, off=.006, curva=None):
    """Mechón aplanado y afilado que corre pegado a la superficie del peinado. puntos: direcciones guía desde el centro."""
    from utilidades import catmull
    k = max(2, (n + len(puntos) - 2) // (len(puntos) - 1))
    D = catmull([A(q, float) - CR for q in puntos], k)
    m = len(D)
    P, N = [], []
    for i, d in enumerate(D):
        d = d / np.linalg.norm(d)
        t = i / (m - 1)
        P.append(CR + d * (radial(sup, d) + off + alza * math.sin(math.pi * min(1, t * 1.25)) ** 1.0))
        N.append(d)
    P, N = A(P), A(N)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    v, nn, f = [], [], []
    for i in range(m):
        t = i / (m - 1)
        w = ancho * (.50 + .50 * math.sin(math.pi * min(1, t * 1.7) / 2 + 0)) * (1 - max(0, t - .60) / .40) ** .62 + .0025
        b = np.cross(T[i], N[i])
        b /= np.linalg.norm(b)
        u = np.cross(b, T[i])
        for j in range(sec):
            a = 2 * math.pi * j / sec
            v.append(P[i] + b * math.cos(a) * w + u * math.sin(a) * w * grueso)
            q = b * math.cos(a) * grueso + u * math.sin(a)
            nn.append(q / np.linalg.norm(q))
    for i in range(m - 1):
        for j in range(sec):
            q = (j + 1) % sec
            f.append((i * sec + j, (i + 1) * sec + j, (i + 1) * sec + q, i * sec + q))
    f.append(tuple(range(sec)))
    f.append(tuple(reversed(range((m - 1) * sec, m * sec))))
    h.agrega(v, f, mat, nv=nn)


def az(i, k=1):
    """Pseudoazar determinístico en [-1, 1]."""
    x = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return 2 * (x - math.floor(x)) - 1


# ---------- extremidades ----------
def mano(p, pos, s, piel, r=(0, 0, 0), tris=900):
    """Mano simple de cuatro dedos y pulgar, semicerrada. s=+1 izquierda (x>0), -1 derecha. Los dedos apuntan a -y."""
    def f(q):
        g = elip(q, (0, -.045, 0), (.034, .058, .050))
        for i in range(4):
            z = .037 - i * .0245
            L = (.050, .060, .057, .044)[i]
            g = union(g, cadena(q, [(0, -.075, z), (-s * .008, -.085 - L * .6, z * 1.05), (-s * .030, -.085 - L, z)], [.0165, .0155, .013], .006), .0075)
        g = union(g, cadena(q, [(-s * .008, -.03, .036), (-s * .022, -.062, .066), (-s * .030, -.094, .066)], [.021, .0185, .0145], .01), .025)
        return union(g, caps(q, (0, .05, 0), (0, -.02, 0), .036, .036), .03)
    with p.en(pos, r):
        organico(p, f, (-.1, -.2, -.1), (.1, .07, .12), piel, tris, .0075)


def pierna(nombre, padre, s, tela, zapato, suela, x=.125, r0=.108, r1=.082, largo=CADERA_Y):
    h = Pieza(nombre, padre, (s * x, CADERA_Y, 0))
    def f(p):
        g = cadena(p, [(0, .02, 0), (s * .004, -.26, .012), (s * .004, -largo + .105, -.004)], [r0, (r0 + r1) / 2, r1], .05)
        y, g0 = p[..., 1], np.arctan2(p[..., 0], p[..., 2])
        tob = np.exp(-((y + largo - .16) / .055) ** 2)                                         # la tela se quiebra sobre el zapato
        rod = np.exp(-((y + .27) / .07) ** 2) * (p[..., 2] < 0) + .5 * np.exp(-((y + .05) / .06) ** 2) * (p[..., 2] > 0)
        g = g - .0095 * tob * np.sin(y * 105 + 1.6 * np.sin(g0 * 2 + s)) - .006 * rod * np.sin(y * 85 + 1.2 * g0 * s)
        g = g - .004 * np.exp(-(p[..., 0] / .012) ** 2) * (p[..., 2] > 0)                       # raya del planchado
        return inter(g, -(p[..., 1] + largo - .095), .015)
    organico(h, f, (-.17, -largo + .05, -.17), (.17, .15, .17), tela, 1100, .013)
    h.toro((s * .004, -largo + .107, -.004), r1 - .004, .012, tela, 24, 6)
    def z(p):
        g = elip(p, (s * .012, -largo + .052, .055), (.082, .066, .142))
        g = union(g, elip(p, (s * .004, -largo + .075, -.02), (.070, .075, .078)), .05)
        return inter(g, -(p[..., 1] + largo - .022), .012)
    organico(h, z, (-.13, -largo - .01, -.15), (.13, -largo + .2, .24), zapato, 520, .014)
    zs = lambda q: z(q) - .002
    for i in range(3):
        zz = .045 + i * .030
        P = []
        for xx in (-.034, 0, .034):
            y = -largo + .16
            for _ in range(40):
                y -= .8 * float(zs(A([s * .010 + xx, y, zz])))
            P.append((s * .010 + xx, y + .003, zz + (.007 if xx else 0)))
        h.tubo(P, .0062, suela if suela != 'goma' else 'goma', 5, 3)
    h.extru([(s * .012 + .079 * math.cos(a) * (1 - .10 * math.sin(a)), .030 + .150 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)],
            .030, suela, .007, (0, -largo, .012), 'xz')
    return h


def pliegues(q, centro, ej, amp=.006, frec=70):
    """Arrugas suaves que irradian de un punto de tensión (axila, codo, cintura)."""
    d = q - A(centro, float)
    r_ = np.linalg.norm(d, axis=-1)
    return amp * np.exp(-(r_ / .13) ** 2) * np.sin(frec * (d @ A(ej, float)))


def animaciones(D):
    s2 = lambda t, f=0: math.sin(2 * math.pi * (t + f))
    if 'clienta' in D:
        paso = {
            'pierna_izq': lambda t: {'r': (-27 * s2(t) + 2, 0, 0), 'p': (0, .028 * max(0, s2(t, .25)), 0)},
            'pierna_der': lambda t: {'r': (27 * s2(t) + 2, 0, 0), 'p': (0, .028 * max(0, -s2(t, .25)), 0)},
            'brazo_izq': lambda t: {'r': (13 * s2(t), 0, 3)},
            'brazo_der': lambda t: {'r': (-26 * s2(t), 0, -4)},
            'cabeza': lambda t: {'r': (1.6 * math.cos(4 * math.pi * t), 3 * s2(t), 1.8 * s2(t)), 'p': (0, .008 * math.cos(4 * math.pi * t), 0)},
        }
        animar('clienta_caminar', 24, {D[f'clienta_{k}']: v for k, v in paso.items()})
        animar('clienta_reposo', 96, {
            D['clienta_cabeza']: lambda t: {'r': (2 * s2(2 * t), 9 * s2(t), 3.5 * s2(t, .2)), 'p': (0, .006 * s2(2 * t), 0)},
            D['clienta_brazo_izq']: lambda t: {'r': (2.5 * s2(t), 0, 1.5 * s2(2 * t))},
            D['clienta_brazo_der']: lambda t: {'r': (-3 * s2(t), 0, -1.5 * s2(2 * t))}}, 4)
    if 'don_beto' in D:
        animar('don_beto_reposo', 96, {
            D['don_beto_cabeza']: lambda t: {'r': (2.5 * s2(2 * t, .1), 7 * s2(t), 3 * s2(t, .3)), 'p': (0, .007 * s2(2 * t), 0)},
            D['don_beto_brazo_izq']: lambda t: {'r': (-2.5 * s2(2 * t), 0, 2 * s2(2 * t))},
            D['don_beto_brazo_der']: lambda t: {'r': (-2.5 * s2(2 * t, .05), 0, -2 * s2(2 * t))}}, 4)

        def e(t):  # sube, sostiene y regresa, con anticipación
            k = lambda a, b: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, (t - a) / (b - a))))
            return k(.06, .38) - k(.62, .96), math.sin(math.pi * min(1, t / .12)) if t < .12 else 0
        animar('don_beto_entregar', 48, {
            D['don_beto_brazo_izq']: lambda t: {'r': (-74 * e(t)[0] + 7 * e(t)[1], 0, -9 * e(t)[0])},
            D['don_beto_brazo_der']: lambda t: {'r': (-74 * e(t)[0] + 7 * e(t)[1], 0, 9 * e(t)[0])},
            D['don_beto_cabeza']: lambda t: {'r': (9 * e(t)[0], 0, 4 * e(t)[0])}})
    if 'contadora' in D:
        animar('contadora_reposo', 96, {
            D['contadora_cabeza']: lambda t: {'r': (3 + 3 * s2(t), -8 * s2(t, .25), 2.5 * s2(t)), 'p': (0, .006 * s2(2 * t), 0)},
            D['contadora_brazo_izq']: lambda t: {'r': (1.6 * s2(2 * t), 0, 0)},
            D['contadora_brazo_der']: lambda t: {'r': (-3 * s2(t), 0, -1.5 * s2(2 * t))}}, 4)

        def g(t):  # alza, golpea y vuelve al reposo
            s = lambda a, b: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, (t - a) / (b - a))))
            return -105 * s(0, .36) + 62 * s(.42, .56) ** 2 + 43 * s(.70, 1)
        animar('contadora_sellar', 36, {
            D['contadora_brazo_der']: lambda t: {'r': (g(t), 0, 6 * math.sin(math.pi * t))},
            D['contadora_cabeza']: lambda t: {'r': (10 * math.sin(math.pi * t) ** 2, -7 * math.sin(math.pi * t) ** 2, 0)}}, 1)


# ---------- Don Beto ----------
def don_beto():
    p = Pieza('don_beto')

    def torso(q):
        f = elip(q, (0, .80, .035), (.292, .245, .250))
        f = union(f, elip(q, (0, 1.00, -.01), (.268, .20, .19)), .16)
        f = union(f, caps(q, (-.20, 1.095, -.01), (.20, 1.095, -.01), .088), .10)
        return union(f, elip(q, (0, .64, 0), (.25, .15, .205)), .10)
    def camisa(q):
        f = torso(q)
        for s in (-1, 1):
            f = f - pliegues(q, (s * .25, .98, .06), (s * .5, .8, .3), .0075, 80) - pliegues(q, (s * .24, .74, -.02), (s * .3, .9, 0), .009, 95)
            f = f - pliegues(q, (s * .12, .80, -.22), (s * .5, .85, 0), .007, 80)
        return inter(f, .655 - q[..., 1], .02)
    organico(p, camisa, (-.4, .55, -.32), (.4, 1.25, .36), 'tela', 2200, .015)
    organico(p, lambda q: inter(torso(q) - .012, q[..., 1] - .69, .02), (-.4, .44, -.32), (.4, .75, .36), 'telaGrafito', 380, .02)
    def largo(q):
        return union(torso(q), elip(q, (0, .52, .035), (.262, .26, .205)), .10)

    def mandil(q, off, k=.012):
        x, y = np.abs(q[..., 0]), q[..., 1]
        falda = np.maximum(np.maximum(x - .245, y - .93), .385 - y)
        peto = np.maximum(x - (.165 - .10 * np.clip(y - .93, 0, .3)), np.maximum(y - 1.10, .80 - y))
        reg = np.maximum(union(falda, peto, .10), -.02 - q[..., 2])
        caida = np.clip((.62 - y) / .2, 0, 1)
        L = largo(q) - off - .0075 * caida * np.sin(30 * q[..., 0] + 1.3 * np.sin(9 * y)) - .003 * np.exp(-((np.minimum(falda, .2) + .018) / .004) ** 2)
        L = L - pliegues(q, (-.2, .90, .15), (.8, .5, 0), .005, 75) - pliegues(q, (.2, .90, .15), (-.8, .5, 0), .005, 75)
        return inter(inter(L, -(L + .05), .01), reg, k)
    organico(p, lambda q: mandil(q, .026, .022), (-.36, .34, -.06), (.36, 1.18, .40), 'telaAzul', 2600, .0125)
    # bolsa del mandil, con pluma
    def bolsa(q):
        reg = rcaja(q, (0, .715, .28), (.27, .135, .40), .035)
        return inter(inter(largo(q) - .042, -(largo(q) - .015), .008), reg, .012)
    organico(p, bolsa, (-.2, .6, .1), (.2, .82, .36), 'azul', 300, .013)
    f = lambda q: largo(q) - .046
    p.tubo([sobre(f, .07, .73), sobre(f, .074, .84, fuera=.004)], .0095, 'blanco', 8)
    p.esfera(A(sobre(f, .074, .845, fuera=.004)), .0115, 'esmeralda', 8, 6)
    # tirantes y moño del mandil
    for s in (-1, 1):
        p.tubo([sobre(lambda q: torso(q) - .02, s * .142, 1.085), (s * .155, 1.16, .085), (s * .13, 1.205, -.03), (s * .05, 1.20, -.13), (0, 1.195, -.145)], .013, 'telaAzul', 6, 4, aplanar=.6)
        p.tubo([(s * .235, .905, .115), (s * .292, .90, 0), (s * .235, .895, -.145), (s * .05, .89, -.222)], .013, 'telaAzul', 6, 4)
        p.tubo([(0, .89, -.225), (s * .07, .945, -.25), (s * .115, .90, -.245), (s * .05, .875, -.235), (0, .89, -.225)], .015, 'telaAzul', 6, 4, aplanar=.6)
        p.tubo([(0, .885, -.225), (s * .05, .81, -.245), (s * .065, .74, -.235)], [.016, .017, .013], 'telaAzul', 6, 3, aplanar=.6)
    p.esfera((0, .89, -.235), .026, 'telaAzul', 10, 7)
    # cuello de camisa
    p.toro((0, 1.185, -.028), .122, .030, 'tela', 28, 8, giro=(10, 0, 0), ry=.034)
    for s in (-1, 1):
        with p.en((s * .062, 1.150, .118), (28, s * 24, s * 26)):
            p.extru([(-.052, .032), (-.022, -.045), (.045, .018), (.030, .040)], .017, 'tela', .006)

    c = Pieza('don_beto_cabeza', p, (0, CUELLO, 0))
    base, cab = craneo(1.02, 1.08, .078)
    organico(c, cab, (-.5, -.16, -.5), (.5, .95, .55), 'piel', 1900, .02)

    def pelo(q):
        f = elip(q, (0, .478, -.035), (.408, .420, .392))
        f = union(f, elip(q, (.03, .80, .05), (.26, .085, .24)), .10)
        f = resta(f, elip(q, (0, .30, .40), (.345, .405, .40)), .035)
        f = resta(f, elip(q, (0, .60, .52), (.29, .16, .26)), .05)
        f = inter(f, .20 - q[..., 1] - .35 * np.maximum(q[..., 2] + .1, 0), .04)
        for s in (-1, 1):                                                                       # libra la oreja
            f = resta(f, elip(q, (s * .43, .37, .02), (.10, .115, .105)), .03)
        return f
    organico(c, pelo, (-.5, .05, -.5), (.5, 1.0, .5), 'cabelloCano', 1300, .018)
    entero = lambda q: union(elip(q, (0, .478, -.035), (.408, .420, .392)), elip(q, (.03, .80, .05), (.26, .085, .24)), .10)
    # copete: nace en la raya (izquierda de la imagen) y se peina hacia el otro lado y hacia atrás
    for i in range(11):
        t = i / 10
        z = .30 - .50 * t
        mechon(c, entero, [(-.205 + .02 * az(i), .80 - .06 * abs(t - .4), z), (-.02, .93, z + .06 * (1 - t)), (.20, .80, z + .035 * (1 - t)), (.335 + .02 * az(i, 2), .60, z - .06)],
               .060, 'cabelloCano', 11, alza=.038 * (1 - t) + .012)
    for i in range(6):      # rizo frontal
        mechon(c, entero, [(-.20 + i * .055, .82, .20), (-.13 + i * .062, .845, .285), (-.03 + i * .068, .775, .335), (.06 + i * .058, .715, .315 - i * .012)], .042, 'cabelloCano', 9, alza=.040, off=.002)
    for s in (-1, 1):       # costados peinados hacia atrás
        for i in range(7):
            y = .70 - i * .072
            z0 = .235 - .018 * i if i < 4 else -.12
            mechon(c, entero, [(s * .32, y + .02, z0), (s * .41, y, z0 - .15), (s * .34, y - .035, -.28), (s * .20, y - .06, -.40)], .044, 'cabelloCano', 9, alza=.006, off=-.004)
    for i in range(9):      # nuca y coronilla
        x = -.30 + i * .075
        mechon(c, entero, [(x * .55, .86, -.12), (x, .70, -.36), (x * 1.05, .48, -.42), (x * .9, .27 + .015 * az(i), -.36)], .050, 'cabelloCano', 10, alza=.008, off=-.006)

    def bigote(q):
        x = np.abs(q[..., 0])
        q2 = np.stack([x, q[..., 1], q[..., 2]], -1)
        f = cadena(q2, [(.012, .292, .440), (.085, .275, .425), (.150, .250, .375), (.200, .278, .325)], [.040, .047, .036, .014], .05)
        return f + 0.0025 * np.sin(80 * x + 30 * q[..., 1])
    organico(c, bigote, (-.26, .18, .25), (.26, .37, .52), 'cabelloCano', 620, .012)
    for s in (-1, 1):       # pelos del bigote
        for i in range(8):
            t = i / 7
            x0, x1 = .008 + .10 * t, .035 + .165 * t
            f0 = lambda q: bigote(q) - .001
            c.tubo([sobre(f0, s * x0, .312 - .012 * t), sobre(f0, s * (x0 * .45 + x1 * .55), .285 - .008 * t, fuera=.004), sobre(f0, s * x1, .238 + .030 * t * t, fuera=-.002)], [.010, .0135, .004], 'cabelloCano', 5, 4, aplanar=.7)
    ojos(c, cab, 'piel')
    for s in (-1, 1):
        ceja(c, cab, 'cabelloCano', s, [(.065, .605), (.13, .625), (.225, .575)], [.017, .028, .025, .012])
    boca(c, cab, .055, .195, .018, .008)
    lentes(c, cab, 'grafito', rx=.118, ry=.110, r=.0085, ancho=1.03)

    for n, s in (('izq', 1), ('der', -1)):
        b = Pieza(f'don_beto_brazo_{n}', p, (s * .268, HOMBRO_Y, -.01))
        organico(b, lambda q: inter(cadena(q, [(0, 0, 0), (s * .058, -.13, 0), (s * .082, -.235, .004)], [.098, .090, .083], .04) - pliegues(q, (s * .03, -.16, .03), (s * .4, 1, .2), .006, 85), -.232 - q[..., 1], .02), (-.22, -.3, -.15), (.22, .14, .15), 'tela', 800, .018)
        b.toro((s * .080, -.232, .004), .066, .022, 'tela', 24, 7, giro=(0, 0, s * 13), ry=.026)
        organico(b, lambda q: cadena(q, [(s * .076, -.20, .004), (s * .096, -.31, .012), (s * .102, -.425, .040)], [.056, .057, .039], .04), (-.2, -.5, -.1), (.2, -.12, .14), 'piel', 300, .015)
        mano(b, (s * .102, -.435, .044), s, 'piel', (-14, 0, s * 3))
        pierna(f'don_beto_pierna_{n}', p, s, 'telaGrafito', 'cabello', 'goma', .128, .118, .088)


# ---------- Clienta ----------
def bolsa_mandado(b, x, y, z):
    """Bolsa de mandado tejida a rayas, colgada de la mano."""
    with b.en((x, y, z)):
        w, h, d = .20, .29, .30
        for i in range(5):   # franjas horizontales tejidas
            m = ('azul', 'blanco', 'azulClaro', 'blanco', 'azul')[i]
            k = 1 + .10 * (i / 4) + .03 * math.sin(math.pi * i / 4)
            b.extru(rrect(w * k * .72, d * k, .035, 3), h / 5 + .002, m, .006, (0, -h - .10 + i * h / 5, 0), 'xz')
        for s in (-1, 1):
            b.tubo([(s * .062, -.115, -.085), (s * .05, -.02, -.055), (s * .012, .028, 0), (s * .05, -.02, .055), (s * .062, -.115, .085)], .0095, 'azulProfundo', 6, 4)
        b.tubo([(.0, -.13, .06), (.01, -.02, .10), (.0, .10, .145)], [.030, .032, .022], 'carton', 8, 3)           # bolillo largo
        for i in range(5):                                                                                          # hojas de verdura
            a = -.9 + i * .45
            b.tubo([(0, -.12, -.07), (.03 * math.sin(a * 3), -.02, -.08 - .02 * a), (.05 * math.sin(a * 3), .07 - .02 * abs(a), -.10 - .055 * a)], [.012, .028, .006], 'hoja', 6, 3, aplanar=.45)
        b.esfera((.0, -.085, -.005), (.045, .042, .045), 'esmeraldaClara', 12, 8)


def clienta():
    p = Pieza('clienta')

    def torso(q):
        f = elip(q, (0, .99, 0), (.215, .19, .158))
        f = union(f, elip(q, (0, .80, 0), (.182, .20, .142)), .14)
        f = union(f, elip(q, (0, .665, -.005), (.222, .13, .178)), .10)
        f = union(f, caps(q, (-.155, 1.085, -.008), (.155, 1.085, -.008), .070), .08)
        return union(f, elip(q, (0, 1.0, .085), (.15, .085, .075)), .08)

    def blusa(q):
        f = union(torso(q) - .012, elip(q, (0, .62, 0), (.245, .13, .20)), .08)
        for s in (-1, 1):
            f = f - pliegues(q, (s * .20, .98, .07), (s * .55, .8, .2), .0065, 90)
        g0 = np.arctan2(q[..., 0], q[..., 2])
        f = f - .0055 * np.exp(-((q[..., 1] - .765) / .07) ** 2) * np.sin(17 * g0) - .005 * np.clip((.74 - q[..., 1]) * 9, 0, 1) * np.sin(13 * g0)
        f = inter(f, .668 - q[..., 1] + .012 * np.cos(9 * np.arctan2(q[..., 0], q[..., 2])), .018)
        return resta(f, elip(q, (0, 1.235, .035), (.115, .085, .125)), .02)
    organico(p, blusa, (-.33, .56, -.28), (.33, 1.24, .28), 'telaVerde', 2600, .017)
    organico(p, lambda q: inter(torso(q), q[..., 1] - .70, .02), (-.33, .48, -.28), (.33, .76, .28), 'telaGrafito', 380, .018)
    organico(p, lambda q: union(caps(q, (0, 1.10, -.02), (0, 1.22, -.03), .088, .082), elip(q, (0, 1.10, 0), (.13, .045, .095)), .06), (-.2, 1.02, -.2), (.2, 1.3, .2), 'piel2', 260, .018)
    for i in range(3):
        p.esfera(sobre(lambda q: blusa(q), 0, 1.03 - i * .10, fuera=.003), (.0125, .0125, .008), 'esmeraldaClara', 10, 6)
    organico(p, lambda q: inter(blusa(q) - .010, np.abs(q[..., 1] - .765) - .020, .012), (-.33, .70, -.28), (.33, .83, .28), 'esmeraldaProfunda', 420, .014)

    c = Pieza('clienta_cabeza', p, (0, CUELLO, 0))
    base, cab = craneo(.97, .86, .047)
    organico(c, cab, (-.5, -.16, -.5), (.5, .95, .55), 'piel2', 1800, .02)

    def pelo(q):
        f = elip(q, (0, .485, -.045), (.400, .418, .388))
        f = resta(f, elip(q, (0, .285, .43), (.335, .425, .385)), .04)
        f = inter(f, .215 - q[..., 1] - .55 * np.maximum(q[..., 2] + .12, 0) - .10 * np.abs(q[..., 0]), .05)
        for s in (-1, 1):
            f = resta(f, elip(q, (s * .42, .355, .03), (.09, .105, .10)), .03)
        return f
    organico(c, pelo, (-.5, .05, -.5), (.5, 1.0, .5), 'cabello', 1200, .018)
    entero = lambda q: elip(q, (0, .485, -.045), (.400, .418, .388))
    CH = A([0, .885, -.20])
    # del contorno del rostro y la nuca hacia el chongo
    for i in range(30):
        g = 2 * math.pi * (i + .5) / 30
        x, z = math.sin(g), math.cos(g)
        frente = max(0, z)
        y0 = .30 + .47 * frente ** .8 if z > -.1 else .245
        ini = (x * .39, y0 + .015 * az(i), z * .36 - .03)
        med = (x * .335 * (1 - .15 * frente), .66 + .13 * frente, z * .30 - .06)
        mechon(c, entero, [ini, med, (x * .15, .86, -.19 + .13 * z)], .047, 'cabello', 10, alza=.012, off=-.002)
    # fleco de lado, en capas
    for i in range(7):
        t = i / 6
        mechon(c, entero, [(-.09 - .01 * i, .86, .15 + .03 * t), (.07 + .02 * i, .80 - .015 * i, .33 - .012 * i), (.225 + .016 * i, .665 - .012 * i, .325 - .02 * i), (.335 + .008 * i, .47 - .035 * az(i) * .5, .215 - .02 * i)],
               .050 - .002 * i, 'cabello', 12, alza=.040 - .005 * i, off=.004)
    for i in range(5):
        t = i / 4
        mechon(c, entero, [(-.09 - .012 * i, .86, .16 - .02 * t), (-.20 - .02 * i, .745, .305 - .02 * i), (-.315 - .012 * i, .585, .27 - .025 * i), (-.355 - .004 * i, .425 - .02 * az(i), .19 - .02 * i)],
               .046, 'cabello', 11, alza=.032 - .004 * i, off=.004)
    # rizos sueltos junto a la oreja
    for s in (-1, 1):
        c.tubo([(s * .352, .50, .175), (s * .388, .40, .145), (s * .362, .31, .150), (s * .385, .235, .125), (s * .372, .195, .135)], [.012, .013, .011, .008, .003], 'cabello', 6, 4)
    # chongo: mechones en espiral
    c.esfera(CH, (.150, .128, .146), 'cabello', 18, 12)
    for i in range(12):
        g = 2 * math.pi * i / 12
        P = []
        for t in np.linspace(0, 1, 10):
            fi, th = g + 2.5 * t, math.radians(118 - 108 * t)
            P.append(CH + A([.158 * math.sin(th) * math.sin(fi), .136 * math.cos(th), .154 * math.sin(th) * math.cos(fi)]))
        c.tubo(P, [.026, .040, .043, .034, .010], 'cabello', 7, aplanar=.75)

    c.toro((0, .792, -.165), .118, .024, 'esmeraldaClara', 28, 8, giro=(-14, 0, 0))
    ojos(c, cab, 'piel2', True, esc=1.04)
    for s in (-1, 1):
        ceja(c, cab, 'cabello', s, [(.070, .612), (.14, .632), (.222, .596)], [.008, .013, .011, .005])
        c.esfera((s * .392, .272, -.015), .021, 'esmeralda', 10, 8)
        c.esfera((s * .392, .235, -.013), (.017, .024, .017), 'esmeraldaClara', 10, 8)
    boca(c, cab, .066, .205, .026, .0085)

    for n, s in (('izq', 1), ('der', -1)):
        b = Pieza(f'clienta_brazo_{n}', p, (s * .212, HOMBRO_Y - .01, -.008))
        organico(b, lambda q: inter(cadena(q, [(0, -.005, 0), (s * .052, -.10, 0), (s * .072, -.185, .002)], [.078, .085, .076], .05) - .006 * np.sin(11 * np.arctan2(q[..., 0] - s * .05, q[..., 2])) * np.exp(-((q[..., 1] + .165) / .05) ** 2) - .005 * np.sin(9 * np.arctan2(q[..., 0], q[..., 2])) * np.exp(-((q[..., 1] - .03) / .04) ** 2), -.180 - q[..., 1], .02), (-.2, -.25, -.13), (.2, .12, .13), 'telaVerde', 900, .016)
        b.toro((s * .070, -.183, .002), .062, .013, 'esmeraldaProfunda', 24, 6, giro=(0, 0, s * 12))
        organico(b, lambda q: cadena(q, [(s * .068, -.15, 0), (s * .092, -.275, .006), (s * .100, -.42, .034)], [.049, .044, .031], .04), (-.2, -.5, -.1), (.2, -.08, .12), 'piel2', 300, .014)
        with b.en((s * .100, -.425, .036), esc=.90):
            mano(b, (0, 0, 0), s, 'piel2', (-10, 0, s * 2))
        if s > 0:
            bolsa_mandado(b, s * .085, -.53, .045)
        pierna(f'clienta_pierna_{n}', p, s, 'telaGrafito', 'blanco', 'esmeralda', .108, .100, .070)


# ---------- Contadora ----------
def contadora():
    p = Pieza('contadora')

    def torso(q):
        f = elip(q, (0, .99, 0), (.215, .19, .155))
        f = union(f, elip(q, (0, .80, 0), (.185, .20, .142)), .14)
        f = union(f, elip(q, (0, .66, -.005), (.215, .13, .172)), .10)
        f = union(f, caps(q, (-.16, 1.09, -.008), (.16, 1.09, -.008), .070), .08)
        return union(f, elip(q, (0, 1.0, .080), (.14, .08, .070)), .08)
    organico(p, lambda q: inter(torso(q), .72 - q[..., 1], .02), (-.33, .66, -.28), (.33, 1.24, .28), 'tela', 600, .018)
    organico(p, lambda q: inter(torso(q) - .003, q[..., 1] - .74, .02), (-.33, .48, -.28), (.33, .8, .28), 'telaGrafito', 340, .018)

    def saco(q):
        f = union(torso(q) - .026, elip(q, (0, .60, 0), (.248, .16, .195)), .10)
        f = inter(f, .555 - q[..., 1], .022)
        for s in (-1, 1):
            f = f - pliegues(q, (s * .20, .97, .05), (s * .55, .8, .2), .006, 85) - pliegues(q, (s * .17, .80, .10), (s * .35, .95, 0), .005, 90)
        f = f + .006 * np.exp(-(q[..., 0] / .007) ** 2) * np.clip(-q[..., 2] * 20, 0, 1)                    # costura de espalda
        x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
        v = np.maximum(x - np.clip((y - .835) * .50, 0, .2), -z)                   # escote en V
        v = np.where(z > 0, np.minimum(v, np.maximum(x - np.clip((.765 - y) * .42, .0, .2) - .004, y - .835)), .3)
        return resta(f, v, .016)
    organico(p, saco, (-.33, .5, -.28), (.33, 1.24, .30), 'telaGrafito', 2800, .0125)
    f = lambda q: torso(q) - .034
    for s in (-1, 1):   # solapas
        P0 = [(.018, .855), (.055, .93), (.098, 1.02), (.118, 1.105), (.105, 1.16)]
        P1 = [(.030, .865), (.105, .955), (.168, 1.045), (.150, 1.085), (.165, 1.135)]
        a = np.array([sobre(f, s * x, y, fuera=.006) for x, y in P0])
        b = np.array([sobre(f, s * x, y, fuera=.010) for x, y in P1])
        def L(u, v, a=a, b=b, s=s):
            u = u if s > 0 else 1 - u
            k = u * (len(a) - 1)
            i = min(int(k), len(a) - 2)
            t = k - i
            return tuple((a[i] * (1 - t) + a[i + 1] * t) * (1 - v) + (b[i] * (1 - t) + b[i + 1] * t) * v)
        p.lamina((lambda u, v: L(u, 1 - v)), 8, 2, 'telaGrafito', .014)
    p.esfera(sobre(f, .012, .80, fuera=-.004), (.018, .018, .010), 'azul', 12, 6)
    # mascada azul
    p.toro((0, 1.175, -.022), .100, .034, 'azul', 28, 8, giro=(12, 0, 0))
    for s in (-1, 1):
        p.tubo([(s * .006, 1.145, .098), (s * .030, 1.09, .140), (s * .036, 1.02, .168)], [.022, .034, .012], 'azul', 8, 4, aplanar=.45)
    p.esfera((0, 1.142, .104), (.030, .026, .022), 'azul', 12, 8)

    c = Pieza('contadora_cabeza', p, (0, CUELLO, 0))
    base, cab = craneo(.98, .88, .050)
    organico(c, cab, (-.5, -.16, -.5), (.5, .95, .55), 'piel', 1700, .02)

    def cuerpo(q):
        f = elip(q, (0, .485, -.045), (.412, .425, .398))
        f = union(f, elip(q, (0, .27, -.13), (.405, .27, .30)), .12)                                       # melena corta
        for s in (-1, 1):
            f = union(f, cadena(q, [(s * .350, .48, .06), (s * .352, .30, .10), (s * .305, .160, .155)], [.080, .080, .062], .05), .10)
        return f

    def pelo(q):
        f = resta(cuerpo(q), elip(q, (0, .285, .46), (.312, .43, .40)), .04)
        f = resta(f, elip(q, (0, .02, .06), (.24, .30, .26)), .04)
        return inter(f, .125 - q[..., 1] + .10 * np.maximum(q[..., 2], 0), .07)
    organico(c, pelo, (-.52, -.02, -.52), (.52, 1.0, .5), 'cabello', 1500, .018)
    # caída alrededor, de la raya hacia las puntas que se meten
    for i in range(34):
        g = math.radians(-128 + 256 * i / 33) + math.pi
        x, z = math.sin(g), math.cos(g)
        largo = .13 + .012 * az(i) + .05 * max(0, z)
        mechon(c, cuerpo, [(-.10 + .025 * x, .90, .02 + .025 * z), (x * .30, .76, z * .28 - .05), (x * .42, .46, z * .38 - .05), (x * .385, .27, z * .36 - .06), (x * .30, largo, z * .30 - .04)],
               .052, 'cabello', 13, alza=.010, off=-.003)
    # fleco largo de lado
    for i in range(8):
        t = i / 7
        mechon(c, cuerpo, [(-.115 - .004 * i, .875, .13 + .05 * t), (.05 + .024 * i, .82 - .012 * i, .325 - .018 * i), (.215 + .018 * i, .69 - .016 * i, .325 - .022 * i), (.325 + .008 * i, .46, .235 - .02 * i), (.345, .29 - .04 * t, .185 - .015 * i)],
               .052, 'cabello', 14, alza=.040 - .004 * i, off=.004)
    for i in range(6):
        t = i / 5
        mechon(c, cuerpo, [(-.125 - .008 * i, .875, .15 - .03 * t), (-.215 - .018 * i, .76, .30 - .028 * i), (-.315 - .012 * i, .58, .275 - .03 * i), (-.352, .40, .20 - .022 * i), (-.335, .24, .185 - .02 * i)],
               .048, 'cabello', 13, alza=.030 - .004 * i, off=.004)
    ojos(c, cab, 'piel', True)
    for s in (-1, 1):
        ceja(c, cab, 'cabello', s, [(.070, .612), (.14, .630), (.225, .596)], [.009, .014, .012, .005])
    boca(c, cab, .060, .205, .020, .0085)
    lentes(c, cab, 'azul', rx=.116, ry=.098, r=.0105, cuadrados=True, ancho=.99)

    # brazo derecho libre
    b = Pieza('contadora_brazo_der', p, (-.215, HOMBRO_Y, -.008))
    s = -1
    organico(b, lambda q: inter(cadena(q, [(0, 0, 0), (s * .068, -.20, 0), (s * .088, -.395, .028)], [.084, .068, .058], .05) - pliegues(q, (s * .05, -.21, .04), (0, 1, .2), .0075, 95) - pliegues(q, (s * .085, -.36, .02), (s * .3, 1, 0), .004, 110), -.395 - q[..., 1], .015), (-.22, -.48, -.13), (.15, .13, .14), 'telaGrafito', 1000, .016)
    b.toro((s * .088, -.398, .028), .044, .010, 'tela', 20, 6, giro=(-8, 0, -6), ry=.016)
    with b.en((s * .092, -.435, .034), esc=.90):
        mano(b, (0, 0, 0), s, 'piel', (-10, 0, -2))
    # brazo izquierdo doblado, con tableta contra el pecho
    b = Pieza('contadora_brazo_izq', p, (.215, HOMBRO_Y, -.008))
    organico(b, lambda q: cadena(q, [(0, 0, 0), (.085, -.205, -.02), (.055, -.265, .06), (-.035, -.245, .195)], [.084, .070, .068, .056], .05) - pliegues(q, (.06, -.20, .05), (.2, .8, .6), .008, 90), (-.2, -.38, -.13), (.22, .13, .30), 'telaGrafito', 1100, .016)
    b.toro((-.040, -.244, .203), .045, .010, 'tela', 20, 6, eje='z', giro=(0, -33, 0), ry=.014)
    with b.en((-.055, -.243, .222), esc=.90):
        mano(b, (0, 0, 0), 1, 'piel', (-90, -35, 90))
    with b.en((-.085, -.145, .255), (-16, -14, 6)):
        b.caja((0, 0, 0), (.30, .40, .022), 'acero', .010, 2)
        b.extru(rrect(.27, .37, .012, 3), .003, 'azulProfundo', .001, (0, 0, .0105))
        for i, (w, m) in enumerate(((.17, 'luzAzul'), (.21, 'luzAzul'), (.12, 'luzVerde'))):
            b.caja((-.105 + w / 2, .11 - i * .05, .0145), (w, .018, .003), m, .001)
        for i, h in enumerate((.05, .09, .07, .12)):
            b.caja((-.085 + i * .056, -.145 + h / 2, .0145), (.034, h, .003), 'luzVerde' if i % 2 else 'luzAzul', .001)
    for n, s in (('izq', 1), ('der', -1)):
        pierna(f'contadora_pierna_{n}', p, s, 'telaGrafito', 'azulProfundo', 'goma', .106, .102, .074)


MODELOS = {'don_beto': don_beto, 'clienta': clienta, 'contadora': contadora}
