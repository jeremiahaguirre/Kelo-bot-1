# LA Station's hall, after the owner's drawing "LA STATION, MAIN TRANSIT PLAZA" (docs/design/la/la-station-studio-concept.jpg).
# Original work, CC0. Run: blender -b --python tools/blender/la-station/hall.py
#
# Drawn in game units (1.6 = 1 m; kb's U makes real metres of them). x east (0 = the glass front on the street side),
# y up (0 = the street), z south (0 = the hall's middle). js/lamap.js puts it at the hall's plan; the numbers both share
# are in tools/blender/la-station/plan.json, which js/lamap.js LA_STATION_HALL repeats and tests/la-station-look.test.js compares.
#
# Sizes against the people in the drawing (1.75 m): the low end 9.4 m, the peak over the leaning column 15.4 m, the
# canopy 4.6 m, its letters 1.5 m, strong posts every 5.8 m with three large panes
# between them (the owner, 2026-12-30: "less thin beams in the windows").
import bpy, bmesh, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'buildings'))
sys.path.insert(0, HERE)
import kb
from stkit import raw, bar
import chandelier
ROOT = os.path.join(HERE, '..', '..', '..')
P = json.load(open(os.path.join(HERE, 'plan.json')))
L, D, FY = P['len'], P['deep'], P['floor']
H2 = L / 2
kb.reset(1 / 1.6)

steel = kb.mat('st:steel', 0x4b4462, 0.42, 0.6)       # violet-grey structure
frame = kb.mat('st:frame', 0x4c4a4f, 0.5, 0.3)        # the roof's frame and trellis: dark grey
mull = kb.mat('st:mullion', 0x2c2b38, 0.45, 0.6)      # slim dark mullions
glass = kb.mat('st:glass', 0x9fb4c4, 0.05, 0.3, alpha=0.3)
white = kb.mat('st:white', 0xefebe4, 0.6)
joint = kb.mat('st:joint', 0xb9b4ac, 0.7)
roof = kb.mat('st:roof', 0xd9d4cc, 0.5, 0.3)
deck = kb.mat('st:deck', 0xb9b6ae, 0.9)              # a welded membrane, as on LA's other flat roofs
soffit = kb.mat('st:soffit', 0xc9c7cc, 0.6)               # plain light grey
pane = kb.mat('st:pane', 0x6b5f66, 0.05, 0.3, alpha=0.75)
paneu = kb.mat('st:paneunder', 0x6b5f66, 0.05, 0.3, alpha=0.45)
lampm = kb.mat('st:lamp', 0xfff3da, 0.4)
letter = kb.mat('st:letters', 0xfaf6ee, 0.5)
stone = kb.mat('st:stone', 0x9b958b, 0.85)
bronzeglass = kb.mat('st:bronzeglass', 0x5a4434, 0.1, 0.1, alpha=0.6)      # the entrance roof's tinted glass
wood = kb.mat('st:wood', 0x8a6242, 0.7)

# --- the roof's line -----------------------------------------------------------------------------------------
RN, RS = -H2 - P['roofNorth'], H2 + P['roofSouth']      # its ends
TH = P['roofThick']
def top(z):
    """The sheet's sway (A-105): up a little at the north end, lowest over the north of the hall, up to the peak in the south."""
    d, lo = P['roofDip'], P['roofLow']
    if z < d:
        return lo + (P['roofUp'] - lo) * min(1.0, (d - z) / (d - RN)) ** 1.9
    return lo + (P['roofHigh'] - lo) * min(1.0, (z - d) / (RS - d)) ** 1.7
def under(z):
    return top(z) - TH
RX0 = -P['eave']
# The south end is one great curve: a half oval over the whole depth of the hall, met by the front and the east side without
# a corner (plan.json "bow": its middle cx, half its width a, how far it bows b, from z on)
BW = P['bow']; BC, BA, BB, BZ = BW['cx'], BW['a'], BW['b'], BW['z']
def bow(x, out=0.0):
    """How far south the curve reaches at x (out: a curve that much further out)."""
    return BZ + (BB + out) * math.sqrt(max(0.0, 1 - ((x - BC) / (BA + out)) ** 2))
def half(z, out=0.0):
    """Half the hall's width at z."""
    return BA if z <= BZ else (BA + out) * math.sqrt(max(0.0, 1 - ((z - BZ) / (BB + out)) ** 2))
