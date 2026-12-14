# Kelo-1 — the farm's orchard tree (apple and cherry share it; the game tints and scales it), in metres.
# Run: blender -b --python tools/blender/nature/orchard.py
# Writes assets/models/nature/orchard.glb.
#
# A tall-spindle tree as the farm plants them (1.2 m apart in rows 3.5 m apart, js/farmdata.js): a central
# leader to about 3.1 m on a bamboo stake 3.0 m tall, short feathered limbs that hang a little below level,
# a narrow canopy about 1.1 m across at the bottom. Size from general horticulture figures for tall-spindle
# apples on dwarfing rootstock (about 3-3.5 m tall, about 1 m wide), NOT checked against a published source
# here; it matches the drawn tree's proportions in js/farm2models.js (farm2TreeGeometries).
#
# Object names the game reads (js/naturefarm.js), each one colour role:
#   orchard_bark (trunk, leader and limbs), orchard_stake, orchard_canopy (white: tinted per crop and season),
#   orchard_fruit (white: tinted as it ripens), orchard_blossom (white: tinted per crop)
# The game grows the tree by scaling it with age, and shows the canopy, fruit and blossom by season.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from mathutils import noise

reset()
rnd = random.Random(2026)
bark_m = material('bark', (0.20, 0.13, 0.08), 0.95)
stake_m = material('stake', (0.48, 0.38, 0.22), 0.8)
white_m = material('tint', (0.85, 0.85, 0.85), 0.8)

# trunk and leader
bm = bmesh.new()
tube(bm, [Vector((0, 0, 0)), Vector((0, 0, 0.5)), Vector((0.02, 0, 1.4)), Vector((0, 0.02, 2.3)), Vector((0.01, 0, 3.05))],
     [0.055, 0.045, 0.035, 0.022, 0.01], sides=6)
limbs = []
for i in range(12):
    a = i * 2.39996 + rnd.uniform(-0.2, 0.2)
    h = 0.65 + i * 0.19
    L = (0.62 - i * 0.04) * rnd.uniform(0.9, 1.1)
    d = Vector((math.cos(a), math.sin(a), 0))
    pts = [Vector((0, 0, h)), Vector((0, 0, h)) + d * L * 0.5 + Vector((0, 0, 0.06)), Vector((0, 0, h)) + d * L + Vector((0, 0, -0.04 - 0.05 * L))]
    tube(bm, pts, [0.018, 0.011, 0.006], sides=4)
    limbs.append(pts)
bark = new_object('orchard_bark', bm, bark_m, smooth=True)

bm = bmesh.new()
tube(bm, [Vector((0.1, 0, 0)), Vector((0.1, 0, 3.0))], [0.012, 0.01], sides=5)
stake = new_object('orchard_stake', bm, stake_m)

# canopy: leafy lumps along each limb and up the leader (low poly, smooth shaded, lumpy)
bm = bmesh.new()
lumps = []
def lump(c, r, squash=0.8, sub=1):
    ret = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    off = Vector((rnd.uniform(0, 40), rnd.uniform(0, 40), rnd.uniform(0, 40)))
    for v in ret['verts']:
        p = v.co.copy()
        p *= 1 + 0.22 * noise.noise(p * (3.0 / r) + off)
        p.z *= squash
        v.co = p + c
    lumps.append((c, r, squash))
for pts in limbs:
    tipv, mid = pts[2], pts[1]
    t = (tipv.z - 0.6) / 2.4
    lump(mid.lerp(tipv, 0.6) + Vector((0, 0, 0.08)), 0.3 - 0.1 * t)
for i in range(4):
    t = i / 3
    lump(Vector((rnd.uniform(-0.04, 0.04), rnd.uniform(-0.04, 0.04), 1.1 + t * 1.75)), 0.38 - 0.2 * t, 1.0, 2)
canopy = new_object('orchard_canopy', bm, white_m, smooth=True)

# fruit hanging on the outside of the limbs' leaf lumps (an apple about 7.5 cm across)
def on_surface(k, down):
    c, r, sq = lumps[k % 12]
    out = Vector((c.x, c.y, 0)).normalized() if (c.x or c.y) else Vector((1, 0, 0))
    a = rnd.uniform(-0.9, 0.9)
    out = Matrix.Rotation(a, 3, 'Z') @ out
    return c + out * r * 0.95 + Vector((0, 0, -r * sq * down))
bm = bmesh.new()
for k in range(14):
    p = on_surface(k, rnd.uniform(0.2, 0.55))
    ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.038)
    for v in ret['verts']:
        v.co.z *= 0.92
        v.co += p
fruit = new_object('orchard_fruit', bm, white_m, smooth=True)

# blossom clusters (spurs of 5-6 flowers, about 10 cm across) dotted over the outside of the lumps
bm = bmesh.new()
for k in range(18):
    p = on_surface(k * 5, rnd.uniform(-0.5, 0.4))
    ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.06, radius2=0.03, depth=0.04)
    for v in ret['verts']:
        v.co += p
blossom = new_object('orchard_blossom', bm, white_m)

objs = [bark, stake, canopy, fruit, blossom]
render_check(objs, 'orchard.png', res=512)
export(objs, 'orchard.glb')
for o in objs:
    lo, hi = bounds([o]); print('  %s  %.2f x %.2f x %.2f m  tris=%d' % (o.name, (hi - lo).x, (hi - lo).y, (hi - lo).z, tri_count([o])))
