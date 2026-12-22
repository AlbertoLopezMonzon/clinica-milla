# Blender 4.2: crea huesos-pie.glb a partir de los STL de NIH 3D «Foot Bones_Human Skeleton»
# (3DPX-016821, My Segmenter, CC BY 4.0). Usa el pie IZQUIERDO, que es el más completo, y lo refleja
# a pie derecho para que encaje con la plantilla de la web. La segmentación original no incluye el
# astrágalo ni la falange proximal del 5.º dedo.
# Uso: blender -b --factory-startup -P huesos_pie.py -- <carpeta_stl> <salida.glb>
import sys
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
FOOT_LENGTH = 0.228     # m: algo menos que el pie con piel (24 cm), los huesos quedan dentro
GROUND_GAP = 0.009      # m: almohadilla del talón entre el hueso y el suelo
TARGET_TRIS = 26000


def log(*a):
    print('[huesos]', *a, flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
parts = {}
for name in sorted(os.listdir(SRC)):
    if not name.lower().endswith('.stl'):
        continue
    bpy.ops.wm.stl_import(filepath=os.path.join(SRC, name))
    ob = bpy.context.selected_objects[0]
    parts[name] = ob
log('huesos importados', len(parts))


def centroid(key):
    ob = next(o for n, o in parts.items() if key in n.upper())
    vs = [ob.matrix_world @ v.co for v in ob.data.vertices]
    return sum(vs, Vector()) / len(vs)

heel = centroid('CALCANEUS')
toe = centroid('DISTAL PHALANX GREAT TOE')
mt1 = centroid('METATARSAL1')
mt5 = centroid('METATARSAL5')

# unir todo en un objeto
bpy.ops.object.select_all(action='DESELECT')
for ob in parts.values():
    ob.select_set(True)
bpy.context.view_layer.objects.active = next(iter(parts.values()))
bpy.ops.object.join()
bones = bpy.context.view_layer.objects.active
bones.name = 'Huesos'
me = bones.data

# reflejar (izquierdo -> derecho) en el eje medial-lateral
fwd = (toe - heel).normalized()
medial_left = (mt1 - mt5)
medial_left = (medial_left - fwd * medial_left.dot(fwd)).normalized()
# en un pie izquierdo, reflejar respecto al plano que contiene el eje del pie y la vertical
center = (heel + toe) / 2
for v in me.vertices:
    d = v.co - center
    v.co = v.co - 2 * medial_left * d.dot(medial_left)
me.flip_normals()
mt1 = mt1 - 2 * medial_left * (mt1 - center).dot(medial_left)
mt5 = mt5 - 2 * medial_left * (mt5 - center).dot(medial_left)
medial = (mt1 - mt5)
medial = (medial - fwd * medial.dot(fwd)).normalized()
up = fwd.cross(medial).normalized()          # pie derecho: delante x interior = arriba
medial = up.cross(fwd).normalized()

# rotar a los ejes de la web: interior -> +X, arriba -> +Z (Blender), delante -> -Y (glTF +Z)
src = Matrix((medial, up, fwd)).transposed()       # columnas: ejes del pie
dst = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).transposed()  # columnas: +X, +Z, -Y
rot = dst @ src.inverted()
for v in me.vertices:
    v.co = rot @ (v.co - center)

# escala y posición: largo del pie, apoyado sobre el suelo y centrado
ys = [v.co.y for v in me.vertices]
length = max(ys) - min(ys)
k = FOOT_LENGTH / length
for v in me.vertices:
    v.co *= k
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
off = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs) - GROUND_GAP))
for v in me.vertices:
    v.co -= off
me.update()
log('tamaño (m)', round(max(xs) - min(xs), 3) * 1, round(FOOT_LENGTH, 3), round((max(zs) - min(zs)) * 1, 3))

# simplificar
tris = sum(len(p.vertices) - 2 for p in me.polygons)
mod = bones.modifiers.new('dec', 'DECIMATE')
mod.ratio = min(1.0, TARGET_TRIS / max(1, tris))
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
log('triángulos', tris, '->', sum(len(p.vertices) - 2 for p in me.polygons))

mat = bpy.data.materials.new('Hueso')
mat.use_nodes = True
bsdf = mat.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.92, 0.88, 0.8, 1)
bsdf.inputs['Roughness'].default_value = 0.5
me.materials.append(mat)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True,
                          export_normals=True, export_texcoords=False, export_materials='EXPORT')
log('exportado', OUT)
