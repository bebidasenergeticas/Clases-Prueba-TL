"""Materiales por nombre. Los valores PBR son los mismos de src/kit/materiales.ts (three los reemplaza al importar)."""
import bpy

# nombre: (color, rugosidad, metal, extra)
TABLA = {
    'porcelana': ('#F3F6FA', .38, 0, {'capa': .6}), 'blanco': ('#FFFFFF', .45, 0, {'capa': .6}),
    'grafito': ('#22272E', .5, .25, {}), 'grafitoMedio': ('#4A525D', .5, .3, {}),
    'acero': ('#C6CED8', .3, .9, {}), 'cromo': ('#E8EEF5', .12, 1, {}),
    'azul': ('#0A5BFF', .28, 0, {'capa': .6}), 'azulProfundo': ('#0B2E8A', .3, 0, {'capa': .6}),
    'azulClaro': ('#7FB2FF', .35, 0, {'capa': .6}), 'esmeralda': ('#05A377', .3, 0, {'capa': .6}),
    'esmeraldaProfunda': ('#067A5B', .32, 0, {'capa': .6}), 'esmeraldaClara': ('#74DDB8', .35, 0, {'capa': .6}),
    'laton': ('#D9A441', .28, .95, {}),
    'vidrio': ('#DCEBFF', .05, 0, {'vidrio': .22}), 'vidrioAzul': ('#5C9BFF', .05, 0, {'vidrio': .42}),
    'ventana': ('#9FB8D6', .12, .2, {'capa': 1}),
    'luzAzul': ('#3B82FF', .4, 0, {'luz': 2.2}), 'luzBlanca': ('#FFF6E6', .4, 0, {'luz': 1.2}),
    'luzVerde': ('#12D69B', .4, 0, {'luz': 1.8}), 'luzRoja': ('#FF3B40', .4, 0, {'luz': 2.2}),
    'papel': ('#FDFEFF', .85, 0, {}), 'carton': ('#C79A6B', .85, 0, {}), 'madera': ('#D8B48A', .65, 0, {}),
    'hoja': ('#1F9D74', .8, 0, {}), 'piel': ('#C98A63', .6, 0, {}), 'piel2': ('#E0AC84', .6, 0, {}),
    'cabello': ('#2B211D', .7, 0, {}), 'cabelloCano': ('#C9CDD2', .7, 0, {}),
    'tela': ('#F4F6F8', .9, 0, {}), 'telaAzul': ('#1D56D8', .88, 0, {}), 'telaGrafito': ('#39414C', .9, 0, {}),
    'telaVerde': ('#15996F', .88, 0, {}), 'goma': ('#14171B', .7, 0, {}),
}


def lineal(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def material(nombre):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    color, rug, metal, ex = TABLA[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lineal(color)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    m.diffuse_color = lineal(color)
    if 'luz' in ex:
        b.inputs['Emission Color'].default_value = lineal(color)
        b.inputs['Emission Strength'].default_value = 1
    return m


def modo_cycles(noche=0.0):
    """Versión bonita para render: barniz, vidrio con transmisión, piel translúcida, emisión con intensidad."""
    for nombre, (color, rug, metal, ex) in TABLA.items():
        m = bpy.data.materials.get(nombre)
        if not m:
            continue
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        if 'capa' in ex:
            b.inputs['Coat Weight'].default_value = ex['capa']
            b.inputs['Coat Roughness'].default_value = .15
        if 'vidrio' in ex:
            # vidrio de pared delgada: mezcla de transparente con reflejo Fresnel (sin cáusticas, limpio con pocas muestras)
            sal = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
            tr = nt.nodes.new('ShaderNodeBsdfTransparent')
            gl = nt.nodes.new('ShaderNodeBsdfGlossy')
            fr = nt.nodes.new('ShaderNodeLayerWeight')
            mz = nt.nodes.new('ShaderNodeMixShader')
            c = lineal(color)
            k = 1 - ex['vidrio'] * .55
            tr.inputs[0].default_value = tuple(1 - (1 - x) * (1 - k) * 2.4 for x in c[:3]) + (1,)
            gl.inputs['Roughness'].default_value = .03
            fr.inputs['Blend'].default_value = .18
            nt.links.new(fr.outputs['Fresnel'], mz.inputs[0])
            nt.links.new(tr.outputs[0], mz.inputs[1])
            nt.links.new(gl.outputs[0], mz.inputs[2])
            nt.links.new(mz.outputs[0], sal.inputs['Surface'])
        if 'luz' in ex:
            b.inputs['Emission Strength'].default_value = ex['luz'] * (1.6 + 1.5 * noche)
        if nombre == 'ventana':
            b.inputs['Emission Color'].default_value = lineal('#FFE2B0')
            b.inputs['Emission Strength'].default_value = 1.6 * noche
        if nombre.startswith('piel'):
            b.inputs['Subsurface Weight'].default_value = .12
            b.inputs['Subsurface Scale'].default_value = .05
        if nombre.startswith('tela'):
            b.inputs['Sheen Weight'].default_value = .25
