# LA Station's raised line, after the owner's drawing: violet steel girders on concrete piers, two platforms up there with
# their roofs, stairs with glass sides, the way down to the tunnel mouth. Original work, CC0.
# Run: blender -b --python tools/blender/la-station/line.py      (axes and origin as hall.py; numbers: plan.json "line")
# Real sizes: platform 5.6 m over the street, 1.10 m over the rail; risers 173 mm, treads 280 mm, stairs 2.25 m wide; glass
# sides 1.1 m; roofs 3.4 m over the platforms; girders 2.3 m deep, 2.7 m clear under them; the way down 6 in 100 along z.
import bpy, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from stkit import raw, bar, kb
P = json.load(open(os.path.join(HERE, 'plan.json')))
T = P['line']; PL = P['platform']; RAIL = T['rail']
kb.reset(1 / 1.6)
steel = kb.mat('st:steel', 0x4b4462, 0.42, 0.6)
girder = kb.mat('st:girder', 0x54407c, 0.45, 0.5)       # the drawing's violet
conc = kb.mat('st:concrete', 0xa39d93, 0.88)
cast = kb.mat('st:castwall', 0xaaa599, 0.88)              # the bank's and the mouth's walls: cast behind boards of 2.4 x 1.2 m
top_ = kb.mat('st:platform', 0xb4aea4, 0.85)
yellow = kb.mat('st:yellow', 0xf2c230, 0.8)
rail = kb.mat('st:rail', 0xb9bcc4, 0.35, 0.8)
glass = kb.mat('st:balustrade', 0xa9d2d6, 0.05, 0.2, alpha=0.32)
lampm = kb.mat('st:lamp', 0xfff3da, 0.4)
white = kb.mat('st:white', 0xefebe4, 0.6)
roofm = kb.mat('st:roof', 0xd9d4cc, 0.5, 0.3)
dark = kb.mat('st:dark', 0x0b0c0e, 0.95)
def B(part, x0, x1, y0, y1, z0, z1, m):
    return kb.box(part, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, m)

def raily(z):
    d = z - T['fallAt']
    if d <= 0: return RAIL
    e = T['ease']
    return RAIL - T['fall'] * (d * d / (2 * e) if d < e else d - e / 2)
def cx(x0, z):
    a = T['curveAt'] if 'curveAt' in T else 60.13
    k = max(0.0, min(1.0, (z - a) / (T['portal'] - a)))
    return x0 + (T['portalX'] - x0) * k * k * (3 - 2 * k)
A, Bt, C, D = T['tracks']
Z0, Z1, NZ = T['z0'], T['z1'], T['north']
SX0, SX1 = T['side']; IX0, IX1 = T['island']; NX = T['sideNarrow']; NZ1 = T['narrowAt']
EAST = D + 3.4

# --- platforms ---------------------------------------------------------------------------------------------------
def plat(x0, x1, z0, z1, web=0.15):                         # web: how far in the concrete ends where a girder stands before it
    B('platform', x0, x1, PL - 0.5, PL, z0, z1, top_)
    B('platform', x0 + web, x1 - 0.15, RAIL - 0.5, PL - 0.5, z0 + 0.05, z1 - 0.05, conc)
plat(SX0, SX1, Z0, NZ1); plat(NX, SX1, NZ1, Z1, 1.4); plat(IX0, IX1, Z0, Z1)
sb = T['stairB']; B('platform', sb['x0'], NX, PL - 0.5, PL, sb['z'], Z1, top_)
for z in (sb['z'] + 0.2, Z1 - 0.2):                         # the bridge out to the front stair, on violet beams
    B('girders', sb['x0'] + 0.1, NX + 0.3, PL - 1.6, PL - 0.03, z - 0.25, z + 0.25, girder)
B('girders', sb['x0'] + 0.5, sb['x1'] - 0.5, 0, PL - 1.6, sb['z'] + 1.3, Z1 - 1.3, girder)
sc = T['stairC']; plat(sc['x0'], SX0, sc['z'], sc['from'])
for x in (SX1 - 0.35, IX0 + 0.35, IX1 - 0.35):
    B('platform', x - 0.15, x + 0.15, PL, PL + 0.02, Z0, Z1, yellow)

