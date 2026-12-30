# LA Station's hall, after the owner's drawing "LA STATION, MAIN TRANSIT PLAZA" (docs/design/la/la-station-studio-concept.jpg).
# Original work, CC0. Run: blender -b --python tools/blender/la-station/hall.py
#
# Drawn in game units (1.6 = 1 m; kb's U makes real metres of them). x east (0 = the glass front on the street side),
# y up (0 = the street), z south (0 = the hall's middle). js/lamap.js puts it at the hall's plan; the numbers both share
# are in tools/blender/la-station/plan.json, which js/lamap.js LA_HALL repeats and tests/la-station-look.test.js compares.
#
# Sizes against the people in the drawing (1.75 m): the low end 8.3 m, the peak over the south-west corner 13.6 m, the
# canopy 4.6 m, its letters 1.5 m, posts every 5.3 m, mullions every 0.67 m (est., read off the drawing).
import bpy, bmesh, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'buildings'))
import kb
ROOT = os.path.join(HERE, '..', '..', '..')
P = json.load(open(os.path.join(HERE, 'plan.json')))
L, D, FY = P['len'], P['deep'], P['floor']
H2 = L / 2
kb.reset(1 / 1.6)

steel = kb.mat('st:steel', 0x4b4462, 0.42, 0.6)       # violet-grey structure
mull = kb.mat('st:mullion', 0x2c2b38, 0.45, 0.6)      # slim dark mullions
glass = kb.mat('st:glass', 0x9fb4c4, 0.05, 0.3, alpha=0.3)
white = kb.mat('st:white', 0xefebe4, 0.6)
joint = kb.mat('st:joint', 0xb9b4ac, 0.7)
roof = kb.mat('st:roof', 0xd9d4cc, 0.5, 0.3)
soffit = kb.mat('st:soffit', 0xc79f72, 0.6)
lampm = kb.mat('st:lamp', 0xfff3da, 0.4)
letter = kb.mat('st:letters', 0xfaf6ee, 0.5)
stone = kb.mat('st:stone', 0x9b958b, 0.85)
wood = kb.mat('st:wood', 0x8a6242, 0.7)

def raw(part, verts, faces, m, recalc=False):
    me = bpy.data.meshes.new('r')
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new(kb._g2b(*v)) for v in verts]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('r', me)
    o.data.materials.append(m)
    return kb._link(o, part)

def bar(part, a, b, w, h, m, up=(0, 1, 0)):
    """A straight bar from a to b (game points), w wide across, h deep along `up`'s side."""
    ax = [b[i] - a[i] for i in range(3)]; l = math.sqrt(sum(c * c for c in ax)); ax = [c / l for c in ax]
    if abs(sum(ax[i] * up[i] for i in range(3))) > 0.95:
        up = (0, 0, 1)
    s = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]]
    k = math.sqrt(sum(c * c for c in s)); s = [c / k for c in s]
    u = [s[1] * ax[2] - s[2] * ax[1], s[2] * ax[0] - s[0] * ax[2], s[0] * ax[1] - s[1] * ax[0]]
    v = []
    for p in (a, b):
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v.append([p[c] + s[c] * i * w / 2 + u[c] * j * h / 2 for c in range(3)])
    return raw(part, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, True)

# --- the roof's line -----------------------------------------------------------------------------------------
RN, RS = -H2 - P['roofNorth'], H2 + P['roofSouth']      # its ends
TH = P['roofThick']
def top(z):
    t = max(0.0, min(1.0, (z - RN) / (RS - RN)))
    return P['roofLow'] + (P['roofHigh'] - P['roofLow']) * (0.35 * t + 0.65 * t ** 1.8)
def under(z):
    return top(z) - TH
RX0, RX1 = -P['eave'], D + 0.2
SOLID_END = H2 + 1.2                                     # the closed roof ends just past the south glass, the trellis goes on

def sweep(part, x0, x1, z0, z1, yt, yb, m, n):
    """A slab that follows the roof's line: yt(z), yb(z) its top and bottom."""
    v, f = [], []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        v += [(x0, yb(z), z), (x1, yb(z), z), (x1, yt(z), z), (x0, yt(z), z)]
    for i in range(n):
        a, b = i * 4, i * 4 + 4
        for j in range(4):
            k = (j + 1) % 4
            f.append((a + j, a + k, b + k, b + j))
    f += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
    return raw(part, v, f, m, True)

