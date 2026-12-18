"""ESCENA 01 — «El misterio entre los árboles» (15 s · 450 fotogramas · 30 fps · 1920×1080).

Ejecutar con el módulo bpy (Blender 5.x como librería de Python) o con Blender:
    python3 scenes/scene01_misterio.py [--preview] [--frames a-b] [--blend-only]
    blender -b -P scenes/scene01_misterio.py -- [opciones]

Todo depende del número de fotograma: la animación se calcula de forma determinista
(fotograma 0 → 449), se hornea como F-Curves y se renderiza con Cycles.
"""
import os, sys, json, math

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, ROOT)
import bpy

from components.characters import kiara_design as K
from components.characters.kiara_blender import build as build_kiara
from components.environments import forest
from animation.rigging import bl_util as U
from animation.rigging.rig2d import Rig, ik2, apply
from animation.rigging.geom import ellipse, blob, capsule
from animation.motion.curves import Track, spring_follow, smooth, clamp, noise1
from animation.motion.gait import Gait
from animation.expressions.faces import EXPR, blend

FPS, N = 30, 450
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PREVIEW = '--preview' in ARGS
OUT_DIR = os.path.join(ROOT, 'renders', 'frames_preview' if PREVIEW else 'frames')

# ======================================================================
# 1. TRAYECTORIA DEL CUERPO (velocidad → distancia → fase de caminata)
# ======================================================================
V0 = 0.046            # unidades por fotograma (~1.4 u/s, paso enérgico)
STRIDE = 0.42
X_STOP = -0.85


def velocity(f):
    if f < 100:
        return V0
    if f < 126:
        return V0 * (1 - smooth((f - 100) / 26))
    if 252 <= f < 268:   # pasito hacia atrás por sorpresa (curva campana)
        return -1.0 * math.sin(math.pi * (f - 252) / 16) ** 2
    if f >= 398:
        return V0 * 0.95 * smooth((f - 398) / 16)
    return 0.0


raw = [0.0]
for f in range(1, N):
    raw.append(raw[-1] + velocity(f))
# normaliza el retroceso para que sea exactamente 0.47 ciclos (doble apoyo → doble apoyo)
back_frames = [f for f in range(N) if 252 <= f < 268]
back_total = sum(-velocity(f) for f in back_frames)
CYC = 2 * STRIDE
BACK = 0.47 * CYC
dist = [0.0]
for f in range(1, N):
    v = velocity(f)
    if v < 0:
        v = v / back_total * BACK
    dist.append(dist[-1] + v)
X0 = X_STOP - dist[126]
body_x = [X0 + d for d in dist]
# fase: en el alto (f126) p = 0.55 → doble apoyo con ambos pies plantados
gait = Gait(STRIDE, x0_offset=X_STOP - CYC * 0.55, lift=0.10)
speed = [0.0] + [abs(body_x[f] - body_x[f - 1]) for f in range(1, N)]
walk_amt = spring_follow([clamp(s / V0) for s in speed], 0.25, 0.6)
accel = [0.0] + [(body_x[f] - body_x[f - 1]) - (body_x[f - 1] - body_x[max(f - 2, 0)]) for f in range(1, N)]

# ======================================================================
# 2. LUCIÉRNAGA
# ======================================================================
BUSH = (1.25, 0.25)


