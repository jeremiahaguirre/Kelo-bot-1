# The big barn, 18 x 30 m, 5.0 m to the eave, 9.6 m to the ridge (js/farmdata.js FARM_BUILDINGS.barn): the sizes of the
# drawn one, now a real timber frame. After gambrel barns with side lofts over the cows and an open middle: nine bents
# 3.75 m apart, glulam posts 175 x 150 mm on steel feet, tie beams, gambrel trusses with bolted steel plates, knee braces,
# 2x6 girts, 2x10 loft joists 0.6 m apart under a plank deck 3.3 m up, board and batten outside, six-light barn
# sash, one-leaf doors 4.3 x 4.3 m on box track. barn.glb: the shell, always drawn; barn_in.glb: what is fitted inside.
# blender -b --python tools/blender/farm/barn.py  ->  assets/models/farm/barn.glb, barn_in.glb
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *
from inkit import _F

reset()
W, D, H = 18.0, 30.0, 5.0
KX, KY, RY = W / 4, H + 3.4, H + 4.6                 # the gambrel's knee and ridge over the floor
NX, LOFT = 2.55, 3.3                                  # the middle posts; the loft's deck
Y = lambda y: FY + y
BENTS = [-14.8] + [-15 + 3.75 * i for i in range(1, 8)] + [14.8]
timber = M('pine', 'timber', 0xa98e6e); raw = M('pine', 'boards', 0x8f7d67); raw2 = M('pine', 'boards2', 0x7f6e5b); deck = M('pine', 'deck', 0x9c876a)
red = M('paintedwood', 'red', 0x9e2b25); batten = M('paintedwood', 'batten', 0x84231f); leafm = M('paintedwood', 'leaf', 0x7d201c); white = M('paintedwood', 'white', 0xf1ede4)
plate = M('castiron', 'plate', 0x3b3f43, .6, .6); galv = M('galvanised', 'galv', 0xb9c0c4, .8, .45); sheet = M('own', 'roof', 0x5a6066, .5, .45)
under = M('paint', 'under', 0xb4b9b6, 0, .6); glass = M('own', 'glass', 0xbfd4dc, 0, .08, alpha=.28); conc = M('concrete', 'sill', 0xb4b2ab)

def top(x):  # the roof line over the floor at x
    x = abs(x)
    return RY - (RY - KY) * x / KX if x < KX else KY - (KY - H) * (x - KX) / (W / 2 - KX)

# --- frame
for zi, z in enumerate(BENTS):
    f = 'frame__a_bent%d' % zi   # (each bent, bay and panel its own piece: he puts them up one by one)
    for s in (-1, 1):
        box(f, timber, (.15, H - .1, .175), (s * 8.79, Y(H / 2 + .05), z)); box(f, plate, (.2, .12, .2), (s * 8.79, Y(.06), z))
        box(f, timber, (.2, H - .3, .2), (s * NX, Y((H - .3) / 2 + .05), z)); box(f, plate, (.26, .1, .26), (s * NX, Y(.05), z))
        # lower and upper rafter, queen post, struts, and the knee braces under the tie beam
        beam(f, timber, (s * 8.88, Y(H + .02), z), (s * KX, Y(KY - .12), z), .1, .22); beam(f, timber, (s * KX, Y(KY - .12), z), (0, Y(RY - .12), z), .1, .22)
        box(f, timber, (.15, KY - H - .13, .15), (s * KX, Y((KY + H) / 2 - .085), z)); beam(f, timber, (s * (KX + .1), Y(H + .1), z), (s * 6.6, Y(H + 1.62), z), .1, .14)
        beam(f, timber, (s * KX, Y(KY - .95), z), (s * 2.1, Y(RY - .72), z), .09, .14)
        beam(f, timber, (s * 8.75, Y(H - 1.05), z), (s * 7.9, Y(H - .28), z), .1, .14); beam(f, timber, (s * (NX - .06), Y(H - 1.0), z), (s * (NX - .85), Y(H - .28), z), .1, .14)
        for dz in (-.058, .058):  # bolted plates at the joints
            for (px, py, w, h, a) in ((s * KX, KY - .16, .62, .36, 0), (s * 8.55, H + .02, .5, .34, 0)):
                box(f, plate, (w, h, .008), (px, Y(py), z + dz * 1.42), (0, 0, a))
                for bx in (-.2, .2):
                    for by in (-.09, .09): bolt(f, galv, (px + bx * w / .62, Y(py + by), z + math.copysign(.086, dz) + (0 if dz > 0 else -.014)), 'z')
    beam(f, timber, (-8.88, Y(H - .15), z), (8.88, Y(H - .15), z), .15, .28); beam(f, timber, (-KX, Y(KY - .2), z), (KX, Y(KY - .2), z), .1, .2)
    box(f, timber, (.12, RY - KY - .09, .12), (0, Y((RY + KY) / 2 - .165), z))
    for dz in (-.083, .083): box(f, plate, (.5, .3, .008), (0, Y(RY - .24), z + dz))