def slab(part, xs, z0, zend, yt, yb, m, n):
    """The roof's sweep over the strips xs, each ending at its own zend(x)."""
    v, f, k = [], [], len(xs)
    for i in range(n + 1):
        for x in xs:
            z = z0 + (zend(x) - z0) * i / n
            v += [(x, yb(z), z), (x, yt(z), z)]
    at = lambda i, j, up: (i * k + j) * 2 + up
    for i in range(n):
        for j in range(k - 1):
            for up in (0, 1):
                f.append((at(i, j, up), at(i + 1, j, up), at(i + 1, j + 1, up), at(i, j + 1, up)))
        for j in (0, k - 1):
            f.append((at(i, j, 0), at(i, j, 1), at(i + 1, j, 1), at(i + 1, j, 0)))
    for i in (0, n):
        for j in range(k - 1):
            f.append((at(i, j, 0), at(i, j + 1, 0), at(i, j + 1, 1), at(i, j, 1)))
    return raw(part, v, f, m, True)
def sweep(part, x0, x1, z0, z1, yt, yb, m, n):
    return slab(part, [x0, x1], z0, lambda x: z1, yt, yb, m, n)
off = lambda d: (lambda z: top(z) - d)
# The roof is one sheet, a rectangle from above, bent the long way (A-105). Its skin is dark tinted glass in a fine grid of panels
# (the game paints them, js/lastation.js laStationSkinPicture: bronze to amber, two broad strips of blue solar glass); three
# narrow strips of clear glass stand on kerbs over it; a service bay is let into it; toward the tracks a steel trellis of triangles
# with the glass flush in it. Edge all round: thick and pale, a thin dark line on top; the south edge one deep steel beam.
R = P['roof']; BAND, RE, NC, NR, SILL = R['band'], R['east'], R['cols'], R['rows'], R['sill']
gx = lambda c: RX0 + (RE - RX0) * c / NC
gzr = lambda k: RN + (RS - RN) * k / NR
EDGE = 0.45
def rim(x0, x1, z0, z1):
    sweep('band', x0, x1, z0, z1, off(0.16), off(TH), roof, 40)
sides = ((RX0, RX0 + EDGE), (RE - EDGE, RE))
for x0, x1 in sides:
    rim(x0, x1, RN, RS - 0.6)
    sweep('band', x0 - 0.06, x1 + 0.02, RN - 0.06, RS - 0.6, off(-0.03), off(0.16), frame, 40)
rim(RX0 + EDGE, RE - EDGE, RN, RN + EDGE)
sweep('band', RX0 + EDGE, RE - EDGE, RN - 0.06, RN + EDGE + 0.02, off(-0.03), off(0.16), frame, 1)
# (plain light grey beneath: along the street the whole length, and all of the north end's overhang)
sweep('band', RX0 + 0.05, BAND, RN + 0.05, RS - 0.6, off(TH - 0.03), off(TH + 0.03), soffit, 40)
sweep('band', BAND, RE - 0.05, RN + 0.05, -H2 + 0.3, off(TH - 0.03), off(TH + 0.03), soffit, 6)
def beamz(x, w, h, z0=RN + EDGE, z1=RS - 0.6, drop=SILL + 0.1):
    sweep('beams', x - w / 2, x + w / 2, z0, z1, off(drop), off(drop + h), frame, max(2, round((z1 - z0) / 3)))
def slant(a, b, w, d0, d1, part='beams'):
    """A bar from a to b (x, z) under the sheet, from d0 to d1 deep; its ends stand square to it, its top follows the sway."""
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); sx, sz = -dz / l * w / 2, dx / l * w / 2
    v = []
    for x, z in (a, b):
        for s, d in ((-1, d1), (-1, d0), (1, d0), (1, d1)):
            v.append((x + s * sx, top(z + s * sz) - d, z + s * sz))
    raw(part, v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], frame, True)
def beamx(z, w, h, x0, x1, drop=SILL + 0.11):
    slant((x0, z), (x1, z), w, drop, drop + h)
slant((RX0, RS - 0.3), (RE, RS - 0.3), 0.6, -0.03, TH + 0.25)  # the deep south beam
postz = P['posts']                                       # the front's strong posts, the last where the curve begins
bc0, bc1, br0, br1 = R['bay']; tc0, tc1, tr0, tr1 = R['trellis']
BX0, BX1, BZ0, BZ1 = gx(bc0), gx(bc1), gzr(br0), gzr(br1)     # the bay
TX0, TX1, TZ0, TZ1 = gx(tc0), gx(tc1), gzr(tr0), RS - 0.6     # the trellis
beamz(BAND + 0.25, 0.5, TH - SILL - 0.05, -H2)                  # between the closed strip and the glass: the leaning column carries it
beamz(BX0 - 0.25, 0.5, 0.95, -H2, TZ0); beamz(BX1 + 0.25, 0.5, 0.95, -H2, TZ0); beamz(30.6, 0.5, 0.95, -H2, TZ0)
for a, b in zip(postz, postz[1:] + [TZ0]):
    for k in range(3):
        z = a + (b - a) * k / 3
        if b == TZ0 and k == 2:
            continue
        w, h = (0.5, 0.95) if k == 0 else (0.28, 0.5)
        for x0, x1 in ((BAND + 0.5, BX0 - 0.5), (BX1 + 0.5, RE - EDGE)) if BZ0 - 0.3 < z < BZ1 + 0.3 else ((BAND + 0.5, RE - EDGE),):
            beamx(z, w, h, x0, x1)
