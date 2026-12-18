"""KIARA — definición vectorial articulada (pura, sin bpy).

Fuente de verdad visual: hoja de modelo (frente/perfiles/tras) y paleta oficial del brief.
La misma definición alimenta:
  - el constructor de Blender   (kiara_blender.py)
  - el exportador SVG articulado (kiara_svg.py)

Convenciones: unidades de escena (Kiara mide ~2.55 de suelo a punta de orejas),
x = derecha, z = arriba. Vista 3/4 mirando a la derecha.
Cada articulación tiene pivote anatómico (offset respecto al padre).
Cada pieza tiene una "capa" (layer): mayor = más cerca de cámara.
"""
import math
from animation.rigging.geom import (ellipse, blob, capsule, thick_line, offset, xf, catmull)

# ---------------- Paleta oficial (brief, sección 3) ----------------
PAL = {
    "fur": "#FFC93B", "ear_in": "#FF9679", "muzzle": "#E7BA90", "jacket": "#F85B59",
    "shirt": "#FF89A9", "laces": "#F8E3D4", "pants": "#49876D", "boots": "#6C3649",
    "sole": "#EA9F4D", "nose": "#452509",
    # derivados (sombras/brillos calculados de la paleta, no colores nuevos de diseño)
    "fur_sh": "#E9A92A", "fur_hi": "#FFDB6E", "jacket_sh": "#D9443F", "pants_sh": "#3A6E58",
    "boots_hi": "#874559", "lace_pink": "#FF89A9", "eye_w": "#FFFFFF", "iris": "#2A1607",
    "line": "#5A3410", "mouth_in": "#7A2630", "tongue": "#FF7C86", "blush": "#FF9679",
}


def dark(hexc, k=0.55):
    h = hexc.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    # oscurece con leve desplazamiento a cálido-púrpura (contorno "de color", no negro)
    r, g, b = r * k * 0.92, g * k * 0.82, b * k * 0.95
    return '#%02X%02X%02X' % (int(r), int(g), int(b))


OUTLINE_W = 0.013

# ---------------- Esqueleto ----------------
# name: (parent, (x, z) offset, rest_angle_deg)
JOINTS = {
    "root": (None, (0, 0), 0),
    "hips": ("root", (0, 0.70), 0),
    "torso": ("hips", (0, 0.02), 0),
    "neck": ("torso", (0.02, 0.46), 0),
    "head": ("neck", (0, 0.02), 0),
    "ear_L": ("head", (-0.17, 0.60), 16),
    "ear_R": ("head", (0.20, 0.60), -13),
    "bangs": ("head", (-0.02, 0.665), 0),
    "brow_L": ("head", (-0.09, 0.56), 0),
    "brow_R": ("head", (0.20, 0.575), 0),
    "pupil_L": ("head", (-0.09, 0.38), 0),
    "pupil_R": ("head", (0.20, 0.38), 0),
    "lid_L": ("head", (-0.09, 0.38 + 0.125 + 0.004), 0),
    "lid_R": ("head", (0.20, 0.38 + 0.135 + 0.004), 0),
    "lash_L": ("head", (-0.09, 0.38 + 0.125), 0),
    "lash_R": ("head", (0.20, 0.38 + 0.135), 0),
    "lashO_L": ("lash_L", (0, 0), 0), "lashC_L": ("lash_L", (0, 0), 0),
    "lashO_R": ("lash_R", (0, 0), 0), "lashC_R": ("lash_R", (0, 0), 0),
    "mouth": ("head", (0.285, 0.125), 0),
    "shoulder_L": ("torso", (-0.08, 0.40), 0),
    "elbow_L": ("shoulder_L", (0, -0.23), 0),
    "hand_L": ("elbow_L", (0, -0.20), 0),
    "shoulder_R": ("torso", (0.10, 0.40), 0),
    "elbow_R": ("shoulder_R", (0, -0.23), 0),
    "hand_R": ("elbow_R", (0, -0.20), 0),
    "torch": ("hand_R", (0.0, -0.05), 0),
    "thigh_L": ("hips", (-0.05, 0), 0),
    "knee_L": ("thigh_L", (0, -0.31), 0),
    "ankle_L": ("knee_L", (0, -0.31), 0),
    "thigh_R": ("hips", (0.05, 0), 0),
    "knee_R": ("thigh_R", (0, -0.31), 0),
    "ankle_R": ("knee_R", (0, -0.31), 0),
    "tail_1": ("hips", (-0.15, 0.06), 212),
    "tail_2": ("tail_1", (0.15, 0), -38),
    "tail_3": ("tail_2", (0.15, 0), -46),
    "tail_4": ("tail_3", (0.14, 0), -52),
}
VISEMES = ["rest", "smile", "A", "E", "O", "M", "laugh", "wow"]
for v in VISEMES:
    JOINTS["vis_" + v] = ("mouth", (0, 0), 0)

