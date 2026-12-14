# Kelo-1 — valley boulders and lakeside pebbles, built in metres.
# Run: blender -b --python tools/blender/nature/rocks.py
# Writes assets/models/nature/rocks.glb.
#
# Sizes: the game's own valley boulders (js/scene.js, buildValleyScenery3D) are 0.8-1.6 units across
# (0.5-1.0 m) and about 0.3-0.6 m tall; the lakeside pebbles about 0.4-0.7 m long and 0.1-0.2 m thick.
# These models are made at 1.0 m long (boulders) and 0.5 m long (pebbles), the middle of those ranges, and
# the game scales each one to the size its code gives it, so every rock keeps its size and spot.
#
# Object names the game reads: boulder_a, boulder_b, boulder_c, pebble_a, pebble_b (UV-unwrapped, so the
# game's stone texture fits them).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import noise

reset()
stone = material('stone', (0.42, 0.40, 0.37), 0.9)


def rock(name, seed, L, W, H, subdiv=3, rough=0.22, flat_base=0.18):
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=0.5)
    off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), rnd.uniform(0, 50)))
    # a few flat facets (fractured faces) and lumpy noise
    planes = []
    for k in range(rnd.randint(3, 5)):
        n = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.2, 1))).normalized()
        planes.append((n, rnd.uniform(0.36, 0.44)))
    for v in bm.verts:
        p = v.co.copy()
        d = 1 + rough * noise.noise(p * 2.2 + off) + rough * 0.45 * noise.noise(p * 5.5 + off)
        p *= d
        for n, cut in planes:
            h = p.dot(n)
            if h > cut:
                p -= n * (h - cut)
        v.co = p
    # stretch to size, flatten the base a little so it sits on the ground
    for v in bm.verts:
        v.co.x *= L; v.co.y *= W; v.co.z *= H
    zmin = min(v.co.z for v in bm.verts)
    cut = zmin + H * flat_base
    for v in bm.verts:
        if v.co.z < cut:
            v.co.z = cut
    for v in bm.verts:
        v.co.z -= cut
    ob = new_object(name, bm, stone, smooth=True)
    # UVs for the tiling stone texture
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    # fit exactly: L long
    lo, hi = bounds([ob])
    s = L / (hi - lo).x
    ob.scale = (s, s, s)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    lo, hi = bounds([ob])
    for v in ob.data.vertices:
        v.co.x -= (lo.x + hi.x) / 2; v.co.y -= (lo.y + hi.y) / 2; v.co.z -= lo.z
    return ob


def flagstone(name, seed, L=0.5, T=0.06):
    # A split flagstone for stepping-stone paths: an irregular flat slab about 0.5 m across and 6 cm thick
    # (natural stepping stones are usually 0.4-0.6 m across, 4-8 cm thick: general landscaping figures, not
    # checked against a published source here), its top a little uneven, UV-mapped for the stone texture.
    rnd = random.Random(seed)
    bm = bmesh.new()
    n = 9
    top, bot = [], []
    for k in range(n):
        a = 2 * math.pi * k / n + rnd.uniform(-0.2, 0.2)
        r = L / 2 * rnd.uniform(0.78, 1.0)
        x, y = math.cos(a) * r, math.sin(a) * r * 0.85
        top.append(bm.verts.new((x, y, T * rnd.uniform(0.85, 1.0))))
        bot.append(bm.verts.new((x * 0.94, y * 0.94, 0)))
    c = bm.verts.new((0, 0, T))
    for k in range(n):
        bm.faces.new((c, top[k], top[(k + 1) % n]))
        bm.faces.new((top[k], bot[k], bot[(k + 1) % n], top[(k + 1) % n]))
    bm.faces.new(list(reversed(bot)))
    ob = new_object(name, bm, stone, smooth=False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(False)
    return ob


objs = [
    flagstone('flagstone_a', 81),
    flagstone('flagstone_b', 97),
    rock('boulder_a', 11, 1.0, 0.82, 0.62),
    rock('boulder_b', 23, 1.0, 0.7, 0.5),
    rock('boulder_c', 37, 1.0, 0.9, 0.7),
    rock('pebble_a', 51, 0.5, 0.38, 0.16, subdiv=2, rough=0.12, flat_base=0.1),
    rock('pebble_b', 67, 0.5, 0.32, 0.13, subdiv=2, rough=0.12, flat_base=0.1),
]
for i, o in enumerate(objs):
    o.location.x = i * 1.4
render_check(objs, 'rocks.png')
for o in objs:
    o.location.x = 0
export(objs, 'rocks.glb')
for o in objs:
    lo, hi = bounds([o]); print('  %s  %.2f x %.2f x %.2f m  tris=%d' % (o.name, (hi - lo).x, (hi - lo).y, (hi - lo).z, tri_count([o])))
