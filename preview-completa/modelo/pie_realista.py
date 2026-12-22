# Blender 4.2: crea pie-realista.glb a partir de la malla base CC0 de MakeHuman (base.obj).
# Uso: blender -b --factory-startup -P pie_realista.py -- base.obj salida.glb [--draco]
# Pasos: recorta el pie derecho por encima del tobillo, subdivide, añade uñas ajustadas a la
# superficie, pinta el tono de piel por vértice y exporta glTF binario (+Y arriba, dedos hacia +Z).
import sys
import math
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
DRACO = '--draco' in args

CUT_HEIGHT = -6.1        # altura de corte en unidades del OBJ (decímetros): ~2 dm por encima del suelo
OTHER_LEG_X = -0.9       # todo lo que quede a la derecha de esto es la otra pierna
SCALE = 0.1              # decímetros -> metros
SUBDIV = 2
NAIL_OFFSET = 0.0006     # m: separación de la uña sobre la piel
# (dedo, articulación previa, punta, semilargo m, semiancho m)
TOES = [
    (1, 'joint-r-toe-1-2', 'joint-r-toe-1-3', 0.0085, 0.0078),
    (2, 'joint-r-toe-2-3', 'joint-r-toe-2-4', 0.0052, 0.0043),
    (3, 'joint-r-toe-3-3', 'joint-r-toe-3-4', 0.0048, 0.0040),
    (4, 'joint-r-toe-4-3', 'joint-r-toe-4-4', 0.0044, 0.0037),
    (5, 'joint-r-toe-5-3', 'joint-r-toe-5-4', 0.0040, 0.0034),
]


def log(*a):
    print('[pie]', *a, flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=SRC, use_split_groups=True, forward_axis='NEGATIVE_Z', up_axis='Y')

# Posiciones de las articulaciones (en Blender: z arriba, dedos hacia -Y)
joints = {}
body = None
for ob in list(bpy.context.scene.objects):
    name = ob.name.split('.')[0]
    if 'joint-' in name and ob.type == 'MESH':
        key = name[name.index('joint-'):]
        vs = ob.data.vertices
        joints[key] = sum((ob.matrix_world @ v.co for v in vs), Vector()) / max(1, len(vs))
    if name.endswith('body') and ob.type == 'MESH':
        body = ob
assert body is not None, 'no se encontró el grupo body'
for ob in list(bpy.context.scene.objects):
    if ob is not body:
        bpy.data.objects.remove(ob, do_unlink=True)
log('articulaciones', len(joints))
# el importador gira el objeto para pasar de Y arriba a Z arriba: se aplica para trabajar en coordenadas reales
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# --- recorte ---
me = body.data
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                       plane_co=(0, 0, CUT_HEIGHT), plane_no=(0, 0, 1))
# clear_outer borra la malla entera en esta versión: se eliminan a mano los vértices por encima del corte
drop = [v for v in bm.verts if v.co.z > CUT_HEIGHT + 1e-4 or v.co.x > OTHER_LEG_X]
bmesh.ops.delete(bm, geom=drop, context='VERTS')
boundary = [e for e in bm.edges if e.is_boundary]
bmesh.ops.holes_fill(bm, edges=boundary, sides=0)
bm.to_mesh(me)
bm.free()
log('caras tras recorte', len(me.polygons))

# --- subdivisión ---
bpy.context.view_layer.objects.active = body
body.select_set(True)
mod = body.modifiers.new('sub', 'SUBSURF')
mod.levels = SUBDIV
mod.render_levels = SUBDIV
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()

# --- centrar: suelo en z=0, pie centrado en x/y, escala a metros ---
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
offset = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)))
for v in me.vertices:
    v.co = (v.co - offset) * SCALE
joints = {k: (p - offset) * SCALE for k, p in joints.items()}
body.name = me.name = 'Pie'
log('tamaño (m)', [round(d, 3) for d in body.dimensions])

