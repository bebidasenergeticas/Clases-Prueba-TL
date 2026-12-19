"""Construye a Kiara en Blender como rig de recortes vectoriales (empties = huesos 2D).
Reutilizable: build() devuelve un objeto KiaraBL con .joints y .key(baker, frame, pose).
"""
import math
import bpy
from components.characters import kiara_design as K
from animation.rigging import bl_util as U


class KiaraBL:
    def __init__(self, joints, prefix):
        self.joints = joints
        self.prefix = prefix

    def key(self, baker, frame, pose):
        """Escribe una pose (formato rig2d) en el fotograma dado."""
        rot, loc, scl = pose.get('rot', {}), pose.get('loc', {}), pose.get('scale', {})
        for j, ob in self.joints.items():
            par, (ox, oz), rest = K.JOINTS[j]
            dx, dz = loc.get(j, (0, 0))
            if par is None:
                rx, rz = pose.get('root', (0, 0))
                ox, oz = ox + rx, oz + rz
            baker.set(ob, 'location', 0, frame, ox + dx)
            baker.set(ob, 'location', 2, frame, oz + dz)
            baker.set(ob, 'rotation_euler', 1, frame, -math.radians(rest + rot.get(j, 0.0)))
            sx, sz = scl.get(j, K.DEFAULT_SCALE.get(j, (1, 1)))
            baker.set(ob, 'scale', 0, frame, sx)
            baker.set(ob, 'scale', 2, frame, sz)
            if par is None:
                baker.set(ob, 'location', 1, frame, pose.get('depth', 0.0))
                s = pose.get('root_scale', 1.0)
                baker.set(ob, 'scale', 1, frame, s)
                baker.set(ob, 'scale', 0, frame, sx * s)
                baker.set(ob, 'scale', 2, frame, sz * s)


def build(coll=None, prefix='K_'):
    coll = coll or U.collection('Kiara')
    J = {}
    for j, (par, (ox, oz), rest) in K.JOINTS.items():
        pass
    # crear en orden jerárquico
    from animation.rigging.rig2d import Rig
    for j in Rig(K.JOINTS).order:
        par, (ox, oz), rest = K.JOINTS[j]
        e = U.empty(prefix + j, J.get(par), coll, (ox, 0, oz))
        e.rotation_euler = (0, -math.radians(rest), 0)
        sx, sz = K.DEFAULT_SCALE.get(j, (1, 1))
        e.scale = (sx, 1, sz)
        J[j] = e
    for p in K.PARTS:
        y = -p['layer'] * K.LAYER_DEPTH
        m = U.mat_flat(p['color'], p.get('grad', 0.0))
        U.mesh_obj(prefix + p['name'], p['pts'], y, m, J[p['joint']], coll, ring=p.get('ring'))
    return KiaraBL(J, prefix)
