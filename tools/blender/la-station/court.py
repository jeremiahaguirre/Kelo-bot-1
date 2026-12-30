# LA Station's forecourt: the taxi lane as sheet C-104 draws it (one way south between the pavement and the plaza, a rank for
# three taxis), its kerbs, arrows and letters, the raised crossing before the doors, the taxi sign and shelter, the plaza's
# umbrellas, beds and sign board. Original work, CC0. Run: blender -b --python tools/blender/la-station/court.py
# Axes and numbers as hall.py (plan.json "court"). Sizes: lane 3.5 m, rank 2.5 m, kerb 9 cm, letters 1.5 x 2.4 m on the road.
import bpy, bmesh, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'buildings')); sys.path.insert(0, HERE)
import kb
from stkit import raw, bar
P = json.load(open(os.path.join(HERE, 'plan.json'))); C = P['court']
kb.reset(1 / 1.6)
tar = kb.mat('st:asphalt', 0x44454a, 0.9); paint = kb.mat('st:paint', 0xf2efe6, 0.7); yellow = kb.mat('st:yellow', 0xf2c12e, 0.6)
pave = kb.mat('st:paving', 0xcfc7b8, 0.8); stone = kb.mat('st:kerb', 0xb9b4aa, 0.8); steel = kb.mat('st:steel', 0x4b4462, 0.4, 0.6)
glass = kb.mat('st:balustrade', 0xa9d2d6, 0.05, 0.2, alpha=0.32); lampm = kb.mat('st:lamp', 0xfff3da, 0.4); cloth = kb.mat('st:cloth', 0xf0dcb4, 0.9)
wood = kb.mat('st:wood', 0x8a6242, 0.7); soil = kb.mat('st:soil', 0x4c3a2a, 1.0); dark = kb.mat('st:dark', 0x23252b, 0.8)
W, E, R, ST = C['west'], C['east'], C['r'], C['street']
MIDX = (W + E) / 2; HALF = (E - W) / 2; TOP, ROAD, RAMP = C['top'], C['road'], C['ramp']

# --- the lane's middle line, from the street's kerb in the north round to the street's kerb in the south: (x, z, way out east) ---
mid = [(ST - RAMP, C['in'], 0.0, -1.0), (ST, C['in'], 0.0, -1.0)]
for i in range(17):
    a = math.pi / 2 * i / 16
    mid.append((MIDX - R + R * math.sin(a), C['in'] + R - R * math.cos(a), math.sin(a), -math.cos(a)))
zs = sorted(set([C['in'] + R + 1.5, C['cross'][0] - RAMP, C['cross'][0], C['cross'][1], C['cross'][1] + RAMP] + C['rank'] + [z for p in C['park'] for z in p]))
mid += [(MIDX, z, 1.0, 0.0) for z in zs if z < C['out'] - R - 0.1]
for i in range(17):
    a = math.pi / 2 * i / 16
    mid.append((MIDX - R + R * math.cos(a), C['out'] - R + R * math.sin(a), math.cos(a), math.sin(a)))
mid += [(ST, C['out'], 0.0, 1.0), (ST - RAMP, C['out'], 0.0, 1.0)]
def height(x, z):
    """The road's height under its middle line: level with the pavement where it crosses it, and at the crossing (js laCourtY)."""
    up = lambda d: max(0.0, min(1.0, 1 - d / RAMP))
    k = up(max(z - C['cross'][1], C['cross'][0] - z, 0.0))
    if z < C['in'] + R or z > C['out'] - R:
        k = max(k, up(max(x - W, ST - x, 0.0)))
    return ROAD + (TOP - ROAD) * k
def rank(z):
    a, b, c, d = C['rank']; w = C['rankEast'] - E
    return 0.0 if z <= a or z >= d else w * (z - a) / (b - a) if z < b else w if z <= c else w * (d - z) / (d - c)
v, f = [], []
for x, z, nx, nz in mid:
    y = height(x, z); o = HALF + (rank(z) if nx == 1.0 else 0.0)
    v += [(x - nx * HALF, y, z - nz * HALF), (x + nx * o, y, z + nz * o)]
for i in range(len(mid) - 1):
    f.append((i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1))