# the trellis: main beams from the street side to the track side, bars aslant between them, all proud of the glass
NB, ND = 4, 10
tz = [TZ0 + (TZ1 - TZ0) * i / NB for i in range(NB + 1)]
for i, z in enumerate(tz[:-1]):
    slant((TX0, z), (TX1, z), 0.46, -0.16, 0.9)
for x in (TX0, TX1):
    sweep('beams', x - 0.23, x + 0.23, TZ0 - 0.23, TZ1, off(-0.14), off(0.9), frame, 6)
for i in range(NB):
    for j in range(ND):
        x0, x1 = TX0 + (TX1 - TX0) * j / ND, TX0 + (TX1 - TX0) * (j + 1) / ND
        up = (i + j) % 2
        slant((x0, tz[i + 1] if up else tz[i]), (x1, tz[i] if up else tz[i + 1]), 0.24, -0.1, 0.34)
for z in tz[1:-1]:                                           # the strips beside it: bars on the same lines
    beamx(z, 0.28, 0.5, BAND + 0.5, TX0); beamx(z, 0.28, 0.5, TX1, RE - EDGE)
# the skin, panel by panel (the panels' own places are the picture's); from beneath one tinted sheet
within = lambda q, c, k: q[0] <= c < q[1] and q[2] <= k < q[3]
def cells(part, want, d, m, up=True):
    v, f, at = [], [], {}
    def p(c, k):
        if (c, k) not in at:
            x = min(max(gx(c), RX0 + 0.02), RE - 0.02); z = min(max(gzr(k), RN + 0.02), RS - 0.02)
            at[(c, k)] = len(v); v.append((x, top(z) - d, z))
        return at[(c, k)]
    for k in range(NR):
        for c in range(NC):
            if want(c, k):
                q = (p(c, k), p(c, k + 1), p(c + 1, k + 1), p(c + 1, k)); f.append(q if up else q[::-1])
    raw(part, v, f, m)
cells('bentskin', lambda c, k: not within(R['bay'], c, k) and not any(within(q, c, k) for q in R['vaults']), 0.0, pane)
cells('bentunder', lambda c, k: not within(R['bay'], c, k), SILL, paneu, False)
UP = 0.14                                                    # how high the clear strips stand
for q in R['vaults']:
    x0, x1, z0, z1 = gx(q[0]), gx(q[1]), gzr(q[2]), gzr(q[3]); n = q[3] - q[2]
    cells('bentvault', lambda c, k: within(q, c, k), -UP, pane)
    for a, b in ((x0 - 0.06, x0 + 0.06), (x1 - 0.06, x1 + 0.06)):
        sweep('band', a, b, z0 - 0.1, z1 + 0.1, off(-UP - 0.04), off(SILL - 0.02), roof, n)
    for a, b in ((z0 - 0.06, z0 + 0.06), (z1 - 0.06, z1 + 0.06)):
        sweep('band', x0 + 0.06, x1 - 0.06, a, b, off(-UP - 0.04), off(SILL - 0.02), roof, 1)
    for k in range(1, n):
        z = gzr(q[2] + k); sweep('band', x0, x1, z - 0.035, z + 0.035, off(-UP - 0.03), off(-UP + 0.06), frame, 1)
# the service bay: a tray let into the roof, its louvred walls stepping out of it toward the south, plant inside
tall = lambda z: 0.25 + 1.5 * (z - BZ0) / (BZ1 - BZ0)
sweep('bay', BX0, BX1, BZ0, BZ1, off(1.12), off(1.42), frame, 7)
def louvre(a, b, h0, h1, d):
    """A louvred screen from a to b (x, z): a back sheet, slats, posts; h0/h1 its height over the roof at the ends, d its foot under it."""
    (xa, za), (xb, zb) = a, b; l = math.hypot(xb - xa, zb - za); nx, nz = (zb - za) / l, -(xb - xa) / l
    def bar_(y0, y1, w, m, u0=0.0, u1=1.0, out=0.0):
        v = []
        for u in (u0, u1):
            x, z = xa + (xb - xa) * u, za + (zb - za) * u; base = top(z) - d; full = d + h0 + (h1 - h0) * u
            for s, y in ((-1, y0), (-1, y1), (1, y1), (1, y0)):
                v.append((x + nx * (s * w / 2 + out), base + (y if y0 >= 0 and m is not joint else y) * full, z + nz * (s * w / 2 + out)))
        raw('bay', v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m, True)
    bar_(0, 1, 0.1, mull)
    n = 9
    for i in range(n):
        bar_((i + 0.25) / n, (i + 0.8) / n, 0.26, joint)
    bar_(0.96, 1.03, 0.34, roof)
    m = max(1, round(l / 2.9))
    for i in range(m + 1):
        u = i / m; bar_(0, 1.02, 0.32, roof, max(0, u - 0.09 / l), min(1, u + 0.09 / l))
