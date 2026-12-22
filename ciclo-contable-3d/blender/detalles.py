"""Piezas repetibles de maqueta: ventanas, herrería, macetas, tornillería, rejillas, bajantes, luminarias, mercancía."""
import math

import numpy as np

from utilidades import circ, rrect

A = np.array


def az(i, k=1):
    """Pseudoazar determinístico en [0, 1)."""
    x = math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return x - math.floor(x)


def losetas(p, x0, x1, z0, z1, y, nx, nz, mat, g=.03, junta=.012, b=.008, salta=None, alterna=None):
    """Piso de losetas con junta real."""
    dx, dz = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz):
            if salta and salta(i, j):
                continue
            m = alterna if alterna and (i + j) % 2 else mat
            p.loseta((x0 + dx * (i + .5), y, z0 + dz * (j + .5)), dx - junta, dz - junta, m, g, b, (-90, 0, 0))


def ventanal(p, cx, y0, w, h, z=0, marco='azulProfundo', vid='ventana', cols=2, filas=2, m=.06, prof=.14, repisa='porcelana', travesano=None, macizo=False):
    """Ventana con marco de espesor real, contramarco, parteluces y repisa. Cara exterior del muro en z.
    macizo=True: el muro no tiene vano, la ventana se monta por delante."""
    z += .085 if macizo else 0
    cy = y0 + h / 2
    p.extru([rrect(w, h, 0, 1, cx, cy), rrect(w - 2 * m, h - 2 * m, 0, 1, cx, cy)], prof, marco, .010, (0, 0, z - prof + .035))
    zi = z - prof * .55
    p.extru([rrect(w - 2 * m, h - 2 * m, 0, 1, cx, cy), rrect(w - 3 * m, h - 3 * m, 0, 1, cx, cy)], .05, marco, .008, (0, 0, zi))
    p.caja((cx, cy, zi + .02), (w - 2.6 * m, h - 2.6 * m, .018), vid, 0)
    for i in range(1, cols):
        p.caja((cx - w / 2 + w * i / cols, cy, zi + .028), (.034, h - 2 * m, .05), marco, .007)
    for f in ([travesano] if travesano else [i / filas for i in range(1, filas)]):
        p.caja((cx, y0 + h * f, zi + .028), (w - 2 * m, .034, .046), marco, .007)
    if repisa:
        p.caja((cx, y0 - .025, z + .03), (w + .14, .055, .17), repisa, .014)