def firefly(f):
    """(x, y, z, visible 0..1, brillo)"""
    t = f / FPS
    if f < 92:
        return (1.3, 0.32, 0.35, 0.0, 0.0)
    if f < 104:   # emerge entre las hojas
        s = smooth((f - 92) / 12)
        return (1.3 - 0.1 * s, 0.32 - 0.3 * s, 0.35 + 0.65 * s, s, s)
    if f < 150:   # revolotea en ocho sobre el arbusto
        u = (f - 104) / FPS
        return (1.2 + 0.38 * math.sin(u * 2.6) - 0.15 * math.sin(u * 1.1), 0.02 + 0.1 * math.sin(u * 2.0),
                1.0 + 0.16 * math.sin(u * 5.2) + 0.1 * math.sin(u * 1.7), 1.0, 1.0)
    if f < 164:   # se esconde bajo las hojas
        s = smooth((f - 150) / 14)
        u = (150 - 104) / FPS
        x0, z0 = 1.2 + 0.38 * math.sin(u * 2.6) - 0.15 * math.sin(u * 1.1), 1.0 + 0.16 * math.sin(u * 5.2) + 0.1 * math.sin(u * 1.7)
        return (x0 + (1.35 - x0) * s, 0.02 + 0.3 * s, z0 + (0.32 - z0) * s - 0.25 * math.sin(math.pi * s) * -1, 1.0, 1 - 0.6 * s)
    if f < 250:
        return (1.35, 0.32, 0.32, 1.0, 0.4 + 0.15 * math.sin(t * 6))
    if f < 266:   # ¡sale disparada!
        s = (f - 250) / 16
        e = 1 - (1 - s) ** 3
        return (1.35 - 0.9 * e, 0.32 - 0.7 * e, 0.32 + 1.55 * e + 0.25 * math.sin(math.pi * s), 1.0, 1.0 + 0.5 * (1 - s))
    if f < 296:   # revolotea junto a su cabeza
        u = (f - 266) / FPS
        return (0.45 + 0.18 * math.sin(u * 4.0), -0.38 + 0.05 * math.sin(u * 3), 1.87 + 0.12 * math.sin(u * 6.5), 1.0, 1.0)
    if f < 345:   # vuela alrededor de Kiara (pasa por detrás y por delante)
        u = (f - 296) / 49
        a = 2 * math.pi * (u * 1.25) + 0.15
        cx = body_x[f] + 0.05
        return (cx + 1.05 * math.cos(a) * (1 - 0.15 * u), 0.55 * math.sin(a) - 0.1, 1.75 + 0.35 * math.sin(a * 2) * 0.5 + 0.15 * u, 1.0, 1.0)
    # se aleja hacia los árboles (hacia el fondo)
    u = (f - 345) / 105
    e = smooth(u)
    a = 2 * math.pi * 1.25 + 0.15
    sx = body_x[345] + 0.05 + 1.05 * math.cos(a) * 0.85
    sy, sz = 0.55 * math.sin(a) - 0.1, 1.75 + 0.35 * math.sin(a * 2) * 0.5 + 0.15
    return (sx + (5.2 - sx) * e + 0.25 * math.sin(u * 14), sy + (9.0 - sy) * e, sz + (2.9 - sz) * e + 0.2 * math.sin(u * 9), 1.0,
            0.8 + 0.2 * math.sin(f * 0.5))


FF = [firefly(f) for f in range(N)]

# ======================================================================
# 3. GUION DE ACTUACIÓN (pistas con claves)
# ======================================================================
LS = json.load(open(os.path.join(ROOT, 'assets', 'lipsync.json')))
VIS = {int(k): v for k, v in LS['visemes'].items()}

EXPR_KEYS = [  # (fotograma, expresión)
    (0, "alegre"), (98, "alegre"), (112, "curiosa"), (176, "curiosa"), (190, "intrigada"), (210, "decidida"),
    (250, "decidida"), (254, "sorpresa"), (272, "sorpresa"), (288, "sonrisa"), (299, "risa"), (338, "risa"),
    (346, "sonrisa"), (360, "alegre"), (400, "decidida"), (450, "alegre")]


def expression(f):
    for i in range(1, len(EXPR_KEYS)):
        f0, a = EXPR_KEYS[i - 1]
        f1, b = EXPR_KEYS[i]
        if f <= f1:
            return blend(a, b, smooth((f - f0) / max(1, f1 - f0)))
    return EXPR[EXPR_KEYS[-1][1]]


BLINKS = [44, 132, 205, 279, 372, 428]


def blink(f):
    v = 0.0
    for b in BLINKS:
        d = f - b
        if 0 <= d < 2:
            v = max(v, (d + 1) / 2)
        elif 2 <= d < 6:
            v = max(v, 1 - (d - 2) / 4)
    return v