hs, hn = tall(BZ1), tall(BZ0)
louvre((BX0, BZ0), (BX0, BZ1), hn, hs, 1.12); louvre((BX1, BZ0), (BX1, BZ1), hn, hs, 1.12)
louvre((BX0, BZ1), (BX1, BZ1), hs, hs, 1.12); louvre((BX0, BZ0), (BX1, BZ0), hn, hn, 1.12)
mz = BZ0 + (BZ1 - BZ0) * 0.62
louvre((BX0 + 0.2, mz), (BX1 - 0.2, mz), 0.35, 0.35, 1.12)       # (a lower screen across it)
for x, z, w, h, l in ((BX0 + 2.8, BZ0 + 6.0, 3.0, 1.5, 4.6), (BX1 - 3.0, BZ0 + 5.8, 3.0, 1.3, 3.8), (BX0 + 3.2, BZ1 - 3.6, 3.6, 1.6, 3.4), (BX1 - 2.6, BZ1 - 3.4, 2.4, 1.6, 2.4)):
    y = top(z) - 1.14
    b = top(z + l / 2) - 1.13                                    # (it stands on the bay's floor where that is highest, on a wedge along the slope: its corner showed under the hall's ceiling)
    kb.box('bay', w, y + h - b, l, x, (y + h + b) / 2, z, joint)
    sweep('bay', x - w / 2 + 0.05, x + w / 2 - 0.05, z - l / 2 + 0.05, z + l / 2 - 0.05, lambda _, b=b: b + 0.02, off(1.16), joint, 4)
    kb.cyl('bay', min(w, l) * 0.36, 0.14, x, y + h + 0.06, z, mull, verts=14)

# the chandeliers hang in a row under the long beam by the bay (the last under the trellis' first cross beam). The model has the middle
# one; the game lays the other two, k times its size, from their own beams
CH = P['chandeliers']
chandelier.build('bentlight', (CH['x'], CH['y'][1], CH['z'][1]), CH['k'][1],
                 kb.mat('st:bronze', 0x5b4430, 0.38, 0.8), kb.mat('st:brass', 0xb8893f, 0.28, 0.9), kb.mat('st:shade', 0xffe9c4, 0.4))
for z, y, d in zip(CH['z'], CH['y'], (1.15, 1.15, 0.9)):       # (y: the underside of the beam there)
    assert abs(top(z) - d - y) < 0.002, 'chandelier at %.2f: the beam ends at %.3f' % (z, top(z) - d)

# --- the columns that carry the overhang: the tall leaning one at the corner, a straight one behind ----------------
bz, tpz = P['lean']['z0'], P['lean']['z1']
cx, tx = P['lean']['x'], P['lean']['x1']
def taper(part, a, b, wa, wb, m):
    v = []
    for p, w in ((a, wa), (b, wb)):
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            v.append((p[0] + i * w / 2, p[1], p[2] + j * w / 2))
    return raw(part, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, True)
taper('columns', (cx, 0.0, bz), (tx, top(tpz) - 0.95, tpz), 0.75, 0.9, steel)
kb.box('columns', 1.9, 0.5, 1.9, cx, 0.2, bz, stone)
sx, sz = P['back']['x'], P['back']['z']
sy = top(sz) - 0.45
kb.box('columns', 0.8, sy, 0.8, sx, sy / 2, sz, steel)
kb.box('columns', 1.7, 0.5, 1.7, sx, 0.2, sz, stone)

q = R['post']                                                # the thin one in the north, off the white wing's roof
taper('columns', (q['x'], P['wing']['y1'] - 1.0, q['z0']), (q['x'], top(q['z1']) - TH + 0.02, q['z1']), 0.42, 0.42, steel)