for i in range(8):  # along the barn: plates, loft beams with braces, ledgers
    a, b = BENTS[i], BENTS[i + 1]; f = 'frame__b_bay%d' % i
    for s in (-1, 1):
        beam(f, timber, (s * NX, Y(LOFT - .42), a + .1), (s * NX, Y(LOFT - .42), b - .1), .14, .3)
        beam(f, timber, (s * 8.76, Y(LOFT - .42), a + .09), (s * 8.76, Y(LOFT - .42), b - .09), .08, .3)
        for z0, d in ((a, 1), (b, -1)): beam(f, timber, (s * NX, Y(LOFT - 1.25), z0 + d * .09), (s * NX, Y(LOFT - .55), z0 + d * .72), .1, .12)
z = -14.6
lf = 'frame__c_joists'
while z < 11.3:  # joists on top of the beams, planks over them
    for s in (-1, 1): box(lf, timber, (6.32, .235, .04), (s * 5.68, Y(LOFT - .155), z))
    z += .6
for s in (-1, 1):
    lf = 'frame__d_deck%d' % (s > 0)
    for k in range(32):
        x, z = 2.47 + .2 * k, -14.9
        if x > 8.75: break
        while z < 11.3:
            l = min(R.choice((3.0, 3.6, 4.2)), 11.32 - z)
            box(lf, deck if R.random() < .7 else raw, (.195, .035, l - .004), (s * (x + .0), Y(LOFT - .0175), z + l / 2)); z += l
    # rail along the open middle, a gap for the hay to go down (z -1.2..0.6), and at the south edge beside the ladder
    for z0, z1 in ((-14.8, -1.2), (.6, 11.3)):
        for y in (.55, 1.07): beam(lf, timber, (s * 2.56, Y(LOFT + y), z0), (s * 2.56, Y(LOFT + y), z1), .038, .09)
        n = round((z1 - z0) / 1.85)
        for i in range(n + 1): box(lf, timber, (.09, 1.1, .09), (s * 2.62, Y(LOFT + .55), z0 + (z1 - z0) * i / n))
    for x0, x1 in (((2.56, 8.7),) if s < 0 else ((3.5, 8.7),)):
        for y in (.55, 1.07): beam(lf, timber, (s * x0, Y(LOFT + y), 11.26), (s * x1, Y(LOFT + y), 11.26), .038, .09)
        for x in (x0 + .04, (x0 + x1) / 2, x1 - .04): box(lf, timber, (.09, 1.1, .09), (s * x, Y(LOFT + .55), 11.2))

