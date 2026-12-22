# Kelo-1 — the potted fiddle-leaf fig of LA's lobbies, lounge and penthouse, built in metres.
# Run: blender -b --python tools/blender/nature/fig.py
# Writes assets/models/nature/fig.glb.
#
# Sizes (general figures for an indoor Ficus lyrata, est.; NOT checked against a published source here): 1.8 m from the
# floor to the top leaf, in a pot 0.42 m tall and 0.44 m across; leaves 22-32 cm long and up to 18 cm wide, narrow at
# the waist and broad at the tip (the fiddle), standing out from two bare-footed stems.
# Object names the game reads: fig_leaves, fig_stems, fig_pot, fig_soil.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
leaf_m = material('figleaf', (0.10, 0.24, 0.07), 0.55)
stem_m = material('figstem', (0.33, 0.25, 0.17), 0.9)
pot_m = material('figpot', (0.55, 0.52, 0.48), 0.8)
soil_m = material('figsoil', (0.10, 0.07, 0.04), 1.0)
rnd = random.Random(11)

# the pot: tapered, a rolled rim, hollow down to the soil
bm = bmesh.new()
N = 20
prof = [(0.155, 0.0), (0.165, 0.012), (0.212, 0.385), (0.220, 0.39), (0.220, 0.42), (0.198, 0.42), (0.192, 0.375)]
rings = [[bm.verts.new((r * math.cos(2 * math.pi * k / N), r * math.sin(2 * math.pi * k / N), z)) for k in range(N)] for r, z in prof]
for a, b in zip(rings, rings[1:]):
    for k in range(N):
        bm.faces.new((a[k], a[(k + 1) % N], b[(k + 1) % N], b[k]))
bm.faces.new(list(reversed(rings[0])))
pot = new_object('fig_pot', bm, pot_m, smooth=True)
bm = bmesh.new()
bm.faces.new([bm.verts.new((0.196 * math.cos(2 * math.pi * k / N), 0.196 * math.sin(2 * math.pi * k / N), 0.38)) for k in range(N)])
soil = new_object('fig_soil', bm, soil_m)

# two stems from the soil, a little bent
def stem_at(s, t):
    a, lean, h = s
    r = 0.03 + lean * t * t
    return Vector((math.cos(a) * r + 0.02 * math.sin(t * 5 + a), math.sin(a) * r + 0.02 * math.cos(t * 4 + a), 0.375 + h * t))
stems = [(0.5, 0.10, 1.28), (3.4, 0.16, 0.98)]
bm = bmesh.new()
for s in stems:
    pts = [stem_at(s, k / 6) for k in range(7)]
    tube(bm, pts, [0.019 - 0.0018 * k for k in range(7)], sides=6)
stem_ob = new_object('fig_stems', bm, stem_m, smooth=True)

# leaves: half-widths along the blade (fractions of its length), folded up a little along the midrib, drooping at the tip
W = [(0.0, 0.03), (0.18, 0.17), (0.42, 0.15), (0.72, 0.31), (0.92, 0.22), (1.0, 0.02)]
bm = bmesh.new()
uvl = bm.loops.layers.uv.new('UVMap')
def leaf(base, yaw, up, L):
    d = Vector((math.cos(yaw), math.sin(yaw), 0)); side = Vector((-d.y, d.x, 0))
    pos, ang = base.copy(), up
    last, t0 = None, 0.0
    # the stalk, 4 cm
    foot = base + (d * math.cos(up) + Vector((0, 0, math.sin(up)))) * 0.04
    pos = foot
    for t, w in W:
        ang = up - 0.9 * t * t
        pos = pos + (d * math.cos(ang) + Vector((0, 0, math.sin(ang)))) * (t - t0) * L
        t0 = t
        lift = Vector((0, 0, w * L * 0.28))
        row = [(pos - side * w * L + lift, 0.5 - w, t), (pos.copy(), 0.5, t), (pos + side * w * L + lift, 0.5 + w, t)]
        vs = [(bm.verts.new(p), u, v) for p, u, v in row]
        if last:
            for i in (0, 1):
                q = (last[i], last[i + 1], vs[i + 1], vs[i])
                f = bm.faces.new([x[0] for x in q])
                for lp, x in zip(f.loops, q):
                    lp[uvl].uv = (x[1], x[2])
        last = vs
count = 0
for si, s in enumerate(stems):
    n = 26 if si == 0 else 19
    for i in range(n):
        t = 0.36 + 0.64 * (i / (n - 1))
        L = rnd.uniform(0.25, 0.32) * (1 - 0.22 * max(0, t - 0.8) / 0.2)
        leaf(stem_at(s, t), i * 2.39996 + si * 1.1, 0.25 + 0.75 * t * t + rnd.uniform(-0.12, 0.12), L)
        count += 1
leaves = new_object('fig_leaves', bm, leaf_m, smooth=True)
# the top leaf stands 1.8 m over the floor
lo, hi = bounds([leaves])
k = (1.8 - 0.38) / (hi.z - 0.38)
for ob in (leaves, stem_ob):
    for v in ob.data.vertices:
        if v.co.z > 0.38:
            v.co.z = 0.38 + (v.co.z - 0.38) * k
objs = [leaves, stem_ob, pot, soil]
render_check(objs, 'fig.png', res=512)
export(objs, 'fig.glb')
print('leaves', count)