sweep('roof', RX0, RX1, RN, SOLID_END, top, lambda z: top(z) - 0.22, roof, 36)
sweep('roof', RX0 + 0.12, RX1, RN + 0.12, SOLID_END, lambda z: top(z) - 0.22, lambda z: under(z) + 0.12, steel, 36)
sweep('roof', RX0 + 0.5, RX1 - 0.1, RN + 0.5, SOLID_END - 0.02, lambda z: under(z) + 0.12, under, soffit, 36)
# standing seams on the roof, 1.2 m apart
for i in range(1, 18):
    x = RX0 + (RX1 - RX0) * i / 18
    sweep('roof', x - 0.03, x + 0.03, RN + 0.05, SOLID_END - 0.05, lambda z: top(z) + 0.07, lambda z: top(z) - 0.02, roof, 24)
# ribs under the soffit, on the posts' lines, and the long lamps between them (inside the glass)
BAYS = P['bays']
postz = [-H2 + L * i / BAYS for i in range(BAYS + 1)]
for z in postz[1:-1]:
    kb.box('roof', D - 0.3, 0.5, 0.35, D / 2, under(z) - 0.2, z, steel)
for i in range(BAYS):
    z = (postz[i] + postz[i + 1]) / 2
    for x in (6.2, 15.4, 24.6):
        kb.box('lamps', 5.6, 0.10, 0.34, x, under(z) - 0.42, z, lampm)
        for dx in (-2.4, 2.4):
            kb.box('lamps', 0.05, 0.5, 0.05, x + dx, under(z) - 0.15, z, mull)
# small round lamps under the eave, along the front
for i in range(1, BAYS):
    z = -H2 + L * (i + 0.5) / BAYS
    kb.cyl('lamps', 0.22, 0.06, -1.9, under(z) - 0.03, z, lampm, verts=14)

# --- the trellis: an open steel grid that carries the roof's line on to the south ------------------------------
TZ0, TZ1 = SOLID_END - 0.1, RS
def edge(x, w, h=0.8, z0=TZ0, z1=TZ1, drop=0.0, n=8):
    sweep('trellis', x - w / 2, x + w / 2, z0, z1, lambda z: top(z) - drop, lambda z: top(z) - drop - h, steel, n)
TX1 = P['trellisEast']                                    # (it reaches on east over the end of the platform)
edge(RX0 + 0.3, 0.6, 1.0)
edge(TX1 - 0.3, 0.6, 1.0)
for i in range(1, 5):
    edge(RX0 + (TX1 - RX0) * i / 5, 0.42, 0.75, drop=0.1)
for i in range(4):
    z = TZ1 - 0.3 - (TZ1 - TZ0 - 0.6) * i / 3
    w, h = (0.6, 1.0) if i in (0, 3) else (0.34, 0.6)
    kb.box('trellis', TX1 - RX0 - 0.1, h, w, (RX0 + TX1) / 2, top(z) - h / 2 - (0 if i in (0, 3) else 0.12), z, steel)
# light bars laid over the grid, two in each panel: the sky stands between them
for i in range(5):
    for k in (1, 2):
        edge(RX0 + (TX1 - RX0) * (i + k / 3) / 5, 0.12, 0.2, drop=0.02)

# --- the columns that carry the overhang: the tall leaning one at the corner, a straight one behind ----------------
bz, tz = P['lean']['z0'], P['lean']['z1']
cx = P['lean']['x']
def taper(part, a, b, wa, wb, m):
    v = []
    for p, w in ((a, wa), (b, wb)):
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v.append((p[0] + i * w / 2, p[1], p[2] + j * w / 2))
    return raw(part, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, True)
taper('columns', (cx, 0.0, bz), (cx, top(tz) - 0.7, tz), 0.75, 1.05, steel)
kb.box('columns', 1.9, 0.5, 1.9, cx, 0.2, bz, stone)
sx, sz = P['back']['x'], P['back']['z']
kb.box('columns', 0.8, top(sz) - 0.6, 0.8, sx, (top(sz) - 0.6) / 2, sz, steel)
kb.box('columns', 1.7, 0.5, 1.7, sx, 0.2, sz, stone)

