# Kelo-1 — meadow shrubs and lakeside reeds, built in metres.
# Run: blender -b --python tools/blender/nature/plants.py
# Writes assets/models/nature/plants.glb.
#
# Sizes (general figures for the plants of an Okanagan meadow and lake shore; NOT checked against a published
# source here):
#   shrub: a wild rose / snowberry thicket, about 1.5 m tall and 2.2 m across (the meadows vary each one
#     0.6-1.5x, js/meadowlife.js);
#   reeds: a cattail clump, leaves to about 1.8 m, brown seed heads about 20 cm long near the top.
# Object names the game reads: shrub (UV-mapped for the game's leaf texture), reeds_leaves, reeds_heads.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import noise

reset()
leaf_m = material('leaves', (0.2, 0.33, 0.12), 0.85)
reed_m = material('reed', (0.3, 0.42, 0.15), 0.85)
head_m = material('reedhead', (0.25, 0.15, 0.07), 0.9)
rnd = random.Random(42)

# shrub: overlapping lumpy domes, flattened at the ground
bm = bmesh.new()
for (x, y, z, r) in [(0, 0, 0.75, 0.85), (0.6, 0.25, 0.55, 0.62), (-0.6, -0.2, 0.58, 0.66), (0.15, -0.55, 0.5, 0.55), (-0.2, 0.55, 0.62, 0.58)]:
    ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    off = Vector((rnd.uniform(0, 30), rnd.uniform(0, 30), rnd.uniform(0, 30)))
    for v in ret['verts']:
        p = v.co.copy()
        p *= 1 + 0.22 * noise.noise(p * (2.4 / r) + off)
        p.z *= 0.95
        p += Vector((x, y, z))
        p.z = max(p.z, 0.0)
        v.co = p
shrub = new_object('shrub', bm, leaf_m, smooth=True)
bpy.context.view_layer.objects.active = shrub
shrub.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.sphere_project(); bpy.ops.object.mode_set(mode='OBJECT'); shrub.select_set(False)

# reeds: long strap leaves arching out of a clump, a few stalks with brown cattail heads
bm = bmesh.new()
for i in range(14):
    a = i * 2.39996
    rr = 0.18 * math.sqrt((i + 0.5) / 14)
    x, y = math.cos(a) * rr, math.sin(a) * rr
    L = rnd.uniform(1.3, 1.8)
    lean = rnd.uniform(0.1, 0.3)
    d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-d.y, d.x, 0))
    prev = None
    for k in range(4):
        t = k / 3
        c = Vector((x, y, 0)) + d * lean * L * t * t + Vector((0, 0, L * t * (1 - 0.25 * lean * t)))
        w = 0.025 * (1 - 0.8 * t)
        A, B = bm.verts.new(c - side * w), bm.verts.new(c + side * w)
        if prev:
            bm.faces.new((prev[0], prev[1], B, A))
        prev = (A, B)
stalks = []
for i in range(4):
    a = i * 1.7 + 0.4
    x, y = math.cos(a) * 0.08, math.sin(a) * 0.08
    h = rnd.uniform(1.45, 1.75)
    tube(bm, [Vector((x, y, 0)), Vector((x, y, h))], [0.008, 0.005], sides=3)
    stalks.append(Vector((x, y, h - 0.16)))
leaves = new_object('reeds_leaves', bm, reed_m)
bm = bmesh.new()
for c in stalks:
    tube(bm, [c - Vector((0, 0, 0.1)), c + Vector((0, 0, 0.1))], [0.022, 0.022], sides=5)
heads = new_object('reeds_heads', bm, head_m, smooth=True)

objs = [shrub, leaves, heads]
shrub.location.x = -1.5
render_check(objs, 'plants.png', res=512)
shrub.location.x = 0
export(objs, 'plants.glb')
for o in objs:
    lo, hi = bounds([o]); print('  %s  %.2f x %.2f x %.2f m  tris=%d' % (o.name, (hi - lo).x, (hi - lo).y, (hi - lo).z, tri_count([o])))