lean_t = Track([(0, -7), (100, -7), (120, -11, 'out'), (132, 2, 'smooth'), (142, -1), (176, -2), (196, -6),
                (212, -16, 'out'), (248, -17), (256, 6, 'out'), (270, -2), (296, -1), (300, 3), (336, 3), (346, 0),
                (398, -2), (420, -8), (450, -8)])
crouch_t = Track([(0, 0.0), (196, 0.0), (214, 0.05), (248, 0.05), (256, -0.02, 'out'), (272, 0.0), (450, 0.0)])
gaze_t = None  # se calcula por tramos más abajo

arm_ik_w = Track([(0, 0), (178, 0), (188, 1), (360, 1), (384, 0), (450, 0)])
torch_vis = Track([(0, 0), (196, 0), (197, 1), (379, 1), (380, 0), (450, 0)], )
beam_on = Track([(0, 0), (212, 0), (214, 1.0, 'linear'), (215, 0.5, 'linear'), (217, 1.0, 'linear'), (330, 1.0), (331, 0.0, 'linear'), (450, 0)])
torch_click_frames = [212, 330]


def hand_target(f, bx, shoulder):
    """Objetivo de la mano derecha (mundo) durante la acción de la linterna."""
    pocket = (bx + 0.16, 0.82)
    k = [
        (178, (shoulder[0] + 0.05, shoulder[1] - 0.42)),
        (190, pocket), (198, pocket),
        (208, (bx + 0.42, 0.95)),
        (214, (bx + 0.47, 0.82)),
        (248, (bx + 0.47, 0.80)),
        (256, (bx + 0.38, 1.05)),
        (270, (bx + 0.40, 0.92)),
        (300, (bx + 0.38, 0.88)),
        (336, (bx + 0.36, 0.86)),
        (352, (bx + 0.30, 0.84)),
        (370, pocket), (380, pocket),
        (392, (shoulder[0] + 0.05, shoulder[1] - 0.42)),
    ]
    tr = Track([(a, b, 'smooth') for a, b in k])
    return tr(f)


aim_t = Track([(0, (1.0, 0.3)), (212, (0.95, 0.42)), (226, (1.4, 0.28)), (238, (1.05, 0.38)), (248, (1.28, 0.36)),
               (256, (1.5, 1.6), 'out'), (270, (0.8, 0.15)), (300, (0.7, 0.05)), (336, (0.6, 0.0)), (360, (0.2, 0.1))])


def gaze_target(f):
    x, y, z, vis, _ = FF[f]
    bx = body_x[f]
    if f < 96:
        return (bx + 3.0, 1.45)
    if f < 164:
        return (x, z)
    if f < 182:
        return (1.3, 0.35)
    if f < 202:
        return (bx + 0.3, 0.7)
    if f < 250:
        a = aim_t(f)
        return (a[0], a[1] + 0.1)
    if f < 340:
        return (x, z)
    if f < 398:
        return (bx + 4.0, 1.0)
    return (bx + 4.0, 1.35)


# ======================================================================
# 4. CÁLCULO DE POSES (determinista, f = 0..449)
# ======================================================================
rig = Rig(K.JOINTS)
poses = []
head_world_x, head_world_z = [], []
foot_events = []
prev_stance = [True, True]
torch_dir = []
gz_raw = [gaze_target(f) for f in range(N)]
gz_s = list(zip(spring_follow([g[0] for g in gz_raw], 0.35, 0.55), spring_follow([g[1] for g in gz_raw], 0.35, 0.55)))
lean_spring = spring_follow([lean_t(f) - 40 * accel[f] for f in range(N)], 0.22, 0.65)