# --- the glass front (x = 0), round the south-west corner, the glass south end ------------------------------------
R = P['corner']
TR = [P['door']['h'] + FY, P['upper']]                     # transoms: over the doors, at the upper floor
BR = P['bridge']                                           # the footbridge comes in here (z0, z1, y0, y1)
DR = P['door']
MUL = 1.07
def run():
    """The front's line as points (x, z, kind): down the west side, round the corner, along the south end."""
    pts = []
    zc = H2 - R
    n = round((zc + H2) / MUL)
    for i in range(n + 1):
        pts.append((0.0, -H2 + (zc + H2) * i / n))
    for i in range(1, 11):
        a = math.pi / 2 * i / 10
        pts.append((R - R * math.cos(a), zc + R * math.sin(a)))
    n = round((D - R) / MUL)
    for i in range(1, n + 1):
        pts.append((R + (D - R) * i / n, H2))
    return pts
line = run()
doorz = (DR['z'] - DR['w'] / 2, DR['z'] + DR['w'] / 2)
def cut(a, b):
    """What of the strip between two mullions is left open: [(y0, y1), ...]"""
    if a[0] < 1e-6 and b[0] < 1e-6:
        zm = (a[1] + b[1]) / 2
        if doorz[0] < zm < doorz[1]:
            return [(0, FY + DR['h'])]
        if BR['z0'] - 0.1 < zm < BR['z1'] + 0.1:
            return [(BR['y0'], BR['y1'])]
    return []
def pane(a, b, y0, ya, yb):
    if ya - y0 < 0.03 and yb - y0 < 0.03:
        return
    raw('glass', [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], yb, b[1]), (a[0], ya, a[1])], [(0, 1, 2, 3)], glass)
# the mullions the door and the bridge stand between are moved to their edges
def snap(z, x):
    if x > 1e-6:
        return z
    for e in doorz + (BR['z0'], BR['z1']):
        if abs(z - e) < MUL / 2:
            return e
    return z
line = [(x, snap(z, x)) for x, z in line]
keep = []
for p in line:
    if not keep or math.hypot(p[0] - keep[-1][0], p[1] - keep[-1][1]) > 0.2:
        keep.append(p)
line = keep
FOOT = 0.45                                                # a stone foot under the glass
for a, b in zip(line, line[1:]):
    holes = cut(a, b)
    y = FOOT
    if not (holes and holes[0][0] == 0):
        bar('foot', (a[0], FOOT / 2, a[1]), (b[0], FOOT / 2, b[1]), 0.5, FOOT, stone)
    for h0, h1 in holes:
        if h0 > y:
            pane(a, b, y, h0, h0)
        y = h1
    pane(a, b, y, under(a[1]), under(b[1]))
    for t in TR:
        if not any(h0 < t < h1 - 0.05 for h0, h1 in holes):
            bar('frame', (a[0], t, a[1]), (b[0], t, b[1]), 0.22, 0.26, mull)
    for t in (12.6, 16.2):
        if t < min(under(a[1]), under(b[1])) - 1.2:
            bar('frame', (a[0], t, a[1]), (b[0], t, b[1]), 0.12, 0.12, mull)
for x, z in line:
    if x < 1e-6 and doorz[0] + 0.05 < z < doorz[1] - 0.05:
        y0, segs = 0, [(FY + DR['h'], under(z))]
    elif x < 1e-6 and BR['z0'] + 0.05 < z < BR['z1'] - 0.05:
        segs = [(FOOT, BR['y0']), (BR['y1'], under(z))]
    else:
        segs = [(FOOT, under(z))]
    for y0, y1 in segs:
        if y1 - y0 > 0.05:
            kb.box('frame', 0.24, y1 - y0, 0.09, x, (y0 + y1) / 2, z, mull, ry=0 if x < 1e-6 else math.pi / 2 if z > H2 - 1e-6 else math.atan2(z - (H2 - R), R - x) )
# the main posts
for z in postz:
    if z > H2 - R + 0.1 or doorz[0] - 0.4 < z < doorz[1] + 0.4 or BR['z0'] - 0.3 < z < BR['z1'] + 0.3:
        continue
    kb.box('frame', 0.55, under(z) + 0.1, 0.42, 0.42, (under(z) + 0.1) / 2, z, steel)
for x, z in ((0.35, H2 - R), (R, H2 - 0.35), (D - 0.3, H2 - 0.35), (R + (D - R) / 2, H2 - 0.35)):
    kb.box('frame', 0.5, under(z) + 0.1, 0.5, x, (under(z) + 0.1) / 2, z, steel)
