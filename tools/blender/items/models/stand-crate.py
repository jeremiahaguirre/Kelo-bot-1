# A slatted field crate as goods come to a farm stand in: 0.50 x 0.33 x 0.28 m (a common bushel crate is about 18 x 12 x 11 in), 10 mm slats, hand holes in its ends;
# in it four 2 kg paper flour bags and two till baskets of apples (est.). Nodes: crate, bag0 to bag3, punnet0 and punnet1, which he takes out one by one.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset(); rnd = random.Random(3)
wood = mat('crate pine', (0.74, 0.57, 0.36), rough=0.85); post = mat('crate post', (0.62, 0.46, 0.28), rough=0.85); paper = mat('flour paper', (0.90, 0.85, 0.74), rough=0.9); band = mat('flour label', (0.24, 0.40, 0.25), rough=0.8); card = mat('carton', (0.60, 0.46, 0.31), rough=0.9); red = mat('apple', (0.66, 0.09, 0.08), rough=0.3); stem = mat('apple stem', (0.25, 0.16, 0.08), rough=0.9)
W, D, H = 0.50, 0.33, 0.28; C = []
for y in (-0.105, -0.035, 0.035, 0.105): C.append(box((W - 0.02, 0.062, 0.010), (0, y, 0.005), wood, bevel=0.001))
for s in (-1, 1):
    for z in (0.045, 0.125, 0.205): C.append(box((W, 0.010, 0.066), (0, s * (D / 2 - 0.005), z + 0.012), wood, bevel=0.001))
    for z, h in ((0.055, 0.10), (0.150, 0.056)): C.append(box((0.012, D - 0.02, h), (s * (W / 2 - 0.016), 0, z), wood, bevel=0.001))
    C.append(box((0.012, D - 0.02, 0.05), (s * (W / 2 - 0.016), 0, H - 0.025), wood, bevel=0.001))            # (the hand hole lies under this one)
    for t in (-1, 1): C.append(box((0.024, 0.024, H - 0.01), (s * (W / 2 - 0.034), t * (D / 2 - 0.022), H / 2), post, bevel=0.001))
C.append(box((0.215, 0.29, 0.10), (0.115, 0, 0.060), card, bevel=0.004)); join(C, 'crate')   # (the punnets stand on a carton, so his hands get at them)
def at_foot(o, x, y, z):   # (its own origin in the middle of its foot: the game takes each piece out by itself)
    o.data.transform(__import__('mathutils').Matrix.Translation((-x, -y, -z))); o.location = (x, y, z)
for i in range(4):
    x, y = -0.165 + (i % 2) * 0.115, -0.072 + (i // 2) * 0.144; at_foot(join([box((0.105, 0.125, 0.225), (x, y, 0.1235), paper, bevel=0.012), box((0.107, 0.127, 0.07), (x, y, 0.13), band, bevel=0.010), box((0.09, 0.03, 0.03), (x, y, 0.247), paper, bevel=0.006)], 'bag%d' % i), x, y, 0.011)
for i in range(2):   # a till basket: 0.19 x 0.13 x 0.075 m, thin veneer, six apples and two on top
    x, y, z = 0.115, -0.071 + i * 0.142, 0.111; P = [box((0.180, 0.120, 0.004), (x, y, z + 0.002), wood, bevel=0.001)]
    for s in (-1, 1): P += [box((0.190, 0.004, 0.072), (x, y + s * 0.063, z + 0.037), wood, bevel=0.001), box((0.004, 0.126, 0.072), (x + s * 0.093, y, z + 0.037), wood, bevel=0.001), box((0.194, 0.005, 0.014), (x, y + s * 0.0655, z + 0.066), post, bevel=0.001), box((0.005, 0.134, 0.014), (x + s * 0.0955, y, z + 0.066), post, bevel=0.001)]
    for (ax, ay, az) in [(q * 0.058, t * 0.029, 0.045) for q in (-1, 0, 1) for t in (-1, 1)] + [(-0.029, 0, 0.088), (0.031, 0.004, 0.088)]:
        r = rnd.uniform(0.0285, 0.031); P += [sphere(r, (x + ax, y + ay, z + az), red, seg=12, rings=8, scale=(1, 1, 0.9)), cyl(0.0015, 0.012, (x + ax, y + ay, z + az + r * 0.92), stem, verts=5)]
    at_foot(join(P, 'punnet%d' % i), x, y, z)
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'stand-crate.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL stand-crate', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects], os.path.getsize(os.path.join(out_dir(), 'stand-crate.glb')))
