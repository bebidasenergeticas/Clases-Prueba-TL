"""Escenario: bosque del Club (5+ planos de profundidad reales con cámara en perspectiva).
Planos (y = profundidad): cielo 150 · nubes 100 · montañas 60 · acantilado 24 · bosque lejano 16 ·
pradera/cabaña 6 · escenario principal 0.2–1.5 · primer plano -3.5.
Devuelve manejadores de los elementos animados (viento, nubes, partículas, máscara de linterna).
"""
import math, random
import bpy
from animation.rigging import bl_util as U
from animation.rigging.geom import ellipse, blob, catmull, thick_line, capsule

D0 = 14.0     # distancia de cámara de referencia para el autorado
CZ = 1.35     # altura de cámara de referencia

C = {
    "sky_top": "#4D9BE6", "sky_mid": "#8CC8F2", "sky_low": "#FFE6B8",
    "mt_far": "#B3B5E6", "mt_near": "#8F93D6", "snow": "#F2F0FF",
    "cliff": "#6D6FC2", "cliff_dk": "#5558A8", "cliff_hi": "#8487D3",
    "far_tree": "#4F8C8A", "far_tree2": "#5E9E93", "far_hill": "#7DBB7A",
    "pine_dk": "#1F7A4D", "pine_md": "#2E9A5A", "pine_lt": "#47B86A", "trunk": "#7A4A2C", "trunk_dk": "#5C3520",
    "meadow": "#79C25A", "meadow_lt": "#93D46A", "meadow_dk": "#5FA84A",
    "path": "#E2B279", "path_dk": "#C9925A", "path_lt": "#F0CB98",
    "wood": "#C27A3E", "wood_dk": "#8E5328", "wood_lt": "#D9935A", "roof": "#8A4A52", "roof_dk": "#6C3649",
    "window": "#FFE29A", "door": "#7A4426",
    "grass": "#5DB548", "grass_dk": "#3E9440", "grass_lt": "#8AD45C",
    "leaf": "#3FA45A", "leaf_dk": "#2C7F48", "leaf_lt": "#69C46B",
    "rock": "#9AA3C4", "rock_dk": "#7580A8", "rock_hi": "#C3CAE3",
    "fl_pink": "#FF7FB0", "fl_yel": "#FFD84D", "fl_vio": "#B07CE8", "fl_wht": "#FFF6E8",
}


class Env:
    pass


def _layer(name, y):
    s = (y + D0) / D0
    e = U.empty('L_' + name, None, None, (0, y, CZ * (1 - s)))
    e.scale = (s, s, s)
    return e


def _m(name, pts, col, parent, order=0.0, grad=0.0):
    return U.mesh_obj(name, pts, -order * 0.004, U.mat_flat(col, grad), parent)


def pine(name, parent, x, z, h, w, cd, cm, cl, order, rng, trunk=True, two_tone=True):
    objs = []
    piv = U.empty(name + '_piv', parent, None, (x, -order * 0.004, z))
    if trunk:
        objs.append(_m(name + '_tr', blob([(-w * 0.07, -0.05), (w * 0.07, -0.05), (w * 0.05, h * 0.3), (-w * 0.05, h * 0.3)], 2),
                       C["trunk"], piv, 0))
    tiers = 5
    for i in range(tiers):
        t0 = i / tiers
        zb = h * (0.12 + 0.78 * t0)
        zt = zb + h * 0.34
        ww = w * (1 - 0.78 * t0) * 0.5
        jag = []
        n = 5
        for k in range(n + 1):  # borde inferior dentado
            xx = -ww + 2 * ww * k / n
            jag.append((xx, zb - (0.06 * h * (0.6 + 0.4 * rng.random()) if k % 2 else 0)))
        pts = [(-ww * 1.05, zb + 0.02 * h)] + jag[::-1][::-1] + [(ww * 1.05, zb + 0.02 * h), (ww * 0.18, zt - 0.05 * h), (0, zt), (-ww * 0.18, zt - 0.05 * h)]
        pts = [pts[0]] + jag + pts[-4:]
        pts = catmull(pts, True, 3)
        objs.append(_m('%s_t%d' % (name, i), pts, cm, piv, 0.1 + i * 0.01))
        if two_tone:
            sh = [(0.0, zt - 0.02 * h), (ww * 0.2, zt - 0.06 * h), (ww * 1.0, zb + 0.02 * h)] + [(p[0], p[1]) for p in jag if p[0] > 0][::-1] + [(0.05 * ww, zb)]
            objs.append(_m('%s_s%d' % (name, i), catmull(sh, True, 3), cd, piv, 0.105 + i * 0.01))
            hl = [(-ww * 0.15, zt - 0.08 * h), (-ww * 0.65, zb + 0.08 * h), (-ww * 0.35, zb + 0.10 * h)]
            objs.append(_m('%s_h%d' % (name, i), catmull(hl, True, 4), cl, piv, 0.106 + i * 0.01))
    return piv