for z in doorz:                                              # the door's jambs and head
    kb.box('frame', 0.5, FY + DR['h'] + 0.3, 0.3, 0, (FY + DR['h'] + 0.3) / 2, z + (0.15 if z > DR['z'] else -0.15), steel)
kb.box('frame', 0.5, 0.45, DR['w'] + 0.6, 0, FY + DR['h'] + 0.2, DR['z'], steel)
# the sliding leaves, stood open against the glass beside the doorway
for s in (-1, 1):
    zc = DR['z'] + s * (DR['w'] / 2 + 0.3 + DR['w'] / 4)
    w = DR['w'] / 2
    for dz in (-w / 2, w / 2):
        kb.box('frame', 0.1, DR['h'] - 0.1, 0.12, 0.36, FY + DR['h'] / 2, zc + dz, steel)
    for y in (FY + 0.1, FY + DR['h'] - 0.12):
        kb.box('frame', 0.1, 0.2, w, 0.36, y, zc, steel)
# shut doors either side under the canopy: heavier frames and bars, as drawn (four pairs)
for dz in (-10.2, -6.9, 6.9, 10.2):
    zc = DR['z'] + dz
    for e in (-1.55, 0, 1.55):
        kb.box('frame', 0.34, FY + DR['h'], 0.16, 0, (FY + DR['h']) / 2, zc + e, steel)
    for e in (-0.25, 0.25):
        kb.box('frame', 0.06, 0.9, 0.06, -0.24, 1.9, zc + e, mull)

# --- the solid north wall and the east side: white below the platform, glass above it with the way out to the platform
kb.box('walls', D, under(-H2) + 0.05, 0.35, D / 2, (under(-H2) + 0.05) / 2, -H2 + 0.175, white)
UD = P['upperDoor']                                         # (z0, z1 from the north wall, h)
PL = P['platform']
kb.box('walls', 0.35, PL - 0.05, L - 0.2, D - 0.175, (PL - 0.05) / 2, 0, white)
ez0, ez1 = -H2 + UD['z0'], -H2 + UD['z1']
def east(z0, z1, y0):
    n = max(1, round((z1 - z0) / MUL))
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
        raw('glass', [(D - 0.2, y0, a), (D - 0.2, y0, b), (D - 0.2, under(b), b), (D - 0.2, under(a), a)], [(0, 1, 2, 3)], glass)
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        kb.box('frame', 0.24, under(z) - y0, 0.09, D - 0.2, (under(z) + y0) / 2, z, mull)
east(-H2 + 0.35, ez0, PL); east(ez0, ez1, PL + UD['h']); east(ez1, H2 - 0.1, PL)
kb.box('frame', 0.4, 0.35, ez1 - ez0 + 0.5, D - 0.2, PL + UD['h'] + 0.1, (ez0 + ez1) / 2, steel)
for z in (ez0 - 0.12, ez1 + 0.12):
    kb.box('frame', 0.4, UD['h'], 0.25, D - 0.2, PL + UD['h'] / 2, z, steel)
kb.box('frame', 0.3, 0.3, L - 0.4, D - 0.2, PL + 0.1, 0, steel) if False else None

# --- the entrance canopy: flat, on five wedges, with the standing letters -------------------------------------------
C = P['canopy']
kb.box('canopy', C['x1'] - C['x0'], 0.32, C['z1'] - C['z0'], (C['x0'] + C['x1']) / 2, C['y'] - 0.16, (C['z0'] + C['z1']) / 2, steel)
kb.box('canopy', C['x1'] - C['x0'] - 0.5, 0.06, C['z1'] - C['z0'] - 0.5, (C['x0'] + C['x1']) / 2, C['y'] - 0.35, (C['z0'] + C['z1']) / 2, soffit)
kb.box('canopy', C['x1'] - C['x0'] - 0.2, 0.05, C['z1'] - C['z0'] - 0.2, (C['x0'] + C['x1']) / 2, C['y'] + 0.02, (C['z0'] + C['z1']) / 2, roof)
for i, z in enumerate(C['posts']):
    # a beam that deepens toward the wedge, and the wedge: 2.6 u wide at the top, 0.8 at the foot (in the plane across the front)
    v, f = [], []
    prof = [(C['x0'] + 0.35, C['y'] - 0.34), (0.1, C['y'] - 0.34), (0.1, C['y'] - 0.62), (C['px'] + 1.5, C['y'] - 1.15), (C['px'] + 0.42, 0.1), (C['px'] - 0.38, 0.1), (C['px'] - 1.1, C['y'] - 1.15), (C['x0'] + 0.35, C['y'] - 0.55)]
    n = len(prof)
    for s in (-0.27, 0.27):
        v += [(x, y, z + s) for x, y in prof]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)]
    raw('canopy', v, f, steel, True)
    kb.box('canopy', 1.3, 0.12, 0.95, C['px'], 0.17, z, stone)