# --- the deck and its girders ------------------------------------------------------------------------------------
DK = RAIL - 0.5                                            # under the ballast
GD = DK - 2.35                                             # the girders' underside
def girderRun(xf, zs, topf, part='girders', s=-1):
    """An edge girder along x = xf(z): a lip on top, a tall web leaning in underneath. s: which side is outward (-1 west)."""
    prof = lambda x, t, z: [(x + s * 0.55, t), (x + s * 0.55, t - 0.55), (x + s * 0.2, t - 0.75), (x - s * 0.55, GDz(z)), (x - s * 1.5, GDz(z)), (x - s * 1.5, t)]
    v, f = [], []
    for z in zs:
        v += [(x, y, z) for x, y in prof(xf(z), topf(z), z)]
    n = 6
    for i in range(len(zs) - 1):
        for j in range(n):
            k = (j + 1) % n
            f.append((i * n + j, i * n + k, i * n + n + k, i * n + n + j))
    f += [tuple(range(n)), tuple(range(len(zs) * n - 1, (len(zs) - 1) * n - 1, -1))]
    raw(part, v, f, girder, True)
    # stiffeners on the web, every 6 u
    acc = 0
    for a, b in zip(zs, zs[1:]):
        m = max(1, round((b - a) / 6))
        for q in range(m):
            z = a + (b - a) * (q + 0.5) / m; x = xf(z); t = topf(z); g = GDz(z)
            bar(part, (x + s * 0.24, t - 0.8, z), (x - s * 0.5, g + 0.05, z), 0.14, 0.14, girder)
def GDz(z):
    return raily(z) - 0.5 - 2.35
ptop = lambda z: PL - 0.5
def seq(a, b, st):
    n = max(1, math.ceil((b - a) / st)); return [a + (b - a) * i / n for i in range(n + 1)]
ramp = seq(Z1, T['bankAt'], 5.0)
rtop = lambda z: raily(z) + 0.25                            # (the lip stands beside the ballast)
girderRun(lambda z: SX0 + 0.55, [Z0, -P['len'] / 2], ptop); girderRun(lambda z: SX0 + 0.55, [P['bow']['z'] + 0.3, NZ1], ptop)
girderRun(lambda z: NX + 0.48, [NZ1, Z1], lambda z: PL - 0.03)     # (its lip is the platform's edge, as drawn)
girderRun(lambda z: cx(A, z) - 2.9, ramp, rtop)
girderRun(lambda z: A - 2.9, [NZ, Z0], rtop)
girderRun(lambda z: cx(D, z) + 2.9, [NZ, Z0, Z1] + ramp[1:], rtop, s=1)
for x in (47.5, 59.4, 68.0):                                 # inner girders, plain
    B('girders', x - 0.45, x + 0.45, GD, DK - 0.5, NZ + 0.2, Z1, girder)
def deckStrip(zs, xa, xb):
    v, f = [], []
    for z in zs:
        t = raily(z) - 0.5
        v += [(xa(z), t - 0.55, z), (xb(z), t - 0.55, z), (xb(z), t, z), (xa(z), t, z)]
    for i in range(len(zs) - 1):
        for j in range(4):
            k = (j + 1) % 4
            f.append((i * 4 + j, i * 4 + k, i * 4 + 4 + k, i * 4 + 4 + j))
    n = len(zs) * 4
    f += [(0, 1, 2, 3), (n - 1, n - 2, n - 3, n - 4)]
    raw('deck', v, f, conc, True)