# --- the glass front (x = 0) and the south end, one great curve from the main post round to the platform ------------------------------------
TR = [P['door']['h'] + FY, P['upper']]                     # transoms: over the doors, at the upper floor
BR = P['bridge']                                           # the footbridge comes in here (z0, z1, y0, y1)
DR = P['door']
PANES = 3                                                  # to a bay, front and curve alike
FOOT = 0.45                                                # a stone foot under the glass
HEAD = 0.7                                                 # the head beam, bent with the glass
doorz = (DR['z'] - DR['w'] / 2, DR['z'] + DR['w'] / 2)
# the front: straight, three large panes to a bay. Their bars stand where something stands below them: on the footbridge's side,
# over the frames of the shut doors, on the edges of the doorway
front = [postz[0], BR['z0'], (BR['z0'] + BR['z1']) / 2, postz[1], DR['z'] - 13.95, DR['z'] - 10.75, postz[2], (postz[2] + doorz[0]) / 2, *doorz, DR['z'] + 4.95, DR['z'] + 8.125, postz[4]]
def cut(a, b):
    """What of the strip between two mullions is left open: [(y0, y1), ...]"""
    zm = (a + b) / 2
    return [(0, FY + DR['h'])] if doorz[0] < zm < doorz[1] else [(BR['y0'], BR['y1'])] if BR['z0'] < zm < BR['z1'] else []
def hoop(part, pts, w, y0, y1, m, inset=0.0):
    """A bar bent along pts [(x, z, nx, nz)], w deep across the glass, from y0(z) to y1(z)."""
    v, f = [], []
    for x, z, nx, nz in pts:
        for d, y in ((w / 2, y0), (w / 2, y1), (-w / 2, y1), (-w / 2, y0)):
            q = d - inset
            v.append((x + nx * q, y(z), z + nz * q))
    n = len(pts)
    for i in range(n - 1):
        for j in range(4):
            f.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))
    f += [(0, 1, 2, 3), (n * 4 - 1, n * 4 - 2, n * 4 - 3, n * 4 - 4)]
    return raw(part, v, f, m, True)
def level(y):
    return lambda z: y
def upright(part, x, z, nx, nz, w, d, y0, y1, m, inset=0.0):
    if y1 - y0 > 0.05:
        kb.box(part, w, y1 - y0, d, x - nx * inset, (y0 + y1) / 2, z - nz * inset, m, ry=math.atan2(nz, -nx))
for a, b in zip(front, front[1:]):
    holes, y = cut(a, b), FOOT
    pts = [(0.0, a, -1.0, 0.0), (0.0, b, -1.0, 0.0)]
    if not (holes and holes[0][0] == 0):
        hoop('foot', pts, 0.5, level(0), level(FOOT), stone)
    for h0, h1 in holes + [(None, None)]:
        if h0 is None or h0 > y:
            t = (under(a), under(b)) if h0 is None else (h0, h0)
            raw('glass', [(0, y, a), (0, y, b), (0, t[1], b), (0, t[0], a)], [(0, 1, 2, 3)], glass)
        y = h1
    for t, w, h in ((TR[0], 0.26, 0.26), (TR[1], 0.4, 0.42)):
        if t < min(under(a), under(b)) - 1.0 and not any(h0 < t < h1 - 0.05 for h0, h1 in holes):
            hoop('frame', pts, w, level(t - h / 2), level(t + h / 2), mull if h < 0.4 else steel)
hoop('frame', [(0.0, z, -1.0, 0.0) for z in front], 0.5, lambda z: under(z) - HEAD, lambda z: under(z) + 0.05, steel)
for z in front:
    segs = [(FOOT, under(z))]
    if doorz[0] + 0.05 < z < doorz[1] - 0.05:
        segs = [(FY + DR['h'], under(z))]
    elif BR['z0'] + 0.05 < z < BR['z1'] - 0.05:
        segs = [(FOOT, BR['y0']), (BR['y1'], under(z))]
    for y0, y1 in segs:
        upright('frame', 0.0, z, -1, 0, 0.24, 0.09, y0, y1, mull)
for z in postz[:-1]:                                         # the strong posts between the bays, a hand proud of the glass
    if abs(z - BR['z1']) < 0.1:
        z += 0.34                                            # (clear of the footbridge's side)
    if abs(z - doorz[1]) < 0.4:
        z = doorz[1] + 0.3
    if z < -H2 + 0.1:
        z += 0.3
    upright('frame', 0.0, z, -1, 0, 0.8, 0.6, 0, under(z) + 0.1, steel, 0.22)
# the curve: five bays of three panes; the glass itself is bent (ten faces a pane, shaded round), and the foot, the
# transoms and the head beam bend with it
CB, SEG = P['bowBays'], 10
fine = [math.pi * i / 4000 for i in range(4001)]
arc = [0.0]
for a, b in zip(fine, fine[1:]):
    arc.append(arc[-1] + math.hypot(BA * (math.cos(b) - math.cos(a)), BB * (math.sin(b) - math.sin(a))))
def along(u):
    """The point u (0..1) of the way round the curve, and the way out there: (x, z, nx, nz)."""
    i = min(range(len(arc)), key=lambda k: abs(arc[k] - u * arc[-1])); t = fine[i]
    nx, nz = -math.cos(t) / BA, math.sin(t) / BB; l = math.hypot(nx, nz)
    return (BC - BA * math.cos(t), BZ + BB * math.sin(t), nx / l, nz / l)