for i in range(len(C['posts']) - 1):
    z = (C['posts'][i] + C['posts'][i + 1]) / 2
    for x in (C['x0'] + 2.2, C['x1'] - 2.6):
        kb.box('lamps', 0.36, 0.06, 2.6, x, C['y'] - 0.41, z, lampm)

# the letters: LA STATION, read from the street (looking east, north at the left: they run with +z). Two rows back to back,
# each one drawn from its own side only (the game's material is one-sided): from the street and from the gallery behind the
# glass alike they read the right way round
def word(part, text, h, x, y, z0, z1, face):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = text
    cu.font = bpy.data.fonts.load(P['font'])
    cu.extrude = 0.0
    cu.resolution_u = 4
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    a, b, lo, hi = min(xs), max(xs), min(ys), max(ys)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    k = h / (hi - lo)
    deep = 0.32
    vs, fs = [], []
    front = [(v.co.x, v.co.y) for v in bm.verts]
    bm.verts.index_update()
    n = len(front)
    def at(u, w, d):
        # u along the word 0..1, w its height; face -1: seen from the street (west), +1: from the hall (east)
        zz = z0 + (z1 - z0) * u if face < 0 else z1 - (z1 - z0) * u
        return (x + face * d, y + w, zz)
    for d in (deep, 0.0):
        vs += [at((p - a) / (b - a), (q - lo) * k, d) for p, q in front]
    for f in bm.faces:
        fs.append([v.index for v in f.verts])
    for e in bm.edges:
        if len(e.link_faces) == 1:
            l = e.link_loops[0]
            i, j = l.vert.index, l.link_loop_next.vert.index
            fs.append([j, i, i + n, j + n])
    bm.free()
    # (the word's own plane: +x along it, +y up, the outline's front toward the reader. In game axes along x up = the way to the
    # reader for both faces, so the faces' order stands)
    o = raw(part, vs, fs, letter)
    return (b - a) * k
W = P['letters']
wide = word('letters', 'LA STATION', W['h'], W['x'], C['y'] + 0.32, W['z0'], W['z1'], -1)
word('letters', 'LA STATION', W['h'], W['x'] + 0.12, C['y'] + 0.32, W['z0'], W['z1'], 1)
print('LETTERS natural width %.2f, laid %.2f' % (wide, W['z1'] - W['z0']))
kb.box('canopy', 0.3, 0.14, W['z1'] - W['z0'] + 0.6, W['x'] + 0.06, C['y'] + 0.25, (W['z0'] + W['z1']) / 2, steel)
for i in range(7):
    kb.box('canopy', 0.16, 0.16, 0.16, W['x'] + 0.06, C['y'] + 0.1, W['z0'] + (W['z1'] - W['z0']) * i / 6, steel)

# --- the white wing on the north: an upper storey that stands out over a glazed cafe front -------------------------------
G = P['wing']
gz0, gz1 = -H2 + G['z0'], -H2 + G['z1']
gl, gc = gz1 - gz0, (gz0 + gz1) / 2
gy0, gy1 = G['y0'], G['y1']
bz0, bz1 = gc - G['band'] / 2, gc + G['band'] / 2
by0, by1 = G['by0'], G['by1']
xf, xb = G['x0'], G['x1']
t = 0.4
def wbox(x0, x1, y0, y1, z0, z1, m, part='wing'):
    return kb.box(part, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, m)