deckStrip([Z0, NZ1], lambda z: SX0 + 0.6, lambda z: D + 2.9); deckStrip([NZ1, Z1], lambda z: NX + 1.6, lambda z: D + 2.9)
deckStrip([NZ, Z0], lambda z: A - 2.9, lambda z: D + 2.9)
deckStrip(ramp, lambda z: cx(A, z) - 2.9, lambda z: cx(D, z) + 2.9)
# the deck's end in the north, with its parapet
B('deck', A - 3.4, EAST, GD, RAIL + 1.5, NZ - 0.4, NZ, conc)
# parapets with a hand rail beside the ramp and in the north
def sideRail(xf, zs, topf, s):
    for a, b in zip(zs, zs[1:]):
        m = max(1, round((b - a) / 5))
        for q in range(m):
            p, r = a + (b - a) * q / m, a + (b - a) * (q + 1) / m
            pa, pb = (xf(p) + s * 0.35, topf(p), p), (xf(r) + s * 0.35, topf(r), r)
            bar('rails', (pa[0], pa[1] + 1.7, p), (pb[0], pb[1] + 1.7, r), 0.09, 0.09, rail)
            bar('rails', (pa[0], pa[1] + 0.9, p), (pb[0], pb[1] + 0.9, r), 0.05, 0.05, rail)
            kb.box('rails', 0.09, 1.7, 0.09, pa[0], pa[1] + 0.85, p, rail)
allr = seq(Z1, T['portal'] - 1.2, 5.0)
sideRail(lambda z: cx(A, z) - 2.9, allr, rtop, -1); sideRail(lambda z: cx(D, z) + 2.9, [NZ, Z0, Z1] + allr[1:], rtop, 1)
sideRail(lambda z: A - 2.9, [NZ, Z0], rtop, -1)

# --- piers: a round-cornered shaft that flares into its head, as drawn ---------------------------------------------
def pier(x, z, head, w=3.4):
    y1, prof = head, []
    v, f = [], []
    rings = [(0.0, 1.5, 1.5), (0.3, 1.5, 1.5), (0.3, 1.0, 1.0), (max(0.4, y1 - 2.0), 1.0, 1.0), (y1 - 0.5, w / 2 + 0.2, 1.25), (y1, w / 2 + 0.2, 1.25)]
    for y, a, b in rings:
        c = 0.3
        v += [(x + i, y, z + j) for i, j in ((-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c))]
    for r in range(len(rings) - 1):
        for j in range(8):
            k = (j + 1) % 8
            f.append((r * 8 + j, r * 8 + k, r * 8 + 8 + k, r * 8 + 8 + j))
    n = len(rings) * 8
    f += [tuple(range(8)), tuple(range(n - 1, n - 9, -1))]
    raw('piers', v, f, conc, True)
B('girders', 22.2, 23.8, 0, PL - 1.6, (sb['z'] + Z1) / 2 - 0.5, (sb['z'] + Z1) / 2 + 0.5, girder)       # half way along the bridge to the front stair
for z in (-68, -55, -41, -27, -13, 1, 15, 31, 46, 60):
    west = 39.6 if z > 14 or z < -50 else 33.6
    if z < -50: west = A - 1.6
    for x in (west, 53.4, 74.4):
        pier(x, z, GD, 3.6 if x == west else 5.0)
    B('piers', west - 0.6, 78.2, GD - 0.02, GD + 0.7, z - 0.7, z + 0.7, girder)
for z in (74, 86):
    a, d = cx(A, z), cx(D, z); h = GDz(z)
    for x in ((a - 0.6, d + 0.6) if d - a > 14 else ((a + d) / 2,)):
        pier(x, z, h, 4.2)
    B('piers', a - 1.8, d + 1.8, h - 0.02, h + 0.7, z - 0.7, z + 0.7, girder)
# the bank before the mouth: walls either side, filled between
zs = seq(T['bankAt'], T['portal'] + 0.4, 6.0)
v, f = [], []
for z in zs:
    a, d, t = cx(A, z) - 3.4, cx(D, z) + 3.4, raily(z)
    v += [(a, -0.4, z), (d, -0.4, z), (d, t + 0.25, z), (d - 0.5, t + 0.25, z), (d - 0.5, t - 0.5, z), (a + 0.5, t - 0.5, z), (a + 0.5, t + 0.25, z), (a, t + 0.25, z)]
