# The inside of LA Station's hall, with its light baked (the recipe: .claude/plans/la-realism.md on the penthouse's branch).
#   PYTHONPATH=<numpy 1.26> OIDN=<pyoidn/oidn/lib> [LOOK=<dir> VIEWS=a,b@n SPP=24] [SIZE=2048 SPP=64] blender -b --python-use-system-env --python tools/blender/la-station/inside.py
# Out: assets/models/la-station/inside.glb (one mesh a surface, js/lastationin.js joins them into one), inside-day.webp, -night.webp, -round-day.webp, -round-night.webp
# Measures in game units as in hall.py (1.6 = 1 m; x from the glass front, y up from the street, z from the hall's middle, south +); the meshes are in metres. Original work, CC0.
import bpy, bmesh, json, math, os, random, re, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'bake')]
import numpy as np
from mathutils import Vector, Matrix
from roombake import *
from roombake import _clean_env
P = json.load(open(os.path.join(HERE, 'plan.json'))); OUT = os.path.join(ROOT, 'assets/models/la-station'); U = 1 / 1.6
LOOKDIR = os.environ.get('LOOK'); SIZE = int(os.environ.get('SIZE', 2048)); SPP = int(os.environ.get('SPP', 64))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
H2, FY, PL, B = P['len'] / 2, P['floor'], P['platform'], P['bow']; CX = B['cx']
hexa = lambda h: [((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in ((h >> s & 255) / 255 for s in (16, 8, 0))]
# what: (place in the stack of pictures or None, metres they fill, colour, roughness, metal)
W = {'terrazzo': (0, .75, 0xffffff, .3, 0), 'dark': (1, .75, 0xffffff, .3, 0), 'travertine': (2, 2.0, 0xffffff, .42, 0), 'oak': (3, 1.2, 0xffffff, .5, 0),
     'bronze': (4, 1.1, 0xa88c68, .36, .5), 'brass': (None, 1, 0xcfa45c, .28, .55), 'black': (None, 1, 0x1d1b1a, .5, 0), 'lamp': (None, 1, 0x9c7a55, .5, 0),
     'steel': (4, 1.1, 0xa6a8aa, .36, .4), 'plaster': (None, 1, 0xe9e4da, .85, 0), 'paving': (5, 2.4, 0xffffff, .62, 0), 'tactile': (6, .6, 0xffffff, .6, 0),
     'joint': (2, 2.0, 0xb8b0a6, .6, 0), 'oakside': (3, 1.2, 0x6e6860, .6, 0), 'board': (3, 1.2, 0xf4ece0, .55, 0), 'seat': (3, 1.2, 0xbcb2a8, .5, 0)}; STACK = 7   # (joint, oakside: the narrow sides of stones and slats, which lie in each other's shade)
T = []
def mesh(what, v, f, soft=False, light='box', uv=True):
    """v in game units -> Blender's metres (x, -z, y)."""
    me = bpy.data.meshes.new(what); me.from_pydata([(x * U, -z * U, y * U) for x, y, z in v], [], f); o = bpy.data.objects.new(what, me); sc.collection.objects.link(o); o['k'] = what; o['soft'] = soft; o['how'] = light; T.append(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o
# What lies in one plane is one sheet in the light's picture (ON), whatever pieces it is laid of: a stone of 36 points by 13 with black all round it, or a slat two points wide, came out
# of the bake and its denoiser speckled. Only the sheet is baked, without joints; the pieces take their place on it afterwards (`lie`), and what lies thin on a floor (brass, rings) throws no shade there
ON = {}
def lie(o, name, polys=(), look=None):
    '''o lies on the sheet `name`; polys: [(what, corners in game units)] it adds to that sheet; look: the way the sheet faces (game axes).'''
    q = ON.setdefault(name, {'polys': [], 'look': look}); q['polys'] += polys; q['look'] = q['look'] or look
    if o: o['on'] = name
    return o
def strip_on(name, what, line, x0, x1, look):   # a sheet through the middles of a row of slats: line = [(y, z), ...]
    line = sorted(line, key=lambda q: (q[1], q[0])); ends = [tuple(2 * a - b for a, b in zip(line[0], line[1]))] + line + [tuple(2 * a - b for a, b in zip(line[-1], line[-2]))]; mid = [tuple((a + b) / 2 for a, b in zip(p, q)) for p, q in zip(ends, ends[1:])]
    lie(None, name, [(what, [(x0, a[0], a[1]), (x1, a[0], a[1]), (x1, b[0], b[1]), (x0, b[0], b[1])]) for a, b in zip(mid, mid[1:])], look)
def box(what, x0, x1, y0, y1, z0, z1, r=.03, seg=1, m=None):
    """A box with eased edges (r in game units)."""
    o = mesh(what, [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    r = min(r, .45 * min(x1 - x0, y1 - y0, z1 - z0)) * U; bm = bmesh.new(); bm.from_mesh(o.data)
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    bm.to_mesh(o.data); bm.free()
    if m: o.data.transform(m)
    return o
def turned(what, x, z, prof, n=24):
    """A turned body: prof = [(radius, y), ...]."""
    v = [(x + r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for r, y in prof for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)] + [tuple(range(n)), tuple(range((len(prof) - 1) * n, len(prof) * n))[::-1]]; o = mesh(what, v, f, True, 'round')
    R = max(r for r, _ in prof); L = [0.]   # (laid out as one sheet, round it and along it: in four flat sides each side had its own light, and the seams ran down a column as streaks)
    for a, b in zip(prof, prof[1:]): L.append(L[-1] + math.dist(a, b))
    uv = o.data.uv_layers.new(name='UVMap').data; me = o.data
    for q in me.polygons:
        k = [me.loops[l].vertex_index for l in q.loop_indices]; wrap = len(k) == 4 and {i % n for i in k} == {0, n - 1}
        for l, i in zip(q.loop_indices, k): uv[l].uv = (2 * math.pi * R * U * (((i % n or n) if wrap else i % n) / n if len(k) == 4 else .5), L[i // n] * U)   # (an end: one point for the whole of it)
    return o
half = lambda z, less=0: B['a'] - less if z <= B['z'] else (B['a'] - less) * math.sqrt(max(0, 1 - ((z - B['z']) / (B['b'] - less)) ** 2))
def top(z):
    d, lo, n = P['roofDip'], P['roofLow'], -H2 - P['roofNorth']; s = H2 + P['roofSouth']
    return lo + (P['roofUp'] - lo) * min(1, (d - z) / (d - n)) ** 1.9 if z < d else lo + (P['roofHigh'] - lo) * min(1, (z - d) / (s - d)) ** 1.7
rn = random.Random(7)

# --- the floor: terrazzo cast in fields of 2.4 m between brass strips, a dark border along walls and glass and dark bands where the chandeliers hang
G, IN, BD = 3.84, .25, 1.5; Z0, Z1 = -H2 + .36, B['z'] + B['b'] - IN
def flat(what, y, rows):   # rows: [(z, x0, x1)], one sheet
    v = [q for z, a, b in rows for q in ((a, y, z), (b, y, z))]; o = mesh(what, v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)], light='flat')
    if what in ('terrazzo', 'dark', 'paving', 'tactile'): lie(o, ('floor' if y < PL - 1 else 'floorup') if what in ('terrazzo', 'dark') else 'side' if v[0][0] < 40 else 'isle', [(what, [v[2 * i], v[2 * i + 1], v[2 * i + 3], v[2 * i + 2]]) for i in range(len(rows) - 1)], (0, 1, 0))
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()   # (a loose sheet has no outside: Blender turned some of them face down, and the game drew nothing there)
    return o
zs = lambda a, b, n: [a + (b - a) * i / n for i in range(n + 1)]
arc = [B['z'] + (B['b'] - IN) * math.sin(math.pi / 2 * i / 30) for i in range(31)]
inn = lambda z: max(0, half(z, IN + BD)) if z <= B['z'] + B['b'] - IN - BD else 0
import way, insideup, mezz, laplatform; EH = way.E['half'] + .01; e0, e1 = way.COMB - 1.25, way.COMB   # (the escalator's steps run level with the floor there: no terrazzo over them)
rows = sorted({round(z, 5) for z in [Z0 + BD, B['z'], e0, e1] + [B['z'] + (B['b'] - IN - BD) * math.sin(math.pi / 2 * i / 30) for i in range(1, 31)]}); ex = way.E['x']; keep = lambda q: [z for z in rows if q(z)]
flat('terrazzo', FY + .002, [(z, CX - inn(z), CX + inn(z)) for z in keep(lambda z: z <= e0 + 1e-4)]); flat('terrazzo', FY + .002, [(z, CX - inn(z), CX + inn(z)) for z in keep(lambda z: z >= e1 - 1e-4)])
for s in (-1, 1): flat('terrazzo', FY + .002, [(z, *sorted((ex + s * EH, CX + s * inn(z)))) for z in keep(lambda z: e0 - 1e-4 <= z <= e1 + 1e-4)])
for s in (-1, 1): flat('dark', FY + .002, [(z, *sorted((CX + s * inn(z), CX + s * half(z, IN)))) for z in [Z0, B['z']] + arc[1:]])
flat('dark', FY + .0025, [(Z0, CX - B['a'] + IN + BD, CX + B['a'] - IN - BD), (Z0 + BD, CX - B['a'] + IN + BD, CX + B['a'] - IN - BD)])
def strip(x0, x1, z0, z1): mesh('brass', [(x0, FY + .006, z0), (x1, FY + .006, z0), (x1, FY + .006, z1), (x0, FY + .006, z1)], [(0, 1, 2, 3)], light='small')['on'] = 'floor'
def zend(x): d = abs(x - CX) / (B['a'] - IN - BD); return B['z'] + (B['b'] - IN - BD) * math.sqrt(max(0, 1 - d * d))
for i in range(-3, 4): x = CX + i * G; strip(x - .012, x + .012, Z0 + BD, zend(x))
z = Z0 + BD
while z < zend(CX) - .3: h = inn(z); strip(CX - h, CX + h, z - .012, z + .012); z += G
CH = P['chandeliers']
for zc, k in zip(CH['z'], CH['k']):   # (a dark ring let into the floor beneath each)
    for r0, r1, w in ((2.6 * k, 3.0 * k, 'dark'), (2.57 * k, 2.6 * k, 'brass'), (3.0 * k, 3.03 * k, 'brass')):
        n = 48; v = [(CH['x'] + r * math.cos(2 * math.pi * i / n), FY + (.0085 if w == 'brass' else .008), zc + r * math.sin(2 * math.pi * i / n)) for r in (r0, r1) for i in range(n)]
        mesh(w, v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], light='flat' if w == 'dark' else 'small')['on'] = 'floor'

# --- walls: slabs of travertine 1.2 x 0.6 m with open joints, a bronze foot; each from another place of the quarry
SW, J, TK = 1.72, .016, .05; COURSE = (.94, .62, .78, .62)   # (courses of 0.59, 0.39 and 0.49 m in turn, stones of a metre or so)
def courses(y0, y1):
    r = 0
    while y0 < y1 - .05: yield y0, y0 + COURSE[r % 4]; y0 += COURSE[r % 4]; r += 1
def hide(o, away):   # what lies against the wall or up in the ceiling nobody sees: it takes no place in the light's picture (turned away: more than 0.9)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if away(f.normal) > .9], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free(); return o
def rim(x0, x1, z0, z1, side):   # the bronze edge of a floor up there; side: the way the floor lies. Its inner side, buried in the floor but for a finger's breadth, was black in the light's picture, and rails and posts beside it borrowed that black
    ax, s = 'xz'.index(side[1]), 1 if side[0] == '+' else -1; hide(box('bronze', x0, x1, PL - .6, PL + .03, z0, z1, .02), lambda n: (n.x if ax == 0 else -n.y) * s)
    c = (x1 if s > 0 else x0) if ax == 0 else (z1 if s > 0 else z0); q = [(c, y, z) if ax == 0 else (x, y, c) for y, x, z in ((PL, x0, z0), (PL, x1, z1), (PL + .012, x1, z1), (PL + .012, x0, z0))]; o = mesh('bronze', q, [(0, 1, 2, 3)], light='small'); n = o.data.polygons[0].normal
    if (n.x if ax == 0 else -n.y) * s < 0: o.data.flip_normals()
def tube(x0, x1, y, z, r):   # a lamp under a sign: a channel of bronze with its two ends, in it half a tube of milk glass
    box('bronze', x0 - .05, x1 + .05, y - .02, y + .01, z - r - .025, z + r + .025, .006); [box('bronze', *sorted((e, e + d * .04)), y - r - .022, y, z - r - .02, z + r + .02, .006) for e, d in ((x0 - .045, 1), (x1 + .045, -1))]
    n = 7; mesh('lamp', [(x, y - .018 - r * math.sin(math.pi * i / n), z + r * math.cos(math.pi * i / n)) for x in (x0, x1) for i in range(n + 1)], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], True, 'small')
ROWS = {}
def slat(x0, x1, y0, y1, z0, z1):   # (of a ceiling: its face, two eased edges, two sides; its back nobody sees)
    e = .012; v = [(x, y, z) for x in (x0, x1) for y, z in ((y1, z0), (y0 + e, z0), (y0, z0 + e), (y0, z1 - e), (y0 + e, z1), (y1, z1))]; ROWS.setdefault((round(x0, 3), round(x1, 3)), []).append((y0, (z0 + z1) / 2))
    out = [mesh('oak', v, [(i, i + 1, i + 7, i + 6) for i in (1, 2, 3)]), mesh('oakside', v, [(i, i + 1, i + 7, i + 6) for i in (0, 4)])]
    for o, want in zip(out, (lambda n: -n.z, None)):
        me = o.data; m = sum((Vector(q.center) for q in me.polygons), Vector()) / len(me.polygons)
        for q in me.polygons:
            if (q.normal.z > .1 if want else q.normal.dot(q.center - m) < 0): q.flip()
        o['on'] = 'slats%.2f,%.2f' % (x0, x1)
        if not want: o.data.update()
    return out[0]
def stone(axis, at, face, poly):
    '''One stone of a wall: poly = [(along, y), ...]; its face, and round it one slanting side down into the joint.'''
    m = len(poly); ca, cy = (sum(q[i] for q in poly) / m for i in (0, 1)); lo, hi = [min(q[i] for q in poly) for i in (0, 1)], [max(q[i] for q in poly) for i in (0, 1)]
    P3 = lambda a, y, o: (a, y, at + o) if axis == 'x' else (at + o, y, a); inn = [(a + math.copysign(min(.008, abs(ca - a)), ca - a), y + math.copysign(min(.008, abs(cy - y)), cy - y)) for a, y in poly]
    v = [P3(a, y, face * TK) for a, y in inn] + [P3(a, y, 0) for a, y in poly]; want = Vector((0, -face, 0)) if axis == 'x' else Vector((face, 0, 0)); c = Vector(P3(ca, cy, 0)); c = Vector((c.x * U, -c.z * U, c.y * U)); name = 'wall%s%.2f' % (axis, at)
    f, r = mesh('travertine', v, [tuple(range(m))]), mesh('joint', v, [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)]); f['slab'] = r['slab'] = 1
    for o in (f, r):
        for q in o.data.polygons:
            if (q.normal.dot(want) if o is f else q.normal.dot(q.center - c)) < 0: q.flip()
        o['on'] = name
    grow = [(a + J / 2 * ((a > hi[0] - 1e-4) - (a < lo[0] + 1e-4)), y + J / 2 * ((y > hi[1] - 1e-4) - (y < lo[1] + 1e-4))) for a, y in poly]; lie(None, name, [('travertine', [P3(a, y, face * TK) for a, y in grow])], (0, 0, face) if axis == 'x' else (face, 0, 0))
def felt(axis, at, face, a0, a1, y0, y1):   # what is seen in the joints
    P3 = lambda a, y: (a, y, at + face * .004) if axis == 'x' else (at + face * .004, y, a); o = mesh('joint', [P3(a0, y0), P3(a1, y0), P3(a1, y1), P3(a0, y1)], [(0, 1, 2, 3)]); n = o.data.polygons[0].normal
    if (-n.y if axis == 'x' else n.x) * face < 0: o.data.flip_normals()
    o['on'] = 'wall%s%.2f' % (axis, at)
def clad(axis, at, face, a0, a1, y0, ytop, skip=lambda a, b, c, d: False):
    n = round((a1 - a0) / SW); w = (a1 - a0) / n
    for r, (lo, hi) in enumerate(courses(y0, max(ytop(a0), ytop(a1)))):
        for i in range(-1 if r % 2 else 0, n):
            a, b = max(a0, a0 + (i + .5 * (r % 2)) * w) + J / 2, min(a1, a0 + (i + 1 + .5 * (r % 2)) * w) - J / 2; c, d = lo + J / 2, min(hi, ytop(a), ytop(b)) - J / 2
            if b - a < .1 or d - c < .08 or skip(a, b, c, d): continue
            stone(axis, at, face, [(a, c), (b, c), (b, d), (a, d)])
wallz, wallx = -H2 + .36, P['deep'] - .36
felt('x', wallz, 1, .45, wallx, FY + .3, top(wallz) - 1.22); felt('z', wallx, -1, wallz, -17.3, FY + .3, PL - .64); felt('z', wallx, -1, -17.3, B['z'] - .1, FY + .3, PL - .44)
clad('x', wallz, 1, .45, wallx - TK, FY + .3, lambda x: top(wallz) - 1.2, lambda a, b, c, d: False)
clad('z', wallx, -1, wallz + TK, B['z'] - .1, FY + .3, lambda z: PL - .42 if z > -17.3 else PL - .62)
box('bronze', .4, wallx, FY, FY + .3, wallz, wallz + .08, .02); box('bronze', wallx - .08, wallx, FY, FY + .3, wallz + .08, B['z'] - .1, .02)
box('bronze', wallx - .1, wallx + .02, PL - .42, PL - .02, -17.2, B['z'] - .1, .02)

# --- under the gallery: a ceiling of oak slats with round lamps, a bronze edge, the two posts in bronze sleeves
GX0, GX1, GZ0, GZ1 = 6.5, wallx - .06, wallz + .06, -17.36
n = 66
for i in range(n): z = GZ0 + (GZ1 - GZ0) * (i + .5) / n; slat(GX0, GX1, PL - .56, PL - .44, z - .043, z + .043)
box('black', GX0, GX1, PL - .43, PL - .41, GZ0, GZ1, 0)
rim(6.34, GX1, GZ1 + .02, GZ1 + .1, '-z')   # (from the mezzanine's own edge on)
DOWN = [(x, z) for x in (9.2, 13.4, 17.6, 21.8, 26.6) for z in (-23.6, -20.0)]
for x, z in DOWN: turned('bronze', x, z, [(.2, PL - .6), (.2, PL - .5)], 20); turned('lamp', x, z, [(.16, PL - .604), (.16, PL - .59)], 20)
for x in (12.5, 24.6): turned('bronze', x, GZ1 - .34, [(.46, FY), (.46, FY + .2), (.36, FY + .26), (.36, PL - .75), (.44, PL - .7), (.44, PL - .58)], 28)

# --- the ticket counter on the north wall: reeded oak, a stone top, three windows in bronze, oak behind
X0, X1, ZF, ZB = 18.6, 29.0, -23.3, wallz + .08; TOP = FY + 1.72
box('oak', X0 + .1, X1 - .1, FY + .24, TOP - .1, ZB, ZF - .12, .01); box('bronze', X0 + .16, X1 - .16, FY, FY + .24, ZB, ZF - .2, .01)
n = 62
for i in range(n): x = X0 + .16 + (X1 - X0 - .32) * (i + .5) / n; turned('oak', x, ZF - .12, [(.07, FY + .25), (.07, TOP - .1)], 8)
box('travertine', X0, X1, TOP - .1, TOP, ZB, ZF + .12, .025, 2)
for i in range(4): x = X0 + .3 + (X1 - X0 - .6) * i / 3; box('bronze', x - .07, x + .07, TOP, TOP + 2.2, ZF - .35, ZF - .2, .02)
box('bronze', X0 + .2, X1 - .2, TOP + 2.2, TOP + 2.75, ZF - .42, ZF - .13, .03)
for i in range(3):
    a, b = (X0 + .37 + (X1 - X0 - .6) * j / 3 for j in (i, i + 1)); b -= .14; m = (a + b) / 2
    for k in range(9):
        x = a + (b - a) * (k + .5) / 9
        if abs(x - m) > .62: box('brass', x - .015, x + .015, TOP + .02, TOP + 2.2, ZF - .29, ZF - .26, .004)
    for s in (-1, 1): box('brass', m + s * .66 - .03, m + s * .66 + .03, TOP, TOP + 1.5, ZF - .3, ZF - .25, .008)
    box('brass', m - .69, m + .69, TOP + 1.45, TOP + 1.51, ZF - .3, ZF - .25, .008); box('lamp', m - .5, m + .5, TOP + 2.17, TOP + 2.2, ZF - .34, ZF - .24, .005)
    box('black', m - .34, m + .34, TOP + .28, TOP + .74, ZF - .95, ZF - .9, .02); box('black', m - .06, m + .06, TOP, TOP + .3, ZF - .94, ZF - .9, .01)
n = 48
for i in range(n): x = X0 + .1 + (X1 - X0 - .2) * (i + .5) / n; box('oak', x - .08, x + .08, TOP + .02, TOP + 3.4, ZB, ZB + .06, .012)

# --- three double benches: oak slats bent to the back, bronze legs, an arm at every second seat
U_ = 1.6; SEAT = [(.03, .41), (.10, .435), (.17, .438), (.24, .435), (.31, .43), (.38, .425), (.45, .43)]; BACK = [(-.03, .50, 80), (-.045, .575, 78), (-.062, .65, 76), (-.08, .725, 75), (-.10, .80, 72)]
for r in range(3):
    zc = (4.6 + r * 3.4) * U_; L = 2.4 * U_
    for s in (-1, 1):
        at = lambda d: zc + s * (.07 + d) * U_   # (d: metres from the bench's back outwards)
        n_ = 'bench%d%d' % (r, s); strip_on(n_ + 'a', 'seat', [(FY + y * U_, at(d)) for d, y in SEAT], CX - L, CX + L, (0, 1, 0)); strip_on(n_ + 'b', 'seat', [(FY + y * U_, at(d) + s * .012) for d, y, a in BACK], CX - L, CX + L, (0, 0, s))
        for d, y in SEAT: lie(box('seat', CX - L, CX + L, FY + (y - .024) * U_, FY + y * U_, at(d) - .03 * U_, at(d) + .03 * U_, .012), n_ + 'a')
        for d, y, a in BACK:
            o = box('seat', -L, L, -.032 * U_, .032 * U_, -.012 * U_, .012 * U_, .012); o['on'] = n_ + 'b'; o.data.transform(Matrix.Translation((CX * U, -at(d) * U, FY * U + y)) @ Matrix.Rotation(math.radians((90 - a) * s), 4, 'X'))
        for i in range(5):
            x = CX - L + .12 + (2 * L - .24) * i / 4
            for a, b, c, d in ((.0, .05, 0, .42), (.36, .41, 0, .40), (.0, .46, .375, .41), (-.03, .02, .4, .84)): o = box('bronze', x - .025 * U_, x + .025 * U_, FY + c * U_, FY + d * U_, *sorted((at(a), at(b))), .014); o['own'], o['fine'] = 1, .02   # (a place of its own: it runs through the slats, and borrowed from where it stands in them it was black)
            if i: pass
            box('bronze', x - .018 * U_, x + .018 * U_, FY + .43 * U_, FY + .63 * U_, *sorted((at(.37), at(.40))), .01); box('seat', x - .03 * U_, x + .03 * U_, FY + .63 * U_, FY + .655 * U_, *sorted((at(-.02), at(.44))), .012)
    turned('bronze', CX + 2.9 * U_, zc, [(.30, FY), (.32, FY + .06), (.32, FY + 1.18), (.34, FY + 1.2), (.34, FY + 1.28), (.2, FY + 1.3), (.2, FY + 1.1)], 28)
# --- the timetable's pillar
x, z = CX - 4.6 * U_, 4.6 * U_; box('bronze', x - .88, x + .88, FY + .1, FY + 3.4, z - .128, z + .128, .05, 3); box('travertine', x - 1.05, x + 1.05, FY, FY + .16, z - .4, z + .4, .03, 2)
UPL = insideup.build(globals()) + mezz.build(globals()); PLL = laplatform.build(globals())   # --- the way up to the platform, the mezzanine's corner, the platforms
say('pieces', len(T))

# --- around it: the hall itself (glass that lets the light through in its own shade, frames, roof, chandeliers), the ground, the platform
around = []
for f in ('hall', 'line'): bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, f + '.glb')); around += [o for o in bpy.context.selected_objects if o.type == 'MESH' and not re.match('cab|leaf', o.name) or (o.type == 'MESH' and bpy.data.objects.remove(o))]   # (the lifts' cars and doors lie at the model's middle, the game sets them in their shafts: here a car stood inside the front door and shaded the floor)
def clear(m, c): m.use_nodes = True; N = m.node_tree; N.nodes.clear(); t, e = N.nodes.new('ShaderNodeBsdfTransparent'), N.nodes.new('ShaderNodeOutputMaterial'); t.inputs[0].default_value = (*c, 1); N.links.new(t.outputs[0], e.inputs[0]); m.blend_method = 'BLEND'
def solid(m, h, r=.6, metal=0): m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*hexa(h), 1); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = metal; return p
GL = {'glass': (.93, .80, .58), 'bronzeglass': (.5, .4, .3), 'pane': (.62, .53, .50), 'paneunder': (.62, .53, .50)}; shades = []
for m in {s.material for o in around for s in o.material_slots}:
    n = m.name.split(':')[-1].split('.')[0]
    if n in GL: clear(m, GL[n])
    elif n in ('shade', 'lamp'): p = solid(m, 0xffe4bd); p.inputs['Emission Color'].default_value = (1, .66, .34, 1); shades.append(p)
    else: solid(m, {'steel': 0x827f94, 'mullion': 0x5d5969, 'frame': 0x4c4a4f, 'white': 0xeeeae2, 'stone': 0xaea99d}.get(n, 0x9a958c))
