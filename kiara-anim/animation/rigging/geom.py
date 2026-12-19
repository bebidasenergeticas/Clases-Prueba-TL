"""Geometría 2D pura (sin bpy): polígonos, splines, cápsulas y contornos.
Todas las formas son listas de (x, z) en el espacio local de la articulación.
"""
import math


def ellipse(cx, cz, rx, rz, n=48, rot=0.0, a0=0.0, a1=2 * math.pi):
    pts = []
    full = abs((a1 - a0) - 2 * math.pi) < 1e-6
    m = n if full else n + 1
    for i in range(m):
        a = a0 + (a1 - a0) * i / n
        x, z = rx * math.cos(a), rz * math.sin(a)
        c, s = math.cos(rot), math.sin(rot)
        pts.append((cx + x * c - z * s, cz + x * s + z * c))
    return pts


def catmull(pts, closed=True, seg=10, tension=0.5):
    """Spline Catmull-Rom suave que pasa por los puntos de control."""
    out = []
    n = len(pts)
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[i]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else pts[(i + 1) % n]
        for k in range(seg):
            t = k / seg
            t2, t3 = t * t, t * t * t
            out.append(tuple(
                tension * ((2 * p1[j]) + (-p0[j] + p2[j]) * t
                           + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                           + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)
                for j in range(2)))
    if not closed:
        out.append(pts[-1])
    return out


def blob(pts, seg=10):
    return catmull(pts, True, seg)


def capsule(p0, p1, r0, r1, n=14):
    """Extremidad redondeada (cápsula cónica) de p0 a p1."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dz) or 1e-6
    ang = math.atan2(dz, dx)
    pts = []
    for i in range(n + 1):  # extremo p1, de +perp a -perp pasando por delante
        a = ang + math.pi / 2 - math.pi * i / n
        pts.append((p1[0] + r1 * math.cos(a), p1[1] + r1 * math.sin(a)))
    for i in range(n + 1):  # extremo p0
        a = ang - math.pi / 2 - math.pi * i / n
        pts.append((p0[0] + r0 * math.cos(a), p0[1] + r0 * math.sin(a)))
    return pts


def thick_line(pts, w0, w1=None, cap=True):
    """Trazo con grosor variable (para cejas, pestañas, cordones, vetas)."""
    w1 = w0 if w1 is None else w1
    n = len(pts)
    left, right = [], []
    for i, p in enumerate(pts):
        a = pts[max(i - 1, 0)]
        b = pts[min(i + 1, n - 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dz) or 1e-6
        nx, nz = -dz / L, dx / L
        t = i / max(n - 1, 1)
        w = (w0 + (w1 - w0) * t) / 2
        if cap:
            w *= max(0.35, math.sin(math.pi * (0.08 + 0.84 * t)) ** 0.35)
        left.append((p[0] + nx * w, p[1] + nz * w))
        right.append((p[0] - nx * w, p[1] - nz * w))
    return left + right[::-1]


def area(pts):
    return 0.5 * sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1]
                     for i in range(len(pts)))


def ccw(pts):
    return pts if area(pts) > 0 else pts[::-1]


def offset(pts, w):
    """Desplaza el contorno hacia afuera w unidades (para el delineado)."""
    pts = ccw(pts)
    n = len(pts)
    out = []
    for i in range(n):
        a, p, b = pts[i - 1], pts[i], pts[(i + 1) % n]
        e1 = (p[0] - a[0], p[1] - a[1])
        e2 = (b[0] - p[0], b[1] - p[1])
        def nrm(e):
            L = math.hypot(*e) or 1e-9
            return (e[1] / L, -e[0] / L)
        n1, n2 = nrm(e1), nrm(e2)
        vx, vz = n1[0] + n2[0], n1[1] + n2[1]
        L = math.hypot(vx, vz) or 1e-9
        vx, vz = vx / L, vz / L
        cosh = max(0.5, vx * n1[0] + vz * n1[1])
        out.append((p[0] + vx * w / cosh, p[1] + vz * w / cosh))
    return out


def xf(pts, tx=0.0, tz=0.0, rot=0.0, sx=1.0, sz=1.0):
    c, s = math.cos(rot), math.sin(rot)
    return [(tx + (x * sx) * c - (z * sz) * s, tz + (x * sx) * s + (z * sz) * c) for x, z in pts]


def mirror_x(pts):
    return [(-x, z) for x, z in pts][::-1]


def dedupe(pts, eps=1e-5):
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > eps:
            out.append(p)
    if len(out) > 2 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) < eps:
        out.pop()
    return out
