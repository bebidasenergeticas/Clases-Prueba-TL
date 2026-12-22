"""Utilería de la ciudad contable: vegetación, mobiliario, mostrador, balanza romana, vehículos, iconos y piezas de cristal."""
import math

import bpy
import numpy as np

from utilidades import Pieza, catmull, circ, desplaza, engrane, portal, rot, rrect

A = np.array
pi, sen, cos = math.pi, math.sin, math.cos


def uni(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


# ---------- auxiliares ----------
def perno(p, c, r=.018, eje='z', mat='acero', seg=8, alto=None, giro=(0, 0, 0)):
    """Cabeza de tornillo abombada, apoyada en c y mirando a +eje."""
    h = alto or r * .7
    p.torno([(r, 0), (r * .92, h * .55), (r * .5, h), (0, h)], mat, seg, c, eje, umbral=70, r=giro)


def varilla(p, a, b, r, mat, seg=8, tapas=True):
    p.tubo([a, b], r, mat, seg, tapas=tapas)


def estriado(p, perfil, n, prof, mat, c=(0, 0, 0), umbral=35):
    """Columna acanalada: revolución de (radio, altura) con n canales de profundidad prof."""
    v, f, k = [], [], 2 * n
    for r, y in perfil:
        for j in range(k):
            a = 2 * pi * (j + .5) / k
            q = r if j % 2 == 0 else r - prof
            v.append((q * sen(a), y, q * cos(a)))
    for i in range(len(perfil) - 1):
        for j in range(k):
            s = (j + 1) % k
            f.append((i * k + j, i * k + s, (i + 1) * k + s, (i + 1) * k + j))
    with p.en(c):
        p.agrega(v, f, mat, umbral=umbral)


def cinta(p, pts, ancho, alto, mat, k=1, cerrado=False, chaflan=.25):
    """Trazo en relieve sobre el plano xy (cara a +z): lomo plano y costados inclinados."""
    P = catmull([tuple(q) for q in pts], k, cerrado)[:, :2]
    n = len(P)
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if cerrado else np.gradient(P, axis=0)
    T = uni(T)
    N = np.stack([-T[:, 1], T[:, 0]], 1) * ancho / 2
    m = 1 - chaflan
    cols = [(P - N, 0), (P - N * m, alto), (P + N * m, alto), (P + N, 0)]
    v = [(x, y, z) for i in range(n) for q, z in [(c[0][i], c[1]) for c in cols] for x, y in [q]]
    f = []
    for i in range(n if cerrado else n - 1):
        a, b = i * 4, ((i + 1) % n) * 4
        f += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2), (a + 2, b + 2, b + 3, a + 3)]
    if not cerrado:
        f += [(0, 1, 2, 3), tuple(4 * n - 4 + q for q in (3, 2, 1, 0))]
    p.agrega(v, f, mat, umbral=30)


def signo_pesos(p, esc, alto, mat, c=(0, 0, 0), r=(0, 0, 0), k=1, ancho=.17):
    """Signo $ en relieve de 1 unidad de alto (antes de escalar), con dos barras cortas."""
    S = [(.27, .24), (.13, .36), (-.12, .35), (-.26, .20), (-.16, .05), (.16, -.06), (.26, -.21), (.12, -.35), (-.13, -.36), (-.27, -.24)]
    with p.en(c, r, (esc, esc, 1)):
        cinta(p, S, ancho, alto, mat, k)
        for s in (1, -1):
            cinta(p, [(0, s * .33), (0, s * .52)], ancho * .8, alto, mat)


def texto(p, s, alto, prof, mat, c=(0, 0, 0), r=(0, 0, 0), res=2):
    """Rótulo corto en relieve, centrado, cara a +z."""
    cu = bpy.data.curves.new('_tx', 'FONT')
    cu.body, cu.size, cu.extrude, cu.resolution_u = s, alto * 1.36, prof / 2, res
    cu.align_x = cu.align_y = 'CENTER'
    o = bpy.data.objects.new('_tx', cu)
    bpy.context.scene.collection.objects.link(o)
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = A([w.co[:] for w in me.vertices])
    f = [tuple(q.vertices) for q in me.polygons]
    bpy.data.objects.remove(o)
    v[:, 2] += prof / 2
    f = [q for q in f if v[list(q), 2].max() > 1e-5]
    with p.en(c, r):
        p.agrega(v, f, mat, umbral=30)


def hojas(p, pos, nor, dirs, largo, ancho, mat, rnd, volumen=None, mezcla=.6, pliegue=.35):
    """
    Hojas reales de dos triángulos (pos = arranque, nor = normal de la hoja, dirs = hacia dónde crece).
    Mitad dobladas por la nervadura y mitad con la punta vencida. volumen: normal de la copa, para que sombree como masa.
    """
    m = uni(nor)
    t = uni(dirs - m * (dirs * m).sum(1, keepdims=True))
    s = np.cross(m, t)
    n = len(pos)
    L = (largo * rnd.uniform(.72, 1.22, n))[:, None]
    W = (ancho * rnd.uniform(.78, 1.18, n))[:, None] / 2
    a = rnd.uniform(.36, .50, n)[:, None]
    d = W * pliegue * 2
    tipo = rnd.random(n) < .5
    b0 = pos
    izq = pos + t * L * a + s * W + m * np.where(tipo[:, None], d, d * .4)
    der = pos + t * L * a - s * W + m * np.where(tipo[:, None], d, d * .4)
    pta = pos + t * L - m * np.where(tipo[:, None], 0, d * 1.3)
    v = np.stack([b0, der, pta, izq], 1).reshape(-1, 3)
    f = []
    for i in range(n):
        k = 4 * i
        f += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if tipo[i] else [(k, k + 1, k + 3), (k + 1, k + 2, k + 3)]
    if volumen is None:
        nv = np.repeat(m, 4, 0)
    else:
        w = np.stack([m, m - s * .55, m + t * .3, m + s * .55], 1).reshape(-1, 3)
        nv = uni(np.repeat(uni(volumen), 4, 0) * mezcla + uni(w) * (1 - mezcla))
    p.agrega(v, f, mat, nv=nv)


def esferico(rnd, n):
    return uni(rnd.normal(size=(n, 3)))


def bulto(p, c, e, mat, rnd, nu=7, nv=4, rug=.17):
    """Masa interior del follaje: elipsoide irregular de pocos polígonos."""
    q = Pieza.__new__(Pieza)
    Pieza.__init__(q, '_b', padre=p)
    p.hijos.pop()
    q.esfera((0, 0, 0), 1, mat, nu, nv)
    v = np.concatenate(q.V) * (1 + rug * rnd.uniform(-1, 1, (q.nv, 1))) * e
    p.agrega(v + A(c), q.F, mat, umbral=12)                                                  # facetado: entre las hojas se lee como follaje


# ---------- vegetación ----------
def copa(p, C, E, n, largo, ancho, rnd, mat='hoja', centro=None, flor=0, interior=.72, radio=(.76, 1.05)):
    """Copa por racimos: centros C y semiejes E. Solo se siembran hojas que se ven desde afuera."""
    C, E = A(C, float), A(E, float)
    if centro is None:
        centro = C.mean(0)
    for c, e in zip(C, E):
        if interior:
            bulto(p, c, e * interior, mat, rnd)
    pes = (E[:, 0] * E[:, 1] + E[:, 1] * E[:, 2] + E[:, 0] * E[:, 2])
    pes /= pes.sum()
    P, V = [], []
    while len(P) < n:
        i = rnd.choice(len(C), p=pes)
        d = esferico(rnd, 1)[0]
        q = C[i] + d * E[i] * rnd.uniform(*radio)
        if any(np.linalg.norm((q - C[j]) / E[j]) < .84 for j in range(len(C)) if j != i):
            continue
        g = uni(d / E[i])
        if g @ uni(q - centro) < -.15:
            continue
        P.append(q)
        V.append(g)
    P, V = A(P), A(V)
    nor = uni(V + esferico(rnd, n) * .62 + A([0, .25, 0]))
    dirs = esferico(rnd, n) + V * .55 + A([0, -.25, 0])
    vol = uni(V * .75 + uni(P - centro) * .45 + A([0, .15, 0]))
    k = int(n * flor)
    hojas(p, P[k:], nor[k:], dirs[k:], largo, ancho, mat, rnd, vol[k:])
    return P[:k], V[:k], vol[:k]


def arbol1():
    """Jacaranda joven: tronco sinuoso que se abre en cinco ramas y copa redonda de racimos, con algunas flores."""
    p = Pieza('arbol1')
    rnd = np.random.default_rng(11)
    B = 'cabello'
    p.tubo([(0, -.02, 0), (.012, .10, .008), (.05, .36, .02), (.02, .66, .05), (-.01, .92, .02)], [.135, .088, .074, .068, .060], B, 7, 2, tapas=False)
    for a in (20, 100, 170, 250, 320):                                                       # raíces que abren la base
        d = A([sen(math.radians(a)), 0, cos(math.radians(a))])
        p.tubo([d * .05 + A([.01, .15, 0]), d * .115 + A([0, .045, 0]), d * .20 + A([0, -.015, 0])], [.045, .038, .012], B, 5, tapas=False)
    R = [((-.02, .84, .02), (-.22, 1.08, .06), (-.52, 1.38, .14)), ((0, .88, .02), (.20, 1.12, -.05), (.50, 1.36, -.10)), ((0, .80, .04), (.10, 1.05, .22), (.14, 1.40, .48)),
         ((0, .86, .01), (-.06, 1.10, -.20), (-.12, 1.38, -.48)), ((-.01, .90, .02), (.02, 1.25, .03), (.05, 1.75, .02))]
    for a, b, c in R:
        p.tubo([a, b, c], [.050, .036, .020], B, 5, 2, tapas=False)
        d = uni(A(c) - A(b))
        for s in (-1, 1):
            e = A(b) + d * .12
            p.tubo([e, e + d * .16 + np.cross(d, (0, 1, .2)) * s * .20 + A([0, .16, 0])], [.024, .010], B, 4, tapas=False)
    C = [(-.56, 1.50, .16), (.50, 1.58, -.12), (.18, 1.54, .50), (-.12, 1.58, -.50), (.06, 2.14, .02), (-.34, 1.98, -.16), (.40, 1.96, .20), (-.20, 1.88, .40), (.24, 1.90, -.40)]
    E = [(.40, .32, .38), (.42, .34, .40), (.42, .31, .38), (.40, .33, .36), (.46, .38, .44), (.40, .36, .38), (.38, .34, .38), (.38, .34, .36), (.38, .34, .36)]
    P, V, vol = copa(p, C, E, 860, .180, .098, rnd, centro=A([0, 1.60, 0]), flor=.12)
    # ramilletes de jacaranda: florecen en marzo, el mes del ejemplo
    k = len(P)
    hojas(p, P + V * .025, uni(V + esferico(rnd, k) * .5), esferico(rnd, k), .105, .085, 'azulClaro', rnd, vol, .5, .5)