wbox(xf, xf + t, gy0, by0, gz0, gz1, white); wbox(xf, xf + t, by1, gy1, gz0, gz1, white)
wbox(xf, xf + t, by0, by1, gz0, bz0, white); wbox(xf, xf + t, by0, by1, bz1, gz1, white)
wbox(xf + t, xb, gy0, gy1, gz0, gz0 + t, white); wbox(xf + t, xb, gy0, gy1, gz1 - t, gz1, white)
wbox(xb - t, xb, 0, gy1, gz0, gz1, white)
wbox(xf + t, xb - t, gy1 - 0.5, gy1 - 0.25, gz0 + t, gz1 - t, roof)
wbox(xf + 0.02, xb - 0.02, gy0 - 0.02, gy0 + 0.35, gz0 + 0.02, gz1 - 0.02, white)
wbox(xf - 0.06, xb + 0.06, gy1 - 0.02, gy1 + 0.16, gz0 - 0.06, gz1 + (0 if G['z1'] >= 0 else 0.06), steel)
# panel joints
for y in (gy0 + (gy1 - gy0) / 3, gy0 + (gy1 - gy0) * 2 / 3):
    for a, b in ((gz0, bz0), (bz1, gz1)) if by0 < y < by1 else ((gz0, gz1),):
        wbox(xf - 0.012, xf + 0.01, y - 0.03, y + 0.03, a, b, joint)
    wbox(xf, xb, y - 0.03, y + 0.03, gz0 - 0.012, gz0 + 0.01, joint)
for i in range(1, 5):
    z = gz0 + gl * i / 5
    for a, b in ((gy0, by0), (by1, gy1)) if bz0 < z < bz1 else ((gy0, gy1),):
        wbox(xf - 0.012, xf + 0.01, a, b, z - 0.03, z + 0.03, joint)
# the band of windows
raw('glass', [(xf + 0.2, by0, bz0), (xf + 0.2, by0, bz1), (xf + 0.2, by1, bz1), (xf + 0.2, by1, bz0)], [(0, 1, 2, 3)], glass)
for i in range(9):
    wbox(xf + 0.1, xf + 0.3, by0, by1, bz0 + (bz1 - bz0) * i / 8 - 0.05, bz0 + (bz1 - bz0) * i / 8 + 0.05, mull)
for y in (by0, by1):
    wbox(xf - 0.04, xf + 0.42, y - 0.07, y + 0.07, bz0 - 0.1, bz1 + 0.1, mull)
# a room behind them (floor, back wall, lamp), and the cafe below: glass front set back, counter, shelves, lamps
wbox(xf + t, xf + 7, gy1 - 0.9, gy1 - 0.8, bz0 - 1, bz1 + 1, white)
wbox(xf + 7, xf + 7.2, gy0 + 0.3, gy1 - 0.5, gz0 + t, gz1 - t, white)
for i in range(3):
    kb.box('lamps', 0.34, 0.08, 2.0, xf + 3.6, gy1 - 0.94, bz0 + (bz1 - bz0) * (i + 0.5) / 3, lampm)
gx = G['glassX']
n = round((gl - 0.8) / 1.6)
for i in range(n + 1):
    z = gz0 + 0.4 + (gl - 0.8) * i / n
    wbox(gx - 0.12, gx + 0.12, 0.45, gy0, z - 0.05, z + 0.05, mull)
raw('glass', [(gx, 0.45, gz0 + 0.4), (gx, 0.45, gz1 - 0.4), (gx, gy0, gz1 - 0.4), (gx, gy0, gz0 + 0.4)], [(0, 1, 2, 3)], glass)
wbox(gx - 0.2, gx + 0.2, 0, 0.45, gz0, gz1, stone); wbox(gx - 0.1, gx + 0.1, 3.9, 4.1, gz0 + 0.4, gz1 - 0.4, mull)
for z in (gz0 + 0.2, gz1 - 0.2):
    wbox(gx - 0.2, xb - t, 0, gy0, z - 0.2, z + 0.2, white)
wbox(gx, xb - t, 0.02, 0.32, gz0 + 0.4, gz1 - 0.4, stone)
wbox(xb - 4.2, xb - 3.0, 0.32, 1.96, gz0 + 3, gz1 - 3, wood); wbox(xb - 4.4, xb - 2.9, 1.96, 2.06, gz0 + 2.9, gz1 - 2.9, white)
for y in (2.2, 3.2, 4.2):
    wbox(xb - t - 0.6, xb - t, y, y + 0.08, gz0 + 3, gz1 - 3, wood)
for i in range(4):
    kb.box('lamps', 2.4, 0.07, 0.3, gx + 3.4, gy0 - 0.08, gz0 + gl * (i + 0.5) / 4, lampm)
for z in (gz0 + 1.2, gz1 - 1.2):                             # two slim posts under the front edge
    kb.box('wing', 0.4, gy0, 0.4, xf + 0.7, gy0 / 2, z, steel)

kb.finish(os.path.join(ROOT, 'assets', 'models', 'la-station', 'hall.glb'), {'what': 'LA Station hall', 'units': 'm'},
          None)