for f in range(N):
    bx = body_x[f]
    w = walk_amt[f]
    ex = expression(f)
    pose = {'rot': {}, 'loc': {}, 'scale': dict(K.DEFAULT_SCALE), 'root': (bx, 0.0)}
    R, Lc, S = pose['rot'], pose['loc'], pose['scale']
    t = f / FPS

    # --- cadera / torso / respiración
    bob = gait.bob(bx) * w
    laugh = 1.0 if 299 <= f < 338 else 0.0
    laugh_bounce = laugh * abs(math.sin((f - 299) * 0.62)) * 0.03 * (1 - (f - 299) / 50 if laugh else 0)
    hip_z = -0.005 + 0.022 * bob - crouch_t(f) + laugh_bounce
    Lc['hips'] = (0.0, hip_z)
    R['hips'] = 2.0 * gait.arm_swing(bx) * w
    breath = math.sin(t * 2 * math.pi * 0.42)
    lean = lean_spring[f]
    R['torso'] = lean + 1.2 * breath * (1 - w) - laugh * 4 * math.sin((f - 299) * 0.62)
    S['torso'] = (1.0, 1.0 + 0.012 * breath)
    # cabeza: contrarresta parte de la inclinación + inclinación expresiva + asentimiento al hablar
    vis_now = VIS.get(f)
    talk = vis_now[1] if vis_now else 0.0
    R['neck'] = -0.45 * lean
    R['head'] = -ex['head_tilt'] - 2.5 * talk + 1.5 * math.sin(t * 2.1) * (1 - w) + 3 * bob * w * 0 + laugh * 6 * math.sin((f - 299) * 0.62)
    W = rig.world(pose)
    head_world_x.append(W['head'][0][2]); head_world_z.append(W['head'][1][2])
    poses.append(pose)

# resortes de acción secundaria basados en el movimiento real de la cabeza
hvx = [0.0] + [head_world_x[i] - head_world_x[i - 1] for i in range(1, N)]
hvz = [0.0] + [head_world_z[i] - head_world_z[i - 1] for i in range(1, N)]
ear_sec = spring_follow([120 * hvx[i] - 260 * hvz[i] for i in range(N)], 0.16, 0.78)
bang_sec = spring_follow([160 * hvx[i] - 300 * hvz[i] for i in range(N)], 0.22, 0.7)
perk = spring_follow([expression(f)['ears'] for f in range(N)], 0.2, 0.62)
tail_drive = spring_follow([200 * hvx[i] for i in range(N)], 0.12, 0.8)