def lid(x, z):
    """How high the bent glass goes: to the closed band, and past it right up to the panes over it (no rain comes in)."""
    return under(z) + 0.02 if x < BAND + 0.3 else top(z) - SILL - 0.08
ring = [along(i / (CB * PANES * SEG)) for i in range(CB * PANES * SEG + 1)]
v = []
for x, z, _, _ in ring:
    v += [(x, FOOT, z), (x, lid(x, z), z)]
raw('bentglass', v, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(len(ring) - 1)], glass)
hoop('foot', ring, 0.5, level(0), level(FOOT), stone)
for t, w, h in ((TR[0], 0.26, 0.26), (TR[1], 0.4, 0.42)):
    hoop('frame', ring, w, level(t - h / 2), level(t + h / 2), mull if h < 0.4 else steel)
# (the head beam, bent with it: from the front's height it comes up close under the panes, as drawn)
lift = lambda z: min(1.0, max(0.0, (z - BZ) / 4.5)) ** 2
hoop('frame', ring, 0.55, lambda z: under(z) - HEAD - 0.1 + 0.45 * lift(z), lambda z: under(z) + 0.05 + 0.75 * lift(z), steel)
for i in range(CB * PANES + 1):
    x, z, nx, nz = ring[i * SEG]
    if i % PANES:
        upright('frame', x, z, nx, nz, 0.24, 0.09, FOOT, lid(x, z), mull)
    elif i < CB * PANES:
        k = 1.25 if i == 0 else 1.0                          # (the main post, where the front ends and the curve begins)
        upright('frame', x, z, nx, nz, 0.8 * k, 0.6 * k, 0, max(under(z) + 0.1, lid(x, z) - 0.25), steel, 0.22)
    else:
        upright('frame', x, z, nx, nz, 0.6, 0.6, 0, top(z) - 0.5, steel, 0.2)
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
for dz in (-12.4, -9.1, 6.5, 9.75):
    zc = DR['z'] + dz
    for e in (-1.55, 0, 1.55):
        kb.box('frame', 0.34, FY + DR['h'], 0.16, 0, (FY + DR['h']) / 2, zc + e, steel)
    for e in (-0.25, 0.25):
        kb.box('frame', 0.06, 0.9, 0.06, -0.24, 1.9, zc + e, mull)
        for y in (1.55, 2.25):                                # (its two brackets, from the middle post)
            kb.box('frame', 0.12, 0.05, 0.22, -0.2, y, zc + e * 0.7, mull)

# --- the solid north wall and the east side: white below the platform, glass above it with the way out to the platform
kb.box('walls', D, top(-H2) - TH + 0.05, 0.35, D / 2, (top(-H2) - TH + 0.05) / 2, -H2 + 0.175, white)
UD = P['upperDoor']                                         # (z0, z1 from the north wall, h)
PL = P['platform']
kb.box('walls', 0.35, PL - 0.05, BZ + H2 - 0.1, D - 0.175, (PL - 0.05) / 2, (BZ - H2) / 2, white)
ez0, ez1 = -H2 + UD['z0'], -H2 + UD['z1']
def east(z0, z1, y0):
    n = max(1, round((z1 - z0) / 3.1))
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
        raw('glass', [(D - 0.2, y0, a), (D - 0.2, y0, b), (D - 0.2, top(b) - 1.1, b), (D - 0.2, top(a) - 1.1, a)], [(0, 1, 2, 3)], glass)
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        kb.box('frame', 0.18, top(z) - 1.1 - y0, 0.065, D - 0.2, (top(z) - 1.1 + y0) / 2, z, mull)
east(-H2 + 0.35, ez0, PL); east(ez0, ez1, PL + UD['h']); UP = P['up']['door']; uz0, uz1 = UP['z'] - UP['w'] / 2, UP['z'] + UP['w'] / 2
east(ez1, uz0, PL); east(uz0, uz1, PL + UP['h']); east(uz1, BZ, PL)
for a, b, h in ((ez0, ez1, UD['h']), (uz0, uz1, UP['h'])):   # (the two ways out to the platform: a head beam that holds the sliding leaves, js/lastationway.js)
    kb.box('frame', 0.58, 0.35, b - a + 2.95, D - 0.29, PL + h + 0.175, (a + b) / 2, steel)
    for z in (a - 0.12, b + 0.12):
        kb.box('frame', 0.4, h, 0.25, D - 0.2, PL + h / 2, z, steel)