def arbol2():
    """Ciprés esbelto: silueta de llama con lóbulos y follaje que sube."""
    p = Pieza('arbol2')
    rnd = np.random.default_rng(5)
    B = 'cabello'
    p.tubo([(0, -.02, 0), (.006, .10, 0), (.015, .40, .01), (0, .9, 0), (0, 1.9, 0)], [.105, .066, .055, .045, .015], B, 7, 2, tapas=False)
    for a in (40, 130, 215, 300):
        d = A([sen(math.radians(a)), 0, cos(math.radians(a))])
        p.tubo([d * .035 + A([0, .12, 0]), d * .085 + A([0, .035, 0]), d * .15 + A([0, -.015, 0])], [.034, .028, .010], B, 5, tapas=False)
    for i, a in enumerate((10, 85, 150, 225, 300)):                                          # ramas bajas que asoman
        d = A([sen(math.radians(a)), 0, cos(math.radians(a))])
        y = .34 + .035 * i
        p.tubo([(0.01, y, 0), d * .12 + A([0, y + .10, 0]), d * .20 + A([0, y + .30, 0])], [.024, .018, .010], B, 4, tapas=False)
    Y = np.linspace(0, 1, 60)
    def r(y, a):
        t = (y - .42) / 2.56
        b = .43 * (max(0, t) ** .42) * (max(0, 1 - t) ** .72) * 1.42
        return b * (1 + .10 * sen(3 * a + y * 2.1) + .07 * sen(5 * a - y * 5.3 + 1) + .05 * sen(9.5 * y + 2 * a))
    nu, nv = 9, 9
    v, f = [], []
    for i in range(nv + 1):
        y = .42 + 2.50 * i / nv
        for j in range(nu):
            a = 2 * pi * (j + .5 * (i % 2)) / nu
            q = r(y, a) * .80 + (.01 if i in (0, nv) else 0)
            v.append((q * sen(a) + .02 * sen(y * 2), y, q * cos(a)))
    for i in range(nv):
        for j in range(nu):
            f.append((i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j))
    f.append(tuple(reversed(range(nu))))
    p.agrega(v, f, 'hoja', umbral=80)
    n = 960
    ys, an = [], []
    while len(ys) < n:
        y, a = .40 + 2.56 * rnd.random(), rnd.uniform(0, 2 * pi)
        if rnd.random() < (r(y, a) + .05) / .55:
            ys.append(y)
            an.append(a)
    ys, an = A(ys), A(an)
    rr = A([r(y, a) for y, a in zip(ys, an)]) * rnd.uniform(.80, 1.03, n)
    d = np.stack([np.sin(an), 0 * an, np.cos(an)], 1)
    P = d * rr[:, None] + np.stack([.02 * np.sin(ys * 2), ys - .05, 0 * ys], 1)
    pend = A([(r(y + .06, a) - r(y - .06, a)) / .12 for y, a in zip(ys, an)])
    V = uni(d - A([0, 1, 0]) * np.clip(pend, -1.6, 1.6)[:, None])
    nor = uni(V + esferico(rnd, n) * .55)
    hojas(p, P, nor, A([0, 1.0, 0]) + d * .45 + esferico(rnd, n) * .50, .185, .070, 'hoja', rnd, uni(V + A([0, .12, 0])), .6)


def agave():
    """Roseta de pencas acanaladas y curvas, con púa terminal y dientes en el borde."""
    p = Pieza('agave')
    rnd = np.random.default_rng(3)
    n = 24
    for i in range(n):
        t = i / (n - 1)                                                                      # 0 = penca exterior, 1 = cogollo
        az = i * 137.5 + rnd.uniform(-7, 7)
        L = .66 - .20 * t + rnd.uniform(-.03, .03)
        w = .085 - .030 * t
        e0 = 12 + 66 * t ** .85                                                              # elevación al arrancar
        seg = 5
        cur = (26 - 20 * t) * (1 if t > .25 else .5)
        P, e = [A([0, .03 + .10 * t, .025])], math.radians(e0 + 16)
        for k in range(seg):
            e += math.radians(-cur * .55 if k < 2 else cur * .42) + .0
            P.append(P[-1] + A([0, sen(e), cos(e)]) * L / seg)
        T = uni(np.gradient(A(P), axis=0))
        v, f = [], []
        W = [w * .62, w * .88, w, w * .86, w * .52, .006]
        G = [.030, .030, .026, .020, .013, .005]
        for k in range(seg + 1):
            u = A([0, T[k][2], -T[k][1]])                                                    # hacia el haz
            c = P[k]
            v += [c + A([-W[k], 0, 0]) + u * W[k] * .42, c - u * 0 + u * G[k] * .25, c + A([W[k], 0, 0]) + u * W[k] * .42, c - u * G[k]]
        for k in range(seg):
            for j in range(4):
                a, b = 4 * k + j, 4 * k + (j + 1) % 4
                f.append((a, b, b + 4, a + 4))
        with p.en((0, 0, 0), (0, az, 0)):
            p.agrega(v, f, 'hoja', umbral=75)
            q, d = P[-1], T[-1]
            p.tubo([q - d * .012, q + d * .055], [.0085, .0008], 'cabello', 4, tapas=False)
            for k in range(1, seg):
                for s in (0, 2):
                    if (k + i + s) % 2 and t < .85:
                        b = A(v[4 * k + s])
                        o = A([(s - 1), .35, .25])
                        p.agrega([b - T[k] * .012, b + T[k] * .012, b + o * .022, b - A([(s - 1) * .006, .008, 0])], [(0, 1, 2), (1, 3, 2), (3, 0, 2)] if s == 2 else [(1, 0, 2), (3, 1, 2), (0, 3, 2)], 'cabello', umbral=1)
    p.torno([(.075, 0), (.07, .05), (.04, .12), (0, .14)], 'hoja', 8)


# ---------- mobiliario ----------
def voluta(vueltas=1.35, r0=.13, r1=.02, n=14, fase=0, s=1):
    """Espiral en el plano xy que arranca en (0,0) y se enrolla."""
    P = []
    for i in range(n + 1):
        t = i / n
        a = fase + s * 2 * pi * vueltas * t
        r = r0 * (1 - t) + r1 * t
        P.append(A([r * cos(a), r * sen(a), 0]))
    P = A(P)
    return P - P[0]


def farol():
    """Farol de hierro colado: pedestal moldurado, fuste acanalado, ménsula con voluta y linterna hexagonal colgante."""
    p = Pieza('farol')
    G = 'grafito'
    p.torno([(.20, 0), (.20, .05), (.185, .065), (.185, .10), (.15, .12), (.135, .16), (.135, .40), (.155, .43), (.155, .47), (.11, .50), (.085, .56)], G, 8, umbral=25, a0=22.5)
    for i in range(4):
        with p.en((0, 0, 0), (0, 90 * i, 0)):
            p.extru(rrect(.066, .17, .012, 1), .012, G, .005, (0, .28, .124))                # tableros del pedestal
            perno(p, (.13, .05, .13), .016, 'y', 'acero', 6)
    estriado(p, [(.066, .55), (.050, 2.30)], 8, .009, G)
    for y, R, r in ((.565, .072, .018), (.62, .066, .010), (1.40, .056, .012), (2.30, .056, .016), (2.36, .050, .010)):
        p.toro((0, y, 0), R, r, G if r > .011 else 'laton', 14, 5)
    p.torno([(.048, 2.30), (.048, 2.62), (.066, 2.65), (.066, 2.68), (.030, 2.71), (.030, 2.74), (.052, 2.79), (.050, 2.83), (.012, 2.89), (.004, 2.99), (0, 2.995)], G, 10)
    # ménsula: brazo principal, voluta inferior y remate
    with p.en((0, 0, 0), (0, -90, 0)):                                                       # x local -> +z
        p.tubo([(.03, 2.58, 0), (.20, 2.70, 0), (.40, 2.70, 0), (.54, 2.62, 0)], [.024, .022, .020, .016], G, 7, 3)
        V = voluta(1.15, .115, .018, 13, math.radians(200), -1)
        p.tubo(V + A([.045, 2.34, 0]), [.017, .015, .010], G, 6)
        p.tubo([(.048, 2.36, 0), (.20, 2.44, 0), (.33, 2.56, 0), (.36, 2.69, 0)], [.015, .014, .011], G, 6, 3)
        V = voluta(1.1, .058, .012, 11, math.radians(-100), 1)
        p.tubo(V + A([.54, 2.62, 0]), [.016, .012, .008], G, 6)
        p.esfera((.36, 2.725, 0), (.024, .024, .024), 'laton', 8, 5)
    X = (0, 0, .47)
    with p.en(X):
        p.toro((0, 2.625, 0), .026, .007, 'laton', 10, 5, 'z', giro=(0, 90, 0))
        p.torno([(.016, 2.52), (.022, 2.555), (.012, 2.60), (0, 2.605)], 'laton', 8)
        p.torno([(.205, 2.285), (.215, 2.30), (.165, 2.345), (.10, 2.44), (.060, 2.47), (.060, 2.50), (.035, 2.525), (0, 2.53)], G, 6, umbral=20, a0=30)
        p.torno([(0, 2.284), (.205, 2.285)], 'blanco', 6, umbral=20, a0=30)
        for i in range(6):
            a = math.radians(60 * i + 30)
            t = A([sen(a), 0, cos(a)])
            varilla(p, t * .100 + A([0, 1.90, 0]), t * .176 + A([0, 2.29, 0]), .0095, G, 5, False)
            p.esfera(t * .198 + A([0, 2.30, 0]), .014, 'laton', 6, 4)
            b = math.radians(60 * i + 90)
            u = A([sen(b), 0, cos(b)])
            q = [t * .096 + A([0, 1.905, 0]), u * .096 + A([0, 1.905, 0]), u * .172 + A([0, 2.285, 0]), t * .172 + A([0, 2.285, 0])]
            p.agrega(q, [(0, 1, 2, 3)], 'vidrio')
        p.torno([(0, 1.815), (.012, 1.82), (.018, 1.84), (.030, 1.855), (.060, 1.87), (.112, 1.885), (.118, 1.90), (.108, 1.915), (0, 1.915)], G, 6, umbral=20, a0=30)
        p.esfera((0, 1.808, 0), .015, 'laton', 6, 4)
        p.torno([(.034, 1.915), (.034, 1.96), (.024, 1.97)], 'laton', 8)
        p.torno([(.024, 1.965), (.058, 2.03), (.066, 2.08), (.050, 2.145), (0, 2.18)], 'luzBlanca', 10, umbral=80)


