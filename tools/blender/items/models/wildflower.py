# Three wildflowers he picks for a vase (js/shopmaker.js pickFlowersInto): an oxeye daisy, a brown-eyed Susan and a cornflower. Sizes: heads 40 to 50 mm across, stems
# 0.27 to 0.33 m, 3 mm thick (field flowers of the Okanagan, est.). Parts: flower0, flower1, flower2, each with the foot of its stem on its own origin. blender -b -P <this>
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
import bpy
reset()
green = mat('stem green', (0.18, 0.34, 0.09), rough=0.7); leaf = mat('leaf green', (0.15, 0.31, 0.08), rough=0.65)
def blade(L, W, x, z, yaw, up, m, seg=5, cup=0.12):   # a leaf or a petal: from (x, 0, z) outwards, yaw round the stem, up its slope
    v = []; f = []
    for i in range(seg + 1):
        t = i / seg; w = W * math.sin(math.pi * min(0.96, 0.10 + 0.88 * t)) ** 0.7 * 0.5; r = L * t; h = math.sin(up) * r - cup * L * t * t; r = math.cos(up) * r + x
        for s in (-1, 0, 1): v.append((r * math.cos(yaw) - s * w * math.sin(yaw), r * math.sin(yaw) + s * w * math.cos(yaw), z + h + (0.0 if s else -0.12 * w)))
    for i in range(seg):
        for s in (0, 1): a = i * 3 + s; f.append((a, a + 3, a + 4, a + 1))
    me = bpy.data.meshes.new('blade'); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('blade', me); bpy.context.collection.objects.link(o); sm = o.modifiers.new('thick', 'SOLIDIFY'); sm.thickness = 0.0006; apply(o); return o
def flower(name, H, R, n, petal, eye, eye_r, eye_h, rows=1, w=0.5):
    P = [cyl(0.0016, H, loc=(0, 0, H / 2), m=green, verts=7), sphere(1, loc=(0, 0, H - 0.001), m=green, seg=10, rings=6, scale=(eye_r * 0.95, eye_r * 0.95, 0.0055))]
    for k in range(rows):
        for i in range(n): P.append(blade(R - eye_r * 0.6, w * R, eye_r * 0.6, H + 0.003 + 0.002 * k, 2 * math.pi * (i + 0.5 * k) / n, 0.18 + 0.35 * k, petal))
    P.append(sphere(1, loc=(0, 0, H + 0.004), m=eye, seg=14, rings=8, scale=(eye_r, eye_r, eye_h)))
    for i, (h, L) in enumerate(((0.30, 0.055), (0.48, 0.045), (0.64, 0.032))): P.append(blade(L, 0.011, 0.001, H * h, 2.4 * i, 0.75, leaf, cup=0.35))
    join(P, name)
flower('flower0', 0.31, 0.024, 16, mat('daisy white', (0.90, 0.90, 0.86), rough=0.6), mat('daisy yellow', (0.88, 0.62, 0.05), rough=0.8), 0.0080, 0.0045, w=0.36)
flower('flower1', 0.33, 0.025, 13, mat('susan yellow', (0.92, 0.58, 0.03), rough=0.6), mat('susan brown', (0.10, 0.05, 0.03), rough=0.9), 0.0085, 0.0080, w=0.42)
flower('flower2', 0.27, 0.020, 10, mat('cornflower blue', (0.12, 0.20, 0.72), rough=0.6), mat('cornflower heart', (0.22, 0.08, 0.42), rough=0.8), 0.0055, 0.0060, rows=2, w=0.5)
path = os.path.join(out_dir(), 'wildflower.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True)
print('KELO_MODEL wildflower', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects])
