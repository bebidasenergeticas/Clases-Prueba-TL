"""
Constructor de piezas para la maqueta contable.

CONVENCIÓN: todo se modela en ejes de three.js (x derecha, y arriba, +z al frente, hacia la cámara).
Al cerrar cada pieza se convierte a Blender: (x, y, z) -> (x, -z, y), de modo que el frente queda en -Y
y el exportador glTF lo regresa a +Z. Cada pieza acumula geometría en arreglos y produce UNA malla con varios
materiales y normales por esquina calculadas aquí (ponderadas por área), así los biseles se leen suaves con pocos polígonos.
"""
import math
from contextlib import contextmanager

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

from materiales import material

C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # three -> Blender
rad = math.radians


def rot(rx=0, ry=0, rz=0):
    """Matriz 3x3 con giros en grados, orden Z·Y·X (primero X)."""
    a, b, c = rad(rx), rad(ry), rad(rz)
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X


def tr(pos=(0, 0, 0), r=(0, 0, 0), esc=1):
    M = np.eye(4)
    e = np.array([esc] * 3 if np.isscalar(esc) else esc, float)
    M[:3, :3] = rot(*r) @ np.diag(e)
    M[:3, 3] = pos
    return M


EJES = {'y': np.eye(3), 'z': np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float), 'x': np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1]], float)}


def normales(v, caras, umbral=50):
    """Normal por esquina: promedia caras vecinas cuyo ángulo es menor al umbral, ponderadas por área²."""
    nf = len(caras)
    fn = np.zeros((nf, 3))
    ar = np.zeros(nf)
    for i, c in enumerate(caras):
        p = v[list(c)]
        n = np.cross(p, np.roll(p, -1, 0)).sum(0)
        L = np.linalg.norm(n)
        ar[i] = L
        fn[i] = n / L if L > 1e-14 else (0, 1, 0)
    fi = np.repeat(np.arange(nf), [len(c) for c in caras])
    vi = np.concatenate([np.asarray(c) for c in caras])
    orden = np.argsort(vi, kind='stable')
    cortes = np.searchsorted(vi[orden], np.arange(len(v) + 1))
    N = np.zeros((len(vi), 3))
    cu = math.cos(rad(umbral))
    w = ar * ar + 1e-16
    for k in range(len(v)):
        idx = orden[cortes[k]:cortes[k + 1]]
        if len(idx) == 0:
            continue
        f = fi[idx]
        n = fn[f]
        s = ((n @ n.T) >= cu) * w[f]
        N[idx] = s @ n
    L = np.linalg.norm(N, axis=1, keepdims=True)
    return np.where(L > 1e-20, N / np.maximum(L, 1e-20), np.repeat(fn, [len(c) for c in caras], 0))


# ---------- contornos 2D (sentido antihorario) ----------
def rrect(w, h, r=.1, seg=4, cx=0, cy=0):
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    if r <= 1e-5:
        return [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]
    P = []
    for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for i in range(seg + 1):
            a = rad(a0 + 90 * i / seg)
            P.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return P


def circ(r, n=32, cx=0, cy=0, a0=0, ry=None):
    return [(cx + r * math.cos(rad(a0) + 2 * math.pi * i / n), cy + (ry or r) * math.sin(rad(a0) + 2 * math.pi * i / n)) for i in range(n)]


def portal(w, h, n=12, cx=0, y0=0):
    """Vano con arco de medio punto."""
    r = w / 2
    return [(cx - r, y0), (cx + r, y0)] + [(cx + r * math.cos(math.pi * i / n), y0 + h - r + r * math.sin(math.pi * i / n)) for i in range(n + 1)]


def engrane(paso, dientes, alto, fase=0):
    """Contorno de engrane: 'paso' es el radio primitivo; mitad diente, mitad hueco."""
    P = []
    ri, re = paso - alto * .55, paso + alto * .45
    for i in range(dientes):
        for r, f in ((ri, -.30), (re, -.15), (re, .15), (ri, .30)):
            a = 2 * math.pi * (i + f) / dientes + fase
            P.append((r * math.cos(a), r * math.sin(a)))
    return P


def area2(P):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))


def desplaza(P, d):
    """Desplaza el contorno hacia la izquierda (hacia el material)."""
    P = np.array(P, float)
    e = np.roll(P, -1, 0) - P
    e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9)
    n = np.stack([-e[:, 1], e[:, 0]], 1)
    n0 = np.roll(n, 1, 0)
    m = n + n0
    k = np.maximum((m * n).sum(1, keepdims=True), .35)
    return P + m / k * d


