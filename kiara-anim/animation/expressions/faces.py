"""Biblioteca de expresiones de Kiara (según su personalidad: curiosa, entusiasta, valiente).
Cada expresión es un conjunto de parámetros faciales mezclables (blend lineal).
  brow_L/brow_R : (dz, rot°)   — altura y giro de cejas
  ears          : perk (+ = erguidas/atentas, - = hacia atrás/sorpresa-susto)
  lid           : 0 abierto … 1 cerrado (párpado superior)
  eye_scale     : escala de pupila (asombro = más grande)
  mouth         : visema base cuando no habla
  head_tilt     : inclinación de cabeza (°)
"""

EXPR = {
    "alegre":    dict(brow_L=(0.012, 6), brow_R=(0.012, -6), ears=0.0, lid=0.12, eye_scale=1.0, mouth="smile", head_tilt=0.0),
    "curiosa":   dict(brow_L=(0.005, -4), brow_R=(0.035, 10), ears=1.0, lid=0.0, eye_scale=1.08, mouth="O", head_tilt=8.0),
    "intrigada": dict(brow_L=(-0.012, -10), brow_R=(0.028, 8), ears=0.6, lid=0.18, eye_scale=1.0, mouth="M", head_tilt=-5.0),
    "sorpresa":  dict(brow_L=(0.05, 8), brow_R=(0.055, -8), ears=-0.6, lid=0.0, eye_scale=1.18, mouth="wow", head_tilt=-4.0),
    "sonrisa":   dict(brow_L=(0.02, 8), brow_R=(0.02, -8), ears=0.3, lid=0.2, eye_scale=1.05, mouth="smile", head_tilt=4.0),
    "risa":      dict(brow_L=(0.03, 10), brow_R=(0.03, -10), ears=0.4, lid=0.95, eye_scale=1.0, mouth="laugh", head_tilt=6.0),
    "decidida":  dict(brow_L=(0.0, -8), brow_R=(0.01, 6), ears=0.5, lid=0.12, eye_scale=1.0, mouth="smile", head_tilt=0.0),
}


def blend(a, b, t):
    A, B = EXPR[a], EXPR[b]
    out = {}
    for k in A:
        va, vb = A[k], B[k]
        if isinstance(va, tuple):
            out[k] = tuple(x + (y - x) * t for x, y in zip(va, vb))
        elif isinstance(va, str):
            out[k] = va if t < 0.5 else vb
        else:
            out[k] = va + (vb - va) * t
    return out


# Mapa de visema hablado -> forma de boca
SPEECH = {"A": "A", "E": "E", "O": "O", "M": "M"}
