"""
Estudio fotográfico en Cycles para revisar modelos.
  python blender/estudio.py salida.png modelo1 modelo2 ... [az=25] [el=18] [w=1000] [h=700] [m=48] [zoom=1] [y=0.5] [noche=0]
  python blender/estudio.py --hoja   -> docs/renders/hoja_*.png (hojas de contacto)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import materiales  # noqa: E402


def motor(w, h, muestras):
    import addon_utils
    addon_utils.enable('cycles')
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.render.threads_mode, s.render.threads = 'FIXED', int(os.environ.get('HILOS', 2))
    s.cycles.use_denoising = True
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .03
    s.cycles.max_bounces = 6
    s.cycles.transparent_max_bounces = 16
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = w, h
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = .35
    s.render.image_settings.file_format = 'PNG'


def area(nombre, pos, mira, tam, watts, color=(1, 1, 1)):
    L = bpy.data.lights.new(nombre, 'AREA')
    L.energy, L.size, L.color = watts, tam, color
    o = bpy.data.objects.new(nombre, L)
    bpy.context.scene.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def mundo(arriba=(.75, .85, 1), abajo=(.95, .96, 1), fuerza=.7):
    w = bpy.data.worlds.new('mundo')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tc, sx, rp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sx.inputs[0])
    nt.links.new(sx.outputs['Z'], rp.inputs[0])
    nt.links.new(rp.outputs[0], bg.inputs[0])
    rp.color_ramp.elements[0].color = (*abajo, 1)
    rp.color_ramp.elements[1].color = (*arriba, 1)
    bg.inputs[1].default_value = fuerza


def foto(objs, salida, az=25, el=18, w=1000, h=700, m=48, zoom=1, y=.5, noche=0):
    x = 0
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    bpy.context.view_layer.update()
    for o in objs.values():
        def caja(q, M):
            P = [M @ Vector(b) for b in q.bound_box] if len(q.data.vertices) else []
            for hj in q.children:
                P += caja(hj, M @ hj.matrix_local)
            return P
        B = caja(o, o.matrix_world.copy())
        a, b = min(p.x for p in B), max(p.x for p in B)
        z0 = min(p.z for p in B)
        sep = .12 * (b - a)
        o.location.x += x - a
        o.location.z -= min(z0, 0)
        for p in B:
            q = p + Vector((x - a, 0, -min(z0, 0)))
            lo = Vector(map(min, lo, q))
            hi = Vector(map(max, hi, q))
        x += b - a + sep
    c = (lo + hi) / 2
    c.z = lo.z + (hi.z - lo.z) * y
    R = max(hi.x - lo.x, (hi.z - lo.z) * w / h, .5)
    motor(w, h, m)
    materiales.modo_cycles(noche)
    mundo(fuerza=.55 if not noche else .08)
    from utilidades import Pieza
    f = Pieza('_ciclorama')
    def curva(u, v):
        s = v * 9 - 5.5                                   # piso, curva y muro
        z = -s if s < 1.2 else -(1.2 + math.sin(min((s - 1.2), 1.57)))
        yy = 0 if s < 1.2 else 1 - math.cos(min(s - 1.2, 1.57)) + max(0, s - 2.77) * 2
        return ((u - .5) * 24 * R + c.x, yy * R * 1.6, z * R * 1.6)
    f.lamina(curva, 2, 60, 'blanco', .001)
    piso = f.objeto()
    piso.data.materials.clear()
    mt = bpy.data.materials.new('_piso')
    mt.use_nodes = True
    b = mt.node_tree.nodes['Principled BSDF'] if 'Principled BSDF' in mt.node_tree.nodes else mt.node_tree.nodes[0]
    b.inputs['Base Color'].default_value = (.42, .47, .55, 1) if not noche else (.05, .06, .08, 1)
    b.inputs['Roughness'].default_value = .4
    piso.data.materials.append(mt)
    k = R * R * (1 if not noche else .15)
    area('clave', (c.x - R * .9, c.y - R * 1.1, c.z + R * 1.3), c, R * .5, 42 * k, (1, .97, .92))
    area('relleno', (c.x + R * 1.3, c.y - R * .9, c.z + R * .5), c, R * .9, 12 * k, (.85, .92, 1))
    area('contra', (c.x + R * .5, c.y + R * 1.3, c.z + R * 1.0), c, R * .6, 26 * k, (.9, .95, 1))
    cam = bpy.data.cameras.new('cam')
    cam.lens = 70
    o = bpy.data.objects.new('cam', cam)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    d = R * 70 / 36 * 1.12 / zoom + (hi.y - lo.y) / 2
    a, e = math.radians(az), math.radians(el)
    o.location = c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d
    o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = os.path.abspath(salida)
    bpy.ops.render.render(write_still=True)


HOJAS = {
    'edificios_1': ['tienda', 'analisis', 'diario'], 'edificios_2': ['mayor', 'balanza', 'ajustes'], 'edificios_3': ['estados', 'cierre', 'nucleo'],
    'personajes': ['don_beto', 'clienta', 'contadora'],
    'utileria_1': ['balanza_romana', 'contenedor', 'cuenta_t', 'columna_vidrio', 'lente_ia'],
    'utileria_2': ['mostrador', 'registradora', 'mercancia', 'capsula', 'factura', 'equipo', 'servicio'],
    'utileria_3': ['medidor', 'poliza_seguro', 'sello', 'modulo', 'ico_ventas', 'ico_compras', 'ico_inventarios', 'ico_facturacion', 'ico_contabilidad'],
    'utileria_4': ['arbol1', 'arbol2', 'agave', 'farol', 'banca', 'buzon', 'moneda'], 'plataformas': ['tornamesa', 'puente'],
}

if __name__ == '__main__':
    import construir
    if sys.argv[1] == '--hoja':
        for k in sys.argv[2:] or HOJAS:
            objs = construir.construir(HOJAS[k])
            foto(objs, os.path.join(construir.RAIZ, 'docs', 'renders', f'hoja_{k}.png'), az=22, el=16, w=1600, h=700, m=64, noche=0)
    else:
        op = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[2:] if '=' in a}
        for q in ('w', 'h', 'm'):
            if q in op:
                op[q] = int(op[q])
        foto(construir.construir([a for a in sys.argv[2:] if '=' not in a]), sys.argv[1], **op)