for i in range(len(zs) - 1):
    for j in range(8):
        k = (j + 1) % 8
        f.append((i * 8 + j, i * 8 + k, i * 8 + 8 + k, i * 8 + 8 + j))
f += [(0, 1, 2, 3, 4, 5, 6, 7), tuple(range(len(zs) * 8 - 1, len(zs) * 8 - 9, -1))]
raw('bank', v, f, cast, True)

# --- the platforms' roofs: violet, on a row of posts with arms, long lamps under them ---------------------------------
RY = T['roof']
def canopy(x0, x1, z0, z1, px, RY=RY, posts=None):   # posts: where they stand, or evenly
    B('roofs', x0, x1, RY, RY + 0.28, z0, z1, steel)
    B('roofs', x0 + 0.1, x1 - 0.1, RY + 0.28, RY + 0.34, z0 + 0.1, z1 - 0.1, roofm)
    for x in (x0 + 0.2, x1 - 0.2):
        B('roofs', x - 0.2, x + 0.2, RY - 0.3, RY + 0.4, z0, z1, steel)
    n = max(1, round((z1 - z0 - 6) / 9)); posts = posts or [z0 + 3 + (z1 - z0 - 6) * i / n for i in range(n + 1)]; n = len(posts) - 1
    for i, z in enumerate(posts):
        # (rolled steel, 26 cm each way: two flanges and a web, on a plate held by four bolts, a plate under the roof)
        for s in (-1, 1): kb.box('roofs', 0.05, RY - PL - 0.1, 0.42, px + s * 0.185, (RY + PL) / 2, z, steel)
        kb.box('roofs', 0.32, RY - PL - 0.1, 0.036, px, (RY + PL) / 2, z, steel)
        kb.box('roofs', 0.64, 0.05, 0.64, px, PL + 0.025, z, steel); kb.box('roofs', 0.6, 0.05, 0.5, px, RY - 0.025, z, steel)
        for a in (-1, 1):
            for b in (-1, 1): kb.cyl('roofs', 0.042, 0.045, px + a * 0.26, PL + 0.07, z + b * 0.26, steel, verts=6); kb.cyl('roofs', 0.02, 0.09, px + a * 0.26, PL + 0.09, z + b * 0.26, steel, verts=6)
        for x in (x0 + 0.4, x1 - 0.4):
            a, b = (px + math.copysign(0.2, x - px), RY - 1.03, z), (x, RY - 0.1, z); up = lambda q, d: (q[0], q[1] + d, q[2])   # (its web and two flanges, and the plate it is bolted to the post with)
            bar('roofs', a, b, 0.036, 0.3, steel); bar('roofs', up(a, 0.14), up(b, 0.14), 0.26, 0.036, steel); bar('roofs', up(a, -0.14), up(b, -0.14), 0.26, 0.036, steel); kb.box('roofs', 0.04, 0.5, 0.34, px + math.copysign(0.225, x - px), RY - 1.0, z, steel)
        if i < n:
            zl = (z + posts[i + 1]) / 2
            for dx in ((-0.25, 0.25) if x1 - x0 < 13 else (-0.27, 0.27)):
                # (a housing of painted steel with its two ends, in it a rounded shade of milk glass that stands a little out)
                x = px + (x1 - x0) * dx; kb.box('roofs', 0.34, 0.1, 4.7, x, RY - 0.09, zl, steel); q = [(-0.12, 0), (-0.1, -0.045), (-0.05, -0.075), (0.05, -0.075), (0.1, -0.045), (0.12, 0)]
                raw('lamps', [(x + a, RY - 0.139 + b, zl + e) for e in (-2.24, 2.24) for a, b in q], [(i, i + 1, i + 7, i + 6) for i in range(5)] + [tuple(range(6)), tuple(range(6, 12))[::-1]], lampm, True)
                for e in (-1, 1): kb.box('roofs', 0.3, 0.1, 0.06, x, RY - 0.18, zl + e * 2.27, steel)
