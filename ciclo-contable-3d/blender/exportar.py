"""Exporta el GLB de forma atómica: a un temporal en la misma carpeta y luego se renombra."""
import os

import bpy


def glb(objs, destino):
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        o.select_set(False)
    def marca(o):
        o.select_set(True)
        for h in o.children:
            marca(h)
    for o in objs.values():
        marca(o)
    tmp = destino[:-4] + '.tmp.glb'
    bpy.ops.export_scene.gltf(
        filepath=tmp, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
        export_texcoords=False, export_normals=True, export_tangents=False, export_image_format='NONE',
        export_materials='EXPORT', export_vertex_color='NONE', export_cameras=False, export_lights=False,
        export_animations=True, export_animation_mode='NLA_TRACKS', export_merge_animation='NLA_TRACK',
        export_anim_slide_to_zero=True, export_optimize_animation_size=True, export_skins=False, export_morph=False,
        export_extras=False)
    os.replace(tmp, destino)
    print('GLB', destino, round(os.path.getsize(destino) / 1e6, 2), 'MB')
