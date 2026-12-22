"""Modelado orgánico con campos de distancia (SDF): uniones suaves -> malla por redes de superficie -> decimado con normales exactas."""
import bpy
import numpy as np

A = np.array


def elip(p, c, r):
    r = A([r] * 3 if np.isscalar(r) else r, float)
    q = p - A(c, float)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def caps(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a, b = A(a, float), A(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def cadena(p, pts, rs, k=.01):
    f = None
    for i in range(len(pts) - 1):
        g = caps(p, pts[i], pts[i + 1], rs[i], rs[i + 1])
        f = g if f is None else union(f, g, k)
    return f


def rcaja(p, c, s, r):
    q = np.abs(p - A(c, float)) - (A(s, float) / 2 - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def union(a, b, k=.03):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def inter(a, b, k=.02):
    return -union(-a, -b, k)


def resta(a, b, k=.02):
    return inter(a, -b, k)


def gira(p, c, m):
    """Expresa p en el marco local girado (m = matriz 3x3) con origen c."""
    return (p - A(c, float)) @ m


def malla(f, lo, hi, paso):
    """Redes de superficie ingenuas, vectorizadas."""
    lo, hi = A(lo, float), A(hi, float)
    n = np.ceil((hi - lo) / paso).astype(int) + 1
    ej = [lo[i] + np.arange(n[i]) * paso for i in range(3)]
    G = np.stack(np.meshgrid(*ej, indexing='ij'), -1)
    F = f(G)
    D = F < 0
    n1 = n - 1
    suma = np.zeros((*n1, 3))
    cta = np.zeros(n1)
    esq = lambda X, d: X[d[0]:n1[0] + d[0], d[1]:n1[1] + d[1], d[2]:n1[2] + d[2]]
    for eje in range(3):
        o = [i for i in range(3) if i != eje]
        for u in (0, 1):
            for w in (0, 1):
                d0 = [0, 0, 0]
                d0[o[0]], d0[o[1]] = u, w
                d1 = list(d0)
                d1[eje] = 1
                a, b = esq(F, d0), esq(F, d1)
                m = esq(D, d0) != esq(D, d1)
                t = np.where(m, a / np.where(m, a - b, 1), 0)
                q = np.zeros((*n1, 3))
                q[..., o[0]], q[..., o[1]], q[..., eje] = u, w, t
                suma += q * m[..., None]
                cta += m
    act = cta > 0
    ids = -np.ones(n1, int)
    ids[act] = np.arange(act.sum())
    I = np.argwhere(act)
    V = lo + (I + suma[act] / cta[act][:, None]) * paso
    Q = []
    for eje in range(3):
        a, b = (eje + 1) % 3, (eje + 2) % 3
        s0 = [slice(None)] * 3
        s1 = [slice(None)] * 3
        s0[eje], s1[eje] = slice(0, -1), slice(1, None)
        cam = np.argwhere(D[tuple(s0)] != D[tuple(s1)])
        cam = cam[(cam[:, a] > 0) & (cam[:, b] > 0) & (cam[:, a] < n1[a]) & (cam[:, b] < n1[b])]
        den = D[tuple(cam.T)]
        def cel(da, db):
            c = cam.copy()
            c[:, a] -= da
            c[:, b] -= db
            return ids[tuple(c.T)]
        q = np.stack([cel(1, 1), cel(0, 1), cel(0, 0), cel(1, 0)], 1)
        Q.append(np.where(den[:, None], q, q[:, ::-1]))
    return V, np.concatenate(Q)


def gradiente(f, P, e=2e-3):
    return np.stack([(f(P + d) - f(P - d)) / (2 * e) for d in np.eye(3) * e], -1)


def organico(pieza, f, lo, hi, mat, tris=1500, paso=.018, simetria=False):
    """Agrega a la pieza la isosuperficie de f decimada a ~tris triángulos, con normales tomadas del propio campo."""
    V, Q = malla(f, lo, hi, paso)
    me = bpy.data.meshes.new('_t')
    me.from_pydata(V.tolist(), [], Q.tolist())
    o = bpy.data.objects.new('_t', me)
    bpy.context.scene.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE')
    d.ratio = min(1, tris / (2 * len(Q)))
    if simetria:
        d.use_symmetry = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([w.co[:] for w in e.vertices])
    c = [tuple(p.vertices) for p in e.polygons]
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    for _ in range(3):
        g = gradiente(f, v)
        g2 = np.maximum((g * g).sum(-1), .2)
        v -= np.clip((f(v) / g2), -paso, paso)[:, None] * g
    n = gradiente(f, v, paso * .45)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    # descarta triángulos degenerados o volteados por el decimado
    ok = []
    for t in c:
        a = v[list(t)]
        w = np.cross(a[1] - a[0], a[2] - a[0])
        L = np.linalg.norm(w)
        if L > 1e-9:
            ok.append(t)
    pieza.agrega(v, ok, mat, nv=n)