canopy(31.3, SX1 + 0.5, Z0 + 0.5, T['roofTo'], 34.2, T['roofSide'], T['postsSide'])         # (it passes under the hall's roof; no post before the hall's two doors)
canopy(IX0 - 0.5, IX1 + 0.5, Z0 + 0.5, Z1 - 1.0, (IX0 + IX1) / 2)

# --- glass sides 1.1 m high with a steel hand rail -------------------------------------------------------------------
def fence(x0, z0, x1, z1, y0=PL, y1=None, every=2.2):
    y1 = y0 if y1 is None else y1
    l = math.hypot(x1 - x0, z1 - z0)
    if l < 0.15: return
    raw('sides', [(x0, y0 + 0.12, z0), (x1, y1 + 0.12, z1), (x1, y1 + 1.68, z1), (x0, y0 + 1.68, z0)], [(0, 1, 2, 3)], glass)
    bar('rails', (x0, y0 + 1.72, z0), (x1, y1 + 1.72, z1), 0.13, 0.1, rail)
    n = max(1, round(l / every))
    for i in range(n + 1):
        k = i / n
        kb.box('rails', 0.08, 1.75, 0.08, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 0.85, z0 + (z1 - z0) * k, rail)
H = P['len'] / 2
sa, sb = T['stairA'], T['stairB']
fence(SX0 + 0.1, Z0 + 0.1, SX0 + 0.1, sc['z']); fence(SX0 + 0.1, sc['from'], SX0 + 0.1, -H - 0.2)
fence(SX0 + 0.1, P['bow']['z'] + 0.5, SX0 + 0.1, NZ1); fence(sa['x1'], NZ1 - 0.1, NX, NZ1 - 0.1)
fence(NX + 0.1, NZ1, NX + 0.1, sb['z'], every=4.4); fence(sb['x1'], sb['z'] + 0.1, NX, sb['z'] + 0.1, every=4.4)      # (long panes before the train: it is seen through them); fence(sb['x0'] + 0.1, sb['z'], sb['x0'] + 0.1, Z1 - 0.1)
fence(sb['x0'] + 0.1, Z1 - 0.1, SX1 - 0.2, Z1 - 0.1); fence(IX0 + 0.2, Z1 - 0.1, IX1 - 0.2, Z1 - 0.1)
fence(SX0 + 0.1, Z0 + 0.1, SX1 - 0.2, Z0 + 0.1); fence(IX0 + 0.2, Z0 + 0.1, IX1 - 0.2, Z0 + 0.1)
fence(sc['x1'] + 0.05, sc['z'] + 0.1, SX0 + 0.1, sc['z'] + 0.1) if SX0 - sc['x1'] > 0.3 else None
li = T['lift']

