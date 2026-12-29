# An orchard tripod ladder, 8 ft: 2.44 m of aluminium, 0.66 m across its foot and 0.20 m at the top, a step every 0.305 m (a common 8 ft orchard ladder: 7 steps and a cap,
# one pole for its third leg; widths est.), folded, and the picking bag that goes with it: a canvas bucket 0.40 x 0.22 x 0.30 m with a padded harness (about 18 kg of apples, est.),
# folded flat over the fifth step. Upright on z = 0, its steps to -y (the side he climbs). Nodes: ladder; leg (origin at its hinge); bag (origin at the middle of its back's top edge);
# load (the apples in the bag, origin at the bag's floor).
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
from mathutils import Matrix
reset(); rnd = random.Random(8)
alu = mat('ladder aluminium', (0.78, 0.79, 0.81), metal=0.85, rough=0.38); red = mat('ladder cap', (0.70, 0.13, 0.09), rough=0.6); rub = mat('ladder foot', (0.09, 0.09, 0.10), rough=0.9); canvas = mat('bag canvas', (0.30, 0.38, 0.26), rough=0.95); web = mat('bag webbing', (0.13, 0.13, 0.13), rough=0.9); apple = mat('apple', (0.66, 0.11, 0.08), rough=0.35)
H, B, T = 2.44, 0.33, 0.10; half = lambda z: B + (T - B) * z / H; P = []; tilt = math.atan2(B - T, H)
for s in (-1, 1):
    P.append(box((0.026, 0.062, H * 1.004), (s * (B + T) / 2, 0, H / 2), alu, rot=(0, -s * tilt, 0), bevel=0.004)); P.append(box((0.034, 0.070, 0.05), (s * half(0.025), 0, 0.025), rub, bevel=0.006))
for i in range(1, 8):
    z = i * 0.305; w = 2 * half(z) - 0.02
    P.append(box((w, 0.085, 0.022), (0, -0.012, z - 0.011), alu, bevel=0.004)); P.append(box((w, 0.004, 0.030), (0, -0.054, z - 0.022), alu))
    for y in (-0.036, -0.012, 0.012): P.append(box((w - 0.04, 0.006, 0.004), (0, y, z + 0.0005), alu))
P.append(box((0.27, 0.10, 0.030), (0, 0, H - 0.005), red, bevel=0.008))
join(P, 'ladder')
hz = H - 0.05; L = [cyl(0.019, hz - 0.03, (0, 0.058, 0.03 + (hz - 0.03) / 2), alu, verts=14), cyl(0.026, 0.05, (0, 0.058, 0.025), rub, verts=14), box((0.16, 0.03, 0.035), (0, 0.045, hz), alu, bevel=0.004)]
o = join(L, 'leg'); o.data.transform(Matrix.Translation((0, -0.045, -hz))); o.location = (0, 0.045, hz)
# the bag, as it hangs before his chest: its back against him at +y ... 0, its front to -y
W, D, G = 0.40, 0.22, 0.30; K = []
def ring(z, k):   # a round-cornered outline
    return [((W / 2 * k) * (abs(math.cos(a)) ** 0.55) * math.copysign(1, math.cos(a)), -D / 2 + (D / 2 * k) * (abs(math.sin(a)) ** 0.55) * math.copysign(1, math.sin(a)), z) for a in [2 * math.pi * i / 28 for i in range(28)]]
bm = bmesh.new(); prev = None
for z, k in ((-G, 0.80), (-G + 0.02, 0.90), (-0.16, 0.985), (-0.02, 0.97), (0.0, 1.0), (0.0, 0.95), (-0.02, 0.92), (-0.16, 0.94), (-G + 0.025, 0.86)):
    r = [bm.verts.new(p) for p in ring(z, k)]
    if prev: [bm.faces.new((prev[i], prev[(i + 1) % 28], r[(i + 1) % 28], r[i])) for i in range(28)]
    else: bm.faces.new(list(reversed(r)))
    prev = r
bm.faces.new(prev); me = bpy.data.meshes.new('bagm'); bm.to_mesh(me); bm.free(); b = bpy.data.objects.new('bagm', me); bpy.context.collection.objects.link(b); me.materials.append(canvas)
for f in me.polygons: f.use_smooth = True
K.append(b)
def strap(pts, w=0.045, t=0.006):
    for p, q in zip(pts, pts[1:]):
        p, q = Vector(p), Vector(q); d = q - p; s = box((w, t, d.length + 0.012), (0, 0, 0), web); s.data.transform(Matrix.Translation((p + q) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); K.append(s)
for s in (-1, 1): strap([(s * 0.13, -0.002, -0.06), (s * 0.135, 0.000, 0.06), (s * 0.14, 0.012, 0.15), (s * 0.145, 0.045, 0.215)])
K.append(box((W * 0.96, 0.004, 0.03), (0, -D * 0.985, -0.05), web))
for o in bpy.data.objects:
    if o in K: bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
bag = join(K, 'bag')
A = []
for i in range(34):
    a = i * 2.39996; r = math.sqrt((i + 0.5) / 34); x, y = r * W * 0.40, r * D * 0.36
    A.append(sphere(0.036, (x * math.cos(a), -D / 2 + y * math.sin(a), -0.036 + rnd.uniform(-0.012, 0.008) + 0.02 * (1 - r)), apple, seg=9, rings=6, scale=(1, 1, 0.92)))
load = join(A, 'load'); load.data.transform(Matrix.Translation((0, 0, 0)))
load.parent = bag; load.location = (0, 0, -G + 0.095)
bag.location = (0, -0.060, 5 * 0.305 + 0.0); bag.scale = (0.95, 0.10, 0.75)
bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir(), 'orchard-ladder.glb'), export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_animations=False)
print('KELO_MODEL orchard-ladder', [(o.name, [round(q, 3) for q in o.dimensions], len(o.data.polygons)) for o in bpy.data.objects], os.path.getsize(os.path.join(out_dir(), 'orchard-ladder.glb')))
