"""Curvas de animación deterministas: easing, pistas con claves y resortes (follow-through)."""
import math


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def smooth(t):            # slow-in / slow-out cúbico
    t = clamp(t)
    return t * t * (3 - 2 * t)


def smoother(t):
    t = clamp(t)
    return t * t * t * (t * (6 * t - 15) + 10)


def ease_out_back(t, s=1.4):   # anticipación/rebote
    t = clamp(t) - 1
    return 1 + t * t * ((s + 1) * t + s)


def ease_in_back(t, s=1.4):
    t = clamp(t)
    return t * t * ((s + 1) * t - s)


def bezier1d(t, p1, p2):
    """Easing tipo CSS cubic-bezier(p1x,p1y,p2x,p2y)."""
    (x1, y1), (x2, y2) = p1, p2
    lo, hi = 0.0, 1.0
    for _ in range(30):
        m = (lo + hi) / 2
        x = 3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m * m * x2 + m ** 3
        if x < t:
            lo = m
        else:
            hi = m
    m = (lo + hi) / 2
    return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m * m * y2 + m ** 3


EASES = {
    'smooth': smooth, 'smoother': smoother, 'linear': clamp, 'out_back': ease_out_back, 'in_back': ease_in_back,
    'out': lambda t: bezier1d(clamp(t), (0.2, 0.8), (0.4, 1.0)),
    'in': lambda t: bezier1d(clamp(t), (0.6, 0.0), (0.8, 0.2)),
    'hold': lambda t: 0.0,
}


class Track:
    """Pista con claves [(frame, valor, ease_hacia_esta_clave)]. Valores escalares o tuplas."""

    def __init__(self, keys):
        self.keys = sorted(keys, key=lambda k: k[0])

    def __call__(self, f):
        k = self.keys
        if f <= k[0][0]:
            return k[0][1]
        if f >= k[-1][0]:
            return k[-1][1]
        for i in range(1, len(k)):
            if f <= k[i][0]:
                f0, v0 = k[i - 1][0], k[i - 1][1]
                f1, v1 = k[i][0], k[i][1]
                e = k[i][2] if len(k[i]) > 2 else 'smooth'
                t = EASES[e]((f - f0) / (f1 - f0))
                if isinstance(v0, tuple):
                    return tuple(a + (b - a) * t for a, b in zip(v0, v1))
                return v0 + (v1 - v0) * t
        return k[-1][1]


def spring_follow(signal, k=0.18, damp=0.72, init=None):
    """Resorte críticamente amortiguado discretizado: produce follow-through/overlap.
    signal: lista de objetivos por fotograma. Determinista (simulación desde el fotograma 0)."""
    x = signal[0] if init is None else init
    v = 0.0
    out = []
    for s in signal:
        a = (s - x) * k
        v = (v + a) * damp
        x += v
        out.append(x)
    return out


def noise1(t, seed=0.0):
    """Ruido suave determinista (suma de senos inconmensurables)."""
    return (math.sin(t * 1.13 + seed) * 0.5 + math.sin(t * 2.71 + seed * 1.7) * 0.3 + math.sin(t * 4.37 + seed * 2.3) * 0.2)
