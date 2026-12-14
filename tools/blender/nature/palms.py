# Kelo-1 — Los Angeles' street palm, a Mexican fan palm (Washingtonia robusta), in metres.
# Run: blender -b --python tools/blender/nature/palms.py
# Writes assets/models/nature/palm.glb.
#
# Size: Washingtonia robusta grows to about 25-30 m with a slender trunk about 0.3-0.5 m across, under a compact
# crown of costapalmate fan leaves about 1 m across on petioles about 1 m long, with a skirt of dead leaves hanging
# below (USDA Forest Service / University of Florida IFAS Extension fact sheet ST-669 "Washingtonia robusta",
# Gilman & Watson; Calscape, California Native Plant Society, for W. filifera). The game keeps each palm's own
# height (15-22 m, Sunset Boulevard's 25% taller: js/lacity.js laPalms), so only the trunk's section and the crown
# come from here.
#
# Object names the game reads:
#   palm_trunk  1.0 tall (the game stretches it to each palm's height), radius in metres, slight lean, leaf-base
#               rings; it is given UVs in the game (the trunk's own painted texture)
#   palm_fans   the live crown (green: vertex colours in the game)
#   palm_skirt  the dead leaves hanging under it (brown)
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
rnd = random.Random(5)
trunk_m = material('trunk', (0.35, 0.29, 0.22), 0.92)
fan_m = material('fan', (0.2, 0.36, 0.14), 0.72)
dead_m = material('dead', (0.36, 0.25, 0.14), 0.9)

# trunk: 1.0 tall (stretched in the game), base 0.36 m radius, top 0.24 m, ringed every 1/40
bm = bmesh.new()
rings, sides = 20, 9
prev = None
for i in range(rings + 1):
    t = i / rings
    r = 0.36 - 0.12 * t + (0.012 if i % 2 else 0) + (0.12 * (1 - t) ** 8)   # flared base, scar rings
    ring = [bm.verts.new((math.cos(2 * math.pi * k / sides) * r, math.sin(2 * math.pi * k / sides) * r, t)) for k in range(sides)]
    if prev:
        for k in range(sides):
            bm.faces.new((prev[k], prev[(k + 1) % sides], ring[(k + 1) % sides], ring[k]))
    prev = ring
trunk = new_object('palm_trunk', bm, trunk_m, smooth=True)

# live crown: ~22 fan leaves on petioles, arching out and up, a few drooping
bm = bmesh.new()
for i in range(22):
    yaw = i * 2.39996
    pitch = rnd.uniform(-0.35, 0.75)          # angle above horizontal
    d = Vector((math.cos(yaw) * math.cos(pitch), math.sin(yaw) * math.cos(pitch), math.sin(pitch)))
    side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    base = Vector((0, 0, 0.2))
    tip = base + d * rnd.uniform(0.9, 1.1)
    # petiole: a thin strip
    a, b = bm.verts.new(base - side * 0.03), bm.verts.new(base + side * 0.03)
    c, e = bm.verts.new(tip - side * 0.02), bm.verts.new(tip + side * 0.02)
    bm.faces.new((a, b, e, c))
    # the fan: a pleated half-disc about 0.6 m in radius, opening forward from the petiole tip
    up = d.cross(side).normalized()
    centre = bm.verts.new(tip)
    segs = 9
    rim = []
    for k in range(segs + 1):
        ang = -math.pi * 0.55 + math.pi * 1.1 * k / segs
        rr = 0.62 * (0.92 + 0.08 * (k % 2))
        dirv = d * math.cos(ang) + side * math.sin(ang)
        p = tip + dirv * rr + up * (0.06 if k % 2 else -0.04) - Vector((0, 0, 0.08 * abs(math.sin(ang))))
        rim.append(bm.verts.new(p))
    for k in range(segs):
        bm.faces.new((centre, rim[k], rim[k + 1]))
fans = new_object('palm_fans', bm, fan_m)

# skirt: dead fans folded down against the trunk top
bm = bmesh.new()
for i in range(14):
    yaw = i * 2.39996 + 0.3
    out = Vector((math.cos(yaw), math.sin(yaw), 0))
    side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    top = out * 0.28 + Vector((0, 0, 0.1))
    bot = out * rnd.uniform(0.45, 0.6) + Vector((0, 0, -rnd.uniform(1.4, 2.0)))
    w0, w1 = 0.12, rnd.uniform(0.3, 0.42)
    vs = [bm.verts.new(top - side * w0), bm.verts.new(top + side * w0), bm.verts.new(bot + side * w1), bm.verts.new(bot - side * w1)]
    bm.faces.new(vs)
skirt = new_object('palm_skirt', bm, dead_m)

objs = [trunk, fans, skirt]
# check render: crown set on a 16 m trunk
trunk.scale.z = 16
fans.location.z = 16; skirt.location.z = 16
render_check(objs, 'palm.png', res=512)
trunk.scale.z = 1; fans.location.z = 0; skirt.location.z = 0
export(objs, 'palm.glb')
for o in objs:
    lo, hi = bounds([o]); print('  %s  %.2f x %.2f x %.2f m  tris=%d' % (o.name, (hi - lo).x, (hi - lo).y, (hi - lo).z, tri_count([o])))