def banca():
    """Banca de parque: costados de hierro con volutas y tablones de madera atornillados."""
    p = Pieza('banca')
    G = 'grafito'
    for s in (-1, 1):
        with p.en((s * .84, 0, 0), (0, -90, 0)):                                             # plano xy local = costado (x local -> +z)
            p.tubo([(.30, .03, 0), (.265, .16, 0), (.285, .32, 0), (.33, .44, 0)], [.024, .020, .019, .022], G, 6, 3, aplanar=1.35)
            p.tubo([(-.34, .03, 0), (-.25, .18, 0), (-.20, .34, 0), (-.215, .47, 0), (-.29, .72, 0), (-.37, .98, 0)], [.024, .020, .020, .021, .018, .015], G, 6, 3, aplanar=1.35)
            p.tubo([(-.21, .435, 0), (0, .405, 0), (.20, .425, 0), (.34, .445, 0)], .019, G, 6, 3, aplanar=1.5)
            p.tubo([(-.262, .66, 0), (-.05, .69, 0), (.17, .69, 0), (.31, .655, 0), (.345, .56, 0), (.33, .44, 0)], [.016, .019, .022, .022, .018, .016], G, 6, 3, aplanar=1.6)
            V = voluta(1.2, .085, .015, 12, math.radians(80), -1)
            p.tubo(V + A([.02, .385, 0]), [.015, .012, .009], G, 5, aplanar=1.3)
            p.tubo([(-.232, .16, 0), (-.10, .19, 0), (.04, .20, 0), (.258, .15, 0)], .013, G, 5, 2)
            for x in (.30, -.34):
                p.caja((x, .014, 0), (.10, .028, .075), G, .008)
                perno(p, (x + .03, .028, 0), .011, 'y', 'acero', 6)
    def tablon(c, s, r):
        p.caja(c, s, 'madera', .009, 1, r)
        with p.en(c, r):
            for x in (-.84, .84):
                perno(p, (x, s[1] / 2, 0), .0125, 'y', 'laton', 7)
    for i in range(5):
        t = i / 4
        z = .315 - i * .128
        y = .468 - .022 * sen(pi * min(1, t * 1.1)) - .004 * i
        tablon((0, y, z), (1.86, .030, .100), (9 - 16 * t, 0, 0) if i else (12, 0, 0))
    for i, (y, z) in enumerate(((.585, -.222), (.715, -.262), (.845, -.302), (.965, -.340))):
        tablon((0, y, z), (1.86, .026, .100), (73.0, 0, 0))
    varilla(p, (-.84, .19, -.02), (.84, .19, -.02), .012, G, 6)


def buzon():
    """Buzón de correo de pie: cuerpo laqueado de techo curvo, boca con visera, puerta con bisagras y placa con sobre."""
    p = Pieza('buzon')
    w, h, d = .60, 1.02, .50
    y0 = .22
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.caja((sx * .225, 0, sz * .175), (.055, y0 + .02, .055), 'grafito', .008, base=True)
            p.cil((sx * .225, 0, sz * .175), .05, .016, 'grafito', 10, .005)
            perno(p, (sx * .225 + sx * .034, .016, sz * .175), .009, 'y', 'acero', 6)
    P = [(-w / 2, y0), (w / 2, y0)] + [(w / 2 * cos(a), y0 + h - .245 + .245 * sen(a)) for a in np.linspace(0, pi, 15)]
    p.extru(P, d, 'azul', .022, (0, 0, -d / 2), seg=2)
    def cincho(k):                                                                           # contorno del cuerpo crecido k
        r = w / 2 + k
        return [(-r, y0), (r, y0)] + [(r * cos(a), y0 + h - .245 + (.245 + k) * sen(a)) for a in np.linspace(0, pi, 15)]
    for z in (-.258, .216):
        p.extru([cincho(.014), cincho(-.022)], .042, 'azulProfundo', .007, (0, 0, z))
    p.caja((0, y0 + .012, 0), (w + .03, .045, d + .03), 'azulProfundo', .012)
    zf = d / 2
    # boca con visera y tapa abatible
    p.caja((0, .985, zf + .004), (.43, .115, .022), 'acero', .010)
    p.caja((0, .978, zf + .012), (.36, .052, .012), 'goma', .004)
    p.extru([(0, 0), (.085, -.018), (.085, -.004), (0, .035)], .45, 'acero', .004, (-.225, 1.035, zf + .008), 'zy')
    p.caja((0, .995, zf + .026), (.35, .040, .012), 'acero', .005, 1, (-24, 0, 0))
    varilla(p, (-.185, 1.016, zf + .020), (.185, 1.016, zf + .020), .008, 'acero', 6)
    # puerta de recolección
    p.extru([rrect(.47, .52, .03, 3), rrect(.41, .46, .02, 3)], .014, 'azulProfundo', .005, (0, .625, zf - .002))
    p.extru(rrect(.40, .45, .02, 3), .010, 'azul', .004, (0, .625, zf - .002))
    for y in (.47, .78):
        p.cil((-.245, y - .035, zf + .010), .014, .07, 'acero', 8, .003)
        p.caja((-.212, y, zf + .013), (.055, .05, .008), 'acero', .003)
        perno(p, (-.205, y, zf + .017), .008, 'z', 'laton', 6)
    p.cil((.165, .60, zf + .006), .026, .014, 'laton', 12, .004, 'z')
    p.caja((.165, .60, zf + .021), (.006, .022, .004), 'goma', 0)
    p.tubo([(.165, .665, zf + .006), (.165, .67, zf + .04), (.165, .74, zf + .04), (.165, .745, zf + .006)], .009, 'acero', 6, 2)
    # placa con sobre en relieve
    p.extru(rrect(.23, .155, .016, 3), .010, 'blanco', .003, (-.045, .70, zf + .007))
    with p.en((-.045, .70, zf + .017)):
        cinta(p, [(-.085, -.052), (.085, -.052), (.085, .052), (-.085, .052)], .010, .004, 'azul', cerrado=True)
        cinta(p, [(-.082, .048), (0, -.012), (.082, .048)], .010, .004, 'azul')
    for i, (q, m) in enumerate(((.17, 'blanco'), (.17, 'blanco'), (.11, 'esmeraldaClara'))):
        p.caja((-.045 - (.17 - q) / 2, .53 - i * .034, zf + .010), (q, .011, .006), m, .002)
    for x in (-.17, .08):
        for y in (.76, .64):
            perno(p, (x, y, zf + .010), .006, 'z', 'acero', 6)
    p.torno([(.036, 0), (.036, .012), (.014, .02), (.014, .045), (.022, .062), (0, .078)], 'laton', 10, (0, y0 + h + .012, 0))


# ---------- mercancías menudas ----------
def lata(p, x, y, z, mat, r=.055, h=.15, tapa='acero', faja='blanco'):
    p.torno([(0, 0), (r, 0), (r, .008), (r * .95, .014), (r * .95, h * .28)], tapa, 10, (x, y, z), umbral=50)
    p.torno([(r * .97, h * .14), (r * .97, h * .86)], mat, 10, (x, y, z))
    p.torno([(r * .985, h * .36), (r * .985, h * .62)], faja, 10, (x, y, z))
    p.torno([(r * .95, h * .86), (r, h - .008), (r, h), (r * .88, h), (r * .86, h - .006), (0, h - .006)], tapa, 10, (x, y, z), umbral=50)


def frasco(p, x, y, z, mat, r=.06, h=.17, tapa='laton'):
    p.torno([(0, 0), (r * .9, 0), (r, .014), (r, h * .66), (r * .72, h * .80), (r * .72, h * .84)], mat, 10, (x, y, z), umbral=60)
    p.torno([(r * .80, h * .82), (r * .80, h * .98), (r * .72, h), (0, h)], tapa, 10, (x, y, z), umbral=50)
    p.torno([(r * 1.015, h * .20), (r * 1.015, h * .52)], 'papel', 10, (x, y, z), arco=150, a0=-75)


def botella(p, x, y, z, mat, r=.042, h=.30, tapa='blanco'):
    p.torno([(0, 0), (r * .9, 0), (r, .012), (r, h * .52), (r * .42, h * .74), (r * .36, h * .92)], mat, 10, (x, y, z), umbral=60)
    p.torno([(r * .46, h * .90), (r * .46, h), (0, h)], tapa, 8, (x, y, z), umbral=50)
    p.torno([(r * 1.02, h * .14), (r * 1.02, h * .42)], 'papel', 10, (x, y, z), umbral=60)


def cajita(p, x, y, z, s, mat, faja, giro=0):
    with p.en((x, y, z), (0, giro, 0)):
        p.caja((0, 0, 0), s, mat, .006, base=True)
        p.caja((0, s[1] * .56, s[2] / 2), (s[0] * .80, s[1] * .42, .004), faja, 0)
        p.caja((0, s[1] * .22, s[2] / 2), (s[0] * .46, s[1] * .08, .004), faja, 0)


