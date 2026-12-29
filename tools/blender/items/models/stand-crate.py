# A slatted field crate as goods come to a farm stand in: 0.50 x 0.33 x 0.28 m (a common bushel crate is about 18 x 12 x 11 in), 10 mm slats, hand holes in its ends;
# in it four 2 kg paper flour bags and two rows of apples (est.). Nodes: crate, and goods, which come out of it.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset(); rnd = random.Random(3)
wood = mat('crate pine', (0.74, 0.57, 0.36), rough=0.85); post = mat('crate post', (0.62, 0.46, 0.28), rough=0.85); paper = mat('flour paper', (0.90, 0.85, 0.74), rough=0.9); band = mat('flour label', (0.24, 0.40, 0.25), rough=0.8); red = mat('apple', (0.66, 0.09, 0.08), rough=0.3); stem = mat('apple stem', (0.25, 0.16, 0.08), rough=0.9)
W, D, H = 0.50, 0.33, 0.28; C = []
for y in (-0.105, -0.035, 0.035, 0.105): C.append(box((W - 0.02, 0.062, 0.010), (0, y, 0.005), wood, bevel=0.001))
for s in (-1, 1):
    for z in (0.045, 0.125, 0.205): C.append(box((W, 0.010, 0.066), (0, s * (D / 2 - 0.005), z + 0.012), wood, bevel=0.001))
    for z, h in ((0.055, 0.10), (0.150, 0.056)): C.append(box((0.012, D - 0.02, h), (s * (W / 2 - 0.016), 0, z), wood, bevel=0.001))
    C.append(box((0.012, D - 0.02, 0.05), (s * (W / 2 - 0.016), 0, H - 0.025), wood, bevel=0.001))            # (the hand hole lies under this one)
    for t in (-1, 1): C.append(box((0.024, 0.024, H - 0.01), (s * (W / 2 - 0.034), t * (D / 2 - 0.022), H / 2), post, bevel=0.001))
join(C, 'crate'); G = []
for i in range(4):
    x, y = -0.155 + (i % 2) * 0.115, -0.072 + (i // 2) * 0.144; G += [box((0.105, 0.125, 0.225), (x, y, 0.124), paper, bevel=0.012), box((0.107, 0.127, 0.07), (x, y, 0.13), band, bevel=0.010), box((0.09, 0.03, 0.03), (x, y, 0.247), paper, bevel=0.006)]
for i in range(16):
    x, y, z = 0.045 + (i % 2) * 0.080, -0.108 + ((i // 2) % 4) * 0.072, 0.050 + (i // 8) * 0.066; r = rnd.uniform(0.034, 0.037); G += [sphere(r, (x, y, z + 0.10), red, seg=12, rings=8, scale=(1, 1, 0.9)), cyl(0.0015, 0.014, (x, y, z + 0.10 + r * 0.95), stem, verts=5)]
G.append(box((0.20, 0.26, 0.09), (0.09, 0, 0.057), paper, bevel=0.01)); join(G, 'goods')
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'stand-crate.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL stand-crate', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects], os.path.getsize(os.path.join(out_dir(), 'stand-crate.glb')))