THIGH = 0.31
SHIN = 0.31
ANKLE_H = 0.17       # altura del tobillo sobre el suelo con bota plana
UPPER_ARM = 0.23
FOREARM = 0.20

PARTS = []


def P(name, joint, pts, color, layer, ol=OUTLINE_W, ol_layer=None, grad=0.0, kind="flat", olc=None):
    PARTS.append(dict(name=name, joint=joint, pts=pts, color=color, layer=layer,
                      grad=grad, kind=kind))
    if ol:
        PARTS.append(dict(name=name + "_ol", joint=joint, pts=offset(pts, ol),
                          color=olc or dark(color), layer=(ol_layer if ol_layer is not None else layer - 0.5),
                          grad=0.0, kind="flat"))


def RING(name, joint, inner, width, color, layer):
    PARTS.append(dict(name=name, joint=joint, pts=inner, ring=width, color=color,
                      layer=layer, grad=0.0, kind="flat"))


# ======================= COLA (detrás de todo) =======================
P("tail_a", "tail_1", capsule((0, 0), (0.16, 0), 0.04, 0.045), PAL["fur"], 5.0, ol_layer=4.0)
P("tail_b", "tail_2", capsule((0, 0), (0.16, 0), 0.045, 0.05), PAL["fur"], 5.1, ol_layer=4.0)
P("tail_c", "tail_3", capsule((0, 0), (0.15, 0), 0.05, 0.058), PAL["fur"], 5.2, ol_layer=4.0)
P("tail_d", "tail_4", blob([(0, -0.058), (0.09, -0.07), (0.17, -0.035), (0.185, 0.03), (0.13, 0.075), (0.04, 0.07), (-0.01, 0.055)]),
  PAL["fur"], 5.3, ol_layer=4.0)
P("tail_d_sh", "tail_4", blob([(0.02, -0.055), (0.12, -0.07), (0.18, -0.03), (0.10, -0.035)]), PAL["fur_sh"], 5.4, ol=0)

# ======================= BRAZO LEJANO (izq) =======================
for side, base, shade in (("L", 1.0, True), ("R", 52.0, False)):
    jc = PAL["jacket_sh"] if shade else PAL["jacket"]
    fc = PAL["fur_sh"] if shade else PAL["fur"]
    P("uarm_" + side, "shoulder_" + side, capsule((0, 0.01), (0, -UPPER_ARM), 0.068, 0.058), jc, base + 2, ol_layer=base)
    P("farm_" + side, "elbow_" + side, capsule((0, 0), (0, -FOREARM + 0.01), 0.058, 0.054), jc, base + 1.5, ol_layer=base)
    P("cuff_" + side, "elbow_" + side, blob([(-0.062, -0.15), (0.062, -0.15), (0.066, -0.19), (0.0, -0.205), (-0.066, -0.19)], 6),
      PAL["jacket_sh"], base + 2.5, ol_layer=base)
    P("hand_" + side, "hand_" + side, blob([(-0.05, 0.02), (0.05, 0.02), (0.065, -0.05), (0.035, -0.105), (-0.02, -0.11), (-0.06, -0.06)], 8),
      fc, base + 5, ol_layer=base)
    P("thumb_" + side, "hand_" + side, ellipse(0.055, -0.025, 0.028, 0.04, 20, rot=-0.5), fc, base + 5.2, ol_layer=base + 4.9)

