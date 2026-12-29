# The cup a flat white comes in at a café's table: glazed white, 85 mm across the lip, 68 mm high, a handle he can get a finger through (about 110 mm with it,
# est. from common 200 ml cups). Nodes: cup, and coffee, whose top the game lets sink with every sip (js/ladowntown.js laCafeCup).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
glaze = mat('glaze', (0.94, 0.93, 0.90), rough=0.22); coffee = mat('coffee', (0.42, 0.26, 0.14), rough=0.35); foam = mat('milk foam', (0.93, 0.86, 0.74), rough=0.6)
C = [lathe([(0.0, 0.004), (0.020, 0.004), (0.022, 0.0), (0.026, 0.0), (0.027, 0.004), (0.034, 0.016), (0.0395, 0.034), (0.042, 0.066), (0.0415, 0.068), (0.0395, 0.066), (0.037, 0.034), (0.031, 0.017), (0.022, 0.009), (0.0, 0.008)], glaze, steps=36)]
o = torus(0.0185, 0.0042, loc=(0.049, 0, 0.040), m=glaze, rot=(math.pi / 2, 0, 0), maj=22, mn=8); o.scale = (0.8, 1, 1.05); apply(o); C.append(o); join(C, 'cup')
P = [lathe([(0.0, 0.0), (0.0385, 0.0)], coffee, steps=36)]
P.append(cyl(0.0335, 0.0006, loc=(0, 0, 0.0004), m=foam, verts=32))
for i, (r, y) in enumerate([(0.020, 0.004), (0.0135, 0.002), (0.0065, 0.0)]): P += [cyl(r, 0.0004, loc=(0, y, 0.0010 + i * 0.0005), m=coffee if i % 2 == 0 else foam, verts=26)]
top = join(P, 'coffee'); top.location = (0, 0, 0.058)
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'cafe-cup.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL cafe-cup', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects])
