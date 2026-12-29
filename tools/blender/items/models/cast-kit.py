# What a piece of concrete is cast with, four parts in one file, each its own node (js/castform.js puts them together to the size of the piece):
# panel: a form side of 18 mm film-faced plywood, 1 m long, 0.4 m high, two 38 x 38 mm battens and a waler outside it, its inner face at y = 0;
# clamp: a form tie with its wing nut (0.24 m); wet: 1 x 1 m of fresh concrete, 30 mm, its top not yet smooth; heap: the load in a wheelbarrow's tray (0.5 x 0.72 m, 0.17 m high, est.).
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
ply = mat('form ply', (0.33, 0.20, 0.13), rough=0.45); edge = mat('form batten', (0.72, 0.56, 0.36), rough=0.85); steel = mat('form tie', (0.55, 0.56, 0.58), metal=0.9, rough=0.4)
wet = mat('wet concrete', (0.36, 0.36, 0.35), rough=0.35); stone = mat('wet stone', (0.44, 0.42, 0.39), rough=0.5)
rnd = random.Random(5)
P = [box((1.0, 0.018, 0.4), (0, 0.009, 0.2), ply, bevel=0.001)]
for x in (-0.32, 0.32): P.append(box((0.038, 0.038, 0.4), (x, 0.037, 0.2), edge, bevel=0.002))
P.append(box((1.0, 0.038, 0.06), (0, 0.075, 0.27), edge, bevel=0.002))
join(P, 'panel')
C = [cyl(0.006, 0.24, (0, 0, 0), steel, rot=(math.pi / 2, 0, 0), verts=8), cyl(0.022, 0.012, (0, 0.09, 0), steel, rot=(math.pi / 2, 0, 0), verts=12), box((0.07, 0.012, 0.014), (0, 0.10, 0), steel, bevel=0.002)]
join(C, 'clamp')
def lumpy(name, w, d, n, f, m):
    v, fs = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n - 0.5) * w, (j / n - 0.5) * d; v.append((x, y, f(i / n * 2 - 1, j / n * 2 - 1)))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; fs.append((a, a + 1, a + n + 2, a + n + 1))
    k = len(v); ring = [i for i in range(n)] + [j * (n + 1) + n for j in range(n)] + [n * (n + 1) + n - i for i in range(n)] + [(n - j) * (n + 1) for j in range(n)]
    for r in ring: v.append((v[r][0], v[r][1], 0.0))
    L = len(ring)
    for q in range(L): fs.append((ring[(q + 1) % L], ring[q], k + q, k + (q + 1) % L))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], fs); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
bump = lambda a, b: 0.004 * math.sin(a * 9 + b * 5) + 0.003 * math.sin(b * 13 - a * 4) + rnd.random() * 0.003
w = lumpy('w', 1.0, 1.0, 14, lambda a, b: 0.024 + bump(a, b), wet); join([w], 'wet')
h = lumpy('h', 0.50, 0.72, 14, lambda a, b: 0.015 + 0.15 * max(0, 1 - (a * a + b * b) / 1.9) + 2 * bump(a, b) * (1 - max(abs(a), abs(b))), wet); H = [h]
for _ in range(26):
    a, b = rnd.uniform(-0.7, 0.7), rnd.uniform(-0.7, 0.7); H.append(sphere(rnd.uniform(0.007, 0.013), (a * 0.25, b * 0.36, 0.016 + 0.15 * (1 - (a * a + b * b) / 1.9)), stone, seg=7, rings=5, scale=(1, 0.8, 0.6)))
join(H, 'heap')
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'cast-kit.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL cast-kit', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects], os.path.getsize(os.path.join(out_dir(), 'cast-kit.glb')))
