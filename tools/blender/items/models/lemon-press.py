# What a lemon needs on its way into the jug (js/pastimes.js stoveLemonsIn): a whole lemon (58 mm across, 80 mm long), one half of it with its cut face
# (rind, pith, eight segments), and a small kitchen knife (blade 90 mm, handle 100 mm). Sizes: a common lemon and a paring knife, est.
# Parts: lemon, half (its cut face up on its own origin), knife (the middle of its handle on its own origin, blade along +x, edge down). blender -b -P <this>
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
rind = mat('lemon rind', (0.90, 0.74, 0.08), rough=0.55); pith = mat('lemon pith', (0.95, 0.92, 0.74), rough=0.8); flesh = mat('lemon flesh', (0.93, 0.83, 0.32), rough=0.3)
steel = mat('knife steel', (0.72, 0.74, 0.76), rough=0.25, metal=0.9); grip = mat('knife handle', (0.07, 0.07, 0.08), rough=0.6)
R = 0.029
def seg_(a):
    o = sphere(1.0, m=flesh, seg=12, rings=6, scale=(0.0102, 0.0046, 0.0012)); o.location = (math.cos(a) * 0.0138, math.sin(a) * 0.0138, 0.0008); o.rotation_euler = (0, 0, a); return o
E_ = [(0.0, -0.041), (0.005, -0.040), (0.009, -0.036), (0.019, -0.027), (0.026, -0.014), (R, 0.0)]
w = lathe(E_ + [(0.026, 0.014), (0.019, 0.027), (0.009, 0.036), (0.006, 0.041), (0.0, 0.043)], rind, steps=28); w.name = 'lemon'
P = [lathe(E_ + [(R - 0.0015, 0.0005), (0.0, 0.0005)], rind, steps=28), lathe([(0.0, 0.0), (R - 0.0015, 0.0), (R - 0.0015, 0.0008), (0.0, 0.0008)], pith, steps=28)]
for i in range(8):
    a = math.pi / 4 * i; P.append(seg_(a))
join(P, 'half')
B = [box((0.100, 0.016, 0.020), loc=(0, 0, 0), m=grip, bevel=0.005), box((0.012, 0.014, 0.019), loc=(0.054, 0, 0), m=steel, bevel=0.002)]
import bpy
v = []; f = []
prof = [(0.058, 0.009, -0.013), (0.110, 0.007, -0.012), (0.135, 0.001, -0.009), (0.150, -0.006, -0.007)]
for x, t, b in prof: v += [(x, -0.0008, t), (x, 0.0008, t), (x, 0.0, b)]
for i in range(len(prof) - 1):
    a = i * 3; c = a + 3; f += [(a, c, c + 1, a + 1), (a + 1, c + 1, c + 2, a + 2), (a + 2, c + 2, c, a)]
f += [(0, 1, 2), (9, 11, 10)]
me = bpy.data.meshes.new('blade'); me.from_pydata(v, [], f); me.materials.append(steel); ob = bpy.data.objects.new('blade', me); bpy.context.collection.objects.link(ob); B.append(ob)
join(B, 'knife')
path = os.path.join(out_dir(), 'lemon-press.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True)
print('KELO_MODEL lemon-press', [(o.name, [round(q, 3) for q in o.dimensions]) for o in bpy.data.objects])
