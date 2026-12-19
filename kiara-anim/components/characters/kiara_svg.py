"""Exporta Kiara como SVG articulado (un <g> por articulación con su pivote),
reutilizable en editores vectoriales, web (React/Remotion) o After Effects.

Uso:  python -m components.characters.kiara_svg [salida.svg]
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from components.characters import kiara_design as K
from animation.rigging.rig2d import Rig

S = 400  # px por unidad


def path(pts):
    return "M" + " L".join("%.2f,%.2f" % (x * S, -z * S) for x, z in pts) + " Z"


def ring_path(pts, w):
    from animation.rigging.geom import offset
    outer = offset(pts, w)
    return path(outer) + " " + path(pts[::-1])


def export(fn, pose=None, hidden=None):
    pose = pose or {'scale': dict(K.DEFAULT_SCALE)}
    hidden = set(hidden or ["vis_A", "vis_E", "vis_O", "vis_M", "vis_laugh", "vis_wow", "vis_rest", "lashC_L", "lashC_R", "torch"])
    rig = Rig(K.JOINTS)
    children = {}
    for j, (par, _, _) in K.JOINTS.items():
        children.setdefault(par, []).append(j)
    by_joint = {}
    for p in K.PARTS:
        by_joint.setdefault(p['joint'], []).append(p)

    # SVG plano ordenado por capa (correcto para composición) + metadatos de pivote por pieza
    W = rig.world(pose)
    items = []
    for p in K.PARTS:
        # oculto si la articulación o algún ancestro está oculto
        j = p['joint']; hid = False
        while j:
            if j in hidden: hid = True
            j = K.JOINTS[j][0]
        if hid:
            continue
        M = W[p['joint']]
        from animation.rigging.rig2d import apply
        pts = [apply(M, q) for q in p['pts']]
        d = ring_path(pts, p['ring']) if p.get('ring') else path(pts)
        items.append((p['layer'], '<path id="%s" data-joint="%s" d="%s" fill="%s" fill-rule="evenodd"/>' % (p['name'], p['joint'], d, p['color'])))
    items.sort(key=lambda t: t[0])
    pivots = "\n".join('    <kiara:joint name="%s" parent="%s" x="%.4f" z="%.4f" rest="%s"/>' % (j, par or "", o[0], o[1], r)
                       for j, (par, o, r) in K.JOINTS.items())
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" xmlns:kiara="urn:kiara-rig" viewBox="-400 -1100 900 1150" width="900" height="1150">',
           '  <metadata><kiara:rig units="1 unidad = %dpx">\n%s\n  </kiara:rig></metadata>' % (S, pivots)]
    svg += ['  ' + s for _, s in items]
    svg.append('</svg>')
    open(fn, 'w').write("\n".join(svg))
    return fn


if __name__ == '__main__':
    print(export(sys.argv[1] if len(sys.argv) > 1 else 'kiara_rig.svg'))
