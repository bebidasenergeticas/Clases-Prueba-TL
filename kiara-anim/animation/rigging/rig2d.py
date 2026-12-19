"""Rig 2D jerárquico: cinemática directa (FK) e inversa de 2 huesos (IK).
Puro Python: lo usan el baker de Blender, el exportador SVG y el planificador de mirada.

Pose = dict con:
  'rot'   : {joint: grados CCW adicionales a la rotación de reposo}
  'loc'   : {joint: (dx, dz) desplazamiento adicional del pivote}
  'scale' : {joint: (sx, sz)}
  'root'  : (x, z) posición mundial del root
"""
import math


def mat(tx, tz, ang_deg, sx=1.0, sz=1.0):
    a = math.radians(ang_deg)
    c, s = math.cos(a), math.sin(a)
    return ((c * sx, -s * sz, tx), (s * sx, c * sz, tz))


def mul(A, B):
    return ((A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1], A[0][0] * B[0][2] + A[0][1] * B[1][2] + A[0][2]),
            (A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1], A[1][0] * B[0][2] + A[1][1] * B[1][2] + A[1][2]))


def apply(M, p):
    return (M[0][0] * p[0] + M[0][1] * p[1] + M[0][2], M[1][0] * p[0] + M[1][1] * p[1] + M[1][2])


class Rig:
    def __init__(self, joints):
        self.joints = joints
        self.order = []
        seen = set()
        def visit(j):
            if j in seen:
                return
            par = joints[j][0]
            if par:
                visit(par)
            seen.add(j)
            self.order.append(j)
        for j in joints:
            visit(j)

    def local(self, j, pose):
        par, (ox, oz), rest = self.joints[j]
        dx, dz = pose.get('loc', {}).get(j, (0, 0))
        r = rest + pose.get('rot', {}).get(j, 0.0)
        sx, sz = pose.get('scale', {}).get(j, (1, 1))
        if par is None:
            rx, rz = pose.get('root', (0, 0))
            return mat(rx + ox + dx, rz + oz + dz, r, sx, sz)
        return mat(ox + dx, oz + dz, r, sx, sz)

    def world(self, pose):
        W = {}
        for j in self.order:
            par = self.joints[j][0]
            L = self.local(j, pose)
            W[j] = mul(W[par], L) if par else L
        return W

    def world_angle(self, W, j):
        M = W[j]
        return math.degrees(math.atan2(M[1][0], M[0][0]))


def ik2(base, target, L1, L2, knee_dir=1.0):
    """IK analítica de 2 huesos. Devuelve ángulos mundiales (grados) del hueso 1 y 2
    medidos desde el eje -z (hueso colgando hacia abajo = 0). knee_dir=+1 dobla hacia +x."""
    dx, dz = target[0] - base[0], target[1] - base[1]
    d = math.hypot(dx, dz)
    d = min(max(d, abs(L1 - L2) + 1e-4), L1 + L2 - 1e-4)
    a_t = math.atan2(dz, dx)  # dirección al objetivo
    cos_a = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)
    a1 = math.acos(max(-1, min(1, cos_a)))
    # rodilla hacia +x: para pierna colgando (a_t ~ -90°) sumar el ángulo
    th1 = a_t + knee_dir * a1
    k = (base[0] + L1 * math.cos(th1), base[1] + L1 * math.sin(th1))
    th2 = math.atan2(target[1] - k[1], target[0] - k[0])
    # convertir a "desde -z" CCW
    return math.degrees(th1) + 90.0, math.degrees(th2) + 90.0, k