# --- walls: girts, boards (each its own), battens outside, windows, the gable ends with the door openings
WIN = [(-13.1, 1.0)] + [(-15 + 3.75 * i + 1.875, 1.0) for i in range(1, 7)] + [(13.1, 1.0)]
WY0, WY1 = 1.55, 2.5
for s in (-1, 1):
    w = 'walls__a_girts%d' % (s > 0)
    for y in (.12, .95, 1.5, 2.55, 3.9, 4.8):
        for i in range(8): box(w, timber, (.045, .14, BENTS[i + 1] - BENTS[i] - .18), (s * 8.875, Y(y), (BENTS[i] + BENTS[i + 1]) / 2))
    n = 120
    for i in range(n):
        w = 'walls__b_long%d_%d' % (s > 0, i // 20); z = -15 + .25 * (i + .5); hole = any(abs(z - c) < ww / 2 for c, ww in WIN)
        for y0, y1 in (((0, WY0), (WY1, H)) if hole else ((0, H),)):
            box(w, raw if R.random() < .6 else raw2, (.02, y1 - y0, .246), (s * 8.912, Y((y0 + y1) / 2), z)); box(w, red, (.14, y1 - y0, .25), (s * 9.0, Y((y0 + y1) / 2), z))
    z = -14.7; w = 'walls__c_battens%d' % (s > 0)
    while z < 15:
        if any(abs(z - c) < ww / 2 + .06 for c, ww in WIN):
            for y0, y1 in ((0, WY0 - .1), (WY1 + .1, H)): box(w, batten, (.06, y1 - y0, .08), (s * 9.095, Y((y0 + y1) / 2), z))
        else: box(w, batten, (.06, H, .08), (s * 9.095, Y(H / 2), z))
        z += .6
    for c, ww in WIN:  # six lights, frame outside and inside
        cy = (WY0 + WY1) / 2; hh = WY1 - WY0
        for m, x, t in ((white, 9.1, .05), (white, 8.89, .035)):
            for yy in (WY0 - .04, WY1 + .04): box(w, m, (t, .09, ww + .18), (s * x, Y(yy), c))
            for zz in (-1, 1): box(w, m, (t, hh, .09), (s * x, Y(cy), c + zz * (ww / 2 + .045)))
        for zz in (-.17, .17): box(w, white, (.035, hh, .025), (s * 9.0, Y(cy), c + zz))
        box(w, white, (.035, .025, ww), (s * 9.0, Y(cy), c)); box(w, glass, (.006, hh, ww), (s * 9.0, Y(cy), c))
        box(w, white, (.2, .03, ww + .1), (s * 9.0, Y(WY0 - .005), c))
DW, DH = 2.12, 4.25
for s in (-1, 1):
    for i in range(72):
        g = 'walls__d_end%d_%d' % (s > 0, i // 18)
        x0 = -9 + .25 * i; x1 = x0 + .25; xm = (x0 + x1) / 2; y0 = DH if abs(xm) < DW else 0
        for m, z, t, gp in ((red, 15.0, .05, 0), (raw if R.random() < .6 else raw2, 14.962, .02, .002)):
            a, b = x0 + gp, x1 - gp; za, zb = s * (z - t / 2), s * (z + t / 2)
            V = [(a, Y(y0), za), (b, Y(y0), za), (b, Y(top(b)), za), (a, Y(top(a)), za), (a, Y(y0), zb), (b, Y(y0), zb), (b, Y(top(b)), zb), (a, Y(top(a)), zb)]
            F = [q if s > 0 else q[::-1] for q, _ in ((k[0], 0) for k in ([[1, 2, 6, 5]], [[0, 4, 7, 3]], [[3, 7, 6, 2]], [[0, 1, 5, 4]], [[4, 5, 6, 7]], [[0, 3, 2, 1]]))]
            o = R.random() * 3; add(g, m, V, F, [[(V[j][1] + o, V[j][0] + V[j][2] * .5) for j in q] for q in F])
        if abs(xm) > DW + .1: box(g, batten, (.07, top(xm) - .1, .03), (x0, Y(top(xm) / 2 - .02), s * 15.04)) if i % 2 == 0 and i else None
    g = 'walls__e_end%d' % (s > 0)
    for y in (.95, 2.2, 3.5, 4.75):  # girts behind the boards
        for sx in (-1, 1):
            if y < DH: beam(g, timber, (sx * 2.65, Y(y), s * 14.93), (sx * 8.7, Y(y), s * 14.93), .045, .14)
    beam(g, timber, (-KX, Y(KY - .9), s * 14.93), (KX, Y(KY - .9), s * 14.93), .045, .14); beam(g, timber, (-6.6, Y(6.4), s * 14.93), (6.6, Y(6.4), s * 14.93), .045, .14)
    for sx in (-1, 1): box(g, white, (.12, DH + .1, .12), (sx * (DW + .05), Y(DH / 2), s * 14.99))       # the opening's casing
    box(g, white, (2 * DW + .24, .16, .12), (0, Y(DH + .07), s * 14.99)); box(g, conc, (2 * DW, .02, .4), (0, Y(.005), s * 14.98))
    # the track the leaf hangs on, over the opening and as far again beside it, and its brackets
    side = 1
    box(g, galv, (9.1, .07, .06), (side * 2.2, Y(DH + .3), s * 15.13)); box(g, sheet, (9.2, .02, .16), (side * 2.2, Y(DH + .4), s * 15.11), (0, 0, 0))
    for i in range(8): box(g, plate, (.05, .16, .1), (side * 2.2 - 4.4 + i * 1.257, Y(DH + .33), s * 15.07))
    # the hay door up in the gable: outside as it was, inside framed and braced, with strap hinges and a hook
    box(g, leafm, (1.8, 1.8, .06), (0, Y(H + 1.6), s * 15.06)); box(g, raw, (1.76, 1.76, .02), (0, Y(H + 1.6), s * 14.94))
    for yy in (-.7, 0, .7): box(g, timber, (1.8, .14, .03), (0, Y(H + 1.6 + yy), s * 14.915))
    for sx in (-1, 1):
        box(g, white, (.1, 2.0, .05), (sx * .95, Y(H + 1.6), s * 15.06)); box(g, plate, (.5, .05, .008), (sx * .62, Y(H + 1.6 - .7), s * 14.896)); box(g, plate, (.5, .05, .008), (sx * .62, Y(H + 1.6 + .7), s * 14.896))
    for yy in (-.95, .95): box(g, white, (2.0, .1, .05), (0, Y(H + 1.6 + yy), s * 15.06))
    # the leaf: its own node, slides along x (js/farminside.js), shut at 0
    d = 'door__' + ('s' if s > 0 else 'n')
    for i in range(17): box(d, leafm, (.248, 4.3, .035), (-2.0 + .25 * i + .0, Y(2.17), s * 15.12)); box(d, raw, (.246, 4.28, .012), (-2.0 + .25 * i, Y(2.17), s * 15.096))
    for x in (-2.07, 2.07): box(d, white, (.15, 4.3, .03), (x, Y(2.17), s * 15.152))
    for y in (.1, 2.17, 4.24): box(d, white, (4.0, .15, .03), (0, Y(y), s * 15.152))
    beam(d, white, (-1.98, Y(.18), s * 15.15), (1.98, Y(2.1), s * 15.15), .026, .13); beam(d, white, (-1.98, Y(2.24), s * 15.15), (1.98, Y(4.16), s * 15.15), .026, .13)
    for y in (.35, 2.17, 3.95): box(d, timber, (4.1, .14, .012), (0, Y(y), s * 15.086))
    for x in (-1.5, 1.5):
        box(d, plate, (.07, .5, .012), (x, Y(4.3), s * 15.17)); lathe(d, galv, [(0, -.012), (.05, -.012), (.05, .012), (0, .012)], (x, Y(DH + .35), s * 15.17), 14, 'z')
    pipe(d, plate, [(-1.75, Y(1.0), s * 15.17), (-1.75, Y(1.0), s * 15.215), (-1.75, Y(1.3), s * 15.215), (-1.75, Y(1.3), s * 15.17)], .011, 6, .02)
    pipe(d, plate, [(-1.75, Y(1.0), s * 15.082), (-1.75, Y(1.0), s * 15.045), (-1.75, Y(1.3), s * 15.045), (-1.75, Y(1.3), s * 15.082)], .011, 6, .02)

# --- roof: purlins, ribbed steel, ridge cap, gutters
for (x0, y0), (x1, y1) in (((W / 2, H), (KX, KY)), ((KX, KY), (0, RY))):
    L = math.dist((x0, y0), (x1, y1)); nx, ny = (y0 - y1) / L, (x0 - x1) / L
    nx, ny = abs(nx), abs(ny)
    for s in (-1, 1):
        r = 'roof__slope%d%d' % (x0 != W / 2, s > 0)
        ext = .35 if x0 == W / 2 else 0
        a = (s * (x0 + (x0 - x1) / L * ext), y0 - (y1 - y0) / L * ext); b = (s * x1, y1)
        k = max(2, round(L / .72))
        for i in range(k + 1):
            t = min(.985, max(.02, i / k)); px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            beam(r, timber, (s * (px + nx * .045), Y(py + ny * .045), -15.4), (s * (px + nx * .045), Y(py + ny * .045), 15.4), .09, .04, (s * nx, ny, 0))
        o = .085; p0 = Vector((a[0] + s * nx * o, Y(a[1] + ny * o), 0)); p1 = Vector((b[0] + s * nx * o, Y(b[1] + ny * o), 0)); mid = (p0 + p1) / 2; q = Matrix(((p1 - p0).normalized(), Vector((s * nx, ny, 0)), (p1 - p0).normalized().cross(Vector((s * nx, ny, 0))))).transposed()
        if q.determinant() < 0: q = Matrix((q.col[0], q.col[1], -q.col[2])).transposed()
        ln = (p1 - p0).length + .05
        _st = R.getstate(); box('fit__shade', M('own', 'shade', 0x000000), (ln, .001, 30.9), mid - Vector((s * nx * .0068, ny * .0068, 0)), mtx=q); R.setstate(_st)
        box(r, sheet, (ln, .012, 31), mid, mtx=q); box(r, under, (ln, .003, 30.8), mid - Vector((s * nx * .009, ny * .009, 0)), mtx=q)
        for i in range(69): box(r, sheet, (ln, .028, .045), mid + Vector((s * nx * .018, ny * .018, -15.4 + i * .453)), mtx=q)
r = 'roof__y_rake'
for s in (-1, 1):
    for e in (-1, 1):  # the boards along the rake, over the purlins' ends
        beam(r, batten, (s * 9.42, Y(H - .21), e * 15.43), (s * KX, Y(KY + .06), e * 15.43), .04, .24); beam(r, batten, (s * KX, Y(KY + .06), e * 15.43), (0, Y(RY + .07), e * 15.43), .04, .24)
r = 'roof__z_ridge'
box(r, sheet, (.7, .02, 31.05), (0, Y(RY + .15), 0)); pipe(r, sheet, [(0, Y(RY + .15), -15.5), (0, Y(RY + .15), 15.5)], .07, 8)
for s in (-1, 1): box(r, galv, (.13, .1, 31), (s * 9.36, Y(H - .27), 0))
# --- cupola with louvres on all four sides
c = 'fit__cupola'
box(c, white, (1.4, .25, 1.4), (0, Y(RY + .3), 0))
for sx in (-1, 1):
    for sz in (-1, 1): box(c, white, (.14, 1.5, .14), (sx * .63, Y(RY + .75), sz * .63))
box(c, M('paintedwood', 'dark', 0x3b3f43), (1.15, 1.2, 1.15), (0, Y(RY + .85), 0)); box(c, white, (1.4, .12, 1.4), (0, Y(RY + 1.48), 0))
for i in range(9):
    for s in (-1, 1): box(c, white, (1.12, .1, .02), (0, Y(RY + .5 + i * .11), s * .62), (s * -.6, 0, 0)); box(c, white, (.02, .1, 1.12), (s * .62, Y(RY + .5 + i * .11), 0), (0, 0, s * .6))
lathe(c, sheet, [(1.2, 0), (0, 1.0)], (0, Y(RY + 1.52), 0), 4, 'y', False, Matrix.Rotation(math.pi / 4, 3, 'Y')); pipe(c, plate, [(0, Y(RY + 2.45), 0), (0, Y(RY + 3.1), 0)], .015); box(c, plate, (.7, .03, .012), (0, Y(RY + 3.0), 0))
# --- a concrete ramp before either door, the slab's height over 1.3 m: he, the cows and the wheels come up without a step
for e in (-1, 1):
    A = [(sx * 2.25, y, e * z) for sx in (-1, 1) for y, z in ((FY + .004, 15.0), (.004, 16.3), (-.35, 16.3), (-.35, 15.0))]
    F = [[0, 1, 5, 4], [1, 2, 6, 5], [3, 2, 1, 0], [4, 5, 6, 7]]
    if e < 0: F = [f[::-1] for f in F]
    add('fit__ramp', conc, A, F, [[((A[i][0] if k == 0 else A[i][1]) if k < 2 else A[i][2], A[i][2] if k == 0 else (A[i][0] if k == 1 else A[i][1])) for i in f] for k, f in enumerate(F)])
# --- the slab he and the cows stand on, 6 cm over the pour (js/plantmodels.js draws that), sawn every 3 m, 7 mm wide
fl = M('stone', 'floor', 0xa5a197, 0, .9); saw = M('paint', 'saw', 0x6d6a64, 0, .95)
for i in range(10): box('fit__floor', fl, (17.8, .08, 2.99), (0, Y(-.04), -13.455 + i * 2.99))
for i in range(9): box('fit__floor', saw, (17.8, .004, .007), (0, Y(-.0012), -11.96 + i * 2.99))
box('fit__floor', saw, (.007, .004, 29.8), (0, Y(-.0012), 0))
# --- its shadow: plain thick boxes in the shape of walls, gables and roof, the windows left open; never seen (js/farminside.js farmInSplit), so all of it within the boards and the roof's sheet: the picture's soft corner shades see it. The leaves throw their own
keep_ = R.getstate(); q = 'fit__shade'; dark = M('own', 'shade', 0x000000)
for s in (-1, 1):
    e = [-15] + [v for c, ww in WIN for v in (c - ww / 2, c + ww / 2)] + [15]
    for a, b in zip(e[::2], e[1::2]): box(q, dark, (.08, H, b - a), (s * 8.98, Y(H / 2), (a + b) / 2))
    for a, b in zip(e[1::2], e[2::2]): box(q, dark, (.08, WY0, b - a), (s * 8.98, Y(WY0 / 2), (a + b) / 2)); box(q, dark, (.08, H - WY1, b - a), (s * 8.98, Y((WY1 + H) / 2), (a + b) / 2))
    for a, b in zip((-9, -KX, -DW, 0, DW, KX), (-KX, -DW, 0, DW, KX, 9)):
        y0 = DH if abs(a + b) / 2 < DW else 0; z0, z1 = s * 14.985 - .009, s * 14.985 + .009
        add(q, dark, [(a, Y(y0), z0), (b, Y(y0), z0), (b, Y(top(b)), z0), (a, Y(top(a)), z0), (a, Y(y0), z1), (b, Y(y0), z1), (b, Y(top(b)), z1), (a, Y(top(a)), z1)], [f for f, _ in _F], [[(0, 0)] * 4] * 6)
R.setstate(keep_); outside()
save('barn')
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'barn_in.py')).read())