def catmull(pts, k, cerrado=False):
    P = np.array(pts, float)
    n = len(P)
    if k <= 1:
        return P
    sal = []
    for i in range(n if cerrado else n - 1):
        g = (lambda j: P[j % n]) if cerrado else (lambda j: P[min(max(j, 0), n - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.arange(k) / k:
            sal.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not cerrado:
        sal.append(P[-1])
    return np.array(sal)


class Pieza:
    TODAS = {}

    def __init__(self, nombre, padre=None, pos=(0, 0, 0), sombra=True):
        self.nombre, self.padre, self.pos = nombre, padre, pos
        self.V, self.F, self.N, self.m = [], [], [], []
        self.nv = 0
        self.M = np.eye(4)
        self.hijos = []
        if padre is not None:
            padre.hijos.append(self)
        else:
            Pieza.TODAS[nombre] = self

    @contextmanager
    def en(self, pos=(0, 0, 0), r=(0, 0, 0), esc=1):
        g = self.M
        self.M = g @ tr(pos, r, esc)
        try:
            yield self
        finally:
            self.M = g

    def agrega(self, v, caras, mat, nv=None, nc=None, umbral=50):
        """nv: normales por vértice; nc: por esquina; si no hay, se calculan."""
        v = np.asarray(v, float)
        if nc is None:
            nc = np.asarray(nv, float)[np.concatenate([np.asarray(c) for c in caras])] if nv is not None else normales(v, caras, umbral)
        if nv is not None:                      # control: el sentido de las caras debe coincidir con las normales dadas
            c0 = [c for c in caras if len(c) > 2][:: max(1, len(caras) // 24)]
            mal = sum(np.cross(v[c[1]] - v[c[0]], v[c[2]] - v[c[0]]) @ np.asarray(nv)[c[0]] < -1e-9 for c in c0)
            if mal > len(c0) * .6:
                print('AVISO: caras invertidas en', self.nombre, mat)
        A = self.M[:3, :3]
        v = v @ A.T + self.M[:3, 3]
        nc = nc @ np.linalg.inv(A)
        nc /= np.maximum(np.linalg.norm(nc, axis=1, keepdims=True), 1e-12)
        if np.linalg.det(A) < 0:
            i = 0
            inv = []
            for c in caras:
                k = len(c)
                nc[i:i + k] = nc[i:i + k][::-1]
                inv.append(tuple(c)[::-1])
                i += k
            caras = inv
        self.V.append(v)
        self.F += [tuple(int(x) + self.nv for x in c) for c in caras]
        self.N.append(nc)
        self.m += [mat] * len(caras)
        self.nv += len(v)

    # ---------- primitivas ----------
    def caja(self, c, s, mat, b=.03, seg=1, r=(0, 0, 0), base=False):
        """Caja biselada centrada en c (o apoyada en c si base=True)."""
        h = np.array(s, float) / 2
        c = np.array(c, float)
        if base:
            c[1] += h[1]
        b = min(b, h.min() * .98)
        with self.en(c, r):
            if b <= 1e-4:
                v = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * h
                f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
                self.agrega(v, f, mat, umbral=1)
                return
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1)
            for w in bm.verts:
                w.co = Vector(np.array(w.co) * 2 * h)
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=False)
            bm.verts.index_update()
            v = np.array([w.co[:] for w in bm.verts])
            f = [tuple(w.index for w in q.verts) for q in bm.faces]
            bm.free()
            n = v - np.clip(v, -(h - b), h - b)
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            self.agrega(v, f, mat, nv=n)

    def loseta(self, c, w, h, mat, g=.02, b=.008, r=(0, 0, 0)):
        """Azulejo barato (10 triángulos): cara al frente (+z) con canto achaflanado; c es el centro de la cara trasera."""
        a, d = w / 2, h / 2
        v = [(-a, -d, 0), (a, -d, 0), (a, d, 0), (-a, d, 0), (-a + b, -d + b, g), (a - b, -d + b, g), (a - b, d - b, g), (-a + b, d - b, g)]
        with self.en(c, r):
            self.agrega(v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, umbral=30)

    def placa(self, c, w, h, mat, r=(0, 0, 0)):
        """Un solo rectángulo mirando a +z (etiquetas, pantallas)."""
        with self.en(c, r):
            self.agrega([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], mat)

    def extru(self, lazos, prof, mat, b=.03, c=(0, 0, 0), plano='xy', bt=None, seg=1, umbral=50, r=(0, 0, 0), canto=True, fondo=True):
        """
        canto=False omite las paredes (hojas de papel); fondo=False omite la tapa trasera (oculta).
        Extruye un contorno (con huecos). plano 'xy': de z=0 a z=prof (frente en +z); 'xz': planta, de y=0 a y=prof;
        'zy': costado, de x=0 a x=prof. b = bisel del frente/arriba, bt = del lado opuesto.
        """
        if not isinstance(lazos[0][0], (tuple, list, np.ndarray)):
            lazos = [lazos]
        lazos = [list(map(tuple, L)) for L in lazos]
        lazos = [L if (area2(L) > 0) == (i == 0) else L[::-1] for i, L in enumerate(lazos)]
        bt = b if bt is None else bt
        anillos = []  # (desplazamiento, z)
        if bt > 0:
            anillos += [(bt * (1 - math.sin(a)), bt * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, seg + 1)]
        else:
            anillos += [(0, 0)]
        if b > 0:
            anillos += [(b * (1 - math.cos(a)), prof - b * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, seg + 1)]
        else:
            anillos += [(0, prof)]
        v, f, fm = [], [], []
        ini = []
        for L in lazos:
            n = len(L)
            i0 = len(v)
            ini.append(i0)
            for d, z in anillos:
                Q = desplaza(L, d) if d > 0 else np.array(L)
                v += [(x, y, z) for x, y in Q]
            for k in range(len(anillos) - 1 if canto else 0):
                for j in range(n):
                    a, bb = i0 + k * n + j, i0 + k * n + (j + 1) % n
                    f.append((a, bb, bb + n, a + n))
        K = len(anillos)
        if len(lazos) == 1:
            n = len(lazos[0])
            if fondo:
                f.append(tuple(reversed(range(n))))
            f.append(tuple(range((K - 1) * n, K * n)))
        else:
            mapa0 = [i0 + j for i0, L in zip(ini, lazos) for j in range(len(L))]
            mapa1 = [i0 + (K - 1) * len(L) + j for i0, L in zip(ini, lazos) for j in range(len(L))]
            tri = tessellate_polygon([[Vector((v[i0 + j][0], v[i0 + j][1], 0)) for j in range(len(L))] for i0, L in zip(ini, lazos)])
            for t in tri:
                p = [v[mapa0[q]] for q in t]
                s = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])
                if abs(s) < 1e-10:
                    continue
                t = t if s > 0 else t[::-1]
                if fondo:
                    f.append(tuple(mapa0[q] for q in t[::-1]))
                f.append(tuple(mapa1[q] for q in t))
        A = {'xy': np.eye(3), 'xz': np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float), 'zy': np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], float)}[plano]
        g = self.M
        M = tr(c, r)
        M[:3, :3] = M[:3, :3] @ A
        self.M = g @ M
        self.agrega(v, f, mat, umbral=umbral)
        self.M = g

    def torno(self, perfil, mat, seg=32, c=(0, 0, 0), eje='y', cerrado=False, umbral=40, arco=360, a0=0, r=(0, 0, 0)):
        """Revolución de un perfil [(radio, altura)] recorrido de abajo hacia arriba por fuera."""
        P = np.array(perfil, float)
        k = len(P)
        lleno = arco >= 360
        ns = seg if lleno else seg + 1
        a = rad(a0) + np.arange(ns) * rad(arco) / seg
        v, idx = [], []
        for r_, y in P:
            if r_ < 1e-6:
                idx.append([len(v)] * ns)
                v.append((0, y, 0))
            else:
                idx.append(list(range(len(v), len(v) + ns)))
                v += [(r_ * math.sin(t), y, r_ * math.cos(t)) for t in a]
        f = []
        for i in range(k if cerrado else k - 1):
            A, B = idx[i], idx[(i + 1) % k]
            y0, y1 = P[i][1], P[(i + 1) % k][1]
            polo0, polo1 = P[i][0] < 1e-6, P[(i + 1) % k][0] < 1e-6
            if lleno and abs(y0 - y1) < 1e-9 and (polo0 or polo1):
                f.append(tuple(B[::-1]) if polo0 else tuple(A))
                continue
            for j in range(seg):
                q = (j + 1) % ns
                if polo0:
                    f.append((A[0], B[q], B[j]))
                elif polo1:
                    f.append((A[j], A[q], B[0]))
                else:
                    f.append((A[j], A[q], B[q], B[j]))
        g = self.M
        M = tr(c, r)
        M[:3, :3] = M[:3, :3] @ EJES[eje]
        self.M = g @ M
        self.agrega(v, f, mat, umbral=umbral)
        self.M = g

    def cil(self, c, r, h, mat, seg=24, b=.03, eje='y', r2=None, bb=None, umbral=50, giro=(0, 0, 0), a0=0):
        """Cilindro/cono con bisel; c es el centro de la base."""
        r2 = r if r2 is None else r2
        bb = b if bb is None else bb
        P = [(0, 0)] + ([(r - bb, 0), (r, bb)] if bb > 0 else [(r, 0)]) + ([(r2, h - b), (r2 - b, h)] if b > 0 else [(r2, h)]) + [(0, h)]
        self.torno(P, mat, seg, c, eje, umbral=umbral, r=giro, a0=a0)

    def anillo(self, c, r0, r1, h, mat, seg=48, b=.03, eje='y', giro=(0, 0, 0), arco=360, a0=0):
        """Anillo de sección rectangular biselada, r0 interior, r1 exterior, desde c hacia +eje."""
        P = [(r0 + b, 0), (r1 - b, 0), (r1, b), (r1, h - b), (r1 - b, h), (r0 + b, h), (r0, h - b), (r0, b)] if b > 0 else [(r0, 0), (r1, 0), (r1, h), (r0, h)]
        self.torno(P, mat, seg, c, eje, cerrado=True, umbral=50, r=giro, arco=arco, a0=a0)

    def toro(self, c, R, r, mat, seg=48, sr=8, eje='y', giro=(0, 0, 0), ry=None, arco=360, a0=0):
        P = [(R + r * math.cos(2 * math.pi * i / sr), (ry or r) * math.sin(2 * math.pi * i / sr)) for i in range(sr)]
        self.torno(P, mat, seg, c, eje, cerrado=True, umbral=100, r=giro, arco=arco, a0=a0)

    def esfera(self, c, r, mat, nu=20, nv=12, t0=0, t1=180, giro=(0, 0, 0)):
        """Elipsoide; t0,t1 = ángulo polar inicial/final desde +y (para casquetes)."""
        r = np.array([r] * 3 if np.isscalar(r) else r, float)
        v, n, f = [], [], []
        T = np.radians(np.linspace(t0, t1, nv + 1))
        idx = []
        for t in T:
            if math.sin(t) < 1e-6:
                idx.append([len(v)] * nu)
                L = [(0, math.cos(t), 0)]
            else:
                idx.append(list(range(len(v), len(v) + nu)))
                L = [(math.sin(t) * math.sin(2 * math.pi * j / nu), math.cos(t), math.sin(t) * math.cos(2 * math.pi * j / nu)) for j in range(nu)]
            for q in L:
                v.append(np.array(q) * r)
                w = np.array(q) / r
                n.append(w / np.linalg.norm(w))
        for i in range(nv):
            A, B = idx[i], idx[i + 1]
            for j in range(nu):
                q = (j + 1) % nu
                if A[0] == A[1]:
                    f.append((A[0], B[j], B[q]))
                elif B[0] == B[1]:
                    f.append((A[j], B[0], A[q]))
                else:
                    f.append((A[j], B[j], B[q], A[q]))
        with self.en(c, giro):
            self.agrega(v, f, mat, nv=n)

    def tubo(self, pts, r, mat, seg=8, k=1, cerrado=False, aplanar=1, tapas=True):
        """Barrido circular a lo largo de una curva. k = subdivisiones Catmull-Rom; r número, lista o función(t)."""
        P = catmull(pts, k, cerrado)
        n = len(P)
        T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if cerrado else np.gradient(P, axis=0)
        T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
        u = np.cross(T[0], (0, 1, 0) if abs(T[0][1]) < .9 else (1, 0, 0))
        u /= np.linalg.norm(u)
        R = [r(i / (n - 1)) if callable(r) else (np.interp(i / (n - 1), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else r) for i in range(n)]
        v, nn, f = [], [], []
        for i in range(n):
            u = u - T[i] * (u @ T[i])
            u /= np.linalg.norm(u)
            w = np.cross(T[i], u)
            for j in range(seg):
                a = 2 * math.pi * j / seg
                d = u * math.cos(a) + w * math.sin(a) * aplanar
                v.append(P[i] + d * R[i])
                d = u * math.cos(a) * aplanar + w * math.sin(a)
                nn.append(d / np.linalg.norm(d))
        for i in range(n if cerrado else n - 1):
            q = (i + 1) % n
            for j in range(seg):
                s = (j + 1) % seg
                f.append((i * seg + j, i * seg + s, q * seg + s, q * seg + j))
        self.agrega(v, f, mat, nv=nn)
        if tapas and not cerrado and seg > 2:
            self.agrega(v[:seg], [tuple(reversed(range(seg)))], mat)
            self.agrega(v[-seg:], [tuple(range(seg))], mat)

    def lamina(self, fun, nu, nv, mat, g=.02, umbral=60, mat_rev=None, canto=True):
        """Superficie paramétrica con grosor. fun(u,v)->(x,y,z), u,v en [0,1]; frente = du × dv."""
        U = np.array([[fun(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)], float)
        du, dv = np.gradient(U, axis=0), np.gradient(U, axis=1)
        n = np.cross(du, dv)
        n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-12)
        A, B = U + n * g / 2, U - n * g / 2
        W = nv + 1
        q = [(i * W + j, (i + 1) * W + j, (i + 1) * W + j + 1, i * W + j + 1) for i in range(nu) for j in range(nv)]
        self.agrega(A.reshape(-1, 3), q, mat, nv=n.reshape(-1, 3))
        self.agrega(B.reshape(-1, 3), [c[::-1] for c in q], mat_rev or mat, nv=-n.reshape(-1, 3))
        if not canto:
            return
        borde = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
        m = len(borde)
        v = [A[i, j] for i, j in borde] + [B[i, j] for i, j in borde]
        self.agrega(v, [(k, k + m, (k + 1) % m + m, (k + 1) % m) for k in range(m)], mat, umbral=umbral)

    def tris(self):
        return sum(len(c) - 2 for c in self.F) + sum(h.tris() for h in self.hijos)

    # ---------- cierre ----------
    def objeto(self, col=None):
        """Crea el objeto de Blender (y sus hijos)."""
        me = bpy.data.meshes.new(self.nombre)
        if self.nv:
            V = np.concatenate(self.V) @ C.T
            N = np.concatenate(self.N) @ C.T
            me.from_pydata(V.tolist(), [], self.F)
            usados = list(dict.fromkeys(self.m))
            for u in usados:
                me.materials.append(material(u))
            me.polygons.foreach_set('material_index', [usados.index(x) for x in self.m])
            me.polygons.foreach_set('use_smooth', [True] * len(self.F))
            me.normals_split_custom_set(N.tolist())
            me.update()
        o = bpy.data.objects.new(self.nombre, me)
        (col or bpy.context.scene.collection).objects.link(o)
        o.location = C @ np.array(self.pos, float)
        for h in self.hijos:
            q = h.objeto(col)
            q.parent = o
        return o


# ---------- animación ----------
def animar(accion, cuadros, partes, paso=2):
    """
    partes = {objeto: función(t)->dict(r=(rx,ry,rz) grados en ejes three, p=(dx,dy,dz))}, t en [0,1] y ciclo perfecto.
    Crea una acción única con una ranura por objeto y la deja en una pista NLA del mismo nombre.
    """
    act = bpy.data.actions.new(accion)
    act.use_fake_user = True
    B = Matrix(C.tolist())
    for o, fn in partes.items():
        o.rotation_mode = 'QUATERNION'
        base = o.location.copy()
        ad = o.animation_data_create()
        ad.action = act
        q0 = None
        for k in range(0, cuadros + 1, paso):
            d = fn((k % cuadros) / cuadros if not getattr(fn, 'abierta', False) else k / cuadros)
            R = B @ Matrix(rot(*d.get('r', (0, 0, 0))).tolist()) @ B.transposed()
            q = R.to_quaternion()
            if q0 and q.dot(q0) < 0:
                q.negate()
            q0 = q
            o.rotation_quaternion = q
            o.keyframe_insert('rotation_quaternion', frame=k)
            if 'p' in d:
                o.location = base + Vector(C @ np.array(d['p'], float))
                o.keyframe_insert('location', frame=k)
        ranura = ad.action_slot
        ad.action = None
        pista = ad.nla_tracks.new()
        pista.name = accion
        tira = pista.strips.new(accion, 0, act)
        tira.action_slot = ranura
        o.location = base
        o.rotation_quaternion = (1, 0, 0, 0)
    return act