# --- the stairs: two flights of 16 risers and a landing, closed risers, violet sides ------------------------------------
N = T['risers']; G0 = T['ground']; R = (PL - G0) / N; TR = T['tread']; LD = T['landing']
def stair(foot, d, w0, w1):
    """foot: where the top riser stands; d: (dx, dz) the way down; w0..w1 across it."""
    ax = 'x' if d[0] else 'z'; s = d[0] or d[1]
    def at(u, w, y):
        return (foot + s * u, y, w) if ax == 'x' else (w, y, foot + s * u)
    def boxu(part, u0, u1, y0, y1, wa, wb, m):
        a, b = at(u0, wa, y0), at(u1, wb, y1)
        return B(part, min(a[0], b[0]), max(a[0], b[0]), y0, y1, min(a[2], b[2]), max(a[2], b[2]), m)
    h = N // 2; F1 = (h - 1) * TR; U2 = F1 + LD; END = U2 + (h - 1) * TR
    for i in range(1, h):
        for u, y in ((0, PL), (U2, PL - h * R)):
            yt = y - i * R
            boxu('steps', u + (i - 1) * TR, u + i * TR, yt - 0.12, yt, w0 + 0.12, w1 - 0.12, top_)
            boxu('steps', u + (i - 1) * TR, u + (i - 1) * TR + 0.05, yt - 0.02, yt + R - 0.1, w0 + 0.12, w1 - 0.12, conc)
            boxu('steps', u + i * TR - 0.1, u + i * TR, yt, yt + 0.008, w0 + 0.12, w1 - 0.12, yellow) if i in (1, h - 1) else None
        # (the last riser of each flight: onto the landing, onto the ground)
    ym = PL - h * R
    boxu('steps', F1, U2, ym - 0.3, ym, w0 + 0.12, w1 - 0.12, top_)
    for u, y in ((F1, ym), (END, G0)):
        boxu('steps', u - 0.05, u, y, y + R - 0.1, w0 + 0.12, w1 - 0.12, conc)
    # sides: a deep violet stringer along the steps, glass over it
    for w, o in ((w0 + 0.06, -1), (w1 - 0.06, 1)):
        for u0, y0, u1, y1 in ((-0.1, PL + 0.05, F1, ym + R + 0.05), (F1, ym + 0.12, U2, ym + 0.12), (U2, ym + 0.05, END, G0 + R + 0.05)):
            v = []
            for dw in (-0.09, 0.09):
                v += [at(u0, w + dw, y0 + 0.12), at(u1, w + dw, y1 + 0.12), at(u1, w + dw, max(0.0, y1 - 1.0)), at(u0, w + dw, y0 - 1.0)]
            raw('stringers', v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], girder, True)
            a, b = at(u0, w, y0), at(u1, w, y1)
            fence(a[0], a[2], b[0], b[2], a[1] - 0.05, b[1] - 0.05)
    # closed underneath, as drawn: a plate from side to side along the stringers' lower edge
    for u0, y0, u1, y1 in ((-0.1, PL + 0.05, F1, ym + R + 0.05), (F1, ym + 0.12, U2, ym + 0.12), (U2, ym + 0.05, END, G0 + R + 0.05)):
        p = []
        for w in (w0 + 0.1, w1 - 0.1):
            p += [at(u0, w, max(0.02, y0 - 0.95)), at(u1, w, max(0.02, y1 - 0.95)), at(u1, w, max(0.08, y1 - 0.88)), at(u0, w, max(0.08, y0 - 0.88))]
        raw('stringers', p, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], girder, True)
    # what carries the landing: one post under its middle
    a = at((F1 + U2) / 2, (w0 + w1) / 2, 0)
    kb.box('stringers', 0.9, ym - 0.3, 0.9, a[0], (ym - 0.3) / 2, a[2], girder)
    return END
end = stair(sa['z'], (0, 1), sa['x0'], sa['x1'])
stair(sb['z'], (0, -1), sb['x0'], sb['x1'])
stair(sc['z'], (0, -1), sc['x0'], sc['x1'])
print('KELO stairs run %.3f' % end)
# the lift beside the north stair, and the island's: glass shafts from the ground, a car, doors below and above
def lift(x0, x1, z0, z1):
    yt = PL + 4.2; mx = (x0 + x1) / 2; gap = 0.8
    for x in (x0, x1):
        for z in (z0, z1):
            kb.box('lifts', 0.25, yt, 0.25, x, yt / 2, z, steel)
    pane = lambda a, b, y0, y1: raw('sides', [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], [(0, 1, 2, 3)], glass)
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x0, z1), (x0, z0)), ((x0, z1), (mx - gap, z1)), ((mx + gap, z1), (x1, z1))):
        pane(a, b, 0.2, yt)
    for y0, y1 in ((G0 + 3.36, PL - 0.4), (PL + 3.36, yt)):     # over the doors
        pane((mx - gap, z1), (mx + gap, z1), y0, y1)
        B('lifts', mx - gap - 0.08, mx + gap + 0.08, y0, y0 + 0.14, z1 - 0.06, z1 + 0.02, steel)
    for s in (-1, 1):
        B('lifts', mx + s * (gap + 0.04) - 0.05, mx + s * (gap + 0.04) + 0.05, 0.15, yt, z1 - 0.06, z1 + 0.02, steel)
    B('lifts', x0 - 0.2, x1 + 0.2, yt, yt + 0.3, z0 - 0.2, z1 + 0.2, steel)