def build(D=D0):
    env = Env()
    rng = random.Random(7)
    env.sway = []  # (pivot, amp_deg, freq, phase)

    # ---------------- CIELO ----------------
    L = _layer('sky', 150)
    sky = U.mesh_obj('sky', [(-14, -4), (14, -4), (14, 8), (-14, 8)], 0,
                     U.mat_vgrad([(0.0, C["sky_low"]), (0.42, C["sky_low"]), (0.55, C["sky_mid"]), (1.0, C["sky_top"])], 'SKY'), L)
    sun = U.mesh_obj('sun_glow', ellipse(0, 0, 1, 1, 48), -0.01, U.mat_glow('#FFE9B0', 0.9, power=2.2), L)
    sun.location = (-6.5, -0.01, 5.0); sun.scale = (4.5, 1, 4.5)
    sun2 = U.mesh_obj('sun_core', ellipse(-6.5, 5.0, 0.45, 0.45, 40), -0.02, U.mat_flat('#FFF6DA'), L)

    # ---------------- NUBES ----------------
    L = _layer('clouds', 100)
    env.clouds = []
    for i, (cx, cz, sc) in enumerate([(-7, 4.6, 1.0), (-1.5, 5.3, 0.8), (4.5, 4.3, 1.15), (9.5, 5.0, 0.9), (-11, 5.4, 0.7)]):
        piv = U.empty('cloud%d' % i, L, None, (cx, -0.1 * i, cz))
        pts = []
        for k, (bx, bz, br) in enumerate([(-0.9, 0, 0.45), (-0.35, 0.25, 0.6), (0.3, 0.3, 0.55), (0.85, 0.05, 0.42)]):
            U.mesh_obj('cl%d_%d' % (i, k), ellipse(bx * sc, bz * sc, br * sc, br * sc * 0.9, 32), -0.001 * k, U.mat_flat('#FFFFFF'), piv)
        U.mesh_obj('clb%d' % i, blob([(-1.35 * sc, -0.12 * sc), (1.3 * sc, -0.12 * sc), (1.2 * sc, -0.3 * sc), (-1.2 * sc, -0.3 * sc)], 6),
                   -0.005, U.mat_flat('#E4E2F7'), piv)
        env.clouds.append((piv, cx, 0.05 + 0.03 * (i % 3)))

    # ---------------- MONTAÑAS ----------------
    L = _layer('mountains', 60)
    def ridge(peaks, base=-3.5):
        pts = [(-14, base)] + peaks + [(14, base)]
        return pts
    far = ridge([(-14, 1.6), (-10, 2.9), (-7.5, 2.0), (-4.5, 3.4), (-1.5, 2.2), (1.5, 3.1), (4.5, 2.0), (7.5, 3.6), (10.5, 2.3), (14, 2.8)])
    U.mesh_obj('mt_far', far, 0.0, U.mat_flat(C["mt_far"], 0.06), L)
    for (px, pz) in [(-10, 2.9), (-4.5, 3.4), (1.5, 3.1), (7.5, 3.6)]:
        U.mesh_obj('snow_%g' % px, [(px, pz), (px + 0.55, pz - 0.45), (px + 0.25, pz - 0.38), (px, pz - 0.55), (px - 0.3, pz - 0.35), (px - 0.6, pz - 0.5)],
                   -0.01, U.mat_flat(C["snow"]), L)
    near = ridge([(-14, 1.2), (-11.5, 1.9), (-8.5, 1.3), (-6, 2.3), (-3, 1.4), (0, 2.0), (3, 1.3), (5.8, 2.4), (9, 1.4), (12, 2.0), (14, 1.5)])
    U.mesh_obj('mt_near', near, -0.02, U.mat_flat(C["mt_near"], 0.08), L)
    U.mesh_obj('haze1', [(-14, -3.5), (14, -3.5), (14, 1.3), (-14, 1.3)], -0.03, U.mat_alpha('#E9F0FF', 0.25), L)

    # ---------------- ACANTILADO (guiño al arte de referencia) ----------------
    L = _layer('cliff', 24)
    cl = blob([(-13, -2.5), (-13, 4.2), (-11, 4.9), (-8.6, 4.7), (-7.2, 3.9), (-6.4, 2.2), (-6.0, 0.6), (-6.3, -2.5)], 4)
    U.mesh_obj('cliff', cl, 0, U.mat_flat(C["cliff"], 0.08), L)
    for k in range(9):
        x = -12.4 + k * 0.62
        top = 4.6 - 0.15 * abs(k - 3) - (0.5 if k > 6 else 0)
        U.mesh_obj('cliff_v%d' % k, thick_line(catmull([(x, -1.5), (x + 0.08, 1.2), (x - 0.05, top - 0.6)], False, 6), 0.06 + 0.03 * (k % 2)),
                   -0.01, U.mat_flat(C["cliff_dk"] if k % 2 else C["cliff_hi"]), L)
    U.mesh_obj('cliff_haze', cl, -0.02, U.mat_alpha('#DCE6FF', 0.22), L)

    # ---------------- BOSQUE LEJANO ----------------
    L = _layer('farforest', 16)
    U.mesh_obj('farhill', catmull([(-14, -3), (-14, 0.75), (-8, 1.05), (-2, 0.8), (3, 1.1), (9, 0.85), (14, 1.0), (14, -3)], False, 8), 0.0,
               U.mat_flat(C["far_hill"], 0.06), L)
    x = -13.5
    i = 0
    while x < 13.5:
        h = 1.2 + rng.random() * 0.9
        col = C["far_tree"] if i % 2 else C["far_tree2"]
        if -7.0 < x < -5.6:
            x += 0.5; continue
        pine('fp%d' % i, L, x, 0.75 + 0.15 * rng.random(), h, h * 0.42, col, col, col, 0.2 + 0.01 * (i % 3), rng, trunk=False, two_tone=False)
        x += 0.35 + rng.random() * 0.45
        i += 1
    U.mesh_obj('farhaze', [(-14, -3), (14, -3), (14, 3.2), (-14, 3.2)], -0.2, U.mat_alpha('#DDEFF5', 0.18), L)

    # ---------------- PRADERA + CABAÑA ----------------
    L = _layer('meadow', 6)
    U.mesh_obj('meadow', catmull([(-14, -3.5), (-14, 0.62), (-9, 0.78), (-4, 0.6), (1, 0.72), (6, 0.66), (10, 0.8), (14, 0.7), (14, -3.5)], False, 8),
               0.0, U.mat_flat(C["meadow"], 0.1), L)
    # sendero que se pierde hacia la cabaña
    path = catmull([(0.8, -2.0), (2.4, -2.0), (2.6, -0.8), (3.6, 0.05), (4.15, 0.58), (3.95, 0.58), (3.1, 0.05), (1.7, -0.8)], True, 8)
    U.mesh_obj('mpath', path, -0.01, U.mat_flat(C["path"], 0.08), L)
    # cabaña del club
    cab = U.empty('cabin', L, None, (4.6, -0.02, 0.5))
    W, H = 1.7, 1.05
    _m('cab_wall', [(-W / 2, 0), (W / 2, 0), (W / 2, H), (-W / 2, H)], C["wood"], cab, 0, 0.08)
    for k in range(6):
        _m('cab_pl%d' % k, thick_line([(-W / 2, 0.15 + k * 0.17), (W / 2, 0.15 + k * 0.17)], 0.025, cap=False), C["wood_dk"], cab, 0.1)
    _m('cab_post_l', [(-W / 2 - 0.05, 0), (-W / 2 + 0.07, 0), (-W / 2 + 0.07, H), (-W / 2 - 0.05, H)], C["wood_lt"], cab, 0.2)
    _m('cab_post_r', [(W / 2 - 0.07, 0), (W / 2 + 0.05, 0), (W / 2 + 0.05, H), (W / 2 - 0.07, H)], C["wood_dk"], cab, 0.2)
    _m('cab_gable', [(-W / 2 - 0.05, H), (W / 2 + 0.05, H), (0, H + 0.75)], C["wood_lt"], cab, 0.05)
    _m('cab_roof_l', [(-W / 2 - 0.32, H - 0.12), (-W / 2 - 0.18, H - 0.2), (0.02, H + 0.72), (0, H + 0.88)], C["roof"], cab, 0.3)
    _m('cab_roof_r', [(W / 2 + 0.32, H - 0.12), (W / 2 + 0.18, H - 0.2), (-0.02, H + 0.72), (0, H + 0.88)], C["roof_dk"], cab, 0.3)
    _m('cab_chim', [(0.45, H + 0.4), (0.62, H + 0.4), (0.62, H + 0.85), (0.45, H + 0.85)], C["roof_dk"], cab, 0.25)
    _m('cab_door', blob([(-0.2, 0), (0.2, 0), (0.2, 0.62), (0.12, 0.7), (-0.12, 0.7), (-0.2, 0.62)], 3), C["door"], cab, 0.4)
    _m('cab_knob', ellipse(0.12, 0.33, 0.025, 0.025, 12), C["fl_yel"], cab, 0.5)
    for wx in (-0.55, 0.55):
        _m('cab_win%g' % wx, [(wx - 0.2, 0.45), (wx + 0.2, 0.45), (wx + 0.2, 0.78), (wx - 0.2, 0.78)], C["window"], cab, 0.4)
        _m('cab_winf%g' % wx, thick_line([(wx, 0.45), (wx, 0.78)], 0.03, cap=False), C["wood_dk"], cab, 0.45)
        _m('cab_winb%g' % wx, thick_line([(wx - 0.2, 0.615), (wx + 0.2, 0.615)], 0.03, cap=False), C["wood_dk"], cab, 0.45)
        _m('cab_box%g' % wx, [(wx - 0.24, 0.36), (wx + 0.24, 0.36), (wx + 0.22, 0.45), (wx - 0.22, 0.45)], C["wood_dk"], cab, 0.46)
        for k in range(4):
            _m('cab_fl%g_%d' % (wx, k), ellipse(wx - 0.16 + k * 0.105, 0.47, 0.045, 0.045, 12), [C["fl_pink"], C["fl_wht"]][k % 2], cab, 0.47)
    _m('cab_sign', blob([(-0.42, H + 0.12), (0.42, H + 0.12), (0.42, H + 0.36), (-0.42, H + 0.36)], 2), C["wood_dk"], cab, 0.5)
    # letrero con texto
    txt = bpy.data.curves.new('sign_txt', 'FONT'); txt.body = 'CLUB'; txt.align_x = 'CENTER'; txt.size = 0.17
    t = bpy.data.objects.new('sign_txt', txt); bpy.context.scene.collection.objects.link(t)
    t.parent = cab; t.location = (0, -0.006 * 0.5 - 0.0021, H + 0.18); t.rotation_euler = (math.pi / 2, 0, 0)
    t.data.materials.append(U.mat_flat(C["fl_yel"]))
    _m('cab_shadow', ellipse(0, 0.0, 1.2, 0.09, 30), C["meadow_dk"], cab, -0.1)
    # pinos medios
    for i, (px, h) in enumerate([(-9.5, 3.6), (-7.2, 3.0), (-3.6, 3.4), (1.2, 2.6), (7.2, 3.5), (9.6, 3.0), (12, 3.3)]):
        piv = pine('mp%d' % i, L, px, 0.6, h, h * 0.42, C["pine_dk"], C["pine_md"], C["pine_lt"], 0.5 + 0.02 * i, rng)
        env.sway.append((piv, 0.8, 0.35 + 0.05 * i, i))
    for i in range(18):
        bx = -12 + i * 1.4 + rng.random() * 0.6
        if 2.8 < bx < 6.4:
            continue
        _m('mbush%d' % i, blob([(bx - 0.45, 0.6), (bx - 0.3, 0.85), (bx, 0.95), (bx + 0.3, 0.86), (bx + 0.45, 0.6)], 6), C["meadow_dk"], L, 0.8)
        for k in range(3):
            _m('mfl%d_%d' % (i, k), ellipse(bx - 0.2 + k * 0.2, 0.8 + 0.06 * (k % 2), 0.05, 0.05, 10),
               [C["fl_pink"], C["fl_yel"], C["fl_wht"]][(i + k) % 3], L, 0.81)

    # ---------------- ESCENARIO PRINCIPAL ----------------
    G = U.empty('stage', None, None, (0, 0.6, 0))
    ground = catmull([(-16, -4), (-16, 0.28), (-10, 0.36), (-5, 0.26), (0, 0.33), (5, 0.25), (10, 0.34), (16, 0.28), (16, -4)], False, 8)
    U.mesh_obj('ground', ground, 0, U.mat_vgrad([(0.0, '#2F7A36'), (0.55, '#4FA344'), (0.9, C["grass"]), (1.0, C["grass_lt"])], 'GROUND'), G)
    # matas, tréboles y flores en el césped delantero
    for i in range(70):
        gx = -15 + i * 0.44 + rng.random() * 0.3
        gz = -0.55 - rng.random() * 0.9
        col = [C["grass_dk"], "#3A8A3C", C["grass_lt"]][i % 3]
        for k in range(3):
            a = (k - 1) * 0.35
            hh = 0.12 + rng.random() * 0.1
            U.mesh_obj('tuft%d_%d' % (i, k), [(gx - 0.03 + k * 0.025, gz), (gx + 0.03 + k * 0.025, gz), (gx + math.sin(a) * hh + k * 0.025, gz + hh)],
                       -0.02, U.mat_flat(col), G)
        if i % 4 == 0:
            U.mesh_obj('gfl%d' % i, ellipse(gx + 0.1, gz + 0.05, 0.03, 0.03, 10), -0.021,
                       U.mat_flat([C["fl_wht"], C["fl_yel"], C["fl_pink"]][(i // 4) % 3]), G)
    # sendero principal (donde camina Kiara) que dobla hacia la cabaña
    walk = catmull([(-16, 0.10), (-6, 0.13), (0, 0.11), (3, 0.14), (4.6, 0.22), (5.6, 0.36), (6.6, 0.36), (6.0, 0.18), (4.5, -0.30),
                    (0, -0.32), (-6, -0.28), (-16, -0.30)], True, 8)
    U.mesh_obj('walkpath', walk, -0.005, U.mat_flat(C["path"], 0.15), G)
    U.mesh_obj('walkpath_edge', thick_line(catmull([(-16, 0.1), (-6, 0.13), (0, 0.11), (3, 0.14), (4.6, 0.22)], False, 8), 0.03, cap=False),
               -0.006, U.mat_flat(C["path_dk"]), G)
    for i in range(46):
        px = -15 + i * 0.68 + rng.random() * 0.3
        pz = -0.25 + rng.random() * 0.3
        U.mesh_obj('pebble%d' % i, ellipse(px, pz, 0.03 + 0.02 * rng.random(), 0.018, 10), -0.007,
                   U.mat_flat(C["path_dk"] if i % 3 else C["path_lt"]), G)
    # briznas de hierba en el borde superior
    for i in range(120):
        gx = -15.5 + i * 0.26 + rng.random() * 0.1
        if -0.9 < gx < 2.2 and rng.random() < 0.3:
            continue
        piv = U.empty('gb%d' % i, G, None, (gx, -0.01, 0.2 + 0.08 * rng.random()))
        h = 0.12 + rng.random() * 0.16
        U.mesh_obj('gbl%d' % i, [(-0.025, 0), (0.025, 0), (0.01 + 0.03 * rng.random(), h)], 0,
                   U.mat_flat([C["grass_dk"], C["grass_lt"], C["grass"]][i % 3]), piv)
        env.sway.append((piv, 6, 0.9 + rng.random() * 0.5, gx * 0.6))
    # pinos de encuadre (más cerca)
    for i, (px, h, y) in enumerate([(-6.4, 5.0, 2.5), (8.2, 5.6, 2.8), (-11, 5.4, 3.0)]):
        Lp = U.empty('nearpine%d' % i, None, None, (0, y, 0))
        piv = pine('np%d' % i, Lp, px, 0.2, h, h * 0.45, C["pine_dk"], C["pine_md"], C["pine_lt"], 0, rng)
        env.sway.append((piv, 0.6, 0.3 + 0.07 * i, 2 * i))
    # rocas
    for i, (rx, rs) in enumerate([(2.35, 0.32), (-3.3, 0.24), (6.9, 0.4)]):
        U.mesh_obj('rock%d' % i, blob([(rx - rs, 0.05), (rx - rs * 0.8, rs * 0.75), (rx - rs * 0.1, rs * 1.05), (rx + rs * 0.7, rs * 0.8), (rx + rs, 0.05)], 6),
                   -0.3, U.mat_flat(C["rock"], 0.12), G)
        U.mesh_obj('rockh%d' % i, blob([(rx - rs * 0.7, rs * 0.65), (rx - rs * 0.1, rs * 0.95), (rx + rs * 0.2, rs * 0.85), (rx - rs * 0.3, rs * 0.6)], 5),
                   -0.31, U.mat_flat(C["rock_hi"]), G)
        U.mesh_obj('rocks%d' % i, blob([(rx + rs * 0.25, 0.05), (rx + rs * 0.6, rs * 0.7), (rx + rs, 0.05)], 5), -0.31, U.mat_flat(C["rock_dk"]), G)
    # flores del escenario
    env.flowers = []
    for i, fx in enumerate([-4.6, -2.6, -1.9, 0.35, 2.9, 3.4, 5.2, -7.5, 7.6]):
        piv = U.empty('flw%d' % i, G, None, (fx, -0.35, 0.18))
        hh = 0.22 + 0.08 * (i % 3)
        U.mesh_obj('flst%d' % i, thick_line([(0, 0), (0.02, hh * 0.5), (0, hh)], 0.025, cap=False), 0, U.mat_flat(C["grass_dk"]), piv)
        U.mesh_obj('fllf%d' % i, blob([(0, hh * 0.3), (0.09, hh * 0.45), (0.0, hh * 0.42)], 4), 0, U.mat_flat(C["grass"]), piv)
        col = [C["fl_pink"], C["fl_vio"], C["fl_yel"], C["fl_wht"]][i % 4]
        for k in range(5):
            a = k * 2 * math.pi / 5
            U.mesh_obj('flp%d_%d' % (i, k), ellipse(0.045 * math.cos(a), hh + 0.045 * math.sin(a), 0.035, 0.035, 12), -0.001, U.mat_flat(col), piv)
        U.mesh_obj('flc%d' % i, ellipse(0, hh, 0.025, 0.025, 12), -0.002, U.mat_flat(C["fl_yel"] if i % 4 != 2 else "#E58A3A"), piv)
        env.sway.append((piv, 5, 0.7 + 0.1 * (i % 3), i))

    # ---------------- ARBUSTO-OBJETIVO (donde se esconde la luciérnaga) ----------------
    env.spot = U.empty('beam_spot', None, None, (1.25, 0.15, 0.3))
    env.spot.empty_display_type = 'SPHERE'
    env.spot.scale = (0.001, 0.001, 0.001)
    lit = U.mat_lit_mask('#FFE7A0', env.spot, 1.0, 'LIT_warm')
    B = U.empty('bush', None, None, (1.25, 0.25, 0.0))
    env.bush_leaves = []
    leaves = [(-0.42, 0.0, 0.75, 35), (-0.22, 0.0, 0.9, 18), (0.0, 0.0, 1.0, 0), (0.2, 0.0, 0.92, -16), (0.42, 0.0, 0.78, -34),
              (-0.1, 0.0, 0.65, 10), (0.12, 0.0, 0.62, -8)]
    for i, (lx, lz, ll, ang) in enumerate(leaves):
        piv = U.empty('leafp%d' % i, B, None, (lx * 0.5, -0.002 * i, lz))
        piv.rotation_euler = (0, -math.radians(ang), 0)
        shape = blob([(0, 0), (0.13, ll * 0.25), (0.11, ll * 0.7), (0, ll), (-0.11, ll * 0.7), (-0.13, ll * 0.25)], 8)
        col = [C["leaf"], C["leaf_dk"], C["leaf_lt"]][i % 3] if i < 5 else C["leaf_lt"]
        U.mesh_obj('leaf%d' % i, shape, 0, U.mat_flat(col, 0.12), piv)
        U.mesh_obj('leafv%d' % i, thick_line([(0, 0.02), (0.01, ll * 0.5), (0, ll * 0.92)], 0.018), -0.0005, U.mat_flat(C["leaf_dk"]), piv)
        U.mesh_obj('leafL%d' % i, shape, -0.0008, lit, piv)
        env.bush_leaves.append((piv, ang, i))
    # suelo e iluminación compartida con la máscara
    U.mesh_obj('lit_ground', [(-0.5, -0.35), (3.4, -0.35), (3.4, 0.4), (-0.5, 0.4)], -0.02, lit, G)
    U.mesh_obj('lit_rock', blob([(2.35 - 0.32, 0.05), (2.35 - 0.26, 0.24), (2.32, 0.34), (2.57, 0.26), (2.67, 0.05)], 6), -0.32, lit, G)

    # ---------------- PRIMER PLANO ----------------
    F = U.empty('foreground', None, None, (0, -3.5, 0))
    for i in range(40):
        fx = -9 + i * 0.47 + rng.random() * 0.2
        if -3.2 < fx < 3.6 and rng.random() < 0.65:
            continue
        piv = U.empty('fg%d' % i, F, None, (fx, -0.01 * (i % 4), -1.55 - 0.1 * rng.random()))
        h = 0.45 + rng.random() * 0.4
        for k in range(3):
            a = (k - 1) * 0.3 + (rng.random() - 0.5) * 0.2
            U.mesh_obj('fgb%d_%d' % (i, k), [(-0.06 + k * 0.03, 0), (0.06 + k * 0.03, 0), (math.sin(a) * h + k * 0.03, math.cos(a) * h)], -0.001 * k,
                       U.mat_flat([C["grass_dk"], C["leaf_dk"], "#2E7A3A"][k]), piv)
        env.sway.append((piv, 5, 0.8 + rng.random() * 0.4, fx))
    for i, (fx, sc, ang) in enumerate([(-5.9, 1.2, -25), (-5.2, 0.9, 10), (6.3, 1.25, 28), (5.6, 0.85, -6)]):
        piv = U.empty('fern%d' % i, F, None, (fx, -0.05 - 0.01 * i, -1.8))
        piv.rotation_euler = (0, -math.radians(ang), 0)
        ll = 1.9 * sc
        U.mesh_obj('fernl%d' % i, blob([(0, 0), (0.22 * sc, ll * 0.3), (0.2 * sc, ll * 0.7), (0, ll), (-0.2 * sc, ll * 0.7), (-0.22 * sc, ll * 0.3)], 8),
                   0, U.mat_flat("#2A6E3C", 0.1), piv)
        U.mesh_obj('fernv%d' % i, thick_line([(0, 0), (0.02, ll * 0.5), (0, ll * 0.95)], 0.03), -0.001, U.mat_flat("#1E5A30"), piv)
        env.sway.append((piv, 2.5, 0.45 + 0.1 * i, i * 1.7))

    # ---------------- PARTÍCULAS (polen/motas de luz) ----------------
    env.motes = []
    gm = U.mat_glow('#FFE08A', 0.7, power=1.6, name='MOTE')
    for i in range(24):
        y = -1.0 + rng.random() * 7.0
        mo = U.mesh_obj('mote%d' % i, ellipse(0, 0, 1, 1, 16), 0, gm)
        r = 0.03 + 0.03 * rng.random()
        mo.scale = (r, 1, r)
        env.motes.append((mo, -9 + rng.random() * 18, y, 0.0 + rng.random() * 4.2, rng.random() * 6.28, 0.12 + 0.2 * rng.random()))

    # ---------------- RAYOS DE SOL ----------------
    env.rays = []
    Lr = U.empty('rays', None, None, (0, 7.0, 0))
    for i, (rx, w) in enumerate([(-6.5, 0.9), (-3.8, 0.55), (-1.0, 1.2), (2.5, 0.7)]):
        r = U.mesh_obj('ray%d' % i, [(rx - w, 6.5), (rx + w, 6.5), (rx + w * 2.2 + 3.0, -1.5), (rx - w * 0.6 + 3.0, -1.5)], 0,
                       U.mat_glow('#FFF4C8', 0.16, shape='LINEAR', power=1.2, name='RAY%d' % i), Lr)
        env.rays.append(r)
    return env