def plain(h, x0, x1, y, z0, z1): me = bpy.data.meshes.new('g'); me.from_pydata([(x0 * U, -z0 * U, y * U), (x1 * U, -z0 * U, y * U), (x1 * U, -z1 * U, y * U), (x0 * U, -z1 * U, y * U)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('g', me); sc.collection.objects.link(o); m = bpy.data.materials.new('g'); solid(m, h, .9); me.materials.append(m)
plain(0x8d877d, -90, 140, 0, -140, 140); plain(0xb9b0a0, GX0 - .1, GX1, PL - .01, wallz, GZ1); plain(0xb9b0a0, .3, 6.4, PL - .01, wallz, -13.6)

# --- its materials (for the light: colour, and how rough)
SC = bpy.data.images.load(os.path.join(ROOT, 'assets/textures/scans/lastation_c.webp')); mats = {}
for k, (at, wide, c, rough, metal) in W.items():
    m = mats[k] = bpy.data.materials.new('st:' + k); p = solid(m, c, rough, metal); N = m.node_tree
    if k == 'lamp': p.inputs['Emission Color'].default_value = (1, .72, .42, 1); shades.append(p)
    if at is None: continue
    uv, sp, fu, fv, cb, im = (N.nodes.new('ShaderNode' + t) for t in ('UVMap', 'SeparateXYZ', 'Math', 'Math', 'CombineXYZ', 'TexImage')); uv.uv_map = 'UVMap'; im.image = SC; N.links.new(uv.outputs[0], sp.inputs[0])
    d1, d2 = N.nodes.new('ShaderNodeMath'), N.nodes.new('ShaderNodeMath'); d1.operation = d2.operation = 'MULTIPLY'; d1.inputs[1].default_value = d2.inputs[1].default_value = 1 / wide; fu.operation = fv.operation = 'FRACT'; mx = N.nodes.new('ShaderNodeMapRange'); mx.inputs[3].default_value = (STACK - 1 - at) / STACK + .0005; mx.inputs[4].default_value = (STACK - at) / STACK - .0005
    N.links.new(sp.outputs[0], d1.inputs[0]); N.links.new(sp.outputs[1], d2.inputs[0]); N.links.new(d1.outputs[0], fu.inputs[0]); N.links.new(d2.outputs[0], fv.inputs[0]); N.links.new(fv.outputs[0], mx.inputs[0]); N.links.new(fu.outputs[0], cb.inputs[0]); N.links.new(mx.outputs[0], cb.inputs[1]); N.links.new(cb.outputs[0], im.inputs[0]); tn = N.nodes.new('ShaderNodeMixRGB'); tn.blend_type = 'MULTIPLY'; tn.inputs[0].default_value = 1; tn.inputs[2].default_value = (*hexa(c), 1); N.links.new(im.outputs[0], tn.inputs[1]); N.links.new(tn.outputs[0], p.inputs['Base Color'])
for i, o in enumerate(T):
    if o.get('slab'):   # (the bands lie level, whatever way the slab is laid)
        me = o.data; L = me.uv_layers.new(name='UVMap').data; a, b = rn.uniform(0, 9), rn.uniform(0, 9)
        for f in me.polygons:
            for l in f.loop_indices: q = me.vertices[me.loops[l].vertex_index].co; n = f.normal; L[l].uv = ((q.x if abs(n.y) > .6 else q.y if abs(n.x) > .6 else q.x + q.y) + a, q.z + b)
    elif o['how'] == 'flat':
        L = o.data.uv_layers.new(name='UVMap').data
        for l in o.data.loops: q = o.data.vertices[l.vertex_index].co; L[l.index].uv = (q.x, q.y)
    else: uv0(o, i)
    o.data.materials.append(mats[o['k']])

# --- lights
wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; N = wd.node_tree; bg = N.nodes['Background']; g, t, r_ = N.nodes.new('ShaderNodeTexCoord'), N.nodes.new('ShaderNodeSeparateXYZ'), N.nodes.new('ShaderNodeValToRGB'); N.links.new(g.outputs['Generated'], t.inputs[0]); mr = N.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; N.links.new(t.outputs[2], mr.inputs[0]); N.links.new(mr.outputs[0], r_.inputs[0]); N.links.new(r_.outputs[0], bg.inputs[0])
E_ = r_.color_ramp.elements; E_[0].position = .47; E_[0].color = (.20, .18, .145, 1); E_[1].position = .515; E_[1].color = (.92, .95, 1, 1); q = E_.new(.7); q.color = (.5, .66, .95, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.color = (1, .9, .76); sun.data.angle = .3; sun.rotation_euler = Vector((.70, .30, -.62)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(sun); LAMPS = []
def lamp(at, w, c, r, kind='POINT', cone=100): l = bpy.data.lights.new('l', kind); l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (at[0] * U, -at[2] * U, at[1] * U); sc.collection.objects.link(o); LAMPS.append((l, w)); (setattr(l, 'spot_size', math.radians(cone)), setattr(l, 'spot_blend', .7)) if kind == 'SPOT' else None
for z, y, k in zip(CH['z'], CH['y'], CH['k']):   # (the chandeliers: their glass glows; what they send down and out comes from a ring beside it)
    for i in range(6): lamp((CH['x'] + 2.5 * k * math.cos(i * math.pi / 3), y - 3.6 * k, z + 2.5 * k * math.sin(i * math.pi / 3)), 105, (1, .70, .40), .35)
for x, z in DOWN: lamp((x, PL - .64, z), 42, (1, .78, .54), .06, 'SPOT', 110)
for i in range(3): lamp((X0 + .37 + (X1 - X0 - .6) * (i + .5) / 3, TOP + 2.1, ZF - .3), 9, (1, .8, .56), .08, 'SPOT', 130)
for q, w in UPL: lamp(q, w, (1, .80, .56), .06, 'SPOT', 120)
for q in PLL:   # (the platforms' long lamps: a strip of light as long as their shade, just beneath it, that shines down only: a ball of light there reached the boards and stood as a round spot on them and on the paving)
    l = bpy.data.lights.new('l', 'AREA'); l.shape, l.size, l.size_y, l.color = 'RECTANGLE', .14, 2.76, (1, .82, .60); o = bpy.data.objects.new('l', l); o.location = (q[0] * U, -q[2] * U, q[1] * U); sc.collection.objects.link(o); LAMPS.append((l, 24))
def shine(day=0, sunny=0, night=0, matt=False):
    for k, m in mats.items(): m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0 if matt else W[k][4]
    bg.inputs[1].default_value = day; sun.data.energy = sunny
    for l, w in LAMPS: l.energy = w * night
    for p in shades: p.inputs['Emission Strength'].default_value = 3 * night
SKY, SUN = 5.0, 9.0
def camera(at, to, lens=22, size=(900, 506), pano=False):
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    a, b = (Vector((q[0] * U, -q[2] * U, q[1] * U)) for q in (at, to)); c.location = a; c.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.clip_start = .05; c.data.type = 'PANO' if pano else 'PERSP'
    if pano: setattr(c.data if hasattr(c.data, 'panorama_type') else c.data.cycles, 'panorama_type', 'EQUIRECTANGULAR'); c.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.resolution_percentage = 100
def picture(spp):
    cycles(spp, 6); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.view_settings.view_transform = 'Raw'; f = tempfile.mktemp('.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); return denoise(a.reshape(h, w, 4)[..., :3])
def jpg(a, path, ex):
    v = a[::-1] * ex; v = (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14); b = (np.clip(v, 0, 1) ** (1 / 2.2) * 255).astype('u1'); f = tempfile.mktemp('.raw'); b.tofile(f)
    subprocess.run(['python3', '-I', '-c', 'import sys;from PIL import Image;f,w,h,p=sys.argv[1:];Image.frombytes("RGB",(int(w),int(h)),open(f,"rb").read()).save(p,quality=90)', f, str(a.shape[1]), str(a.shape[0]), path], check=True, env=_clean_env()); os.remove(f); say('picture', path)
if LOOKDIR:
    os.makedirs(LOOKDIR, exist_ok=True); V = {'corner': ((17.5, 3.0, -6), (8, 5.2, -22), 20), 'tvm': ((14.2, 2.9, -19.6), (15.4, 1.9, -25), 26), 'high': ((9, 4.5, 15), (20, 15, -6), 18), 'plat': ((40, 11.6, 6), (33.5, 10.6, -20), 20), 'gallery': ((3, 11.6, -14.6), (20, 9.4, -20), 20), 'in': ((24, 3.0, 21), (12, 4.6, -20), 20), 'desk': ((21, 2.9, -14.6), (24.5, 3, -25), 20), 'bench': ((9.5, 2.9, 13.5), (17, 1.0, 7), 24), 'up': ((13, 3.2, 21.5), (26, 5.2, 1), 20), 'upside': ((9, 3.2, -3), (26, 4.6, 5), 22), 'upunder': ((21, 3, -16), (27, 5, -2), 22), 'uptop': ((29.5, 12, -11.3), (23, 9, 6), 18), 'south': ((20, 2.9, -13), (12, 6, 20), 18)}
    for n in os.environ.get('VIEWS', 'in,in@n').split(','): night = n.endswith('@n'); a, b, l = V[n.split('@')[0]]; shine(0 if night else SKY * .55, 0 if night else SUN * .55, 1 if night else 0); camera(a, b, l); jpg(picture(SPP), f"{LOOKDIR}/{n.replace('@', '-')}.jpg", .5 if not night else .8)
    sys.exit(0)

# --- the bake: every piece its place in one picture; small things take the light of what is beside them
FINE = {'paving': .11, 'tactile': .11, 'plaster': .06, 'steel': .03, 'terrazzo': .03, 'dark': .03, 'travertine': .036, 'oak': .024, 'seat': .024, 'bronze': .036, 'board': .08}; fine = 2048 / SIZE
for (x0, x1), L in ROWS.items(): strip_on('slats%.2f,%.2f' % (x0, x1), 'oak', L, x0, x1, (0, -1, 0))
SH, px = {}, {k: m.copy() for k, m in mats.items()}
for name, q in ON.items():
    V, F, K_ = [], [], []
    for k, c in q['polys']: F.append(tuple(range(len(V), len(V) + len(c)))); V += [(x * U, -z * U, y * U) for x, y, z in c]; K_.append(k)
    if not F: continue
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); lk = Vector((q['look'][0], -q['look'][2], q['look'][1])); kinds = sorted(set(K_)); ax = max(range(3), key=lambda i: abs(lk[i])); two = [i for i in range(3) if i != ax]
    for k in kinds: px[k].name = 'px:' + k; me.materials.append(px[k])
    for f, k in zip(me.polygons, K_): f.material_index = kinds.index(k); f.normal.dot(lk) < 0 and f.flip()
    me.update(); uv = me.uv_layers.new(name='UVMap').data
    for l in me.loops: c = me.vertices[l.vertex_index].co; uv[l.index].uv = (c[two[0]], c[two[1]])
    o['k'] = kinds[0]; o['fine'] = max(FINE[k] for k in kinds) if name != 'floor' else FINE['terrazzo']; SH[name] = (o, two)
    if name.startswith('slats'): o['fine'] = .045
    if name.startswith('bench'): o['fine'] = .028
lost = {o['on'] for o in T if o.get('on')} - set(SH); assert not lost, lost
LYING, FREE = [o for o in T if o.get('on')], [o for o in T if not o.get('on')]
while True:
    own, small, A = [], [], Atlas(SIZE, 5)
    for o in FREE:
        d = np.sort(np.array(o.dimensions)); (own if o.get('own') else small if o['k'] in ('brass', 'black', 'lamp') or o['how'] == 'small' or d[2] < .16 or (d[1] < .06 and d[2] < .5) or (o['k'] in ('oak', 'seat') and d[1] < .03) else own).append(o)
    for o in own + [o for o, _ in SH.values()]: A.add(o, o.get('fine', FINE.get(o['k'], .03)) * fine, 'sheet' if o.get('how') == 'round' else 'box')
    q = A.pack(); say('fine %.2f' % fine, 'own', len(own), 'sheets', len(SH), 'small', len(small), 'sides', len(A.R), 'used', q)
    if q: break
    fine *= 1.05
borrow([o for o in small if not o.get('by')], own + [o for o, _ in SH.values()])
for o in small:   # (rails and posts round the open edges take the light of the floor a step in: at their own feet the floor is covered, and black)
    if o.get('by'): m = Matrix.Translation((o['by'][0] * U, -o['by'][1] * U, 0)); o.data.transform(m); borrow([o], [SH['floorup'][0]]); o.data.transform(m.inverted())
for o in LYING:   # (its place on the sheet: the sheet's own, along its two sides)
    S_, two = SH[o['on']]; me = S_.data; a = np.array([[me.vertices[l.vertex_index].co[i] for i in two] + [1] for l in me.loops]); b = np.array([l.uv[:] for l in me.uv_layers['UVLight'].data]); M_ = S_.get('M'); M_ = np.array(M_).reshape(3, 2) if M_ is not None else np.linalg.lstsq(a, b, rcond=None)[0]; S_['M'] = M_.ravel().tolist()
    lo, hi = b.min(0), b.max(0); m2 = o.data; w = np.array([[m2.vertices[l.vertex_index].co[i] for i in two] + [1] for l in m2.loops]); m2.uv_layers.new(name='UVLight', do_init=False).data.foreach_set('uv', np.clip(w @ M_, lo, hi).ravel().astype('f'))
for o in T: o.data.shade_smooth() if o['soft'] else None
def one(objs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); return bpy.context.view_layer.objects.active
TOP_ = one(LYING); TOP_.hide_render = True; O = one(FREE + [o for o, _ in SH.values()]); sound(O, SIZE, .026 * fine)
rng = lambda a: float(np.quantile(a, .9985)) * 1.05
shine(day=SKY, matt=True); day = bake(O, SIZE, SPP); shine(sunny=SUN, matt=True); day = denoise(day + bake(O, SIZE, SPP, ('INDIRECT',))); RD = rng(day); write(day, OUT + '/inside-day.webp', RD, 95)
shine(night=1, matt=True); night = denoise(bake(O, SIZE, SPP)); RN = rng(night); write(night, OUT + '/inside-night.webp', RN, 95)
EYE, R = (CX, 4.4, 3), []
for n, s in (('day', dict(day=SKY)), ('night', dict(night=1))): shine(**s); camera(EYE, (CX, 4.4, -9), size=(1024, 512), pano=True); a = picture(32); r = min(24, float(np.quantile(a, .999))); R.append(r); write(a, OUT + f'/inside-round-{n}.webp', r, 88)
np.save(os.path.join(tempfile.gettempdir(), 'station-day.npy'), day); np.save(os.path.join(tempfile.gettempdir(), 'station-night.npy'), night)
bm = bmesh.new(); bm.from_mesh(O.data); gone = {i for i, m in enumerate(O.material_slots) if m.material.name.startswith('px:')}; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in gone], context='FACES'); bm.to_mesh(O.data); bm.free(); TOP_.hide_render = False; O = one([O, TOP_]); bpy.ops.object.material_slot_remove_unused()
bpy.ops.object.select_all(action='DESELECT'); O.select_set(True); bpy.context.view_layer.objects.active = O; O.name = 'inside'; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
sc['kelo'] = json.dumps({'day': round(RD, 4), 'night': round(RN, 4), 'round': [round(r, 4) for r in R], 'eye': EYE})
bpy.ops.export_scene.gltf(filepath=OUT + '/inside.glb', export_format='GLB', use_selection=True, export_yup=True, export_extras=True, export_cameras=False, export_lights=False, export_image_format='NONE')
subprocess.run(['node', os.path.join(HERE, 'slim.mjs'), OUT + '/inside.glb'], check=True, env=_clean_env())
subprocess.run(['python3', '-I', os.path.join(HERE, 'after.py'), tempfile.gettempdir()], check=True, env=_clean_env())   # (specks on narrow bronze, the rails' ends)
say('done', 'triangles', sum(len(p.vertices) - 2 for o in bpy.context.selected_objects for p in o.data.polygons), 'note', sc['kelo'])
