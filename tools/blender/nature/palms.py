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

# live crown: 26 fan leaves on petioles about 1 m long, the young ones upright in the middle, the old ones hanging out.
# A fan is 11 pleated fingers, one body for half their length, then split, their ends drooping (one kite of two triangles each)
bm = bmesh.new()
n = 26
for i in range(n):
    age = (i + .5) / n                          # 0 the newest in the heart, 1 the oldest below
    yaw = i * 2.39996
    pitch = 1.25 - 1.75 * age ** .8 + rnd.uniform(-.1, .1)      # angle above horizontal
    d = Vector((math.cos(yaw) * math.cos(pitch), math.sin(yaw) * math.cos(pitch), math.sin(pitch)))
    side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    base = Vector((0, 0, .15 + .25 * (1 - age)))
    long = rnd.uniform(.75, 1.05) * (.8 + .3 * age)
    tip = base + d * long - Vector((0, 0, .10 * age))
    a, b = bm.verts.new(base - side * .03), bm.verts.new(base + side * .03)
    c, e = bm.verts.new(tip - side * .02), bm.verts.new(tip + side * .02)
    bm.faces.new((a, b, e, c))
    up = d.cross(side).normalized(); up = -up if up.z < 0 else up
    fingers, R, half = 11, rnd.uniform(.82, .98), math.pi * .62
    for k in range(fingers):
        ang = -half + 2 * half * (k + .5) / fingers; w = half / fingers * 1.12; f = 1 - .26 * abs(ang) / half
        at = lambda q, r, lift: tip + (d * math.cos(q) + side * math.sin(q)) * r * R * f + up * lift
        droop = Vector((0, 0, -(.10 + .22 * age) * rnd.uniform(.7, 1.3)))
        l, r_ = bm.verts.new(at(ang - w, .56, .035)), bm.verts.new(at(ang + w, .56, -.035)); root, end = bm.verts.new(tip), bm.verts.new(at(ang + rnd.uniform(-.05, .05), rnd.uniform(.94, 1.08), 0) + droop)
        bm.faces.new((root, l, end)); bm.faces.new((root, end, r_))
fans = new_object('palm_fans', bm, fan_m)

# skirt: last years' leaves folded down along the trunk, long and short, narrow and pointed, in three rounds, one over the other
bm = bmesh.new()
for i in range(42):
    lap = i // 14; yaw = i * 2.39996 + lap * .4
    out = Vector((math.cos(yaw), math.sin(yaw), 0)); side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    z0 = .12 - lap * .32; l = rnd.uniform(.7, 1.25) + (.35 if lap == 2 and i % 3 == 0 else 0); w = rnd.uniform(.10, .17); flare = rnd.uniform(.16, .34) * (1 - lap * .18)
    top = out * .2 + Vector((0, 0, z0)); mid = out * (.24 + flare) + Vector((0, 0, z0 - l * .5)); end = out * (.24 + flare * .75) + side * rnd.uniform(-.12, .12) + Vector((0, 0, z0 - l))
    vs = [bm.verts.new(v) for v in (top, mid - side * w, end, mid + side * w)]
    bm.faces.new((vs[0], vs[1], vs[2])); bm.faces.new((vs[0], vs[2], vs[3]))
skirt = new_object('palm_skirt', bm, dead_m)

# From 70 m off (js/laland.js laSpread): the same leaves, trunk and skirt in a sixth of the triangles
bm = bmesh.new(); prev = None
for t in (0, .12, 1):
    r = .36 - .12 * t + .12 * (1 - t) ** 8
    ring = [bm.verts.new((math.cos(2 * math.pi * k / 6) * r, math.sin(2 * math.pi * k / 6) * r, t)) for k in range(6)]
    if prev:
        for k in range(6): bm.faces.new((prev[k], prev[(k + 1) % 6], ring[(k + 1) % 6], ring[k]))
    prev = ring
trunk2 = new_object('palm_trunk_far', bm, trunk_m, smooth=True)
rnd.seed(41); bm = bmesh.new()
for i in range(n):
    age = (i + .5) / n; yaw = i * 2.39996; pitch = 1.25 - 1.75 * age ** .8 + rnd.uniform(-.1, .1)
    d = Vector((math.cos(yaw) * math.cos(pitch), math.sin(yaw) * math.cos(pitch), math.sin(pitch))); side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    tip = Vector((0, 0, .15 + .25 * (1 - age))) + d * rnd.uniform(.75, 1.05) * (.8 + .3 * age) - Vector((0, 0, .10 * age)); R = rnd.uniform(.82, .98)
    s_ = bm.verts.new(Vector((0, 0, .15 + .25 * (1 - age)))); root = bm.verts.new(tip); half = math.pi * .62
    for k in range(5):   # five broad fingers, each as wide as two of the near leaf's
        ang = -half + 2 * half * (k + .5) / 5; w = half / 5 * .84; f = 1 - .26 * abs(ang) / half; droop = Vector((0, 0, -(.10 + .22 * age) * .7))
        at = lambda q, r: tip + (d * math.cos(q) + side * math.sin(q)) * r * R * f
        bm.faces.new((root, bm.verts.new(at(ang - w, .86) + droop), bm.verts.new(at(ang + w, .86) + droop)))
    bm.faces.new((s_, bm.verts.new(tip - side * .05), bm.verts.new(tip + side * .05)))
fans2 = new_object('palm_fans_far', bm, fan_m)
bm = bmesh.new()
for i in range(16):
    yaw = i * 2.39996; out = Vector((math.cos(yaw), math.sin(yaw), 0)); side = Vector((-math.sin(yaw), math.cos(yaw), 0)); l = 1.05 + .5 * (i % 3) / 2
    bm.faces.new([bm.verts.new(v) for v in (out * .2 + Vector((0, 0, .12)), out * .46 - side * .26 + Vector((0, 0, .12 - l * .55)), out * .40 + Vector((0, 0, .12 - l)), out * .46 + side * .26 + Vector((0, 0, .12 - l * .55)))])
skirt2 = new_object('palm_skirt_far', bm, dead_m)

objs = [trunk, fans, skirt]
# check render: crown set on a 16 m trunk
trunk.scale.z = 16
fans.location.z = 16; skirt.location.z = 16
render_check(objs, 'palm.png', res=512)
trunk.scale.z = 1; fans.location.z = 0; skirt.location.z = 0
objs += [trunk2, fans2, skirt2]
export(objs, 'palm.glb')
for o in objs:
    lo, hi = bounds([o]); print('  %s  %.2f x %.2f x %.2f m  tris=%d' % (o.name, (hi - lo).x, (hi - lo).y, (hi - lo).z, tri_count([o])))