# --- the entrance's roof: thin, in folds as drawn (up from the north, down to the last wedge, and up again as a wing), ribs beneath,
# on five wedges, with the standing letters -------------------------------------------
C = P['canopy']
CX0, CX1, CZ0 = C['x0'], C['x1'], C['z0']
VX, VZ = C['point']; TPX, TPY, TPZ = C['tip']
CB_, FX = C['cut'], C['foldX']                            # where the street edge ends; the fold's place in the north
fx = lambda z: FX + (VX - FX) * (z - CZ0) / (VZ - CZ0)      # the fold runs from there to the last wedge
wy = lambda z: C['wall'] + (TPY - C['wall']) * max(0.0, (z - CB_) / (TPZ - CB_))
def cy(x, z):
    """How high the glass is at (x, z): level along the street, down to the fold, up again to the front of the hall."""
    f = fx(min(z, VZ))
    return C['y'] + (C['valley'] - C['y']) * (x - CX0) / (f - CX0) if x < f else C['valley'] + (wy(z) - C['valley']) * (x - f) / (TPX - f)
def west(z):
    return CX0 if z <= CB_ else CX0 + (VX - CX0) * (z - CB_) / (VZ - CB_) if z <= VZ else VX + (TPX - VX) * (z - VZ) / (TPZ - VZ)
def cbar(a, b, w, d0, d1, m=steel, part='canopy'):
    """A bar under the glass from a to b (x, z), straight, square ends."""
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); sx, sz = -dz / l * w / 2, dx / l * w / 2
    v = []
    for x, z in (a, b):
        y = cy(x, z)
        for s, d in ((-1, d1), (-1, d0), (1, d0), (1, d1)):
            v.append((x + s * sx, y - d, z + s * sz))
    return raw(part, v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m, True)
zs = sorted(set([CZ0 + (CB_ - CZ0) * i / 11 for i in range(12)] + [CB_ + (VZ - CB_) * i / 3 for i in range(1, 4)] + [VZ + (TPZ - VZ) / 2, TPZ]))
v, f = [], []
for z in zs:
    w, m = west(z), max(west(z), fx(min(z, VZ)))
    for x in (w, m, TPX):
        v.append((x, cy(x, z), z))
for i in range(len(zs) - 1):
    for j in (0, 1):
        q = [i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j]
        q = [k for n_, k in enumerate(q) if all(math.dist(v[k], v[o]) > 1e-4 for o in q[:n_])]
        if len(q) > 2:
            f.append(q)
raw('entryroof', v, f, bronzeglass)
def rib(z, w, d1):
    e, m = west(z), fx(min(z, VZ))
    if e < m - 0.05:
        cbar((e, z), (m, z), w, 0.02, d1); cbar((m, z), (TPX, z), w, 0.02, d1)
    else:
        cbar((e, z), (TPX, z), w, 0.02, d1)
for z in zs[1:-1]:
    if abs(z - CB_) > 0.1 and abs(z - VZ) > 0.1:
        rib(z, 0.09, 0.24)
cbar((fx(CZ0), CZ0), (VX, VZ), 0.12, -0.02, 0.3)                # the fold
FR = (-0.05, 0.42)                                            # the frame
cbar((CX0, CZ0 - 0.1), (CX0, CB_ + 0.05), 0.24, *FR, roof); cbar((CX0, CZ0 - 0.1), (CX0, CB_ + 0.05), 0.3, -0.11, -0.04)      # (pale along the street, a dark line on top)
cbar((CX0, CB_), (VX, VZ), 0.24, *FR); cbar((VX, VZ), (TPX, TPZ), 0.24, *FR)
cbar((CX0, CZ0), (fx(CZ0), CZ0), 0.24, *FR); cbar((fx(CZ0), CZ0), (TPX, CZ0), 0.24, *FR)
cbar((TPX, CZ0), (TPX, CB_), 0.2, *FR); cbar((TPX, CB_), (TPX, TPZ), 0.2, *FR)
for i, z in enumerate(C['posts']):
    # a beam that deepens toward the wedge, and the wedge: 2.6 u wide at the top, 0.8 at the foot (in the plane across the front)
    v, f, e, m = [], [], west(z) + 0.12, fx(z)
    prof = [(e, cy(e, z) - 0.04), (m, cy(m, z) - 0.04), (0.1, cy(TPX, z) - 0.04), (0.1, cy(TPX, z) - 0.42), (C['px'] + 1.5, C['valley'] - 0.85), (C['px'] + 0.42, 0.1), (C['px'] - 0.38, 0.1), (max(e, C['px'] - 1.1), C['valley'] - 0.85), (e, cy(e, z) - 0.42)]
    if prof[-2][0] <= e + 1e-6:
        prof.pop()
    n = len(prof)
    for s in (-0.24, 0.24):
        v += [(x, y, z + s) for x, y in prof]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)]
    raw('canopy', v, f, steel, True)
    kb.box('canopy', 1.3, 0.12, 0.95, C['px'], 0.17, z, stone)