# ======================= PIERNAS =======================
for side, base in (("L", 10.0), ("R", 15.0)):
    pc = PAL["pants_sh"] if side == "L" else PAL["pants"]
    P("thigh_" + side, "thigh_" + side, capsule((0, 0.02), (0, -THIGH), 0.078, 0.064), pc, base + 2.0, ol_layer=base)
    P("shin_" + side, "knee_" + side, capsule((0, 0.0), (0, -SHIN + 0.04), 0.064, 0.058), pc, base + 1.5, ol_layer=base)
    # bota (toe hacia +x)
    boot = blob([(-0.075, 0.03), (0.055, 0.03), (0.07, -0.05), (0.17, -0.09), (0.19, -0.135), (-0.08, -0.135), (-0.085, -0.05)], 8)
    bc = PAL["boots"]
    P("boot_" + side, "ankle_" + side, boot, bc, base + 3.0, ol_layer=base)
    P("sole_" + side, "ankle_" + side, blob([(-0.09, -0.12), (0.19, -0.12), (0.205, -0.15), (0.19, -0.172), (-0.09, -0.172), (-0.10, -0.15)], 6),
      PAL["sole"], base + 3.2, ol_layer=base)
    P("cufb_" + side, "ankle_" + side, blob([(-0.085, 0.0), (0.07, 0.0), (0.075, 0.045), (-0.09, 0.045)], 4), PAL["boots_hi"], base + 3.3, ol_layer=base)
    P("trim_" + side, "ankle_" + side, thick_line([(-0.085, 0.0), (0.07, 0.0)], 0.014, cap=False), PAL["lace_pink"], base + 3.4, ol=0)
    for i, (lx, lz) in enumerate([(0.03, -0.02), (0.06, -0.055), (0.095, -0.08)]):
        P("lace%d_%s" % (i, side), "ankle_" + side, thick_line([(lx - 0.025, lz + 0.012), (lx + 0.025, lz - 0.012)], 0.013), PAL["lace_pink"], base + 3.5, ol=0)
        P("lacex%d_%s" % (i, side), "ankle_" + side, thick_line([(lx - 0.025, lz - 0.012), (lx + 0.025, lz + 0.012)], 0.013), PAL["lace_pink"], base + 3.5, ol=0)
    P("bhi_" + side, "ankle_" + side, thick_line(catmull([(-0.05, -0.02), (-0.055, -0.08), (-0.04, -0.11)], False, 4), 0.016), PAL["boots_hi"], base + 3.4, ol=0)

# pelvis (pantalón)
P("pelvis", "hips", blob([(-0.17, 0.08), (0.16, 0.08), (0.15, -0.06), (0.06, -0.09), (-0.06, -0.09), (-0.16, -0.06)], 6),
  PAL["pants"], 19.0, ol_layer=14.5)

# ======================= TORSO =======================
jacket = blob([(-0.20, -0.06), (0.0, -0.075), (0.20, -0.06), (0.205, 0.10), (0.185, 0.30), (0.14, 0.44),
               (0.05, 0.495), (-0.09, 0.495), (-0.17, 0.43), (-0.205, 0.28), (-0.215, 0.08)], 8)
P("jacket", "torso", jacket, PAL["jacket"], 22.0, ol_layer=20.0, grad=0.10)
P("shirt", "torso", blob([(0.035, -0.035), (0.115, -0.035), (0.11, 0.30), (0.085, 0.45), (0.045, 0.43), (0.03, 0.25)], 6),
  PAL["shirt"], 23.0, ol=0.008, grad=0.08)
P("zip_l", "torso", thick_line([(0.03, -0.05), (0.03, 0.25), (0.045, 0.44)], 0.014, cap=False), PAL["jacket_sh"], 23.5, ol=0)
P("zip_r", "torso", thick_line([(0.118, -0.05), (0.115, 0.30), (0.09, 0.45)], 0.014, cap=False), PAL["jacket_sh"], 23.5, ol=0)
P("hem", "torso", thick_line([(-0.205, -0.03), (0.0, -0.045), (0.20, -0.03)], 0.035, cap=False), PAL["jacket_sh"], 22.5, ol=0)
P("side_sh", "torso", blob([(0.15, -0.04), (0.20, -0.04), (0.20, 0.12), (0.18, 0.30), (0.15, 0.40), (0.16, 0.20)], 6), PAL["jacket_sh"], 22.4, ol=0)
P("pocket", "torso", thick_line([(0.13, 0.13), (0.17, 0.04)], 0.012), PAL["line"], 23.6, ol=0)
P("pocket2", "torso", thick_line([(-0.06, 0.13), (-0.16, 0.06)], 0.012), PAL["jacket_sh"], 23.6, ol=0)
for i, x in enumerate((0.05, 0.10)):
    P("string%d" % i, "torso", thick_line([(x, 0.44), (x - 0.004, 0.36), (x + 0.002, 0.29)], 0.012, cap=False), PAL["laces"], 24.0, ol=0.004)
    P("aglet%d" % i, "torso", ellipse(x + 0.002, 0.285, 0.011, 0.016, 12), PAL["laces"], 24.1, ol=0.004)
