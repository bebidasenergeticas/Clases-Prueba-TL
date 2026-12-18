"""Utilidades de Blender (bpy): mallas 2D, materiales planos/aditivos/máscara, horneado de animación."""
import bpy, bmesh
from animation.rigging.geom import offset, dedupe

_MATS = {}


def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hexc, a=1.0):
    h = hexc.lstrip('#')
    return tuple(srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)


def _nodes(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return nt, out


def mat_flat(hexc, grad=0.0):
    key = ('flat', hexc, round(grad, 3))
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new('F_%s_%.2f' % (hexc, grad))
    nt, out = _nodes(m)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.0
    if grad:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['To Min'].default_value = 1 - grad
        mr.inputs['To Max'].default_value = 1 + grad * 0.6
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        nt.links.new(tc.outputs['Generated'], sep.inputs[0])
        nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
        mix.inputs[6].default_value = rgba(hexc)
        comb = nt.nodes.new('ShaderNodeCombineColor')
        for s in ('Red', 'Green', 'Blue'):
            nt.links.new(mr.outputs['Result'], comb.inputs[s])
        nt.links.new(comb.outputs[0], mix.inputs[7])
        nt.links.new(mix.outputs[2], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = rgba(hexc)
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    _MATS[key] = m
    return m


def mat_alpha(hexc, alpha):
    """Color plano semitransparente (niebla atmosférica, sombras proyectadas)."""
    key = ('alpha', hexc, round(alpha, 3))
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new('A_%s_%.2f' % (hexc, alpha))
    nt, out = _nodes(m)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = rgba(hexc)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = alpha
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    _MATS[key] = m
    return m


def mat_glow(hexc, strength=1.0, shape='SPHERICAL', power=1.6, name=None, along='Z'):
    """Luz aditiva con caída suave (halo, haz de linterna, partículas).
    shape SPHERICAL: centro brillante → borde 0. LINEAR: a lo largo del eje 'along' (Generated)."""
    m = bpy.data.materials.new(name or 'G_%s' % hexc)
    nt, out = _nodes(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = rgba(hexc)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    add = nt.nodes.new('ShaderNodeAddShader')
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = power
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = strength
    mul.name = 'STRENGTH'
    if shape == 'SPHERICAL':
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-1, 0, -1)
        mp.inputs['Scale'].default_value = (2, 0, 2)
        g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'
        nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
        nt.links.new(mp.outputs[0], g.inputs['Vector'])
        nt.links.new(g.outputs['Fac'], pw.inputs[0])
    else:  # haz: brillo a lo largo + desvanecido lateral
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Generated'], sep.inputs[0])
        lat = nt.nodes.new('ShaderNodeMath'); lat.operation = 'SUBTRACT'; lat.inputs[1].default_value = 0.5
        nt.links.new(sep.outputs['X'], lat.inputs[0])
        ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
        nt.links.new(lat.outputs[0], ab.inputs[0])
        e = nt.nodes.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'
        e.inputs[1].default_value = -2.0; e.inputs[2].default_value = 1.0
        nt.links.new(ab.outputs[0], e.inputs[0])
        e2 = nt.nodes.new('ShaderNodeMath'); e2.operation = 'POWER'; e2.inputs[1].default_value = 0.8
        nt.links.new(e.outputs[0], e2.inputs[0])
        m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
        nt.links.new(sep.outputs[along], pw.inputs[0])
        nt.links.new(pw.outputs[0], m2.inputs[0]); nt.links.new(e2.outputs[0], m2.inputs[1])
        pw = m2
    nt.links.new(pw.outputs[0], mul.inputs[0])
    nt.links.new(mul.outputs[0], em.inputs['Strength'])
    nt.links.new(tr.outputs[0], add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return m


def mat_lit_mask(hexc, spot_obj, strength=0.9, name='LIT'):
    """Iluminación de linterna: suma color cálido SOLO dentro de una máscara esférica
    que sigue al objeto 'spot_obj' (su escala define el radio del círculo de luz)."""
    m = bpy.data.materials.new(name)
    nt, out = _nodes(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); tc.object = spot_obj
    g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'
    nt.links.new(tc.outputs['Object'], g.inputs['Vector'])
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.3
    nt.links.new(g.outputs['Fac'], pw.inputs[0])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = strength
    nt.links.new(pw.outputs[0], mul.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = rgba(hexc)
    nt.links.new(mul.outputs[0], em.inputs['Strength'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    add = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(tr.outputs[0], add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs['Surface'])
    return m


def mat_vgrad(stops, name='VGRAD', axis='Z'):
    """Degradado vertical por ColorRamp (cielo, colinas)."""
    m = bpy.data.materials.new(name)
    nt, out = _nodes(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    cr = nt.nodes.new('ShaderNodeValToRGB')
    el = cr.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], rgba(stops[0][1])
    el[1].position, el[1].color = stops[-1][0], rgba(stops[-1][1])
    for p, c in stops[1:-1]:
        e = el.new(p); e.color = rgba(c)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs[axis], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return m


def mesh_obj(name, pts, y=0.0, mat=None, parent=None, coll=None, ring=None):
    pts = dedupe(pts)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if ring:
        outer = offset(pts, ring)
        inner = [bm.verts.new((x, y, z)) for x, z in pts]
        outv = [bm.verts.new((x, y, z)) for x, z in outer]
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((inner[i], inner[j], outv[j], outv[i]))
    else:
        vs = [bm.verts.new((x, y, z)) for x, z in pts]
        bm.faces.new(vs)
    bm.to_mesh(me); bm.free()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    if parent:
        ob.parent = parent
    ob.visible_shadow = False
    return ob


def empty(name, parent=None, coll=None, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.05
    (coll or bpy.context.scene.collection).objects.link(ob)
    ob.parent = parent
    ob.location = loc
    return ob


def collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


# ---------------- horneado ----------------
class Baker:
    """Acumula valores por fotograma y los escribe como F-Curves (lineales) de una sola vez."""

    def __init__(self, f0, f1):
        self.f0, self.f1 = f0, f1
        self.data = {}  # (id_data, path, index) -> list

    def set(self, idb, path, index, frame, value):
        self.data.setdefault((idb, path, index), {})[frame] = value

    def write(self):
        from bpy_extras import anim_utils
        per_id = {}
        for (idb, path, idx), d in self.data.items():
            per_id.setdefault(idb, []).append((path, idx, d))
        for idb, chans in per_id.items():
            ad = idb.animation_data_create()
            act = bpy.data.actions.new(idb.name + '_act')
            ad.action = act
            slot = ad.action_slot or act.slots.new(id_type=idb.id_type, name=idb.name)
            ad.action_slot = slot
            cb = anim_utils.action_ensure_channelbag_for_slot(act, slot)
            for path, idx, d in chans:
                frames = sorted(d)
                vals = [d[f] for f in frames]
                if max(vals) - min(vals) < 1e-7:
                    # constante: asignar directamente
                    tgt = idb.path_resolve(path)
                    try:
                        tgt[idx] = vals[0]
                    except TypeError:
                        setattr_path(idb, path, vals[0])
                    continue
                fc = cb.fcurves.new(path, index=idx)
                fc.keyframe_points.add(len(frames))
                co = []
                for f, v in zip(frames, vals):
                    co += [f, v]
                fc.keyframe_points.foreach_set('co', co)
                fc.keyframe_points.foreach_set('interpolation', [1] * len(frames))
                fc.update()


def setattr_path(idb, path, v):
    if '.' in path:
        a, b = path.rsplit('.', 1)
        setattr(idb.path_resolve(a), b, v)
    else:
        setattr(idb, path, v)