# --- uñas: elipse proyectada sobre la superficie del dedo ---
bm = bmesh.new(); bm.from_mesh(me)
bvh = BVHTree.FromBMesh(bm)
bm.free()
nail_bm = bmesh.new()
nail_centers = []
RINGS, SEG = 7, 28
for toe, prev, tip, half_len, half_w in TOES:
    a, b = joints[prev], joints[tip]
    axis = Vector((b.x - a.x, b.y - a.y, 0)).normalized()
    side = Vector((-axis.y, axis.x, 0))
    center = b - axis * half_len * 0.75
    nail_centers.append((center, max(half_len, half_w)))
    grid = []
    for r in range(RINGS + 1):
        ring = []
        rr = r / RINGS
        for s in range(SEG if r else 1):
            ang = 2 * math.pi * s / SEG
            # forma de uña: elipse algo cuadrada por la punta
            ca, sa = math.cos(ang), math.sin(ang)
            sq = 1 + 0.12 * max(0.0, ca) ** 4
            p = center + axis * (ca * half_len * rr * sq) + side * (sa * half_w * rr)
            hit = bvh.ray_cast(Vector((p.x, p.y, p.z + 0.05)), Vector((0, 0, -1)))
            if hit[0] is None:
                ring.append(None); continue
            loc, nor = hit[0], hit[1]
            # la uña es más gruesa en el centro y se afina al borde
            thick = NAIL_OFFSET * (1.4 - 0.8 * rr * rr)
            ring.append(nail_bm.verts.new(loc + nor * thick))
        grid.append(ring)
    for s in range(SEG):
        a0, b0, c0 = grid[0][0], grid[1][s], grid[1][(s + 1) % SEG]
        if a0 and b0 and c0:
            nail_bm.faces.new((a0, b0, c0))
    for r in range(1, RINGS):
        for s in range(SEG):
            q = (grid[r][s], grid[r + 1][s], grid[r + 1][(s + 1) % SEG], grid[r][(s + 1) % SEG])
            if all(q):
                nail_bm.faces.new(q)
bmesh.ops.recalc_face_normals(nail_bm, faces=nail_bm.faces[:])
for f in nail_bm.faces:
    if f.normal.z < 0:
        f.normal_flip()
nail_me = bpy.data.meshes.new('Unas')
nail_bm.to_mesh(nail_me); nail_bm.free()
nails = bpy.data.objects.new('Unas', nail_me)
bpy.context.scene.collection.objects.link(nails)
for p in nail_me.polygons:
    p.use_smooth = True
log('uñas', len(nail_me.polygons), 'caras')

# --- color de piel por vértice ---
def mix(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(c1[i] + (c2[i] - c1[i]) * t for i in range(3))

SKIN = (0.86, 0.66, 0.56)
SOLE = (0.89, 0.6, 0.55)
FLUSH = (0.84, 0.5, 0.46)
NAILBED = (0.93, 0.7, 0.66)
toe_tips = [joints[t[2]] for t in TOES]
heel_y = max(v.co.y for v in me.vertices)
ankle = joints['joint-r-ankle']
attr = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
for v in me.vertices:
    c = SKIN
    n = v.normal
    c = mix(c, SOLE, (-n.z - 0.2) * 1.5 * (1 - min(1, v.co.z / 0.03)))
    d_tip = min((v.co - t).length for t in toe_tips)
    c = mix(c, FLUSH, (0.018 - d_tip) / 0.018 * 0.55)
    c = mix(c, FLUSH, (v.co.y - (heel_y - 0.04)) / 0.04 * 0.35)       # talón algo más rosado
    d_ank = (Vector((v.co.x, v.co.y, v.co.z)) - ankle).length
    c = mix(c, (0.8, 0.6, 0.5), (0.04 - d_ank) / 0.04 * 0.25)         # maléolos algo más tostados
    for center, rad in nail_centers:
        if (v.co - center).length < rad * 1.15:
            c = mix(c, NAILBED, 0.6)
    attr.data[v.index].color_srgb = (*c, 1.0)   # valores en sRGB, como se eligen a ojo
me.color_attributes.active_color = attr

# --- materiales ---
def material(name, color, rough, use_vcol):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = rough
    if use_vcol:
        node = m.node_tree.nodes.new('ShaderNodeVertexColor')
        node.layer_name = 'Color'
        m.node_tree.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    return m

me.materials.append(material('Piel', (1, 1, 1), 0.55, True))
nail_me.materials.append(material('Unas', (0.92, 0.8, 0.78), 0.22, False))

# --- exportar ---
opts = dict(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True,
            export_texcoords=True, export_normals=True, export_materials='EXPORT',
            export_draco_mesh_compression_enable=DRACO)
if DRACO:
    opts.update(export_draco_mesh_compression_level=7, export_draco_position_quantization=14,
                export_draco_normal_quantization=10, export_draco_texcoord_quantization=12)
try:
    bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **opts)
except TypeError:
    bpy.ops.export_scene.gltf(export_colors=True, **opts)
log('exportado', OUT, 'caras pie', len(me.polygons))