# capucha (detrás del cuello, lado espalda)
P("hood", "torso", blob([(-0.20, 0.30), (-0.25, 0.42), (-0.20, 0.53), (-0.06, 0.57), (0.06, 0.52), (-0.02, 0.46), (-0.12, 0.40)], 8),
  PAL["jacket"], 27.0, ol_layer=26.5, grad=0.08)
P("hood_in", "torso", blob([(-0.17, 0.44), (-0.10, 0.52), (0.02, 0.52), (-0.04, 0.47), (-0.12, 0.43)], 6), PAL["jacket_sh"], 27.2, ol=0)

# ======================= OREJAS =======================
EAR = blob([(-0.15, -0.04), (-0.20, 0.16), (-0.19, 0.42), (-0.11, 0.66), (0.0, 0.80), (0.085, 0.68), (0.165, 0.44),
            (0.185, 0.17), (0.14, -0.04)], 10)
EAR_IN = blob([(-0.10, 0.02), (-0.145, 0.18), (-0.135, 0.42), (-0.07, 0.62), (0.0, 0.72), (0.06, 0.62), (0.12, 0.42),
               (0.13, 0.18), (0.09, 0.02)], 10)
for side, base in (("L", 30.0), ("R", 33.0)):
    P("ear_" + side, "ear_" + side, EAR, PAL["fur"], base + 1, ol_layer=base)
    P("earin_" + side, "ear_" + side, EAR_IN, PAL["ear_in"], base + 2, ol=0.008, olc=PAL["fur_sh"])
    P("earsh_" + side, "ear_" + side, blob([(-0.10, 0.04), (-0.14, 0.20), (-0.13, 0.40), (-0.09, 0.40), (-0.08, 0.15)], 6),
      dark(PAL["ear_in"], 0.85), base + 2.3, ol=0)

# ======================= CABEZA =======================
HC = (0.05, 0.36)
head = blob([(0.05, 0.725), (0.30, 0.69), (0.45, 0.54), (0.50, 0.36), (0.49, 0.22), (0.52, 0.14), (0.44, 0.08),
             (0.30, 0.02), (0.10, -0.005), (-0.08, 0.01), (-0.25, 0.08), (-0.33, 0.13), (-0.31, 0.20),
             (-0.37, 0.36), (-0.32, 0.55), (-0.17, 0.69)], 10)
P("head", "head", head, PAL["fur"], 38.0, ol_layer=36.0)
P("head_sh", "head", blob([(-0.30, 0.16), (-0.20, 0.07), (0.0, 0.02), (0.25, 0.04), (0.42, 0.10), (0.30, 0.06),
                            (0.05, 0.05), (-0.18, 0.11)], 8), PAL["fur_sh"], 38.2, ol=0)
P("head_hi", "head", blob([(-0.20, 0.60), (-0.05, 0.68), (0.12, 0.68), (0.02, 0.63), (-0.12, 0.58)], 6), PAL["fur_hi"], 38.3, ol=0)
# hocico/mejillas crema
P("muzzle", "head", blob([(-0.26, 0.17), (-0.12, 0.215), (0.04, 0.215), (0.19, 0.185), (0.36, 0.20), (0.46, 0.16),
                          (0.40, 0.09), (0.26, 0.035), (0.08, 0.018), (-0.10, 0.03), (-0.22, 0.09)], 10),
  PAL["muzzle"], 39.0, ol=0)
# rubor
P("blush_L", "head", ellipse(-0.18, 0.20, 0.055, 0.028, 20), PAL["blush"], 39.5, ol=0)
P("blush_R", "head", ellipse(0.36, 0.215, 0.06, 0.03, 20), PAL["blush"], 39.5, ol=0)