raw('lane', v, f, tar)
# --- the plaza's paving east of it, up to its edge -------------------------------------------------------------------------
edge = [(x + nx * (HALF + (rank(z) if nx == 1.0 else 0)), z + nz * (HALF + (rank(z) if nx == 1.0 else 0)), nx, nz) for x, z, nx, nz in mid]
inner = [p for p in edge if p[0] > W + 0.02]
first, last = edge[edge.index(inner[0]) - 1], edge[edge.index(inner[-1]) + 1]
def at_w(a, b):
    k = (W - a[0]) / (b[0] - a[0]); return (W, a[1] + (b[1] - a[1]) * k)
poly = [(W, C['z0']), at_w(first, inner[0])] + [(p[0], p[1]) for p in inner] + [at_w(last, inner[-1]), (W, C['z1']), (C['back'], C['z1']), (C['back'], C['z0'])]
raw('paving', [(x, TOP, z) for x, z in poly], [tuple(range(len(poly)))], pave)
# --- kerb stones: both sides of the lane, laid flush at the crossing and the ways into the parking --------------------------
gaps = [C['cross']]; ways = C['park']
def flush(z, east):
    return any(a - 0.01 <= z <= b + 0.01 for a, b in gaps + (ways if east else []))
def kerb(pts, east):
    for a, b in zip(pts, pts[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        if l < 0.02 or flush((a[1] + b[1]) / 2, east):
            continue
        n = max(1, round(l / 1.6)); dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        for i in range(n):
            g0, g1 = l * i / n + 0.012, l * (i + 1) / n - 0.012
            bar('kerb', (a[0] + dx * g0, TOP - 0.09, a[1] + dz * g0), (a[0] + dx * g1, TOP - 0.09, a[1] + dz * g1), 0.26, 0.2, stone)
kerb([(p[0], p[1]) for p in inner], True)
kerb([(W, p[1]) for p in mid if p[2] == 1.0], False)
for a, b in ways:                                            # the parking's ways in and out
    raw('lane', [(E, TOP + 0.004, a), (C['back'] + 0.6, TOP + 0.004, a), (C['back'] + 0.6, TOP + 0.004, b), (E, TOP + 0.004, b)], [(0, 3, 2, 1)], tar)
# --- the paint --------------------------------------------------------------------------------------------------------------
def flat(pts, m=paint, y=None):
    raw('paint', [(x, (height(MIDX, z) if y is None else y) + 0.012, z) for x, z in pts], [tuple(range(len(pts)))], m)
def rect(x0, x1, z0, z1, m=paint):
    flat([(x0, z0), (x0, z1), (x1, z1), (x1, z0)], m)
def arrow(z):
    """2.6 m long, pointing south."""
    a, b, h = 0.16, 0.62, 4.2
    flat([(MIDX - a, z), (MIDX - a, z + h * 0.55), (MIDX - b, z + h * 0.55), (MIDX, z + h), (MIDX + b, z + h * 0.55), (MIDX + a, z + h * 0.55), (MIDX + a, z)])
for z in (-74, -46, -16, 9, 28, 41):
    arrow(z)
for i in range(9):                                          # the crossing's stripes, on its table
    x = W + 0.35 + i * (E - W - 0.7) / 8
    if i % 2 == 0:
        rect(x - 0.32, x + 0.32, C['cross'][0] + 0.25, C['cross'][1] - 0.25)
rect(W + 0.4, E - 0.4, C['cross'][0] - RAMP - 1.2, C['cross'][0] - RAMP - 0.8)                       # the line to stop at
a, b, c, d = C['rank']
z = a + 0.4
while z < d - 1:
    rect(E - 0.06, E + 0.06, z, z + 1.2); z += 2.0
for q in C['taxis'][:-1]:
    m = q + 4.5; rect(E + 0.15, C['rankEast'] - 0.2, m - 0.05, m + 0.05)
def letters(text, x, z, wide, tall):
    """Words on the road, read by the driver coming south: along the word is west, up the letters is south."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.font = bpy.data.fonts.load(P['font']); cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.index_update()
    xs = [q.co.x for q in bm.verts]; ys = [q.co.y for q in bm.verts]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    raw('paint', [(x + wide / 2 - (q.co.x - x0) / (x1 - x0) * wide, ROAD + 0.012, z + (q.co.y - y0) / (y1 - y0) * tall) for q in bm.verts], [[q.index for q in fc.verts] for fc in bm.faces], paint)
    bm.free()
letters('TAXI', MIDX, 14.2, 3.6, 2.9)                        # (in the lane before the rank)
# --- the taxi sign, the shelter -----------------------------------------------------------------------------------------------
s = C['sign']
kb.cyl('sign', 0.09, 4.4, s['x'], TOP + 2.2, s['z'], steel, verts=10); kb.box('sign', 0.55, 0.06, 0.55, s['x'], TOP + 0.03, s['z'], steel)
kb.box('sign', 1.9, 0.75, 0.22, s['x'], 4.55, s['z'], yellow)
q = C['shelter']; X, Z, w, l = q['x'], q['z'], q['w'], q['len']
kb.box('shelter', w, 0.16, l + 0.6, X, 4.05, Z, steel); kb.box('lamps', 0.3, 0.06, l * 0.6, X, 3.95, Z, lampm)
for z in (-l / 2, 0, l / 2):
    kb.box('shelter', 0.16, 3.85, 0.16, X + w / 2 - 0.2, TOP + 1.92, Z + z, steel)
for z in (-l / 4, l / 4):
    kb.box('shelter', 0.05, 2.9, l / 2 - 0.3, X + w / 2 - 0.2, 2.0, Z + z, glass)
kb.box('shelter', 0.62, 0.1, l * 0.62, X + w / 2 - 0.75, 0.88, Z, wood)
for z in (-l * 0.24, l * 0.24):
    kb.box('shelter', 0.5, 0.68, 0.12, X + w / 2 - 0.75, 0.49, Z + z, steel)
# --- umbrellas over the cafe's tables: eight ribs, a cloth of eight panels, a pole through the table's middle to a heavy foot ----
for i, (x, z) in enumerate(C['tables']):
    kb.cyl('umbrellas', 0.055, 4.05, x, TOP + 2.02, z, wood, verts=8); kb.cyl('umbrellas', 0.42, 0.12, x, TOP + 0.06, z, steel, verts=16)
    r0, ytop, ylow = 2.1, 4.15, 3.45
    ringp = [(x + r0 * math.cos(math.pi / 4 * k + 0.39), ylow, z + r0 * math.sin(math.pi / 4 * k + 0.39)) for k in range(8)]
    vs = [(x, ytop, z)] + ringp + [(p[0], p[1] - 0.24, p[2]) for p in ringp]
    fs = [(0, 1 + (k + 1) % 8, 1 + k) for k in range(8)] + [(1 + k, 1 + (k + 1) % 8, 9 + (k + 1) % 8, 9 + k) for k in range(8)]
    raw('umbrellas', vs, fs, cloth); raw('umbrellas', vs, [t[::-1] for t in fs], cloth)
    for p in ringp:
        bar('umbrellas', (x, ytop - 0.08, z), (p[0], p[1] - 0.04, p[2]), 0.05, 0.05, wood)
# --- the beds: a stone rim and earth ----------------------------------------------------------------------------------------------
for x0, x1, z0, z1 in C['beds']:
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
        bar('beds', (a[0], 0.4, a[1]), (b[0], 0.4, b[1]), 0.35, 0.8, stone)
    kb.box('beds', x1 - x0 - 0.3, 0.62, z1 - z0 - 0.3, (x0 + x1) / 2, 0.31, (z0 + z1) / 2, soil)
# --- the cafe's sign board, two leaves leaning together ------------------------------------------------------------------------------
b = C['board']
for s in (-1, 1):
    v = []
    for y, o in ((TOP, 0.55), (TOP + 1.9, 0.05)):
        for x in (-0.55, 0.55):
            v += [(b['x'] + s * o, y, b['z'] + x), (b['x'] + s * (o + 0.06), y, b['z'] + x)]
    raw('board', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 2, 6, 4), (1, 5, 7, 3), (0, 4, 5, 1), (2, 3, 7, 6)], wood, True)
    v = [(b['x'] + s * (o + 0.075), y, b['z'] + x) for y, o, x in ((TOP + 0.3, 0.47, -0.45), (TOP + 0.3, 0.47, 0.45), (TOP + 1.75, 0.09, 0.45), (TOP + 1.75, 0.09, -0.45))]
    raw('board', v, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], dark)
kb.finish(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'la-station', 'court.glb'), {'what': 'LA Station forecourt', 'units': 'm'}, None)