for i in range(len(C['posts']) - 1):
    z = (C['posts'][i] + C['posts'][i + 1]) / 2
    for x in (-4.3, -2.0):                                       # (clear of the letters: a lamp behind them read like a dash)
        cbar((x, z - 1.3), (x, z + 1.3), 0.36, 0.3, 0.36, lampm, 'lamps')

# the letters: LA STATION, read from the street (looking east, north at the left: they run with +z). Two rows back to back,
# each one drawn from its own side only (the game's material is one-sided): from the street and from the gallery behind the
# glass alike they read the right way round
def word(part, text, h, x, y, z0, z1, face):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = text
    cu.font = bpy.data.fonts.load(P['font'])
    cu.extrude = 0.0
    cu.space_character, cu.space_word = 1.16, 1.5          # (air between the letters, a clear gap between the words)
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
    deep = 0.14                                          # (slim: 9 cm; at 20 cm they ran together from the side)
    vs, fs = [], []
    front = [(v.co.x, v.co.y) for v in bm.verts]
    bm.verts.index_update()
    n = len(front)
    def at(u, w, d):
        # u along the word 0..1, w its height; face -1: seen from the street (west), +1: from the hall (east)
        zz = z0 + (z1 - z0) * u if face < 0 else z1 - (z1 - z0) * u
        return (x + face * d, y(zz) + w, zz)
    for d in (deep, 0.0):
        vs += [at((p - a) / (b - a), (q - lo) * k, d) for p, q in front]
    for f in bm.faces:
        fs.append([v.index for v in f.verts])
    # (sides only on the street's row: those of the other showed between its letters, everything double)
    for e in bm.edges:
        if face < 0 and len(e.link_faces) == 1:
            l = e.link_loops[0]
            i, j = l.vert.index, l.link_loop_next.vert.index
            fs.append([j, i, i + n, j + n])
    bm.free()
    # (the word's own plane: +x along it, +y up, the outline's front toward the reader. In game axes along x up = the way to the
    # reader for both faces, so the faces' order stands)
    o = raw(part, vs, fs, letter)
    return (b - a) * k
W = P['letters']
wide = word('letters', 'LA STATION', W['h'], W['x'], lambda z: C['y'] + 0.32, W['z0'], W['z1'], -1)
word('letters', 'LA STATION', W['h'], W['x'] + 0.02, lambda z: C['y'] + 0.32, W['z0'], W['z1'], 1)
print('LETTERS natural width %.2f, laid %.2f' % (wide, W['z1'] - W['z0']))
kb.box('canopy', 0.3, 0.14, W['z1'] - W['z0'] + 0.6, W['x'] + 0.06, C['y'] + 0.25, (W['z0'] + W['z1']) / 2, steel)
for i in range(7):
    kb.box('canopy', 0.16, 0.36, 0.16, W['x'] + 0.06, C['y'] + 0.06, W['z0'] + (W['z1'] - W['z0']) * i / 6, steel)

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
wbox(xf + t, xb - t, gy1 - 1.05, gy1 - 0.8, gz0 + t, gz1 - t, deck)     # its flat roof behind a parapet of 0.5 m
wbox(xf + 0.02, xb - 0.02, gy0 - 0.02, gy0 + 0.35, gz0 + 0.02, gz1 - 0.02, white)
for a in ((xf - 0.06, xf + t + 0.06, gz0 - 0.06, gz1), (xb - t - 0.06, xb + 0.06, gz0 - 0.06, gz1), (xf + t + 0.06, xb - t - 0.06, gz0 - 0.06, gz0 + t + 0.06), (xf + t + 0.06, xb - t - 0.06, gz1 - t - 0.06, gz1)):
    wbox(a[0], a[1], gy1 - 0.02, gy1 + 0.16, a[2], a[3], steel)      # (a metal edge on the wall's top all round)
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
for i in range(4):
    wbox(xf + 0.1, xf + 0.3, by0, by1, bz0 + (bz1 - bz0) * i / 3 - 0.05, bz0 + (bz1 - bz0) * i / 3 + 0.05, mull)
for y in (by0, by1):
    wbox(xf - 0.04, xf + 0.42, y - 0.07, y + 0.07, bz0 - 0.1, bz1 + 0.1, mull)
# a room behind them (floor, back wall, lamp), and the cafe below: glass front set back, counter, shelves, lamps
wbox(xf + t, xf + 7, gy1 - 0.9, gy1 - 0.8, bz0 - 1, bz1 + 1, white)
wbox(xf + 7, xf + 7.2, gy0 + 0.3, gy1 - 0.5, gz0 + t, gz1 - t, white)
for i in range(3):
    kb.box('lamps', 0.34, 0.08, 2.0, xf + 3.6, gy1 - 0.94, bz0 + (bz1 - bz0) * (i + 0.5) / 3, lampm)
gx = G['glassX']
n = round((gl - 0.8) / 3.1)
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