# ojos
EYES = {"L": ((-0.09, 0.38), 0.088, 0.125), "R": ((0.20, 0.38), 0.100, 0.135)}
for side, ((ex, ez), rx, rz) in EYES.items():
    eye = ellipse(ex, ez, rx, rz, 48)
    P("eyew_" + side, "head", eye, PAL["eye_w"], 41.0, ol=0)
    RING("eyering_" + side, "head", eye, 0.06, PAL["fur"], 44.0)
    RING("eyeline_" + side, "head", eye, 0.011, PAL["line"], 45.0)
    pr = rx * 0.68
    P("iris_" + side, "pupil_" + side, ellipse(0, 0, pr, pr * 1.12, 32), PAL["iris"], 42.0, ol=0)
    P("hl1_" + side, "pupil_" + side, ellipse(pr * 0.35, pr * 0.45, pr * 0.32, pr * 0.32, 16), "#FFFFFF", 43.0, ol=0)
    P("hl2_" + side, "pupil_" + side, ellipse(-pr * 0.35, -pr * 0.45, pr * 0.13, pr * 0.13, 12), "#FFFFFF", 43.0, ol=0)
    # párpado: elipse anclada arriba (escala z 0=abierto, 1=cerrado)
    # párpado = bloque (escala z = descenso) + "tapa" curva unida a la línea de pestañas
    P("lid_" + side, "lid_" + side, [(-rx - 0.03, 0.02), (rx + 0.03, 0.02), (rx + 0.03, -1.0), (-rx - 0.03, -1.0)], PAL["fur"], 46.0, ol=0)
    # pestañas abiertas: arco superior + 2 pestañas en el ángulo exterior
    sgn = 1 if side == "R" else -1
    arc = [(rx * 1.02 * math.cos(a), rz * 1.0 * math.sin(a) - rz) for a in [math.pi * (0.92 - 0.84 * i / 12) for i in range(13)]]
    if sgn < 0:
        arc = [(-x, z) for x, z in arc][::-1]
    P("lashO_" + side, "lashO_" + side, thick_line(arc, 0.022, 0.032, cap=False), PAL["iris"], 47.0, ol=0)
    cap = arc + [(arc[-1][0], arc[-1][1]), ((rx + 0.03) * (1 if arc[-1][0] > 0 else -1), arc[-1][1]),
                 ((rx + 0.03) * (1 if arc[-1][0] > 0 else -1), 0.02), ((rx + 0.03) * (1 if arc[0][0] > 0 else -1), 0.02),
                 ((rx + 0.03) * (1 if arc[0][0] > 0 else -1), arc[0][1])]
    P("lidcap_" + side, "lashO_" + side, cap, PAL["fur"], 46.5, ol=0)
    tip = (sgn * rx * 0.95, -rz * 0.62)
    P("lashF1_" + side, "lashO_" + side, thick_line([tip, (tip[0] + sgn * 0.045, tip[1] + 0.035)], 0.022, 0.004, cap=False), PAL["iris"], 47.1, ol=0)
    P("lashF2_" + side, "lashO_" + side, thick_line([(tip[0] - sgn * 0.01, tip[1] + 0.03), (tip[0] + sgn * 0.035, tip[1] + 0.075)], 0.02, 0.004, cap=False), PAL["iris"], 47.1, ol=0)
    # ojo cerrado: curva hacia abajo (sonrisa de ojo)
    carc = [(rx * math.cos(a), -rz * 0.25 * math.sin(a)) for a in [math.pi * (0.0 + i / 12) for i in range(13)]]
    P("lashC_" + side, "lashC_" + side, thick_line(carc, 0.024, cap=True), PAL["iris"], 47.2, ol=0)
    # ceja
    bw = 0.075 if side == "L" else 0.085
    P("brow_" + side, "brow_" + side, thick_line(catmull([(-bw, -0.012), (0, 0.016), (bw, -0.006)], False, 5), 0.024, 0.016),
      PAL["nose"], 48.0, ol=0)

# nariz
P("nose", "head", blob([(0.255, 0.215), (0.335, 0.225), (0.345, 0.195), (0.30, 0.165), (0.26, 0.19)], 8), PAL["nose"], 47.5, ol=0)
P("nose_hl", "head", ellipse(0.31, 0.21, 0.014, 0.008, 10), "#8A5A35", 47.6, ol=0)