for f in range(N):
    pose = poses[f]
    R, Lc, S = pose['rot'], pose['loc'], pose['scale']
    bx = body_x[f]
    w = walk_amt[f]
    ex = expression(f)
    t = f / FPS
    W = rig.world(pose)

    # ---------------- PIERNAS (IK con pies plantados) ----------------
    hips_ang = rig.world_angle(W, 'hips')
    for i, side in ((0, 'R'), (1, 'L')):
        fx, lift, fang, stance, sw = gait.foot(bx, i)
        if stance and not prev_stance[i] and f > 0:
            foot_events.append((f, side))
        prev_stance[i] = stance
        base = (W['thigh_' + side][0][2], W['thigh_' + side][1][2])
        target = (fx + 0.0, K.ANKLE_H + lift + 0.0)
        a1, a2, knee = ik2(base, target, K.THIGH, K.SHIN, +1.0)
        R['thigh_' + side] = a1 - hips_ang
        R['knee_' + side] = a2 - a1
        R['ankle_' + side] = fang - a2

    # ---------------- COLA ----------------
    wag = math.sin(t * 2 * math.pi * 0.9)
    for k in range(1, 5):
        lag = math.sin(t * 2 * math.pi * 0.9 - k * 0.7)
        R['tail_%d' % k] = 6 * lag * (0.6 + 0.6 * walk_amt[f]) + tail_drive[f] * (0.3 * k) + (6 if 254 <= f < 280 else 0) * k * 0.5 \
            + 5 * math.sin((f - 299) * 0.62) * (1 if 299 <= f < 338 else 0)

    # ---------------- OREJAS / FLEQUILLO ----------------
    pk = perk[f]
    up, back = max(0.0, pk), max(0.0, -pk)
    R['ear_L'] = -9 * up + 20 * back + ear_sec[f] * 1.0 + 1.5 * noise1(t * 1.3, 1)
    R['ear_R'] = 8 * up + 24 * back + ear_sec[f] * 0.8 + 1.5 * noise1(t * 1.3, 4)
    S['ear_L'] = (1.0, 1.0 + 0.04 * up)
    S['ear_R'] = (1.0, 1.0 + 0.04 * up)
    R['bangs'] = bang_sec[f] + 2.0 * noise1(t * 2.0, 2)

    # ---------------- CARA ----------------
    for side in ('L', 'R'):
        dz, rr = ex['brow_' + side]
        Lc['brow_' + side] = (0.0, dz)
        R['brow_' + side] = rr
    # mirada: dirección desde la cabeza al objetivo (mundo)
    hx, hz = apply(W['head'], (0.05, 0.38))
    gx, gzz = gz_s[f]
    dx, dzz = gx - hx, gzz - hz
    L = math.hypot(dx, dzz) or 1
    ox, oz = dx / L, dzz / L
    es = ex['eye_scale']
    for side, (mx, mz) in (('L', (0.026, 0.04)), ('R', (0.03, 0.045))):
        Lc['pupil_' + side] = (ox * mx, oz * mz)
        S['pupil_' + side] = (es, es)
    lid = max(ex['lid'], blink(f))
    for side, rz in (('L', 0.125), ('R', 0.135)):
        if lid < 0.62:
            S['lid_' + side] = (1, max(0.0001, 2 * rz * lid))
            Lc['lash_' + side] = (0, -2 * rz * lid)
            S['lashO_' + side] = (1, max(0.05, 1 - 1.5 * lid))
            S['lashC_' + side] = (0, 0)
        else:
            S['lid_' + side] = (1, 2 * rz + 0.03)
            Lc['lash_' + side] = (0, -rz * 1.15)
            S['lashO_' + side] = (0, 0)
            S['lashC_' + side] = (1, 1)
    # boca: habla > expresión
    for v in K.VISEMES:
        S['vis_' + v] = (0, 0)
    if vis_now := VIS.get(f):
        v, o = vis_now
        if v == 'M':
            S['vis_M'] = (1, 1)
        else:
            if 298 <= f < 346:    # risa grabada
                S['vis_laugh'] = (1, 0.55 + 0.6 * o)
            else:
                S['vis_' + v] = (1, 0.5 + 0.65 * o)
    else:
        m = ex['mouth']
        if m == 'laugh':
            S['vis_laugh'] = (1, 0.8 + 0.25 * abs(math.sin((f - 299) * 0.62)))
        else:
            S['vis_' + m] = (1, 1)

    # ---------------- BRAZOS ----------------
    sw = gait.arm_swing(bx)
    for side, sgn in (('R', 1), ('L', -1)):
        amp = 26 * w
        a = sgn * amp * sw
        R['shoulder_' + side] = a + (4 if side == 'R' else -3) * (1 - w) + 2 * math.sin(t * 2.7 + sgn)
        R['elbow_' + side] = 12 * w + max(0, a) * 0.5 + 6 * (1 - w)
        R['hand_' + side] = 5 * math.sin(t * 2 * math.pi * 1.0 + sgn - 0.8) * w
    # risa: mano izquierda a la barriga
    lw = smooth((f - 299) / 8) * (1 - smooth((f - 336) / 10))
    if lw > 0:
        R['shoulder_L'] = R['shoulder_L'] * (1 - lw) + 25 * lw
        R['elbow_L'] = R['elbow_L'] * (1 - lw) + 75 * lw
    # mano derecha: IK hacia el objetivo de la acción (linterna)
    wik = arm_ik_w(f)
    W = rig.world(pose)
    if wik > 0:
        sh = (W['shoulder_R'][0][2], W['shoulder_R'][1][2])
        tgt = hand_target(f, bx, sh)
        a1, a2, el = ik2(sh, tgt, K.UPPER_ARM, K.FOREARM, -1.0)
        torso_ang = rig.world_angle(W, 'torso')
        R['shoulder_R'] = R['shoulder_R'] * (1 - wik) + (a1 - torso_ang) * wik
        R['elbow_R'] = R['elbow_R'] * (1 - wik) + (a2 - a1) * wik
        # orienta la linterna hacia el punto de mira
        W = rig.world(pose)
        hx2, hz2 = W['hand_R'][0][2], W['hand_R'][1][2]
        ax, az = aim_t(f)
        want = math.degrees(math.atan2(az - hz2, ax - hx2)) + 90
        fore = rig.world_angle(W, 'elbow_R')
        rel = (want - fore + 180) % 360 - 180
        R['hand_R'] = max(-75, min(75, rel)) * wik
    tv = torch_vis(f)
    S['torch'] = (tv, tv)
    pose['beam'] = beam_on(f) * tv

