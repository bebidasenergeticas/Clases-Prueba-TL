"""Ciclo de caminata con pies plantados (sin deslizamiento).

La fase del ciclo se deriva de la DISTANCIA recorrida (no del tiempo): si Kiara
frena, acelera o retrocede, los pies permanecen fijos durante el apoyo.
Fase p (ciclos). Pie 0: apoyo f∈[0, STANCE), vuelo [STANCE, 1). Pie 1 desfasado 0.5.
Doble apoyo en p mod 1 ∈ [0, STANCE-0.5) y [0.5, STANCE).
"""
import math
from animation.motion.curves import smooth, clamp

STANCE = 0.6


class Gait:
    def __init__(self, stride, x0_offset=0.0, lift=0.09):
        self.S = stride          # longitud de paso (un pie)
        self.cyc = 2 * stride    # avance del cuerpo por ciclo
        self.off = x0_offset
        self.lift = lift

    def phase(self, body_x):
        return (body_x - self.off) / self.cyc

    def foot(self, body_x, i):
        """Devuelve (x_pie, altura_levantada, angulo_punta_grados, en_apoyo, t_vuelo)."""
        p = self.phase(body_x) + 0.5 * i
        n = math.floor(p)
        f = p - n
        # posición de apoyo del ciclo n: cuerpo a mitad del apoyo (f = STANCE/2)
        def plant(nn):
            return self.off + self.cyc * (nn + STANCE / 2 - 0.5 * i)
        if f < STANCE:
            return plant(n), 0.0, 0.0, True, 0.0
        s = (f - STANCE) / (1 - STANCE)
        e = smooth(s)
        x = plant(n) + (plant(n + 1) - plant(n)) * e
        h = self.lift * math.sin(math.pi * s) ** 0.8
        # despegue: punta abajo al inicio, talón primero al final
        ang = -22 * math.sin(math.pi * clamp(s * 1.6)) * (1 - s) + 14 * math.sin(math.pi * clamp((s - 0.55) / 0.45)) * 0.6
        return x, h, ang, False, s

    def bob(self, body_x):
        """Oscilación vertical de cadera: alta a mitad de apoyo, baja en doble apoyo."""
        p = self.phase(body_x)
        return math.cos(2 * math.pi * 2 * (p - STANCE / 2))

    def arm_swing(self, body_x):
        p = self.phase(body_x)
        return math.sin(2 * math.pi * (p - STANCE / 2 + 0.25))