def concha(p, x, y, z, mat, r=.062, giro=0):
    """Pan dulce: panecillo con costra en gajos."""
    with p.en((x, y, z), (0, giro, 0)):
        p.torno([(r * .8, 0), (r, r * .22), (r * .96, r * .42)], 'carton', 12, umbral=80)
        n = 12
        v, f = [], []
        for i, t in enumerate((.42, .66, .86)):
            for j in range(n):
                a = 2 * pi * j / n
                q = r * (1.0, .82, .46)[i] * (1 if j % 2 else .93)
                v.append((q * sen(a), r * t * (1 if j % 2 else .93), q * cos(a)))
        for i in range(2):
            for j in range(n):
                f.append((i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j))
        v.append((0, r * .92, 0))
        f += [(2 * n + j, 2 * n + (j + 1) % n, 3 * n) for j in range(n)]
        p.agrega(v, f, mat, umbral=28)


# ---------- comercio ----------
def mostrador():
    """Mostrador de tienda: cubierta de tablones con canto torneado y filo de latón, vitrina iluminada con mercancía y cajones al frente del tendero."""
    p = Pieza('mostrador')
    W, D, H = 3.4, 1.1, 1.15
    # zócalo, piso y niveladores
    p.caja((0, .02, -.01), (W - .22, .10, D - .24), 'grafito', .012, base=True)
    for x in (-1.45, -.5, .5, 1.45):
        for z in (-.36, .36):
            p.cil((x, 0, z), .035, .03, 'acero', 8, .006)
    p.caja((0, .115, 0), (W - .12, .045, D - .12), 'madera', .012, base=True)
    p.caja((0, .135, D / 2 - .058), (W - .10, .014, .012), 'laton', .003)
    # costados: marco con tablero hundido
    for s in (-1, 1):
        x = s * (W / 2 - .085)
        p.extru([rrect(D - .12, .92, .01, 1), rrect(D - .34, .70, .02, 2)], .055, 'madera', .008, (x - .0275, .62, 0), 'zy')
        p.caja((x - s * .004, .62, 0), (.030, .74, D - .32), 'azul', .004)
        for z in (-.40, .40):
            for y in (.22, 1.02):
                perno(p, (x + s * .0275, y, z), .012, 'x', 'laton', 7, giro=(0, 0, 0) if s > 0 else (0, 180, 0))
    # cubierta: cuatro tablones y canto de media caña
    y = H - .075
    for i in range(4):
        z = -.55 + .1325 + i * .262
        p.caja((0, y + .0375, z - .004), (W, .075, .2585), 'madera', .011)
    p.torno([(.0375, 0), (.0375, W)], 'madera', 12, (-W / 2, y + .0375, D / 2 - .038), 'x', arco=360)
    for s in (-1, 1):
        p.cil((s * W / 2 - (.012 if s > 0 else 0), y + .0375, D / 2 - .038), .0375, .012, 'laton', 12, .003, 'x')
    p.caja((0, y - .016, .005), (W - .07, .032, D - .08), 'madera', .008)
    p.caja((0, y - .012, D / 2 - .040), (W - .06, .012, .012), 'laton', .003)
    # división entre vitrina y frente de tablones
    zf = D / 2 - .06
    xa, xb, xc = -W / 2 + .125, .56, W / 2 - .125
    for x in (xa - .004, xb, xc + .004):
        p.caja((x, .16, zf - .025), (.07, .885, .055), 'madera', .010, base=True)
    p.caja((xb, .16, -.02), (.035, .885, D - .22), 'madera', .006, base=True)
    # frente derecho: tablones machihembrados con marco azul y escudo de la tienda
    n = 7
    a0, a1 = xb + .035, xc - .035
    for i in range(n):
        w = (a1 - a0) / n
        p.caja((a0 + w * (i + .5), .165, zf - .045), (w - .003, .875, .028), 'madera', .009, base=True)
    p.extru([rrect(a1 - a0 + .002, .872, .004, 1), rrect(a1 - a0 - .15, .872 - .15, .03, 2)], .022, 'azul', .006, ((a0 + a1) / 2, .60, zf - .034))
    for x in (a0 + .038, a1 - .038):
        for q in (.20, 1.0):
            perno(p, (x, q, zf - .012), .012, 'z', 'laton', 7)
    with p.en(((a0 + a1) / 2, .61, zf - .032)):
        p.torno([(.205, 0), (.205, .012), (.19, .022), (.175, .022), (.170, .012), (0, .012)], 'laton', 28, eje='z', umbral=35)
        p.torno([(.168, .013), (0, .0132)], 'azulProfundo', 28, eje='z')
        with p.en((0, -.008, .013), esc=(1.25, 1.25, 1)):                                      # canasta de mandado en relieve
            cinta(p, [(-.078, .000), (-.056, -.085), (.056, -.085), (.078, .000)], .016, .012, 'blanco')
            p.caja((0, .004, .008), (.18, .020, .016), 'blanco', .004)
            for x in (-.030, 0, .030):
                cinta(p, [(x, -.002), (x * .8, -.082)], .011, .010, 'blanco')
            for q in (-.03, -.058):
                cinta(p, [(-.066, q), (.066, q)], .009, .009, 'blanco')
            cinta(p, [(-.062, .012), (-.045, .070), (0, .092), (.045, .070), (.062, .012)], .013, .012, 'laton', 2)
    # vitrina: marco, vidrio, repisa y tira de luz
    p.extru([rrect(xb - xa - .062, .872, .004, 1), rrect(xb - xa - .13, .872 - .07, .02, 2)], .030, 'grafitoMedio', .006, ((xa + xb) / 2, .60, zf - .040))
    va, vb = xa + .066, xb - .066
    p.agrega([(va, .20, zf - .028), (vb, .20, zf - .028), (vb, 1.005, zf - .028), (va, 1.005, zf - .028)], [(0, 1, 2, 3)], 'vidrio')
    p.caja(((va + vb) / 2, 1.022, zf - .062), (vb - va, .018, .026), 'acero', .003)
    p.caja(((va + vb) / 2, 1.011, zf - .062), (vb - va - .04, .008, .018), 'luzBlanca', 0)
    p.caja(((va + vb) / 2, .60, -.40), (vb - va + .14, .88, .02), 'blanco', 0)                 # fondo
    p.caja(((va + vb) / 2, .595, .02), (vb - va + .10, .018, .80), 'madera', .004)
    p.caja(((va + vb) / 2, .595, .425), (vb - va + .10, .026, .012), 'laton', .003)
    for x in (va + .2, (va + vb) / 2, vb - .2):
        p.extru([(-.02, 0), (.12, 0), (-.02, -.10)], .012, 'acero', .002, (x - .006, .586, -.36), 'zy')
    y1, y2 = .160, .604
    # nivel alto: frascos de dulces, pan y latas
    for i, m in enumerate(('esmeraldaClara', 'azulClaro', 'laton', 'esmeralda', 'azul')):
        frasco(p, va + .10 + i * .150, y2, .05 + .02 * (i % 2), m, .064, .23, 'acero' if m == 'laton' else 'laton')
    p.caja((.22, y2, .20), (.46, .014, .26), 'acero', .004, base=True)                       # charola de conchas
    for i in range(6):
        concha(p, .09 + (i % 3) * .135, y2 + .014, .14 + (i // 3) * .13, ('blanco', 'madera', 'esmeraldaClara')[(i * 2 + i // 3) % 3], .062, i * 23)
    for i in range(3):
        lata(p, -.66 + i * .125, y2, .30, ('azul', 'esmeralda', 'azulProfundo')[i], .055, .15)
    lata(p, -.60, y2 + .15, .30, 'esmeralda', .055, .15)
    for i in range(3):
        cajita(p, -1.33 + i * .165, y2, .28, (.14, .20 - .03 * (i % 2), .10), ('blanco', 'azul', 'esmeralda')[i], ('azul', 'blanco', 'blanco')[i], (-6, 4, -3)[i])
    # nivel bajo: botellas, costales y cajas
    for i in range(6):
        botella(p, va + .09 + (i % 3) * .115, y1, .30 - (i // 3) * .13, ('esmeralda', 'vidrioAzul', 'azulProfundo')[i % 3] if i % 3 != 1 else 'azulClaro', .046, .33)
    for i, (x, m, f_) in enumerate(((-.78, 'azul', 'blanco'), (-.53, 'blanco', 'azul'), (-.655, 'esmeralda', 'blanco'))):
        cajita(p, x, y1 + (.17 if i == 2 else 0), .24, (.22, .17, .20), m, f_, (3, -4, 8)[i])
    for i, x in enumerate((-.24, .02)):                                                      # costales de tela con doblez
        with p.en((x, y1, .20 - i * .03), (0, 10 - 22 * i, 0)):
            p.torno([(.075, 0), (.110, .03), (.118, .11), (.105, .19), (.112, .215), (.125, .205), (.128, .225), (.112, .245), (.092, .232), (.080, .215)], ('tela', 'carton')[i], 12, umbral=70)
            p.torno([(.092, .212), (.05, .238), (0, .246)], ('madera', 'esmeraldaClara')[i], 12, umbral=80)
    for i in range(4):
        lata(p, .22 + (i % 2) * .13, y1 + (i // 2) * .15, .27, ('azulClaro', 'azul', 'esmeralda', 'blanco')[i], .058, .15, faja='blanco' if i != 3 else 'azul')
    # reverso: cajones del tendero
    zb = -D / 2 + .065
    p.caja((0, .60, zb + .03), (W - .24, .88, .02), 'madera', .004)
    for i, x in enumerate((-1.18, -.40, .40, 1.18)):
        for y_, h_ in ((.90, .22), (.52, .46)):
            p.caja((x, y_, zb + .010), (.74, h_, .032), 'madera', .009)
            p.caja((x, y_ + h_ / 2 - .07, zb - .012), (.13, .022, .014), 'laton', .005)
            for s in (-1, 1):
                p.caja((x + s * .05, y_ + h_ / 2 - .07, zb - .004), (.014, .016, .024), 'laton', .003)


def registradora():
    """Caja registradora de manivela: cuerpo laqueado, teclas redondas, visor, cajón con jaladera y tira de papel."""
    p = Pieza('registradora')
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.cil((sx * .55, 0, sz * .36), .05, .045, 'goma', 10, .010, r2=.042)
    # base y cajón
    p.caja((0, .035, 0), (1.30, .045, .96), 'laton', .014, 2, base=True)
    p.caja((0, .07, -.01), (1.22, .235, .88), 'azulProfundo', .022, 2, base=True)
    p.caja((0, .185, .432), (1.06, .175, .040), 'azul', .012, 2)
    p.extru([rrect(1.10, .215, .02, 2), rrect(1.04, .155, .014, 2)], .016, 'laton', .005, (0, .185, .426))
    p.tubo([(-.13, .185, .45), (-.12, .180, .495), (0, .176, .510), (.12, .180, .495), (.13, .185, .45)], .013, 'laton', 7, 2)
    for s in (-1, 1):
        p.cil((s * .13, .185, .449), .024, .010, 'laton', 10, .003, 'z')
    p.cil((.40, .185, .449), .022, .010, 'laton', 12, .003, 'z')
    p.caja((.40, .185, .460), (.005, .022, .003), 'goma', 0)
    p.caja((0, .300, 0), (1.26, .030, .92), 'laton', .010, base=True)
    # cuerpo: perfil lateral continuo
    curva = catmull([(.40, .40, 0), (.30, .455, 0), (.16, .565, 0), (.06, .70, 0), (.02, .82, 0), (-.03, .88, 0)], 3)[:, :2]
    perfil = [(-.40, .325), (.42, .325), (.42, .375)] + [tuple(q) for q in curva] + [(-.34, .88), (-.385, .855), (-.40, .81)]
    p.extru(perfil, 1.04, 'azul', .016, (-.52, 0, 0), 'zy', seg=1, umbral=40)
    fuera = [tuple(q) for q in desplaza(perfil, -.018)]
    for s in (-1, 1):                                                                        # tapas laterales con filo de latón
        p.extru(fuera, .034, 'laton', .008, (s * .537 - .017, 0, 0), 'zy', umbral=40)
        p.extru([tuple(q) for q in desplaza(perfil, .022)], .014, 'azulProfundo', .005, (s * .556 - .007, 0, 0), 'zy', umbral=40)
        for z, y in ((-.33, .39), (-.33, .80), (.33, .375)):
            perno(p, (s * .563, y, z), .014, 'x', 'laton', 7, giro=(0, 0, 0) if s > 0 else (0, 180, 0))
    # teclado: tres hileras escalonadas sobre la curva
    for f_, (z, y) in enumerate(((.335, .432), (.235, .503), (.145, .580))):
        for c in range(6):
            x = -.40 + c * .115
            m = 'esmeralda' if c == 5 and f_ == 2 else 'azulClaro' if c == 5 else 'blanco'
            with p.en((x, y, z), (38, 0, 0)):
                p.cil((0, -.02, 0), .011, .06, 'acero', 6, 0)
                p.torno([(.030, .034), (.038, .040), (.038, .052), (.033, .058)], 'laton', 12, umbral=35)
                p.torno([(.033, .056), (.018, .0535), (0, .0525)], m, 12)
    with p.en((.375, .50, .235), (38, 0, 0)):                                               # barra de total
        p.caja((0, .045, 0), (.13, .036, .28), 'esmeralda', .012, 2)
        p.cil((0, -.02, .08), .012, .05, 'acero', 6, 0)
        p.cil((0, -.02, -.08), .012, .05, 'acero', 6, 0)
        signo_pesos(p, .095, .008, 'blanco', (0, .0625, 0), (-90, 0, 0))
    # placa frontal con filigrana
    p.extru(rrect(.94, .13, .03, 3), .012, 'laton', .004, (0, .752, .047), r=(-14, 0, 0))
    with p.en((0, .752, .060), (-14, 0, 0)):
        p.extru(rrect(.90, .09, .02, 3), .004, 'azulProfundo', .001)
        for s in (-1, 1):
            V = voluta(1.4, .030, .006, 12, math.radians(90 + 90 * s), s)
            cinta(p, [(q[0] + s * .16, q[1]) for q in V], .009, .009, 'laton')
            cinta(p, [(s * .19, -.004), (s * .29, .016), (s * .40, 0)], .009, .009, 'laton', 3)
        signo_pesos(p, .070, .009, 'laton')
    # visor superior con cristal por ambos lados
    p.caja((0, .895, -.19), (.90, .030, .30), 'laton', .010)
    caj = [(-.13, 0), (.13, 0), (.13, .16)] + [(.13 * cos(a), .16 + .09 * sen(a)) for a in np.linspace(0, pi, 9)[1:-1]] + [(-.13, .16)]
    for s in (-1, 1):
        p.extru(caj, .055, 'azul', .012, (s * .40 - .0275, .905, -.19), 'zy', umbral=40)
        p.torno([(.040, 0), (.040, .008), (.028, .014), (0, .016)], 'laton', 14, (s * .4275, 1.045, -.19), 'x', r=(0, 0, 0) if s > 0 else (0, 180, 0))
    techo = [(q[0] * 1.0, q[1]) for q in caj[2:]]
    marco = techo + [(q[0] * .90, q[1] - .012) for q in techo[::-1]]
    p.extru(marco, .75, 'azul', .003, (-.375, .905, -.19), 'zy', umbral=40)
    p.caja((0, .93, -.19), (.75, .05, .25), 'azul', .006)
    for s in (-1, 1):
        z = -.19 + s * .118
        p.agrega([(-.375, .955, z), (.375, .955, z), (.375, 1.07, z), (-.375, 1.07, z)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'vidrio')
    p.caja((0, 1.01, -.19), (.70, .115, .012), 'blanco', .003)
    texto(p, 'GRACIAS', .066, .006, 'azulProfundo', (0, 1.013, -.184))
    texto(p, 'GRACIAS', .066, .006, 'azulProfundo', (0, 1.013, -.196), (0, 180, 0))
    # manivela
    with p.en((.565, .60, -.12)):
        p.torno([(.070, 0), (.070, .016), (.045, .026), (.030, .050), (0, .052)], 'laton', 16, eje='x', umbral=35)
        p.tubo([(.04, 0, 0), (.055, .03, .05), (.060, .10, .16), (.060, .16, .22)], [.016, .014, .012, .012], 'acero', 7, 2)
        p.torno([(.013, 0), (.020, .010), (.034, .035), (.036, .055), (.026, .085), (.0, .096)], 'madera', 12, (.055, .158, .215), 'x', umbral=70)
        p.cil((.05, .158, .215), .018, .012, 'laton', 10, .003, 'x')
    # tira de papel
    p.caja((-.40, .885, -.02), (.17, .020, .05), 'acero', .005)
    p.lamina(lambda u, v: (-.465 + .13 * u, .885 + .17 * v - .02 * v * v, -.02 + .085 * v * v + .0 * u), 1, 7, 'papel', .003)


def mercancia():
    """Caja de cartón corrugado con solapas, cinta de empaque, etiqueta y listón azul con moño."""
    p = Pieza('mercancia')
    s, h, g = .90, .80, .018
    a = s / 2
    # paredes ligeramente abombadas
    def pared(u, v, k):
        x, y = (u - .5) * (s - .012), v * h
        return x, y, a - .016 + .010 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)
    for k in range(4):
        with p.en((0, 0, 0), (0, 90 * k, 0)):
            p.lamina(lambda u, v: pared(u, v, k), 4, 3, 'carton', g)
            p.tubo([(a - .009, .006, a - .009), (a - .009, h - .006, a - .009)], .0095, 'carton', 6)
    p.caja((0, .012, 0), (s - .02, .02, s - .02), 'carton', .004)
    # solapas: dos inferiores y dos superiores con su junta al centro
    for k in (-1, 1):
        p.caja((k * (a / 2 + .002), h - .012, 0), (a - .010, g * .8, s - .012), 'carton', .005)
        p.caja((0, h + .004, k * (a / 2 + .001)), (s - .008, g, a - .006), 'carton', .006, r=(-k * .5, 0, 0))
        p.tubo([(-a + .006, h + .003, k * (a - .006)), (a - .006, h + .003, k * (a - .006))], .010, 'carton', 6)
    top = h + .0135
    # asas troqueladas y etiqueta
    for k in (-1, 1):
        p.extru(rrect(.20, .062, .03, 4), .004, 'cabello', 0, (k * (a - .0015) if k > 0 else -a - .0025, .60, .0), 'zy')
        p.extru([rrect(.225, .087, .04, 4), rrect(.20, .062, .03, 4)], .006, 'carton', .002, (k * a - .003 + k * .002, .60, 0), 'zy')
    with p.en((.245, .27, a + .001)):
        p.caja((0, 0, 0), (.27, .21, .006), 'papel', .002)
        p.caja((-.03, .066, .004), (.17, .026, .004), 'azul', .001)
        p.caja((-.05, .025, .004), (.13, .012, .004), 'grafitoMedio', .001)
        p.caja((-.035, .000, .004), (.16, .012, .004), 'grafitoMedio', .001)
        for i, w in enumerate((.006, .003, .008, .003, .005, .009, .003, .006, .004, .008)):
            p.caja((-.105 + i * .0165, -.055, .004), (w, .052, .004), 'goma', 0)
        p.caja((.095, -.055, .004), (.045, .045, .004), 'esmeralda', .001)
    with p.en((-.27, .22, a + .003)):                                                        # flecha de este lado arriba
        for x in (-.04, .04):
            cinta(p, [(x, -.06), (x, .02)], .018, .003, 'grafitoMedio')
            p.extru([(x - .028, .018), (x + .028, .018), (x, .058)], .003, 'grafitoMedio', 0)
        cinta(p, [(-.075, -.075), (.075, -.075)], .010, .003, 'grafitoMedio')
    # listón
    w, t = .125, .010
    for k in range(4):
        with p.en((0, 0, 0), (0, 90 * k, 0)):
            p.lamina(lambda u, v: ((u - .5) * w, .004 + v * (top - .004), a + .006 + .010 * (1 - (2 * v - 1) ** 2)), 1, 3, 'azul', t)
            p.lamina(lambda u, v: ((u - .5) * w, top + .004 + .006 * v, a + .008 - v * a), 1, 2, 'azul', t)
    def lazo(u, v, k, ab, L, W):
        q = 2 * pi * u
        r = L * (1 - cos(q)) / 2
        y = .075 * sen(q) * (1 - .25 * cos(q)) + .075 + .055 * (1 - cos(q)) / 2
        an = W * (.40 + .60 * sen(pi * u) ** .7)
        z = (v - .5) * an
        th = math.radians(ab)
        return k * r * cos(th) - z * sen(th), y * .9, r * sen(th) + z * cos(th)
    with p.en((0, top + .008, 0)):
        for k, ab in ((1, 14), (-1, -12), (1, -38), (-1, 40)):
            f = (lambda u, v, k=k, ab=ab: lazo(u, v, k, ab, .23 if abs(ab) < 20 else .17, .115))
            p.lamina(f if k > 0 else (lambda u, v, f=f: f(u, 1 - v)), 12, 2, 'azul', .007, umbral=80)
        for k, ab in ((1, 62), (-1, 118)):
            th = math.radians(ab)
            d, n = A([cos(th), 0, sen(th)]), A([-sen(th), 0, cos(th)])
            p.lamina(lambda u, v: tuple(d * (.02 + .27 * u) + n * (v - .5) * (.07 + .05 * u) + A([0, .040 * (1 - u) ** 2 + .016 * sen(u * 7) ** 2 + .004, 0]) + d * (-.035 * u ** 4 * (1 - abs(2 * v - 1)))), 6, 2, 'azul', .006)
        p.esfera((0, .062, 0), (.052, .048, .056), 'azul', 12, 7)
        for q in (-.022, .0, .022):
            p.toro((q, .062, 0), .049 - abs(q) * .35, .0055, 'azul', 12, 4, 'x')


def moneda():
    """Peso estilizado: anillo de latón, centro de acero, canto estriado y $ en relieve. Centrada en su origen (se apila por su centro)."""
    p = Pieza('moneda')
    R, h, n = .32, .055, 26
    # canto estriado
    k = 52
    v, f = [], []
    for y in (-h + .012, h - .012):
        for j in range(k):
            a = 2 * pi * j / k
            r = R if j % 2 else R - .010
            v.append((r * sen(a), y, r * cos(a)))
    f = [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)]
    p.agrega(v, f, 'laton', umbral=30)
    for s in (1, -1):
        with p.en((0, 0, 0), (0, 0, 0 if s > 0 else 180)):
            p.torno([(R - .003, h - .013), (R - .018, h), (.232, h), (.222, h - .016)], 'laton', n, umbral=30)
            p.torno([(.222, h - .016), (0, h - .016)], 'acero', n)
            S = [(.105, .078), (.045, .128), (-.060, .122), (-.100, .062), (-.040, .012), (.042, -.014), (.100, -.066), (.058, -.124), (-.046, -.128), (-.105, -.078)]
            with p.en((0, h - .0165, 0), (-90, 0, 0)):
                cinta(p, S, .058, .0155, 'laton', chaflan=.22)
                for q in (1, -1):
                    m = .025
                    y0, y1 = q * .148, q * .196
                    a, b = min(y0, y1), max(y0, y1)
                    p.agrega([(-m, a, 0), (m, a, 0), (m, b, 0), (-m, b, 0), (-m * .7, a, .0155), (m * .7, a, .0155), (m * .7, b, .0155), (-m * .7, b, .0155)], [(4, 5, 6, 7), (1, 2, 6, 5), (3, 0, 4, 7), (2, 3, 7, 6) if q > 0 else (0, 1, 5, 4)], 'laton', umbral=20)


def factura():
    """Hoja de papel de pie, apenas curva, con la esquina superior derecha doblada hacia el frente."""
    p = Pieza('factura')
    W, H, d = .85, 1.15, .24
    vs = [0, .10, .22, .36, .50, .64, .78, (2 * H - d) / (2 * H), .945, 1]
    def z(x, y):
        return .052 - .050 * (x / W) ** 2 - .022 * (y / H) ** 2 + .045 * max(0, -y / H - .86) / .14 * .6 + .010 * sen(2.2 * y + 1.2 * x)
    def hoja(u, v):
        t = v * 9
        i = min(int(t), 8)
        y = -H + 2 * H * (vs[i] + (vs[i + 1] - vs[i]) * (t - i))
        m = W - max(0, y - (H - d))
        x = -W + u * (m + W)
        return x, y, z(x, y)
    p.lamina(hoja, 8, 9, 'papel', .012)
    def doblez(u, v):                                                                        # triángulo reflejado sobre la diagonal
        a, b = A([W - d, H]), A([W, H - d])
        q = a + (b - a) * u
        c = A([W - d + .006, H - d + .006])
        r = q + (c - q) * v * (1 - 1e-3)
        al = v * (1 - .55 * v)
        return r[0], r[1], z(*q) + .008 + .150 * al * .9
    p.lamina(lambda u, v: doblez(u, v), 6, 4, 'papel', .010)


# ---------- balanza romana ----------
def eslabon(p, c, L, r, mat, giro=0, seg=6):
    """Eslabón alargado en el plano que contiene al eje y."""
    w = L * .30
    P = []
    for i in range(4):
        P.append((w * cos(pi * i / 3), L / 2 - w + w * sen(pi * i / 3), 0))
    P += [(-x, -y, 0) for x, y, _ in P]
    with p.en(c, (0, giro, 0)):
        p.tubo(P, r, mat, seg, cerrado=True)


def pesa(p, x, y, z, r, h):
    p.torno([(0, 0), (r * .94, 0), (r, h * .05), (r, h * .55), (r * .92, h * .62), (r * .42, h * .68), (r * .30, h * .76), (r * .40, h * .84), (r * .46, h * .92), (r * .30, h), (0, h * 1.01)], 'laton', 12, (x, y, z), umbral=45)


def balanza_romana():
    """Balanza de precisión: base con niveles y pesas, columna torneada, yugo, viga calada con fiel y platos cóncavos con varillas."""
    p = Pieza('balanza_romana')
    F = 4.06                                                                                  # altura del fulcro
    L, A_, G = 'laton', 'acero', 'grafito'
    # base escalonada
    for i in range(4):
        a = math.radians(45 + 90 * i)
        x, z = .86 * sen(a), .86 * cos(a)
        p.torno([(0, 0), (.075, 0), (.085, .012), (.085, .03), (.05, .045), (.05, .07)], L, 12, (x, 0, z))
    p.torno([(.98, .062), (1.045, .066), (1.075, .085), (1.075, .155), (1.055, .175), (1.02, .180), (0, .180)], G, 44, umbral=45)
    p.torno([(1.00, .178), (.99, .200), (.965, .200), (.955, .178)], L, 44, umbral=60)
    p.torno([(.93, .178), (.93, .235), (.905, .262), (.86, .27), (0, .272)], A_, 44, umbral=45)
    for r in (.80, .60):
        p.torno([(r + .008, .271), (r, .2755), (r - .008, .271)], L, 32, umbral=20)
    p.torno([(.50, .27), (.49, .30), (.42, .33), (.355, .34), (.345, .40), (.24, .44), (.185, .49), (.165, .56), (.175, .62), (.205, .66), (.215, .70), (.20, .74), (.155, .76), (.125, .80)], L, 26, umbral=38)
    for i in range(8):
        a = math.radians(22.5 + 45 * i)
        perno(p, (.425 * sen(a), .326, .425 * cos(a)), .020, 'y', A_, 8)
    # nivel de burbuja y pesas patrón
    p.torno([(.070, .272), (.070, .30), (.060, .306), (.052, .306), (.050, .296)], L, 18, (-.52, 0, .46), umbral=45)
    p.torno([(.052, .297), (.030, .3035), (0, .305)], 'esmeraldaClara', 16, (-.52, 0, .46), umbral=80)
    p.esfera((-.520, .304, .46), (.017, .006, .017), 'blanco', 8, 4)
    for x, z, r, h in ((.40, .58, .088, .21), (.585, .42, .070, .17), (.70, .235, .054, .13)):
        pesa(p, x, .273, z, r, h)
    # columna: fuste acanalado con anillos y capitel
    estriado(p, [(.112, .79), (.110, 1.2), (.098, 3.10)], 14, .013, A_)
    for y, R, r in ((.815, .118, .020), (.86, .114, .010), (3.06, .102, .012)):
        p.toro((0, y, 0), R, r, L, 18, 5)
    p.torno([(.108, 1.84), (.140, 1.86), (.156, 1.90), (.156, 1.96), (.140, 2.00), (.106, 2.02)], L, 20, umbral=38)   # nudo
    p.torno([(.157, 1.915), (.166, 1.93), (.157, 1.945)], A_, 20, umbral=60)
    p.torno([(.10, 3.09), (.125, 3.11), (.128, 3.15), (.105, 3.18), (.115, 3.26), (.165, 3.34), (.205, 3.37), (.205, 3.42), (.19, 3.44), (.12, 3.45), (0, 3.45)], L, 22, umbral=38)
    # yugo: dos brazos al frente y detrás de la viga, con cojinetes y remate
    for s in (-1, 1):
        z = s * .150
        yugo = [(-.085, 3.44), (.085, 3.44), (.070, 3.60), (.050, 3.80), (.075, 3.95), (.112, 4.04), (.112, 4.10), (.070, 4.18), (.045, 4.26), (.035, 4.34), (-.035, 4.34), (-.045, 4.26), (-.070, 4.18), (-.112, 4.10), (-.112, 4.04), (-.075, 3.95), (-.050, 3.80), (-.070, 3.60)]
        p.extru(yugo, .038, A_, .007, (0, 0, z - .019))
        with p.en((0, F, z), (0, 0 if s > 0 else 180, 0)):
            p.torno([(.082, .018), (.082, .034), (.070, .044), (.052, .044), (.046, .034), (.030, .034), (.026, .060), (.018, .066), (0, .066)], L, 16, eje='z', umbral=38)
            for i in range(4):
                b = math.radians(45 + 90 * i)
                perno(p, (.062 * sen(b), .062 * cos(b), .043), .0085, 'z', A_, 6)
            perno(p, (0, -.52, .018), .017, 'z', L, 8)
    p.caja((0, 4.345, 0), (.085, .035, .345), A_, .009, 2)
    p.torno([(.055, 4.36), (.055, 4.375), (.026, 4.39), (.022, 4.41), (.052, 4.44), (.060, 4.475), (.048, 4.51), (.020, 4.53), (.014, 4.56), (.004, 4.60), (0, 4.60)], L, 12, umbral=45)
    # carátula graduada donde el fiel marca la igualdad
    R0, R1 = 1.12, 1.27
    zc = .197
    n = 18
    arc = [(R1 * sen(t), -R1 * cos(t)) for t in np.linspace(-.30, .30, n)] + [(R0 * sen(t), -R0 * cos(t)) for t in np.linspace(.30, -.30, n)]
    with p.en((0, F, zc)):
        p.extru(arc, .016, 'blanco', .004, umbral=40)
        fi = [(R1 + .018) * A([sen(t), -cos(t), 0]) + A([0, 0, .010]) for t in np.linspace(-.315, .315, 13)]
        fs = [(R0 - .012) * A([sen(t), -cos(t), 0]) + A([0, 0, .010]) for t in np.linspace(-.315, .315, 13)]
        p.tubo(fi, .017, L, 6)
        p.tubo(fs, .012, L, 6)
        for s in (-1, 1):
            t = s * .312
            p.tubo([(R0 - .012) * A([sen(t), -cos(t), 0]) + A([0, 0, .010]), (R1 + .018) * A([sen(t), -cos(t), 0]) + A([0, 0, .010])], .014, L, 6)
        for i in range(-10, 11):
            t = i * .0262
            m = i % 5 == 0
            a, b = (R1 - .012), (R1 - (.075 if m else .045))
            c = A([sen(t), -cos(t)]) * (a + b) / 2
            p.caja((c[0], c[1], .017), (.009 if m else .005, a - b, .004), 'luzVerde' if i == 0 else 'grafito', 0, r=(0, 0, math.degrees(t)))
        p.caja((0, -(R0 + R1) / 2, -.045), (.13, .11, .092), L, .010)                          # soporte al fuste

    # viga calada con fiel
    v = Pieza('balanza_viga', p, (0, F, 0))
    def sup(x):
        return .045 + .165 * (1 - (abs(x) / 2.66) ** 1.35) + .035 * math.exp(-(x / .22) ** 2)
    def inf(x):
        return -.045 - .215 * (1 - abs(x) / 2.66) ** 1.5 - .02 * math.exp(-(x / .25) ** 2)
    xs = np.concatenate([np.linspace(-2.64, -.5, 11), np.linspace(-.3, .3, 5), np.linspace(.5, 2.64, 11)])
    cont = [(x, inf(x)) for x in xs] + [(x, sup(x)) for x in xs[::-1]]
    hue = []
    for a, b in ((.33, .74), (.84, 1.20), (1.30, 1.62), (1.72, 2.00), (2.10, 2.34)):
        q = []
        m = .042
        for x, g in ((a + .035, inf), (b - .035, inf), (b, None), (b - .035, sup), (a + .035, sup), (a, None)):
            if g is None:
                q.append((x, (sup(x) + inf(x)) / 2))
            else:
                q.append((x, g(x) + (m if g is inf else -m)))
        q = [tuple(w) for w in catmull([(x, y, 0) for x, y in q], 3, True)[:, :2]]
        hue += [q, [(-x, y) for x, y in q]]
    v.extru([cont] + hue, .076, L, .010, (0, 0, -.038), umbral=40)
    v.tubo([(x, sup(x) - .002, 0) for x in xs], .020, A_, 6, aplanar=1)                      # nervio superior de acero
    for s in (-1, 1):
        with v.en((0, 0, 0), (0, 0 if s > 0 else 180, 0)):
            v.torno([(.180, .034), (.180, .050), (.160, .060), (.135, .060), (.125, .050), (.095, .050), (.085, .066), (.060, .072), (0, .072)], A_, 20, eje='z', umbral=38)
            for i in range(6):
                b = math.radians(60 * i)
                perno(v, (.147 * sen(b), .147 * cos(b), .058), .011, 'z', L, 6)
    v.torno([(.040, -.125), (.040, .125)], A_, 14, eje='z')                                  # eje
    # fiel (aguja)
    v.extru([(-.024, -.02), (.024, -.02), (.018, -.60), (.012, -1.08), (0, -1.235), (-.012, -1.08), (-.018, -.60)], .010, 'azul', .003, (0, 0, .221))
    v.torno([(.036, .10), (.046, .216), (.052, .222), (.052, .236), (.040, .244), (.018, .248), (.014, .258), (0, .260)], L, 16, eje='z', umbral=45)
    v.torno([(.022, 0), (.022, .010), (0, .015)], L, 12, (0, -.66, .230), 'z', umbral=45)
    X = 2.68
    for s in (-1, 1):
        with v.en((s * X, 0, 0), (0, 0 if s > 0 else 180, 0)):
            v.caja((-.055, 0, 0), (.14, .115, .115), A_, .014, 2)
            v.cil((0, 0, -.085), .030, .17, L, 14, .006, 'z')
            v.torno([(.020, .014), (.034, .020), (.044, .036), (.034, .056), (.012, .066), (0, .069)], L, 14, (0, 0, 0), 'x', umbral=60)
            for z in (-.0575, .0575):
                perno(v, (-.085, 0, z), .013, 'z', L, 6, giro=(0, 0, 0) if z > 0 else (0, 180, 0))

    # platos
    for nombre, s in (('izq', -1), ('der', 1)):
        q = Pieza(f'balanza_plato_{nombre}', v, (s * X, 0, 0))
        for z in (-.072, .072):                                                              # estribo que cuelga del filo
            q.extru([(-.026, -.17), (.026, -.17), (.040, -.02), (.034, .030), (0, .048), (-.034, .030), (-.040, -.02)], .014, A_, .003, (0, 0, z - .007))
        q.caja((0, -.17, 0), (.060, .036, .170), A_, .008)
        q.torno([(0, -.262), (.014, -.258), (.026, -.235), (.014, -.212), (.018, -.186)], L, 12, umbral=60)
        eslabon(q, (0, -.292, 0), .105, .010, A_, 0)
        eslabon(q, (0, -.362, 0), .105, .010, A_, 90)
        q.torno([(0, -.475), (.040, -.470), (.058, -.452), (.062, -.435), (.045, -.420), (.022, -.412), (.014, -.392)], L, 16, umbral=50)
        for k in range(4):
            a = math.radians(45 + 90 * k)
            d = A([sen(a), 0, cos(a)])
            a0, a1 = d * .045 + A([0, -.445, 0]), d * 1.205 + A([0, -1.965, 0])
            u = uni(a1 - a0)
            q.tubo([a0, a0 + u * .16], [.012, .012], L, 7)
            q.tubo([a0 + u * .14, a1 - u * .10], .0095, A_, 6)
            m = a0 + u * np.linalg.norm(a1 - a0) * .52                                       # tensor
            q.tubo([m - u * .085, m - u * .06, m + u * .06, m + u * .085], [.010, .022, .022, .010], L, 6)
            q.tubo([a1 - u * .13, a1 - u * .10, a1 - u * .02], [.010, .017, .013], L, 7)
            q.esfera(d * 1.212 + A([0, -1.978, 0]), .026, L, 7, 4)
        perfil = [(0, -2.372), (.34, -2.370), (.37, -2.338), (.82, -2.328), (1.00, -2.290), (1.13, -2.205), (1.205, -2.105), (1.232, -2.02)]
        q.torno(perfil, A_, 36, umbral=40)
        q.torno([(1.226, -2.030), (1.250, -2.018), (1.250, -1.992), (1.226, -1.980), (1.210, -1.994)], L, 36, cerrado=True, umbral=100)
        q.torno([(1.212, -2.012), (1.175, -2.115), (1.08, -2.205), (.96, -2.268), (.83, -2.298), (.80, -2.294), (.785, -2.300), (.0, -2.300)], A_, 36, umbral=40)
        q.torno([(.34, -2.299), (.33, -2.2955), (.32, -2.299)], L, 32, umbral=20)
        q.torno([(0, -2.43), (.012, -2.428), (.030, -2.405), (.045, -2.382), (.11, -2.370)], L, 12, umbral=50)


# ---------- piezas de cristal y plataformas ----------
def contenedor():
    """Cilindro de vidrio con base y aro de metal, cuatro tirantes, escala grabada y tapa con perilla."""
    p = Pieza('contenedor')
    A_, L, G = 'acero', 'laton', 'grafito'
    p.torno([(0, 0), (.86, 0), (.875, .012), (.875, .035)], 'goma', 48, umbral=40)
    p.torno([(.90, .035), (.945, .040), (.95, .052), (.95, .140), (.938, .155), (.925, .160)], A_, 48, umbral=45)
    p.torno([(.926, .158), (.926, .176)], 'luzBlanca', 48)
    p.torno([(.935, .174), (.945, .182), (.945, .212), (.930, .228), (.885, .232), (.872, .222), (.872, .2195)], A_, 48, umbral=45)
    p.torno([(.874, .220), (0, .220)], 'porcelana', 48)
    p.torno([(.70, .2203), (.69, .2235), (.68, .2203)], L, 40, umbral=20)
    r = .868
    p.torno([(r, .222), (r, 2.235)], 'vidrio', 48)
    p.torno([(.858, 2.19), (.858, 2.180), (.878, 2.172), (.930, 2.176), (.945, 2.190), (.945, 2.285), (.930, 2.300), (.872, 2.300), (.858, 2.290)], A_, 48, cerrado=True, umbral=45)
    for i in range(4):
        a = math.radians(45 + 90 * i)
        x, z = .906 * sen(a), .906 * cos(a)
        varilla(p, (x, .22, z), (x, 2.18, z), .014, A_, 8, False)
        for y, k in ((.228, 1), (2.176, -1)):
            p.torno([(.030, 0), (.030, .020), (.018, .032), (.014, .032)] if k > 0 else [(.014, -.032), (.018, -.032), (.030, -.020), (.030, 0)], L, 6, (x, y, z), umbral=20)
        perno(p, (x, 2.300, z), .022, 'y', L, 6)
    for i in range(16):                                                                      # escala de nivel
        y = .42 + i * .105
        m = i % 5 == 0
        w = 11 if m else 6
        p.torno([(r + .003, y - .004), (r + .003, y + .004)], 'grafito', 3 if m else 2, arco=w, a0=20 - w)
    t = Pieza('contenedor_tapa', p, (0, 2.30, 0))
    t.torno([(0, -.060), (.835, -.060), (.848, -.050), (.848, .002)], 'goma', 40, umbral=45)
    t.torno([(.848, .0015), (.925, .003), (.940, .014), (.940, .062), (.925, .080), (.86, .090), (.55, .108), (.30, .114), (.28, .108), (.0, .108)], A_, 48, umbral=40)
    t.torno([(.905, .083), (.895, .094), (.885, .087)], L, 48, umbral=60)
    t.torno([(.17, .106), (.17, .120), (.12, .132), (.060, .145), (.045, .175), (.060, .200), (.105, .222), (.120, .248), (.112, .276), (.075, .296), (0, .300)], L, 26, umbral=45)
    for i in range(6):
        a = math.radians(60 * i + 30)
        perno(t, (.225 * sen(a), .110, .225 * cos(a)), .016, 'y', L, 6)


def cuenta_t():
    """Cuenta T: base de porcelana con charolas de Debe y Haber y una T de viga de acero remachada."""
    p = Pieza('cuenta_t')
    A_, L = 'acero', 'laton'
    p.caja((0, 0, 0), (2.46, .05, 1.16), 'goma', .010, base=True)
    p.caja((0, .04, 0), (2.60, .075, 1.30), A_, .016, 2, base=True)
    p.caja((0, .105, 0), (2.56, .140, 1.26), 'porcelana', .022, 2, base=True)
    for s, m, c in ((-1, 'azul', 'azulClaro'), (1, 'esmeralda', 'esmeraldaClara')):
        q = rrect(1.10, .88, .05, 4)
        p.extru([q, rrect(1.04, .82, .03, 4)], .016, m, .004, (s * .64, .236, .06), 'xz')
        p.extru(rrect(1.045, .825, .032, 4), .014, c, 0, (s * .64, .236, .06), 'xz')
        for x in (-.485, .485):                                                              # pernos de la charola
            perno(p, (s * .64 + x, .245, .565), .013, 'y', L, 6)
    p.caja((0, .245, .06), (.022, .022, .98), L, .005)
    # poste y travesaño en perfil I
    zc = -.50
    def doble_t(w, h, e):
        return [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, -h / 2 + e), (e / 2, -h / 2 + e), (e / 2, h / 2 - e), (w / 2, h / 2 - e), (w / 2, h / 2), (-w / 2, h / 2), (-w / 2, h / 2 - e), (-e / 2, h / 2 - e), (-e / 2, -h / 2 + e), (-w / 2, -h / 2 + e)]
    p.extru([(y, x) for x, y in doble_t(.16, .15, .034)][::-1], 2.27, A_, .005, (0, .25, zc), 'xz')
    p.extru([(a, b) for a, b in doble_t(.16, .17, .036)], 2.52, A_, .006, (-1.26, 2.585, zc), 'zy')
    p.caja((0, .262, zc), (.34, .030, .24), A_, .008)
    for x in (-.13, .13):
        for z in (-.08, .08):
            perno(p, (x, .276, zc + z), .017, 'y', L, 6)
    for s in (-1, 1):                                                                        # cartelas y remaches
        z = zc + s * .080
        with p.en((0, 0, z), (0, 0 if s > 0 else 180, 0)):
            p.extru([(-.075, 2.26), (.075, 2.26), (.085, 2.38), (.15, 2.47), (.30, 2.505), (.30, 2.665), (-.30, 2.665), (-.30, 2.505), (-.15, 2.47), (-.085, 2.38)], .012, L, .003)
            for x, y in ((-.24, 2.545), (-.24, 2.625), (.24, 2.545), (.24, 2.625), (-.09, 2.585), (.09, 2.585), (-.035, 2.31), (.035, 2.31), (0, 2.41)):
                perno(p, (x, y, .011), .015, 'z', A_, 7)
    for s in (-1, 1):
        p.extru(rrect(.18, .19, .012, 2), .018, L, .005, (s * 1.268 - .009, 2.585, zc), 'zy')
    # tirantes diagonales finos hacia la base
    for s in (-1, 1):
        varilla(p, (s * .10, .26, zc - .02), (s * 1.12, 2.49, zc - .02), .011, A_, 6)
        p.esfera((s * 1.12, 2.49, zc - .02), .024, L, 8, 5)


def columna_vidrio():
    """Prisma de vidrio de medición: base y remate de metal, esquineros con abrazaderas y escala graduada."""
    p = Pieza('columna_vidrio')
    A_, L, G = 'acero', 'laton', 'grafito'
    p.caja((0, 0, 0), (1.62, .05, 1.62), 'goma', .012, base=True)
    p.caja((0, .035, 0), (1.80, .11, 1.80), G, .020, 2, base=True)
    p.caja((0, .142, 0), (1.66, .022, 1.66), 'luzBlanca', 0, base=True)
    p.caja((0, .162, 0), (1.80, .118, 1.80), A_, .018, 2, base=True)
    p.extru([rrect(1.72, 1.72, .03, 2), rrect(1.50, 1.50, .02, 2)], .030, A_, .007, (0, .278, 0), 'xz')
    p.caja((0, .27, 0), (1.52, .030, 1.52), 'porcelana', 0, base=True)
    a, y0, y1 = .800, .300, 5.70
    for k in range(4):
        with p.en((0, 0, 0), (0, 90 * k, 0)):
            p.agrega([(-a + .02, y0, a), (a - .02, y0, a), (a - .02, y1, a), (-a + .02, y1, a)], [(0, 1, 2, 3)], 'vidrio')
            # esquinero en L con abrazaderas
            e = .030
            p.extru([(a - .035, a + .012), (a - .035, a + .012 - .010), (a + .002, a + .002), (a + .002, a - .035), (a + .012, a - .035), (a + .012, a + .012)], y1 - y0, A_, .002, (0, y0, 0), 'xz')
            for y in (.42, 2.10, 3.90, 5.58):
                p.caja((a - .022, y, a - .022), (.092, .085, .092), L, .012)
                perno(p, (a - .030, y, a + .024), .014, 'z', A_, 5)
                perno(p, (a + .024, y, a - .030), .014, 'x', A_, 5)
            for x in (-.66, .66):
                perno(p, (x, .22, .900), .018, 'z', L, 7)
                perno(p, (x, 5.84, .900), .018, 'z', L, 7)
    # escala: marcas cada .25 y largas cada .50 (dos caras visibles)
    for i in range(21):
        y = .36 + i * .255
        m = i % 4 == 0
        w = .17 if m else .10 if i % 2 == 0 else .065
        for s in (-1, 1):
            p.caja((s * (a - .055 - w / 2), y, a + .004), (w, .012 if m else .007, .004), G if m else 'grafitoMedio', 0)
    # remate hueco
    p.extru([rrect(1.74, 1.74, .03, 2), rrect(1.50, 1.50, .02, 2)], .050, A_, .008, (0, 5.67, 0), 'xz')
    p.extru([rrect(1.80, 1.80, .04, 3), rrect(1.49, 1.49, .02, 2)], .200, A_, .018, (0, 5.735, 0), 'xz')
    p.extru([rrect(1.68, 1.68, .03, 2), rrect(1.46, 1.46, .02, 2)], .024, 'luzBlanca', 0, (0, 5.716, 0), 'xz')
    p.extru([rrect(1.74, 1.74, .035, 3), rrect(1.52, 1.52, .02, 2)], .060, L, .012, (0, 5.94, 0), 'xz')


def tornamesa():
    """Plataforma giratoria: faldón de hule, anillo de luz azul, canto moleteado y cubierta con cuatro cuadrantes."""
    p = Pieza('tornamesa')
    A_, L, G = 'acero', 'laton', 'grafito'
    N = 72
    p.torno([(4.80, 0), (4.86, .012), (4.86, .055)], 'goma', N, umbral=40)
    p.torno([(4.86, .050), (5.07, .058), (5.09, .085)], G, N, umbral=40)
    p.torno([(5.075, .084), (5.085, .105), (5.075, .126)], 'luzAzul', N, umbral=70)
    p.torno([(5.08, .124), (5.17, .128), (5.19, .142), (5.19, .150)], A_, N, umbral=40)
    estriado(p, [(5.20, .149), (5.20, .278)], 110, .022, A_)
    p.torno([(5.19, .276), (5.19, .290), (5.165, .326), (5.10, .346), (5.02, .350)], A_, N, umbral=40)
    p.torno([(5.022, .350), (5.00, .3435), (4.978, .350)], G, N, umbral=60)
    p.torno([(4.98, .350), (3.62, .350)], 'porcelana', N)
    p.torno([(3.62, .350), (3.593, .3545), (3.565, .350)], L, N, umbral=20)
    p.torno([(3.565, .350), (0, .350)], 'porcelana', N)
    p.torno([(1.02, .3502), (.997, .3545), (.975, .3502)], L, 48, umbral=20)
    p.torno([(.66, .3502), (.65, .356), (.60, .359), (0, .359)], A_, 40, umbral=30)
    for i in range(6):
        a = math.radians(60 * i)
        perno(p, (.50 * sen(a), .358, .50 * cos(a)), .035, 'y', L, 6)
    for i in range(4):                                                                       # cuatro estados financieros: cuatro cuadrantes
        with p.en((0, 0, 0), (0, 45 + 90 * i, 0)):
            p.caja((0, .3515, 2.29), (.020, .004, 2.50), G, 0)
            p.caja((0, .3515, 4.29), (.020, .004, 1.30), G, 0)
        with p.en((0, 0, 0), (0, 90 * i, 0)):
            p.extru([(-.13, 4.86), (0, 4.66), (.13, 4.86)][::-1], .005, 'azul', 0, (0, .349, 0), 'xz')
            for s in (-1, 1):
                for a in (12, 24, 36):
                    b = math.radians(s * a)
                    p.caja((4.79 * sen(b), .3515, 4.79 * cos(b)), (.018, .004, .17), G, 0, r=(0, s * a, 0))
    for i in range(24):
        a = math.radians(15 * i + 7.5)
        perno(p, (5.10 * sen(a), .343, 5.10 * cos(a)), .026, 'y', L, 6)


MODELOS = {f.__name__: f for f in (arbol1, arbol2, agave, farol, banca, buzon, mostrador, registradora, mercancia, moneda, factura,
                                    balanza_romana, contenedor, cuenta_t, columna_vidrio, tornamesa)}
