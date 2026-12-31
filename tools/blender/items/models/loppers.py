# Bypass loppers, 0.71 m (28 in) long, aluminium tubes with soft grips: a common size for orchard limbs up to 4 cm (Felco 210A-60 is 0.60 m, Corona SL 4364 0.81 m;
# this one between them, jaws and tube sizes est.). Lying flat, jaws to +X, shut. Nodes: right (the blade and its handle), left (the hook and its handle), each with
# its origin at the bolt, so that js/farm2year.js opens them. The grips' middles 0.42 m behind the bolt.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
from mathutils import Matrix
reset()
steel = mat('steel', (0.62, 0.64, 0.66), metal=0.9, rough=0.3); dark = mat('dark', (0.10, 0.10, 0.11), metal=0.6, rough=0.5)
alu = mat('alu', (0.70, 0.13, 0.10), metal=0.35, rough=0.4); rub = mat('rubber', (0.06, 0.06, 0.065), rough=0.92)
Z = 0.021
def arm(s, name):
    before = set(bpy.data.objects); a = math.atan2(0.052, 0.42); d = lambda r, y=0: (-r * math.cos(a), s * (r * math.sin(a)) + y, Z)
    # jaw: s = -1 the curved blade, s = 1 the hook it passes
    if s < 0: extrude_poly([(-0.012, -0.014), (0.012, -0.018), (0.050, -0.020), (0.082, -0.010), (0.100, 0.008), (0.075, 0.006), (0.045, 0.002), (0.014, 0.008)], 0.004, steel, loc=(0, 0, Z + 0.0005))
    else: extrude_poly([(-0.012, 0.014), (0.016, 0.022), (0.050, 0.026), (0.080, 0.020), (0.098, 0.000), (0.084, 0.004), (0.064, 0.009), (0.040, 0.008), (0.014, -0.002)], 0.006, dark, loc=(0, 0, Z - 0.0065))
    strut(d(-0.004), d(0.115), 0.0085, dark, verts=10); strut(d(0.10), d(0.60), 0.0125, alu, verts=16); strut(d(0.10), d(0.125), 0.0145, dark, verts=16)
    strut(d(0.335), d(0.610), 0.0165, rub, verts=16); [strut(d(r), d(r + 0.006), 0.0178, rub, verts=16) for r in (0.335, 0.365, 0.575, 0.604)]
    box((0.012, 0.016, 0.014), loc=(-0.085, s * 0.004, Z), m=rub, bevel=0.003)
    L = [o for o in bpy.data.objects if o not in before]
    for o in L: apply(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; shade_smooth(o); o.data.transform(Matrix.Translation((0, 0, -Z))); o.location = (0, 0, Z); return o
arm(-1, 'right'); arm(1, 'left')
b = cyl(0.011, 0.020, loc=(0, 0, Z), m=steel, verts=12); b.name = 'bolt'
for o in bpy.data.objects: print('NODE', o.name, [round(v, 3) for v in o.dimensions], [round(v, 3) for v in o.location])
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'loppers.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_materials='EXPORT', export_animations=False)
