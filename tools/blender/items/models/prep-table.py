# The little table beside his wood stove: beech, 0.60 x 0.42 m, 0.80 m high, a slatted shelf below. On it the 1.5 L glass jug he mixes cold drinks in
# (105 mm across, 230 mm high) with its long wooden spoon, a cutting board. Parts: table, jug (glass), juice (what is in it, its foot on its own origin,
# 1 mm to 150 mm by js/pastimes.js), spoon (its bowl on its own origin).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
wood = mat('beech', (0.72, 0.52, 0.33), rough=0.6); dark = mat('beech end', (0.60, 0.42, 0.26), rough=0.7); glass = mat('jug glass', (0.86, 0.94, 0.95), rough=0.05, alpha=0.32); juice = mat('juice', (0.99, 0.93, 0.62), rough=0.15); board = mat('board', (0.80, 0.63, 0.42), rough=0.65)
W, D, H = 0.60, 0.42, 0.80
P = []
for i in range(5): P.append(box((W, D / 5 - 0.003, 0.028), loc=(0, -D / 2 + D / 5 * (i + 0.5), H - 0.014), m=wood, bevel=0.002))
for sx in (-1, 1):
    for sy in (-1, 1): P.append(box((0.045, 0.045, H - 0.028), loc=(sx * (W / 2 - 0.045), sy * (D / 2 - 0.045), (H - 0.028) / 2), m=wood, bevel=0.002))
    P.append(box((0.022, D - 0.13, 0.07), loc=(sx * (W / 2 - 0.045), 0, H - 0.065), m=dark))
    P.append(box((0.022, D - 0.13, 0.04), loc=(sx * (W / 2 - 0.045), 0, 0.20), m=dark))
for sy in (-1, 1): P.append(box((W - 0.13, 0.022, 0.07), loc=(0, sy * (D / 2 - 0.045), H - 0.065), m=dark))
for i in range(5): P.append(box((W - 0.09, 0.05, 0.016), loc=(0, -0.13 + 0.065 * i, 0.228), m=wood))
P.append(box((0.24, 0.16, 0.016), loc=(0.14, 0.09, H + 0.008), m=board, bevel=0.004))
join(P, 'table')
# the jug: a body a little wider below, a lip, a loop of a handle on his left
J = [lathe([(0.0, 0.0), (0.047, 0.0), (0.0525, 0.008), (0.052, 0.09), (0.047, 0.165), (0.0475, 0.205), (0.052, 0.23), (0.049, 0.23), (0.0445, 0.205), (0.044, 0.165), (0.049, 0.09), (0.049, 0.012), (0.0, 0.01)], glass, steps=36)]
Q = [(-x, z) for x, z in [(0.046, 0.195), (0.075, 0.198), (0.092, 0.18), (0.094, 0.14), (0.085, 0.095), (0.052, 0.07)]]
for (x, z), (x2, z2) in zip(Q, Q[1:]): J.append(strut((x, 0, z), (x2, 0, z2), 0.0065, glass, verts=10)); J.append(sphere(0.0065, loc=(x2, 0, z2), m=glass, seg=10, rings=6))
j = join(J, 'jug'); j.location = (-0.15, -0.11, H)
q = lathe([(0.0, 0.0), (0.0484, 0.0), (0.0486, 0.05), (0.0480, 0.08), (0.0455, 0.15), (0.0, 0.15)], juice, steps=30); q.name = 'juice'; q.location = (-0.15, -0.11, H + 0.0125)
s = join([cyl(0.0055, 0.30, loc=(0, 0, 0.165), m=wood, verts=10, r2=0.0045), sphere(0.022, loc=(0, 0, 0.022), m=wood, seg=14, rings=8, scale=(1, 0.4, 1.15))], 'spoon'); s.location = (-0.04, -0.12, H + 0.012); s.rotation_euler = (0, math.pi / 2, 0)
path = os.path.join(out_dir(), 'prep-table.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
print('KELO_MODEL prep-table', [(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [round(v, 3) for v in o.dimensions]) for o in bpy.data.objects], round(os.path.getsize(path) / 1024, 1), 'kB')
