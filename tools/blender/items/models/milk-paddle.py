# A dairy's hand stirrer (a milk plunger), stainless: a 140 mm bowl-shaped disc with holes on a 12 mm rod, 780 mm long with its ring handle (common sizes, est.).
# Its foot is at the origin, the rod straight up: the game leans it in the pasteurizer's vat (js/farmmilk.js farmMilkPaddle).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset(); steel = mat('stainless', (0.80, 0.82, 0.84), metal=0.9, rough=0.28); P = []
N = 24; R = [(0.012, 0.010), (0.028, 0.009), (0.050, 0.006), (0.070, 0.0)]   # (rings of the disc: between the second and the third are the holes)
def ring(a, b):
    (r0, z0), (r1, z1) = a, b; v = []; f = []
    for i in range(N):
        t = 2 * math.pi * i / N; v += [(r0 * math.cos(t), r0 * math.sin(t), z0), (r1 * math.cos(t), r1 * math.sin(t), z1), (r0 * math.cos(t), r0 * math.sin(t), z0 + 0.0025), (r1 * math.cos(t), r1 * math.sin(t), z1 + 0.0025)]
    for i in range(N): a, b = i * 4, (i + 1) % N * 4; f += [(a, b, b + 1, a + 1), (a + 2, a + 3, b + 3, b + 2), (a + 1, b + 1, b + 3, a + 3), (a, a + 2, b + 2, b)]
    m = bpy.data.meshes.new('ring'); m.from_pydata(v, [], f); m.update(); o = bpy.data.objects.new('ring', m); bpy.context.collection.objects.link(o); m.materials.append(steel); return o
P += [ring(R[0], R[1]), ring(R[2], R[3])]
for i in range(8): t = 2 * math.pi * i / 8; P.append(strut((0.026 * math.cos(t), 0.026 * math.sin(t), 0.0105), (0.052 * math.cos(t), 0.052 * math.sin(t), 0.0072), 0.0042, steel, verts=6))
P += [cyl(0.014, 0.022, (0, 0, 0.016), steel, verts=16), cyl(0.006, 0.715, (0, 0, 0.3675), steel, verts=12), torus(0.027, 0.0055, (0, 0, 0.7475), steel, rot=(math.pi / 2, 0, 0), maj=22, mn=8)]
join(P, 'paddle')
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'milk-paddle.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL milk-paddle', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects])