# ======================================================================
# 5. CONSTRUCCIÓN DE LA ESCENA EN BLENDER
# ======================================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 0, N - 1
sc.render.fps = FPS
env = forest.build()
kia = build_kiara(U.collection('Kiara'))

# sombra de contacto
shadow = U.mesh_obj('kiara_shadow', ellipse(0, 0, 0.42, 0.06, 40), 0.02, U.mat_alpha('#2E5A2A', 0.35))
# haz de linterna (cono aditivo) + charco de luz
torch_j = kia.joints['torch']
beam = U.mesh_obj('beam', [(-0.05, -0.245), (0.05, -0.245), (0.55, -2.2), (-0.55, -2.2)], -0.01,
                  U.mat_glow('#FFE9A8', 0.55, shape='LINEAR', power=1.4, name='BEAM'), torch_j)
pool = U.mesh_obj('beam_pool', ellipse(0, 0, 1, 1, 40), 0, U.mat_glow('#FFE2A0', 0.28, power=1.8, name='POOL'))
lens_glow = U.mesh_obj('lens_glow', ellipse(0, -0.245, 0.16, 0.16, 32), -0.012, U.mat_glow('#FFF5D0', 0.9, power=2.0, name='LENS'), torch_j)
# luciérnaga
ffo = U.empty('firefly')
U.mesh_obj('ff_body', capsule((-0.03, 0.0), (0.03, 0.0), 0.016, 0.014), 0, U.mat_flat('#4A2E1E'), ffo)
U.mesh_obj('ff_head', ellipse(0.04, 0.004, 0.014, 0.013, 16), -0.001, U.mat_flat('#2E1C12'), ffo)
U.mesh_obj('ff_tail', ellipse(-0.04, -0.002, 0.022, 0.017, 16), -0.002, U.mat_flat('#F4FF8A'), ffo)
wings = []
for k, ang in enumerate((0.5, 0.9)):
    wj = U.empty('ff_wing%d' % k, ffo, None, (0.0, -0.003, 0.012))
    U.mesh_obj('ff_w%d' % k, ellipse(-0.02, 0.03, 0.022, 0.04, 20, rot=ang), 0, U.mat_alpha('#EAF6FF', 0.7), wj)
    wings.append(wj)
ff_glow = U.mesh_obj('ff_glow', ellipse(0, 0, 1, 1, 40), 0.004, U.mat_glow('#E9FF7A', 1.0, power=2.2, name='FFGLOW'), ffo)
ff_glow2 = U.mesh_obj('ff_glow2', ellipse(0, 0, 1, 1, 40), 0.005, U.mat_glow('#FFE76A', 0.35, power=1.5, name='FFGLOW2'), ffo)