# visemas (en el espacio de 'mouth')
M = {}
M["rest"] = thick_line(catmull([(-0.06, 0.012), (-0.02, -0.01), (0.03, -0.012), (0.075, 0.012)], False, 5), 0.016)
M["smile"] = thick_line(catmull([(-0.075, 0.025), (-0.03, -0.02), (0.035, -0.025), (0.09, 0.025)], False, 6), 0.018)
M["M"] = thick_line(catmull([(-0.05, 0.0), (0.0, -0.004), (0.06, 0.002)], False, 4), 0.018)
M_open = {
    "A": blob([(-0.065, 0.01), (0.0, 0.0), (0.075, 0.012), (0.06, -0.06), (0.01, -0.095), (-0.045, -0.07)], 8),
    "E": blob([(-0.08, 0.012), (0.0, 0.004), (0.09, 0.014), (0.07, -0.035), (0.0, -0.05), (-0.065, -0.035)], 8),
    "O": ellipse(0.005, -0.035, 0.038, 0.048, 24),
    "laugh": blob([(-0.095, 0.03), (0.0, 0.012), (0.105, 0.035), (0.085, -0.06), (0.01, -0.115), (-0.07, -0.075)], 8),
    "wow": ellipse(0.005, -0.03, 0.03, 0.04, 24),
}
for v in ("rest", "smile", "M"):
    P("mouth_" + v, "vis_" + v, M[v], PAL["line"], 47.4, ol=0)
for v, pts in M_open.items():
    P("mouth_" + v, "vis_" + v, pts, PAL["mouth_in"], 47.4, ol=0.012, olc=PAL["line"])
    if v in ("A", "laugh", "E"):
        tz = {"A": -0.07, "laugh": -0.085, "E": -0.035}[v]
        tw = {"A": 0.04, "laugh": 0.055, "E": 0.04}[v]
        P("tongue_" + v, "vis_" + v, ellipse(0.01, tz, tw, 0.022, 20), PAL["tongue"], 47.45, ol=0)
    if v in ("laugh", "E"):
        P("teeth_" + v, "vis_" + v, blob([(-0.06, 0.012), (0.07, 0.014), (0.06, -0.006), (-0.05, -0.008)], 4), "#FFFFFF", 47.46, ol=0)

# flequillo lateral
bangs = blob([(-0.17, 0.0), (-0.08, 0.06), (0.04, 0.07), (0.14, 0.035), (0.21, -0.03), (0.20, -0.10), (0.14, -0.05),
              (0.10, -0.10), (0.05, -0.04), (-0.02, -0.07), (-0.06, -0.02), (-0.13, -0.03)], 6)
P("bangs", "bangs", bangs, PAL["fur"], 49.0, ol_layer=48.5)
P("bangs_ln", "bangs", thick_line(catmull([(-0.06, 0.03), (0.06, 0.0), (0.15, -0.07)], False, 5), 0.012), PAL["fur_sh"], 49.2, ol=0)

# ======================= LINTERNA (en la mano) =======================
# eje de la linterna = -z local de la mano (prolonga el antebrazo)
TORCH_LEN = 0.26
P("torch_body", "torch", blob([(-0.03, 0.02), (0.03, 0.02), (0.03, -0.17), (-0.03, -0.17)], 2), "#3E5C76", 56.0, ol=0.01, olc="#1F2F3E")
P("torch_head", "torch", blob([(-0.035, -0.16), (0.035, -0.16), (0.055, -0.24), (-0.055, -0.24)], 2), "#4E7090", 56.2, ol=0.01, olc="#1F2F3E")
P("torch_band", "torch", blob([(-0.031, -0.06), (0.031, -0.06), (0.031, -0.085), (-0.031, -0.085)], 2), PAL["sole"], 56.3, ol=0)
P("torch_btn", "torch", ellipse(0.032, -0.02, 0.012, 0.018, 12), PAL["jacket"], 55.9, ol=0)
P("torch_lens", "torch", ellipse(0, -0.243, 0.052, 0.012, 20), "#FFF3C4", 56.4, ol=0)

LAYER_DEPTH = 0.0016  # separación en y por capa

# Pose por defecto (párpados abiertos, visema "smile", linterna guardada)
DEFAULT_SCALE = {"lid_L": (1, 0.0001), "lid_R": (1, 0.0001), "lashC_L": (0, 0), "lashC_R": (0, 0), "torch": (0, 0)}
for v in VISEMES:
    DEFAULT_SCALE["vis_" + v] = (1, 1) if v == "smile" else (0, 0)
