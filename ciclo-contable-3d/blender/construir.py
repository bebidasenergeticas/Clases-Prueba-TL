"""
Punto de entrada: construye todos los modelos, exporta modelos/ciudad.glb y (con --blend) guarda modelos/ciudad.blend.
  python blender/construir.py            -> solo GLB
  python blender/construir.py --blend    -> GLB + .blend de la ciudad acomodada
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import edificios  # noqa: E402
import exportar  # noqa: E402
import personajes  # noqa: E402
import utileria  # noqa: E402
from utilidades import Pieza  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def catalogo():
    """nombre -> función constructora, en el orden del manifiesto."""
    return {**edificios.MODELOS, **utileria.MODELOS, **personajes.MODELOS}


def construir(nombres=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24
    Pieza.TODAS.clear()
    cat = catalogo()
    objs = {}
    for n in nombres or cat:
        t = time.time()
        cat[n]()
        p = Pieza.TODAS[n]
        objs[n] = p.objeto()
        print(f'{n:20s} {p.tris():7d} tris  {time.time() - t:5.1f}s', flush=True)
    print('TOTAL', sum(Pieza.TODAS[n].tris() for n in objs), 'tris')
    personajes.animaciones(bpy.data.objects)
    edificios.animaciones(bpy.data.objects)
    return objs


if __name__ == '__main__':
    objs = construir()
    exportar.glb(objs, os.path.join(RAIZ, 'modelos', 'ciudad.glb'))
    if '--blend' in sys.argv:
        import ciudad
        ciudad.acomodar(objs)
        ciudad.guardar(os.path.join(RAIZ, 'modelos', 'ciudad.blend'))