# cámara
cam_data = bpy.data.cameras.new('cam'); cam_data.lens = 52; cam_data.sensor_width = 36
cam = bpy.data.objects.new('camera', cam_data); sc.collection.objects.link(cam); sc.camera = cam
cam.rotation_euler = (math.radians(90), 0, 0)
cam_x = Track([(0, -0.6), (130, -0.25), (250, 0.05), (300, -0.15), (380, 0.0), (450, 1.3)])
cam_d = Track([(0, 13.6), (120, 12.9), (210, 11.6), (290, 11.9), (380, 12.2), (450, 16.5)])
cam_z = Track([(0, 1.42), (210, 1.28), (300, 1.36), (380, 1.4), (450, 1.75)])
# viñeta (pegada a la cámara)
vig = U.mesh_obj('vignette', [(-1, -1), (1, -1), (1, 1), (-1, 1)], 0, None, cam)
vm = bpy.data.materials.new('VIGNETTE'); nt, out = U._nodes(vm)
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Location'].default_value = (-1, 0, -1); mp.inputs['Scale'].default_value = (2, 0, 2)
gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
cr = nt.nodes.new('ShaderNodeValToRGB')
cr.color_ramp.elements[0].position = 0.0; cr.color_ramp.elements[0].color = (0, 0, 0, 1)
cr.color_ramp.elements[1].position = 0.55; cr.color_ramp.elements[1].color = (1, 1, 1, 1)
mx = nt.nodes.new('ShaderNodeMixShader'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = U.rgba('#2B1B3A')
inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'; inv.inputs[1].default_value = -0.45; inv.inputs[2].default_value = 0.45
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], gr.inputs['Vector'])
nt.links.new(gr.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], inv.inputs[0])
nt.links.new(inv.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], out.inputs['Surface'])
vig.data.materials.append(vm)
vig.location = (0, 0, -1.2); vig.rotation_euler = (math.radians(90), 0, 0)
vig.scale = (0.5, 1, 0.29)

# ======================================================================
# 6. HORNEADO
# ======================================================================
bk = U.Baker(0, N - 1)
for f in range(N):
    p = poses[f]
    kia.key(bk, f, p)
    # sombra
    hz = p['loc']['hips'][1]
    bk.set(shadow, 'location', 0, f, body_x[f] + 0.02)
    bk.set(shadow, 'location', 2, f, 0.005)
    bk.set(shadow, 'scale', 0, f, 1.0 - 1.5 * hz)
    # haz
    b = p['beam']
    fl = 1.0 + 0.04 * math.sin(f * 1.7) * b
    bk.set(beam, 'scale', 0, f, b * fl + 1e-4); bk.set(beam, 'scale', 2, f, max(b, 1e-4))
    bk.set(lens_glow, 'scale', 0, f, b + 1e-4); bk.set(lens_glow, 'scale', 2, f, b + 1e-4)
    ax, az = aim_t(f)
    r = 0.62 * b
    bk.set(env.spot, 'location', 0, f, ax); bk.set(env.spot, 'location', 2, f, az)
    bk.set(env.spot, 'scale', 0, f, r + 1e-4); bk.set(env.spot, 'scale', 2, f, r + 1e-4); bk.set(env.spot, 'scale', 1, f, 6.0)
    bk.set(pool, 'location', 0, f, ax); bk.set(pool, 'location', 1, f, 0.15); bk.set(pool, 'location', 2, f, az)
    bk.set(pool, 'scale', 0, f, 0.5 * b + 1e-4); bk.set(pool, 'scale', 2, f, 0.3 * b + 1e-4)
    # luciérnaga
    x, y, z, vis, br = FF[f]
    bk.set(ffo, 'location', 0, f, x); bk.set(ffo, 'location', 1, f, y); bk.set(ffo, 'location', 2, f, z)
    flip = 1 if (f < 250 or FF[min(f + 1, N - 1)][0] >= x - 0.002) else -1
    for a, v in ((0, flip * max(vis, 1e-4)), (1, max(vis, 1e-4)), (2, max(vis, 1e-4))):
        bk.set(ffo, 'scale', a, f, v)
    puls = 0.75 + 0.25 * math.sin(f * 0.45)
    g = max(1e-4, 0.42 * br * puls)
    bk.set(ff_glow, 'scale', 0, f, g); bk.set(ff_glow, 'scale', 2, f, g)
    bk.set(ff_glow2, 'scale', 0, f, g * 2.6); bk.set(ff_glow2, 'scale', 2, f, g * 2.6)
    for k, wj in enumerate(wings):
        bk.set(wj, 'scale', 2, f, 0.35 + 0.65 * abs(math.sin(f * 2.4 + k)))
    # arbusto: viento + reacción (se agita cuando la luciérnaga entra/sale)
    shake = 0.0
    for fe in (150, 160, 250):
        d = f - fe
        if 0 <= d < 30:
            shake += 9 * math.exp(-d / 8) * math.sin(d * 1.3)
    for piv, ang, i in env.bush_leaves:
        bk.set(piv, 'rotation_euler', 1, f, -math.radians(ang + 2.5 * math.sin(f / FPS * 1.6 + i) + shake * (1 if i % 2 else -0.7)))
    # viento en vegetación
    for piv, amp, fr, ph in env.sway:
        bk.set(piv, 'rotation_euler', 1, f, -math.radians(amp * (0.6 * math.sin(f / FPS * fr * 2 * math.pi * 0.5 + ph) + 0.4 * noise1(f / FPS * fr, ph))))
    for piv, cx, spd in env.clouds:
        bk.set(piv, 'location', 0, f, cx + spd * f / FPS)
    for mo, mx0, my, mz, ph, sp in env.motes:
        tt = f / FPS
        bk.set(mo, 'location', 0, f, mx0 + sp * tt + 0.15 * math.sin(tt * 0.9 + ph))
        bk.set(mo, 'location', 1, f, my)
        bk.set(mo, 'location', 2, f, mz + 0.12 * math.sin(tt * 1.3 + ph * 2) + 0.05 * tt)
        s = (0.035 + 0.02 * math.sin(tt * 3 + ph)) * (1 + 0.15 * my)
        bk.set(mo, 'scale', 0, f, s); bk.set(mo, 'scale', 2, f, s)
    for i, r in enumerate(env.rays):
        a = 1.0 + 0.25 * math.sin(f / FPS * 0.8 + i * 1.7)
        bk.set(r, 'scale', 0, f, a)
    # cámara (con micro-movimiento de mano muy sutil)
    d = cam_d(f)
    bk.set(cam, 'location', 0, f, cam_x(f) + 0.008 * noise1(f / FPS * 0.7, 3))
    bk.set(cam, 'location', 1, f, -d)
    bk.set(cam, 'location', 2, f, cam_z(f) + 0.006 * noise1(f / FPS * 0.9, 8))