def barandal(p, w, h, mat='grafito', paso=.10, r=.011, rizo=True):
    """Herrería: pasamanos, barrotes y rizos. Centrada en x, base en y=0."""
    p.caja((0, h, 0), (w, .03, .034), mat, .008)
    p.caja((0, .03, 0), (w, .022, .022), mat, .005)
    n = max(2, round(w / paso))
    for i in range(n + 1):
        x = -w / 2 + .012 + (w - .024) * i / n
        p.tubo([(x, .03, 0), (x, h, 0)], r * .75, mat, 5, tapas=False)
    if rizo:
        for i in range(n // 2):
            q = min(paso * .8, h * .3)
            p.toro((-w / 2 + w * (i + .5) / (n // 2), h * .52, 0), q * .42, r * .6, mat, 12, 4, eje='z')


def tornillos(p, pts, r, mat='acero', eje='z', h=None):
    for c in pts:
        p.cil(c, r, h or r * .55, mat, 8, r * .22, eje, bb=0)


def rejilla(p, c, w, h, n, mat='grafito', marco='acero', r=(0, 0, 0)):
    with p.en(c, r):
        p.extru([rrect(w, h, .02, 2), rrect(w - .06, h - .06, .01, 1)], .035, marco, .007)
        p.caja((0, 0, .004), (w - .05, h - .05, .006), 'goma', 0)
        for i in range(n):
            p.caja((0, -h / 2 + .05 + (h - .10) * i / (n - 1), .016), (w - .055, (h - .1) / n * .62, .010), mat, .002, r=(32, 0, 0))


def bajante(p, x, z, y0, y1, mat='acero', r=.05, codo=.16):
    p.tubo([(x, y1, z), (x, y0 + codo, z), (x, y0 + codo * .35, z + codo * .3), (x, y0 + codo * .1, z + codo)], r, mat, 10, 3)
    p.cil((x, y1 - .02, z), r * 1.7, .16, mat, 10, .02, r2=r * 2.1)
    for y in np.linspace(y0 + .4, y1 - .3, 3):
        p.cil((x, y, z), r * 1.35, .045, mat, 10, .008)


def luminaria(p, c, r=(0, 0, 0), L=.42, mat='grafito', esc=1):
    """Arbotante de cuello de ganso sobre el rótulo."""
    with p.en(c, r, esc):
        p.cil((0, 0, 0), .055, .03, mat, 12, .008, eje='z')
        p.tubo([(0, 0, .02), (0, .10, .10), (0, .15, L * .6), (0, .09, L)], .013, mat, 6, 4)
        with p.en((0, .10, L), (28, 0, 0)):
            p.torno([(0, -.02), (.028, -.028), (.104, -.115), (.112, -.115), (.105, -.105), (.035, -.02), (.022, 0), (0, 0)], mat, 16, umbral=45)
            p.esfera((0, -.078, 0), (.05, .034, .05), 'luzBlanca', 10, 5)


def hoja_curva(p, base, azim, largo, ancho, mat='hoja', caida=.5, alza=.6, n=5, g=.012):
    """Hoja con nervadura y caída. azim en radianes."""
    c, s = math.cos(azim), math.sin(azim)

    def f(u, v):
        w = ancho * math.sin(math.pi * min(1, .12 + u * .88)) ** .8 * (v - .5)
        d = largo * u * (1 - .25 * caida * u)
        y = largo * (alza * u - caida * u * u) + abs(v - .5) * ancho * .35
        return (base[0] + c * d - s * w, base[1] + y, base[2] - s * d - c * w)
    p.lamina(f, n, 2, mat, g, canto=False)


def hoja_simple(p, base, azim, largo, ancho, mat='hoja', alza=.3):
    """Hoja pequeña de follaje: rombo doblado sobre la nervadura, dos caras (8 triángulos)."""
    c, s = math.cos(azim), math.sin(azim)
    P = [(0, 0, 0), (.45, .12, .5), (1, -.10, 0), (.45, .12, -.5), (.45, .02, 0)]
    v = [(base[0] + largo * a * c - ancho * w * s, base[1] + largo * (alza * a + h), base[2] - largo * a * s - ancho * w * c) for a, h, w in P]
    f = [(0, 4, 1), (1, 4, 2), (0, 3, 4), (3, 2, 4)]
    p.agrega(v, f, mat, umbral=80)
    p.agrega([(x, y - .003, z) for x, y, z in v], [t[::-1] for t in f], mat, umbral=80)


def maceta(p, c, r=.24, h=.36, mat='azul', banda='blanco', planta='sansevieria', sem=1, esc=1):
    with p.en(c, (0, az(sem) * 360, 0), esc):
        p.torno([(0, 0), (r * .62, 0), (r * .68, .02), (r * .92, h * .78), (r * 1.04, h * .80), (r * 1.06, h * .97), (r * 1.0, h), (r * .88, h), (r * .86, h * .86), (0, h * .86)], mat, 20, umbral=38)
        for f in (.28, .52):
            q = r * (.68 + .24 * f / .78)
            p.torno([(q + .001, h * f), (q + .007, h * f + .008), (q + .013, h * f + .042), (q + .006, h * f + .05)], banda, 20, umbral=60)
        p.esfera((0, h * .82, 0), (r * .84, .035, r * .84), 'goma', 12, 3, 0, 90)
        if planta == 'sansevieria':
            for i in range(11):
                a, q = i * 2.4, r * .45 * az(i, sem)
                L = r * (1.7 + 1.3 * az(i, sem + 3))
                hoja_curva(p, (q * math.cos(a), h * .84, -q * math.sin(a)), a, L * .55, r * .34, 'hoja' if i % 3 else 'esmeraldaProfunda', .30, 1.9, 5)
        elif planta == 'agave':
            for i in range(16):
                t = i / 15
                hoja_curva(p, (0, h * .84 + .02 * t, 0), i * 2.39996, r * (1.75 - .75 * t), r * .40, 'hoja', .55 * (1 - t), .55 + 1.7 * t, 4, .02)
        else:   # arbusto con flores
            for i in range(56):
                a, t = i * 2.39996, math.sqrt((i + .5) / 56)
                y = h * .85 + r * 1.15 * (1 - t * t)
                hoja_simple(p, (r * .75 * t * math.cos(a), y, -r * .75 * t * math.sin(a)), a, r * .66, r * .38, 'hoja' if i % 4 else 'esmeralda', .25)
                if i % 4 == 0:
                    p.esfera((r * .95 * t * math.cos(a), y + r * .24, -r * .95 * t * math.sin(a)), r * .13, planta, 7, 4)


# ---------- mercancía de estantería ----------
COL = ['azul', 'esmeralda', 'azulClaro', 'blanco', 'azulProfundo', 'esmeraldaClara', 'carton', 'porcelana', 'esmeraldaProfunda', 'madera']


def articulo(p, tipo, x, y, z, k):
    m, m2 = COL[int(az(k, 5) * len(COL))], COL[int(az(k, 9) * 5)]
    if tipo == 0:      # lata
        r, h = .062, .15 + .04 * az(k)
        p.torno([(r, 0), (r, h), (r * .88, h), (r * .86, h - .008), (0, h - .008)], 'acero', 9, (x, y, z))
        p.torno([(r + .001, h * .14), (r + .001, h * .86)], m2, 9, (x, y, z))
        return .14
    if tipo == 1:      # frasco con tapa
        r = .068
        p.torno([(r * .95, 0), (r, .120), (r * .74, .160)], m if m != 'azulProfundo' else 'carton', 9, (x, y, z), umbral=60)
        p.torno([(r * .80, .155), (r * .80, .19), (0, .19)], 'acero', 9, (x, y, z))
        p.torno([(r + .001, .035), (r + .0015, .10)], 'papel', 9, (x, y, z), umbral=60)
        return .155
    if tipo == 2:      # botella
        r = .046
        p.torno([(r, 0), (r, .15), (r * .80, .185), (r * .36, .225), (r * .36, .275)], m if m not in ('carton', 'madera', 'porcelana') else 'esmeralda', 8, (x, y, z), umbral=50)
        p.torno([(r + .001, .05), (r + .001, .115)], 'papel', 8, (x, y, z), umbral=60)
        p.torno([(r * .46, .268), (r * .46, .292), (0, .294)], 'azulProfundo', 7, (x, y, z))
        return .115
    if tipo == 3:      # caja
        w, h, d = .13 + .06 * az(k, 2), .19 + .09 * az(k, 3), .10
        p.caja((x, y, z), (w, h, d), m, 0, base=True)
        p.placa((x, y + h * .55, z + d / 2 + .001), w * .72, h * .34, 'papel')
        p.placa((x, y + h * .22, z + d / 2 + .001), w * .5, h * .06, m2)
        return w + .012
    w, h = .13, .17    # bolsa con pliegue superior
    p.caja((x, y, z), (w, h, .075), m, .032, base=True)
    p.caja((x, y + h + .008, z), (w * .92, .035, .012), m, 0)
    p.placa((x, y + h * .5, z + .0385), w * .6, h * .4, 'papel')
    return w + .02


def estante(p, x0, x1, y, z, sem, tipos=(0, 1, 2, 3, 4)):
    """Llena una repisa de mercancía agrupada por producto, como en una tienda."""
    x, k = x0 + .08, sem
    while x < x1 - .08:
        t = tipos[int(az(k, 21) * len(tipos))]
        for _ in range(2 + int(az(k, 4) * 3)):
            if x > x1 - .08:
                break
            x += articulo(p, t, x, y, z, k)
        x += .02
        k += 1


def costal(p, c, r=.24, h=.42, mat='carton', grano='madera', sem=1, etiqueta='azul'):
    """Costal abierto con el borde enrollado y grano a la vista."""
    with p.en(c, (0, 0, 0)):
        def f(u, v):
            a = 2 * math.pi * u
            q = r * (1 + .13 * math.sin(math.pi * v) + .025 * math.sin(5 * a + sem) * (1 - v) + .03 * math.sin(3 * a + 2 * v))
            return (q * math.sin(a), h * v, q * math.cos(a))
        p.lamina(f, 24, 6, mat, .012)
        p.toro((0, h, 0), r * 1.0, .034, mat, 24, 8)
        p.esfera((0, h * .90, 0), (r * .96, .075, r * .96), grano, 16, 4, 0, 90)
        for i in range(18):
            a, q = i * 2.4, r * .85 * math.sqrt(az(i, sem))
            p.esfera((q * math.cos(a), h * .90 + .075 * math.sqrt(max(0, 1 - (q / r) ** 2)), q * math.sin(a)), .024, grano, 5, 3)
        p.extru(rrect(r * .9, h * .36, .02, 2), .006, etiqueta, 0, (0, h * .45, r * 1.135))


def guacal(p, c, w=.62, d=.44, h=.20, fruta='esmeraldaClara', r=.058, sem=1, giro=(0, 0, 0), forma=1.0):
    """Huacal de madera con fruta."""
    with p.en(c, giro):
        for s in (-1, 1):
            for e in (-1, 1):
                p.caja((s * (w / 2 - .02), 0, e * (d / 2 - .02)), (.034, h + .03, .034), 'madera', .004, base=True)
            for k in range(3):
                y = .035 + k * (h - .04) / 2
                p.caja((0, y, s * (d / 2 - .002)), (w, h / 3 * .70, .012), 'madera', .003)
                p.caja((s * (w / 2 - .002), y, 0), (.012, h / 3 * .70, d), 'madera', .003)
        p.caja((0, .012, 0), (w, .012, d), 'madera', 0)
        p.caja((0, h * .38, 0), (w - .04, h * .7, d - .04), 'goma', 0)
        nx, nz = max(2, int((w - .05) / (2 * r))), max(2, int((d - .05) / (2 * r)))
        for i in range(nx):
            for j in range(nz):
                q = i * nz + j
                x = -w / 2 + .03 + (w - .06) * (i + .5) / nx + .012 * (az(q, sem) - .5)
                z = -d / 2 + .03 + (d - .06) * (j + .5) / nz + .012 * (az(q, sem + 1) - .5)
                p.esfera((x, h * .86 + .025 * az(q, sem + 2), z), (r, r * forma, r), fruta, 7, 5, giro=(az(q, 7) * 90, 0, az(q, 8) * 90))
        for q in range(max(2, nx * nz // 4)):
            p.esfera(((az(q, sem + 5) - .5) * w * .55, h * .86 + r * 1.35, (az(q, sem + 6) - .5) * d * .5), (r, r * forma, r), fruta, 7, 5, giro=(az(q, 3) * 90, 0, az(q, 4) * 90))


def banderin(p, pos, r, w, h, mat, var=0):
    """Hoja de papel picado con calado real (huecos de verdad)."""
    borde = [(-w / 2, 0), (-w / 2, -h * .82)]
    n = 5
    for i in range(n):
        x0 = -w / 2 + w * i / n
        borde += [(x0 + w / n * .25, -h * .95), (x0 + w / n * .5, -h), (x0 + w / n * .75, -h * .95), (x0 + w / n, -h * .82)]
    borde += [(w / 2, 0)]
    hu, cy = [], -h * .44
    rombo = lambda a, q0, q1, t: [(math.cos(a) * w * q + math.cos(a + 1.57) * w * e, cy + math.sin(a) * w * q + math.sin(a + 1.57) * w * e) for q, e in ((q0, 0), ((q0 + q1) / 2, t), (q1, 0), ((q0 + q1) / 2, -t))]
    if var == 0:      # flor
        hu.append(circ(w * .055, 6, 0, cy))
        hu += [rombo(math.pi / 3 * i + .52, .09, .24, .045) for i in range(6)]
    elif var == 1:    # estrella
        hu += [rombo(math.pi / 4 * i, .07, .25 if i % 2 == 0 else .19, .035) for i in range(8)]
    else:             # hojas en espejo
        for s in (-1, 1):
            hu.append([(s * w * a, cy + h * b) for a, b in ((.04, -.02), (.16, .10), (.28, .10), (.18, -.02))])
            hu.append([(s * w * a, cy + h * b) for a, b in ((.04, -.08), (.16, -.07), (.24, -.16), (.10, -.18))])
        hu.append(circ(w * .045, 6, 0, cy + h * .10))
    for i in range(6):
        x = -w / 2 + w * (i + .5) / 6
        hu.append([(x - w * .035, -h * .12), (x, -h * .16), (x + w * .035, -h * .12), (x, -h * .08)])
    for i in range(n):
        x = -w / 2 + w * (i + .5) / n
        hu.append([(x - w * .03, -h * .84), (x, -h * .90), (x + w * .03, -h * .84), (x, -h * .78)])
    p.extru([borde] + hu, .004, mat, 0, pos, r=r, canto=False)


def guirnalda(p, a, b, flecha, w=.40, h=.42, sem=0, cols=('azul', 'blanco', 'esmeralda', 'azulClaro')):
    a, b = A(a, float), A(b, float)
    n = int(np.linalg.norm(b - a) / (w * 1.06))
    f = lambda t: a + (b - a) * t - A([0, flecha * 4 * t * (1 - t), 0])
    p.tubo([f(t) for t in np.linspace(0, 1, 16)], .008, 'blanco', 4)
    giro = math.degrees(math.atan2(-(b - a)[2], (b - a)[0]))
    for i in range(n):
        t = (i + .5) / n
        d = f(t + .01) - f(t - .01)
        inc = math.degrees(math.atan2(d[1], np.linalg.norm(d[[0, 2]])))
        banderin(p, tuple(f(t)), (6 * math.sin(i * 1.7 + sem), giro, inc), w, h, cols[(i + sem) % len(cols)], (i + sem) % 3)


# ---------- basamentos, jardinería y columnas ----------
def basamento(p, w, d, alto=.24, juntas=(12, 7), z=0):
    """Plataforma de maqueta: zócalo de grafito y piso de porcelana con losetas."""
    p.extru(rrect(w, d, .2, 4, 0, z), alto * .55, 'grafitoMedio', .02, (0, 0, 0), 'xz')
    p.extru(rrect(w - .16, d - .16, .14, 4, 0, z), alto * .45, 'porcelana', .018, (0, alto * .55 - .001, 0), 'xz')
    losetas(p, -w / 2 + .16, w / 2 - .16, z - d / 2 + .16, z + d / 2 - .16, alto - .002, *juntas, 'blanco', .014, .022, .007, alterna='porcelana')


def arbolito(p, c, h=.9, r=.32, n=90, sem=1):
    """Arbusto de maqueta con hojas reales y tallo."""
    with p.en(c):
        p.tubo([(0, 0, 0), (.02, h * .3, .01), (0, h * .55, 0)], [.028, .018, .012], 'madera', 6, 3)
        for i in range(n):
            a, t = i * 2.39996, (i + .5) / n
            q = r * math.sqrt(1 - (2 * t - 1) ** 2) * (.72 + .28 * az(i, sem))
            y = h * .62 + r * 1.05 * (2 * t - 1)
            hoja_simple(p, (q * .75 * math.cos(a), y, -q * .75 * math.sin(a)), a + .5 * (az(i, 8) - .5), r * .52, r * .30, ('hoja', 'hoja', 'esmeralda', 'esmeraldaProfunda')[i % 4], .8 * (2 * t - .75))


def columna(p, x, z, y0, h, r=.20, estrias=18, mat='blanco'):
    """Columna estriada con basa, éntasis y capitel."""
    p.caja((x, y0, z), (r * 2.7, .07, r * 2.7), mat, .012, base=True)
    p.torno([(r * 1.28, .07), (r * 1.34, .10), (r * 1.28, .14), (r * 1.12, .155), (r * 1.16, .19), (r * 1.06, .22)], mat, 20, (x, y0, z), umbral=70)
    n = estrias * 2
    v, f = [], []
    for y, q in zip([.20, h * .35, h * .7, h - .24], [r, r * .985, r * .93, r * .86]):
        for i in range(n):
            a = 2 * math.pi * i / n
            k = q * (1 if i % 2 else .90)
            v.append((x + k * math.sin(a), y0 + y, z + k * math.cos(a)))
    for k in range(3):
        for i in range(n):
            j = (i + 1) % n
            f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    p.agrega(v, f, mat, umbral=24)
    p.torno([(r * .90, h - .27), (r * .96, h - .25), (r * .90, h - .22), (r * .92, h - .19), (r * 1.22, h - .10), (r * 1.26, h - .08)], mat, 20, (x, y0, z), umbral=60)
    p.caja((x, y0 + h - .085, z), (r * 2.7, .085, r * 2.7), mat, .012, base=True)


def balaustrada(p, a, b, y, h=.34, paso=.17, mat='blanco'):
    a, b = A(a, float), A(b, float)
    L = np.linalg.norm(b - a)
    giro = math.degrees(math.atan2(-(b - a)[1], (b - a)[0]))
    with p.en(((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), (0, giro, 0)):
        p.caja((0, 0, 0), (L, .05, .13), mat, .010, base=True)
        p.caja((0, h - .055, 0), (L, .055, .15), mat, .014, base=True)
        n = max(2, int(L / paso))
        for i in range(n):
            p.torno([(.022, .05), (.042, .07), (.026, .10), (.050, .16), (.044, .20), (.020, .25), (.034, h - .05)], mat, 7, (-L / 2 + L * (i + .5) / n, 0, 0), umbral=80)
        for s in (-1, 1):
            p.caja((s * L / 2, 0, 0), (.17, h + .05, .17), mat, .015, base=True)