# (the car and one leaf of a door, each at its own origin: the game moves them, js/lastation.js laStationLifts. Car 1.7 x 1.7 m, 2.3 m
# high inside, a wall behind, two sides with a rail, open to the door side)
B('cab', -1.36, 1.36, -0.16, 0.0, -1.36, 1.5, white); B('cab', -1.36, 1.36, 3.7, 3.86, -1.36, 1.36, white)
B('cab', -1.36, 1.36, 0.0, 3.7, -1.36, -1.26, white)
for s in (-1, 1):
    B('cab', *sorted((s * 1.36, s * 1.26)), 0.0, 1.5, -1.26, 1.36, white)                  # glass over the rail: the shaft is of glass
    B('cab', *sorted((s * 1.36, s * 1.26)), 1.5, 3.7, 1.26, 1.36, white)
    B('cab', *sorted((s * 1.2, s * 1.12)), 1.5, 1.6, -1.2, 1.2, white)
B('cab', -0.7, 0.7, 3.64, 3.7, -0.7, 0.7, lampm)
B('leaf', -0.4, 0.4, 0.02, 3.34, 0.0, 0.06, steel)
lift(li['x0'], li['x1'], li['z0'], li['z1'])
B('platform', li['x0'], sc['x0'], PL - 0.4, PL, li['z1'], li['z1'] + 2.4, top_)      # its way to the platform
B('platform', sc['x0'], SX0, PL - 0.4, PL, sc['from'], li['z1'] + 2.4, top_)
fence(li['x0'] + 0.05, li['z1'], li['x0'] + 0.05, li['z1'] + 2.3); fence(li['x0'], li['z1'] + 2.3, SX0, li['z1'] + 2.3)
l2 = T['lift2']; lift(l2['x0'], l2['x1'], l2['z0'], l2['z1'])

# --- the tunnel's mouth in its hill: a head wall, a hollow bore -----------------------------------------------------------
PZ, PX = T['portal'], T['portalX']; y = raily(PZ)
HW, OH = 3.2, 6.4                                             # the opening: 4 m wide, 4 m high over the rail
top = y + OH + 3.6
for s in (-1, 1):
    B('mouth', *sorted((PX + s * HW, PX + s * 15.0)), -0.5, top, PZ - 0.8, PZ + 0.8, cast)
    v = [(PX + s * 15.0, -0.5, PZ - 0.7), (PX + s * 15.0, top, PZ - 0.7), (PX + s * 15.0, top, PZ + 0.7), (PX + s * 15.0, -0.5, PZ + 0.7),
         (PX + s * 33.0, -0.5, PZ + 6.3), (PX + s * 33.0, 1.6, PZ + 6.3), (PX + s * 33.0, 1.6, PZ + 7.7), (PX + s * 33.0, -0.5, PZ + 7.7)]
    raw('mouth', v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], cast, True)
    B('mouth', PX + s * HW - 0.07, PX + s * HW + 0.07, y - 0.5, y + OH, PZ - 0.95, PZ + 0.9, girder)
B('mouth', PX - HW, PX + HW, y + OH, top, PZ - 0.8, PZ + 0.8, cast)
B('mouth', PX - HW - 0.07, PX + HW + 0.07, y + OH - 0.14, y + OH, PZ - 0.95, PZ + 0.9, girder)
B('mouth', PX - 15.4, PX + 15.4, top, top + 0.5, PZ - 1.1, PZ + 1.1, white)
# (the bore goes down with the line)
zs = [PZ + 0.6, PZ + 100]
v = []
for z in zs:
    yb = raily(z) if z > PZ + 1 else y
    v += [(PX - HW - 0.02, yb - 0.55, z), (PX + HW + 0.02, yb - 0.55, z), (PX + HW + 0.02, yb + OH + 0.02, z), (PX - HW - 0.02, yb + OH + 0.02, z)]
raw('bore', v, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 7, 6, 5)], dark)
print('KELO mouth rail %.3f top %.2f' % (y, top + 0.5))
kb.finish(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'la-station', 'line.glb'), {'what': 'LA Station raised line', 'units': 'm'}, None)