bk.write()

# ======================================================================
# 7. RENDER
# ======================================================================
r = sc.render
r.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 8 if PREVIEW else 12
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 0
sc.cycles.transparent_max_bounces = 48
sc.cycles.min_transparent_bounces = 48
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.02
sc.cycles.filter_width = 1.2
r.resolution_x, r.resolution_y = 1920, 1080
r.resolution_percentage = 50 if PREVIEW else 100
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'
r.image_settings.file_format = 'PNG'
r.filepath = os.path.join(OUT_DIR, 'f_')
world = bpy.data.worlds.new('W'); sc.world = world
world.color = (0, 0, 0)

json.dump(dict(footsteps=foot_events, torch_clicks=torch_click_frames, firefly_appear=92, firefly_burst=250, firefly_hide=150),
          open(os.path.join(ROOT, 'assets', 'events.json'), 'w'))

blend_path = os.path.join(ROOT, 'renders', 'Kiara_Adventure_01.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print('BLEND', blend_path, 'footsteps', len(foot_events))

if '--blend-only' in ARGS:
    sys.exit(0)
frames = None
for a in ARGS:
    if a.startswith('--frames='):
        frames = a.split('=')[1]
if frames and (',' in frames or '-' not in frames):
    lst = [int(x) for x in frames.split(',')]
elif frames:
    a, b = frames.split('-'); lst = list(range(int(a), int(b) + 1))
else:
    lst = list(range(N))
os.makedirs(OUT_DIR, exist_ok=True)
import time
for fr in lst:
    t0 = time.time()
    sc.frame_set(fr)
    r.filepath = os.path.join(OUT_DIR, 'f_%04d.png' % fr)
    bpy.ops.render.render(write_still=True)
    print('frame', fr, '%.1fs' % (time.time() - t0), flush=True)
