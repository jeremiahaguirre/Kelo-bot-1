# The two-seat helicopter (js/gearmodels.js helicopterModel, HELI_DIM), a Robinson R22.
# blender -b --python tools/blender/vehicles/helicopter.py  ->  assets/models/vehicles/helicopter.glb
#
# Sizes (metres; 1.6 units a metre). Robinson R22 Beta II: main rotor 7.67 m across, tail rotor 1.07 m (EASA type certificate data sheet; Robinson
# handbook 25 ft 2 in and 42 in), 8.76 m long with the rotors and 2.72 m high (AOPA). Pivots shared with the drawn model: the main rotor hub 2.62 m
# up over the mast (x 0), the tail rotor 4.39 m behind it at 1.55 m, 0.22 m right of the boom (axle along z); Kelo-1's seat on the right (R22 solo
# from the right seat), cushion 0.85 m up; the cabin's roof is 2.12 m up, so adult Kelo (about 1.03 m seated) fits (the real one is lower).
# What it is made of (looks: look.py; shapes est. from pictures and the handbook): one skin round the cabin, windscreen in two halves, a door with its
# window each side; the engine open underneath with its cylinders, fan and frame tubes; the cowling, the mast's fairing, a riveted boom with fins;
# a teetering rotor on its yoke with pitch links. The stabiliser is on the left, clear of the tail rotor (it used to stand in its disc).
# The cockpit (est. from the handbook): T-bar cyclic on its post with a grip over each seat, the collective with its twist grip between the seats, two
# pedals a seat, the console on its pedestal.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

body = begin(); glass(0xa9c4d8, .26)
U = 1.6
HUB, RR, TX, TY, TR, TZ, SZ = 2.62, 3.835, -4.39, 1.55, .535, .22, .95
P, W, B, S, A = 'paint_blue', 'paint_white', 'black', 'steel', 'alu'
colour('paint_blue', 0x1f55d6, .3, .3); colour('paint_lining', 0xd6d3cb, 0, .85); colour('seat', 0x9a7450, 0, .7); colour('seat_passenger', 0x9a7450, 0, .7); colour('seat_web', 0x8d9299, 0, .9); colour('bit_seam', 0x8f8b82, 0, .8); colour('lamp_green', 0x16a34a, 0, .3); colour('lamp_red', 0xd81e1e, 0, .3)
R = math.radians; D = 'frame_dark'

# --- The cabin: one skin over cross sections along x, its cells painted or glass; lines between them are the doors' joints and frames
def sec(x):
    s = max(0, min(1, (x - .58)/.77)); k = max(0, 1 - s**2.2)**(1/2.2); return 1.08 - .11*s, 1.04*k, .46*k**.85, .58*k**.92 * (1 if x > -.33 else 1 - (-.33 - x)*.1)
def pt(x, a, o=0):
    c, u, d, w = sec(x); sn, cs = math.sin(R(a)), max(0, math.cos(R(a))); n = 2.4 if a >= 0 else 2.4 + 1.6*min(1, -a/14)
    return (x, c + (u+o if a >= 0 else -(d+o)) * abs(sn)**(2/n), (w+o)*cs**(2/n))
def skin(xs, th, m, o=0, inside=False):
    bm = bmesh.new(); V = {}; ok = lambda i, j: V.setdefault((i, j), bm.verts.new(pt(xs[i], th[j], o))) if (i, j) not in V else V[(i, j)]
    for i in range(len(xs)-1):
        for j in range(len(th)-1):
            if m[0](xs[i], xs[i+1], th[j], th[j+1]): f = [ok(i, j), ok(i, j+1), ok(i+1, j+1), ok(i+1, j)]; bm.faces.new(f)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    for f in bm.faces:
        f.normal_update(); q = f.calc_center_median()
        if f.normal.dot(q - Vector((.2, 1.05, 0))) < 0 if not inside else f.normal.dot(q - Vector((.2, 1.05, 0))) > 0: f.normal_flip()
    put(bm, m[1])
XS = [-.55, -.45, -.348, -.340, -.29, -.1, .1, .3, .50, .552, .560, .60] + [.58 + .77*s for s in (.12, .27, .42, .56, .69, .80, .89, .955, .99, 1)]
TH = [-90, -66, -50, -48.6, -38, -27, -17, -7, 2, 8, 20, 33, 46, 58, 66, 67.6, 78, 86, 90]
def kind(x0, x1, a0, a1):
    x, a = (x0+x1)/2, (a0+a1)/2
    if x > .60 and 2 < a < 86: return 'glass'
    if -.34 < x < .552 and -48.6 < a < 66: return 'glass' if -.29 < x < .50 and 8 < a < 58 else P if a > -27 else W
    if (-.348 < x < .560) and -50 < a < 67.6: return B       # (the joint round the door)
    return P if a > -27 else W
# His door, on the right (+z): a leaf of its own on the two hinges (node door, its axis upright through HINGE), 0.89 m wide and from the sill to the roof's
# edge as the lines round it always were; the skin inside, the edges all round, the pull rail he draws it shut by. The passenger's is only drawn on
HINGE = (.556, .585); DX, DA, THK = (-.340, .552), (-48.6, 66), .024; leafs = lambda x0, x1, a0, a1: DX[0] < (x0+x1)/2 < DX[1] and DA[0] < (a0+a1)/2 < DA[1]
def rim(o0, o1, m, out):
    """A band all round the door's line, through the skin from o0 to o1: the door's own edge (out) or the frame it shuts in."""
    xs = [x for x in XS if DX[0] <= x <= DX[1]]; th = [a for a in TH if DA[0] <= a <= DA[1]]; mid = Vector(pt(.1, 8, -.1)); bm = bmesh.new()
    L = [(x, DA[0]) for x in xs] + [(DX[1], a) for a in th[1:]] + [(x, DA[1]) for x in xs[-2::-1]] + [(DX[0], a) for a in th[-2::-1]]
    for p, q in zip(L, L[1:]):
        f = bm.faces.new([bm.verts.new(pt(*c, o)) for c, o in ((p, o0), (q, o0), (q, o1), (p, o1))]); f.normal_update()
        if (f.normal.dot(f.calc_center_median() - mid) > 0) != out: f.normal_flip()
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); put(bm, m)
def leaf(real):
    for m in (P, W, 'glass'): skin(XS, TH, (lambda *q, m=m: leafs(*q) and kind(*q) == m, m))
    # the window's rubber, the handle, the vent in the window
    edge = [pt(x, 8, .001) for x in (-.29, 0, .25, .50)] + [pt(.50, a, .001) for a in (20, 33, 46, 58)] + [pt(x, 58, .001) for x in (.25, 0, -.29)] + [pt(-.29, a, .001) for a in (46, 33, 20, 8)]
    look_sweep([Vector(p) for p in edge], .006, 'rubber', 4)
    x, y, z = pt(-.22, -8); box(x-.05, x+.05, y-.018, y+.018, z-.006, z+.008, B, .004); box(x-.04, x+.03, y-.008, y+.008, z+.006, z+.018, S, .003)
    x, y, z = pt(.34, 22);
    with at(x, y, z+.0, rx=-14): lathe([(.040, -.004), (.040, .006), (.032, .008), (0, .008)], B, seg=14, cap=False)
    # the pitot side's step, and the navigation lamp on the belly's edge
    x, y, z = pt(.2, -30); box(x-.05, x+.04, y-.018, y+.018, z-.01, z+.018, B, .006); box(x-.03, x+.03, y-.012, y+.012, z+.012, z+.032, 'lamp_green' if real else 'lamp_red', .006)
    if real:
        skin(XS, TH, (lambda *q: leafs(*q) and kind(*q) != 'glass', 'paint_lining'), -THK, True); rim(0, -THK, P, True)
        look_sweep([Vector(pt(*q, -THK)) for q in ((-.29, 8), (0, 8), (.25, 8), (.50, 8), (.50, 20), (.50, 33), (.50, 46), (.50, 58), (.25, 58), (0, 58), (-.29, 58), (-.29, 46), (-.29, 33), (-.29, 20), (-.29, 8))], .006, 'rubber', 4)
        # (the window's own depth, between the skin and the lining: no paint in it)
        W_ = [(-.29, 8), (0, 8), (.25, 8), (.50, 8), (.50, 20), (.50, 33), (.50, 46), (.50, 58), (.25, 58), (0, 58), (-.29, 58), (-.29, 46), (-.29, 33), (-.29, 20), (-.29, 8)]
        for q, w in zip(W_, W_[1:]): f = [pt(*q, -.001), pt(*w, -.001), pt(*w, -THK), pt(*q, -THK)]; flat(f, 'rubber'); flat(f[::-1], 'rubber')
        # the pull rail under the window, on two feet
        rail([(PULL[0], PULL[2], PULL[3]+.055), (PULL[0], PULL[2], PULL[3]), (PULL[1], PULL[2], PULL[3]), (PULL[1], PULL[2], PULL[3]+.055)], .010, B, .02)
PULL = (.10, .46, 1.05, .505)      # (x from, to; how high; how far out)
for s in both():
    for m in (P, W, B, 'glass'): skin(XS, TH, (lambda *q, m=m: not leafs(*q) and kind(*q) == m, m))
    for a in (-30, 0): x, y, z = pt(.556, a); cyl((x, y-.03, z+.004), (x, y+.03, z+.004), .009, S)
    if s < 0: leaf(False)
    else: rim(0, -.034, D, False)
with on(empty('door', (HINGE[0], 0, HINGE[1]))), at(-HINGE[0], 0, -HINGE[1]): leaf(True)
for z0 in (-.075, .075):      # the landing lamps in the chin
    with at(1.312, .845, z0, rz=-24):
        with wall(0, 0, 0, 'x'): lathe([(.052, -.03), (.052, .010), (.044, .012)], B, seg=14, cap=False); lathe([(.044, .006), (0, .012)], 'lamp_white', seg=12, cap=False); lathe([(0, -.058), (.040, -.056), (.057, -.040), (.059, -.010)], 'paint_lining', seg=9, cap=False)
rail([(1.30, .90, 0), (1.31, .86, 0), (1.345, .86, 0)], .007, S, .01)
# (from inside, js/insidecam.js: the shell is lined, and the wall behind the seats meets it all round; its few corners left slits of sky)
for s in both(): skin(XS, TH, (lambda *q: kind(*q) != 'glass' and not (s > 0 and leafs(*q)), 'paint_lining'), -.012, True)
# (the headliner under the mast's foot, which comes through the roof there, with the cabin's lamp in it)
for s in both(): skin(XS, TH, (lambda x0, x1, a0, a1: a0 >= 66 and x1 <= .31, 'paint_lining'), -.024, True)
with at(-.18, pt(-.18, 90)[1] - .024, 0): lathe([(.050, .004), (.050, -.010), (.042, -.014)], 'bit_steel', 'y', seg=12, cap=False); lathe([(.042, -.011), (.024, -.022), (0, -.026)], 'decal_white', 'y', seg=12, cap=False)
bulk = [pt(-.55, a) for a in TH]; plate(bulk + [(x, y, -z) for x, y, z in bulk[-2:0:-1]], .012, 'paint_lining')

# The windows' edges from inside: a rubber bead over the line where the lining meets the pane, all round every opening, so that the outside's paint does not show past it
IN_ = -.0135; bead = lambda q, r=.0085: look_sweep([Vector(pt(x, a, IN_)) for x, a in q], r, 'rubber', 3)
XW = [x for x in XS if .60 <= x < 1.345]
for s in both():
    bead([(x, 2) for x in XW[::-1]] + [(.60, a) for a in (8, 20, 33, 46, 58, 66, 67.6, 78, 86)] + [(x, 86) for x in XW[1:]])
    if s < 0: bead([(x, 8) for x in (-.29, -.1, .1, .3, .50)] + [(.50, a) for a in (20, 33, 46, 58)] + [(x, 58) for x in (.3, .1, -.1, -.29)] + [(-.29, a) for a in (46, 33, 20, 8)])
    else: look_sweep([Vector(pt(x, a, -.030)) for x, a in [(x, DA[0]) for x in XS if DX[0] <= x <= DX[1]] + [(DX[1], a) for a in TH if DA[0] < a <= DA[1]] + [(x, DA[1]) for x in XS[::-1] if DX[0] <= x < DX[1]] + [(DX[0], a) for a in TH[::-1] if DA[0] <= a < DA[1]]], .011, 'rubber', 3)      # (the seal his door shuts on)

# --- The engine under the cowling: crankcase, four finned cylinders, exhaust, the fan in its shroud, the belts, the frame of tubes
box(-1.13, -.60, .80, 1.10, -.13, .13, A, .03); box(-1.05, -.66, .70, .81, -.10, .10, D, .02)
for s in both():
    for x in (-.74, -.98):
        lathe([(.066, .12)] + [(r, .135 + .028*i + e) for i in range(6) for r, e in ((.090, 0), (.090, .010), (.068, .012), (.068, .026))] + [(.080, .305), (.080, .335)], A, x=x, y=.97, seg=10)
        box(x-.085, x+.085, .90, 1.03, .330, .375, D, .012); hose([(x, .90, .30), (x-.02, .78, .33), (x-.05, .69, .26)], .022, 'exhaust_steel', 8, 4)
    # tubes from the cabin's back and the undercarriage up to the cowling and back to the fan
    for a, c in (((-.545, .72, .40), (-1.12, 1.27, .34)), ((-.60, .62, .36), (-.66, 1.24, .40)), ((-.60, .62, .36), (-1.20, .74, .16)), ((-1.20, .74, .16), (-1.24, 1.30, .22))): cyl(a, c, .013, W)
    box(-.65, -.53, .60, .67, .30, .38, D, .006)
cyl((-1.14, .69, -.26), (-.70, .69, -.26), .055, 'exhaust_steel', b=.01); cyl((-1.14, .69, .26), (-.70, .69, .26), .055, 'exhaust_steel', b=.01); cyl((-1.05, .69, -.26), (-1.05, .69, .26), .025, 'exhaust_steel'); rail([(-1.12, .69, -.26), (-1.30, .68, -.26), (-1.36, .62, -.26)], .028, 'exhaust_steel', .05, 8)
lathe([(.20, -1.14), (.285, -1.16), (.305, -1.20), (.305, -1.29), (.27, -1.325), (.20, -1.325), (.19, -1.30), (.19, -1.22), (0, -1.22)], W, 'x', 0, .97, 0, 24, cap=False)
for i in range(9):
    with at(-1.27, .97, 0, rx=40*i): plate([(.02, .05, -.02), (-.03, .05, .02), (-.03, .185, .035), (.02, .185, -.015)], .006, D)
lathe([(.055, -1.325), (.04, -1.345), (0, -1.345)], A, 'x', 0, .97, 0, 12, cap=False); cyl((-1.22, .97, 0), (-1.33, .97, 0), .055, A, seg=12)
box(-1.155, -1.125, .98, 1.32, -.10, .10, 'rubber', .004); cyl((-1.16, 1.32, 0), (-1.12, 1.32, 0), .12, D, seg=16)

# --- The cowling behind the cabin down to the boom, the tanks' caps, louvres; the mast's fairing
def ring_(x, y0, y1, w, n=3.2, k=16):
    c, h = (y0+y1)/2, (y1-y0)/2; f = lambda v: math.copysign(abs(v)**(2/n), v); return [(x, c + h*f(math.sin(2*math.pi*i/k + .001)), w*f(math.cos(2*math.pi*i/k + .001))) for i in range(k)]
loft([ring_(*q) for q in ((-.548, 1.17, 2.03, .50), (-.72, 1.17, 2.01, .485), (-.92, 1.18, 1.94, .44), (-1.12, 1.22, 1.80, .33), (-1.30, 1.28, 1.64, .20), (-1.42, 1.335, 1.545, .118))], P)
for s in both():
    with wall(-.74, 1.52, .482): door(.27, .36, P, hinge=0, t=.008, latch=False); louvre(.17, .16, 4, 'frame_dark')
    with at(-.72, 1.945, .33, rx=48): lathe([(.05, -.02), (.05, .012), (.04, .02), (0, .02)], S, 'y', seg=14, cap=False); lathe([(.066, -.02), (.066, .004), (.05, .005)], 'decal_red', 'y', seg=14, cap=False)
def foil(y, x0, x1, w):   # a teardrop, round in front
    return [(x1 - (x1-x0)*t, y, w*z) for t, z in ((0, 0), (.04, .55), (.14, .9), (.30, 1), (.60, .68), (.64, .615), (1, .03), (1, -.03), (.64, -.615), (.60, -.68), (.30, -1), (.14, -.9), (.04, -.55))]
# (its foot stands on the roof and goes down behind the cabin only: it hung 20 cm into the cabin over the seats)
loft([[(x, y if x < -.60 else 1.074 + 1.04*(1 - (abs(z)/.58)**2.4)**(1/2.4), z) for x, y, z in foil(1.90, -.98, .20, .17)]] + [foil(*q) for q in ((2.13, -.80, .19, .155), (2.24, -.56, .15, .12), (2.38, -.32, .11, .085), (2.45, -.24, .08, .06))], P, cap=False); flat(foil(2.45, -.24, .08, .06), P)      # (open below: a lid there came through the cabin's roof)
box(-.40, -.30, 2.112, 2.30, -.012, .012, P, 0)
cyl((0, 2.38, 0), (0, HUB-.035, 0), .030, S, seg=12); lathe([(.05, 0), (.115, .005), (.115, .03), (.05, .035)], A, 'y', 0, 2.415, 0, 18)

# --- The boom: a cone with its riveted joints, the gearbox, fins, the stabiliser on the left, the tail's guard, lamps
b0, b1 = (-1.38, 1.44, 0), (TX+.10, TY, 0); bp = lambda t: Vector(b0).lerp(Vector(b1), t); br = lambda t: .112 - .055*t
cyl(b0, b1, .112, P, r1=.057, seg=16)
for t in (.02, .21, .40, .59, .78, .96): cyl(bp(t) - Vector((.012, 0, 0)), bp(t) + Vector((.012, 0, 0)), br(t)+.004, P, seg=16, cap=True)
for t0, t1 in ((.62, .64), (.66, .74)): cyl(bp(t0), bp(t1), br(t0)+.0025, W, r1=br(t1)+.0025, seg=16)
for s in both():
    with at(bp(.31).x, bp(.31).y, br(.31), ry=-math.degrees(math.asin(.055/(bp(1)-bp(0)).length)), rz=math.degrees(math.atan2(-(bp(1)-bp(0)).y, -(bp(1)-bp(0)).x))): text('KELO 1', .085, 'decal_white', r=br(.31))
lathe([(.02, -.01), (.04, .0), (.04, .05), (.025, .068), (0, .07)], 'lamp_red', 'y', bp(.50).x, bp(.50).y+br(.5)-.005, 0, 12, cap=False)
box(TX-.075, TX+.11, TY-.07, TY+.07, -.055, .055, A, .02); cyl((TX, TY, .05), (TX, TY, .185), .026, S); lathe([(.05, .055), (.045, .085), (.03, .095)], A, 'z', TX, TY, 0, 12)
fin = lambda q, z=0: loft([[(x, y, z + s*.016) for x, y in q] for s in (-1, 1)], P, b=.007)
fin([(TX-.055, TY+.05), (TX+.24, TY+.03), (TX+.03, TY+.56), (TX-.20, TY+.56)]); fin([(TX-.055, TY-.05), (TX+.24, TY-.03), (TX+.07, TY-.58), (TX-.13, TY-.58)])
box(TX-.215, TX+.045, TY+.545, TY+.575, -.024, .024, W, .008); box(TX-.145, TX+.085, TY-.595, TY-.565, -.024, .024, W, .008)
rail([(TX+.06, TY-.57, 0), (TX-.05, TY-.70, 0), (TX-.50, TY-.60, 0)], .012, S, .08); cyl((TX-.10, TY-.56, 0), (TX-.10, TY-.688, 0), .010, S)
loft([[(TX+.42+dx*c, TY-.035+dy, z) for dx, dy in ((.17, 0), (.12, .013), (-.05, .010), (-.17, 0), (-.05, -.010), (.12, -.013))] for z, c in ((.03, 1), (-.62, .82))], P)
box(TX+.27, TX+.56, TY-.075, TY+.005, -.645, -.615, P, .004)
box(TX-.255, TX-.205, TY+.47, TY+.51, -.02, .02, 'lamp_white', .006); box(TX-.215, TX-.17, TY+.465, TY+.515, -.016, .016, B, 0)

# --- The skids: bent tubes with wear shoes, streamlined legs, cross tubes in their clamps, the wheels' lugs
for s in both():
    rail([(-1.30, .04, SZ), (1.08, .04, SZ), (1.36, .20, SZ)], .035, A, .25, 10, 4)
    for x in (-.95, -.2, .5): box(x-.16, x+.16, .000, .014, SZ-.022, SZ+.022, S, .003)
    for x in (-.75, .55):
        for e in (0,): loft([[(X+dx, y, z+dz) for dx, dz in ((.045, 0), (.02, .02), (-.05, 0), (.02, -.02))] for X, y, z in ((x, .05, SZ), (x*.8, .625, SZ*.55-.02))], W)
        lathe([(.040, -.05), (.040, .05)], A, 'x', x, .041, SZ, 10); cyl((x*.8, .62, 0), (x*.8, .62, SZ*.55), .028, A)
    cyl((-.35, .07, SZ), (-.35, .11, SZ), .012, S); cyl((-.55, .07, SZ), (-.55, .11, SZ), .012, S); box(-.60, -.30, .10, .115, SZ-.012, SZ+.012, S, 0)

def pad_(xy, z0, z1, m, r=.03):
    """A cushion: the outline [(x, y)] across from z0 to z1, its ends drawn in and rounded."""
    cx, cy = sum(p[0] for p in xy)/len(xy), sum(p[1] for p in xy)/len(xy); g = lambda z, k: [(cx + (x-cx)*(1-k*r/.16), cy + (y-cy)*(1-k*r/.07), z) for x, y in xy]
    loft([g(z0, .6), g(z0 + r*.35, .18), g(z0 + r, 0), g(z1 - r, 0), g(z1 - r*.35, .18), g(z1, .6)] if r > .05 else [g(z0, .5), g(z0 + r*.6, .08), g(z1 - r*.6, .08), g(z1, .5)], m)
def loopy(x0, x1, y0, y1, r, z, n=1):
    out = []
    for cx, cy, a in ((x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180), (x1-r, y0+r, 270)): out += [(cx + r*math.cos(R(a + 90*i/n)), cy + r*math.sin(R(a + 90*i/n)), z) for i in range(n+1)]
    return out
def frame_seam(x0, x1, y0, y1): Q = [Vector(p) for p in ((x1, y1, .0185), (x0, y1, .0185), (x0, y0, .0185), (x1, y0, .0185))]; look_sweep(Q + Q[:1], .0028, 'bit_seam', 3)
from contextlib import nullcontext
# (his reel is low, at his shoulders: from the height of a man's the strap went through the back of his head)
BELT_REEL, BELT_HANG, BELT_LOW = (-.472, 1.36, .440), (.06, 1.02, .490), (-.03, .775, .492)
def cabin_seat(m):
    """An R22's seat (est. from pictures): a deep cushion rolled over its front edge, its sides raised, three pleats across the back, a head cushion; its three
    straps: the empty seat's lie shut across it, his is one strap that hangs beside the seat until he puts it on."""
    with at(.15, CUSH, SZP), tag(m if m == 'seat' else 'seat2'):
        pad_([(-.25, -.105), (.20, -.115), (.252, -.09), (.262, -.045), (.235, -.010), (.12, 0), (-.23, 0)], -.150, .150, m)
        for z in (-.172, .172): pad_([(-.25, -.105), (.20, -.115), (.258, -.09), (.268, -.035), (.235, .008), (.12, .022), (-.23, .020)], z - .036, z + .036, m, .022)
        for i in range(3):       # (the back: its face where it always was, 0.235 behind the seat's middle)
            y0 = .035 + i*.143; k = lambda y: -.230 - .121*y
            pad_([(k(y0), y0), (k(y0 + .07) + .012, y0 + .07), (k(y0 + .138), y0 + .138), (k(y0 + .138) - .075, y0 + .138), (k(y0) - .075, y0)], -.148, .148, m, .022)
        for z in (-.170, .170): pad_([(-.232, .03), (-.226, .16), (-.244, .32), (-.275, .462), (-.355, .462), (-.310, .03)], z - .034, z + .034, m, .022)
        pad_([(-.312, .470), (-.304, .50), (-.308, .56), (-.328, .588), (-.366, .582), (-.370, .470)], -.098, .098, m, .035)       # (narrow enough for his belt to go by)
    # (all of his seat but its cushions is a part of its own: it goes ahead on the rail with them, js/kelo-cab.js keloCabSlideSeat)
    with on(empty('ctl_seat')) if m == 'seat' else nullcontext(), at(.15, CUSH, SZP):
        prism([(-.29, -.06), (-.345, .46), (-.361, .455), (-.315, -.06)], -.195, .195, 'console_grey', b=.006)       # (its shell; narrow behind the head cushion, the belts go by it)
        prism([(-.335, .40), (-.368, .56), (-.386, .56), (-.357, .40)], -.090, .090, 'console_grey', b=.006)
        for z in (-.09, .09): cyl((-.318, .42, z), (-.325, .52, z), .008, 'bit_steel', seg=4)
        # the lap belt: from the frame up both sides of the cushion; his is worn low over his lap by him, the empty seat's lies shut across the cushion
        for z in (-.206, .206) if m != 'seat' else (): prism([(-.235, -.10), (-.19, -.10), (-.12, .045), (-.165, .045)], z - .005, z + .005, 'seat_web', b=0)
        if m != 'seat':
            plate([(-.165, .027, -.208), (-.120, .027, -.208), (-.120, .024, .208), (-.165, .024, .208)], .003, 'seat_web'); box(-.175, -.110, .022, .042, .03, .10, 'bit_steel', .004); box(-.160, -.125, .042, .046, .045, .085, 'knob_red', 0)
        else:       # his buckle, on its stalk at the inner side of the cushion (the tongue goes in from above)
            prism([(-.200, -.10), (-.168, -.10), (-.118, .040), (-.150, .040)], -.226, -.206, 'bit_black', b=.002); box(-.160, -.110, .035, .105, -.236, -.216, 'bit_black', .004); box(-.152, -.118, .080, .1055, -.238, -.234, 'knob_red', 0)
    # the shoulder strap from its reel on the wall: over the empty seat's back down to the lap belt
    y, z = (1.552, SZP + .135) if m != 'seat' else BELT_REEL[1:]; box(-.535, -.475, y-.052, y+.048, z-.035, z+.035, 'console_grey', .010); box(-.480, -.470, y-.017, y+.013, z-.026, z+.026, 'bit_black', 0)
    if m != 'seat':
        Q = [(-.475, 1.552), (-.30, 1.470), (-.200, 1.468), (-.140, 1.415), (-.110, 1.330), (-.066, 1.10), (-.052, .96), (-.045, .905)]
        for a, b in zip(Q, Q[1:]): plate([(a[0], a[1], z-.023), (a[0], a[1], z+.023), (b[0], b[1], z+.023), (b[0], b[1], z-.023)], .003, 'seat_web')
        return
    # his: one strap from the reel through its tongue to a bolt low on the seat's outer side. Not worn it hangs beside the seat (ctl_belt); worn it is drawn over
    # his body by js/seatbelt.js, from the same three places (mark_belt_*), and only the tongue (ctl_tongue) is this one still
    cyl((BELT_LOW[0], BELT_LOW[1], SZP + .190), (BELT_LOW[0], BELT_LOW[1], BELT_LOW[2] + .006), .014, 'bit_steel', seg=8)
    with on(empty('ctl_belt')):
        Q = [BELT_REEL, (-.27, 1.21, .487), BELT_HANG, BELT_LOW]
        W = [Vector((0, 0, .023)), Vector((.010, .014, .006)).normalized()*.023, Vector((.014, .012, .002)).normalized()*.023, Vector((.023, 0, 0))]
        Q = [Vector(q) for q in Q]
        for a, b, u, v in zip(Q, Q[1:], W, W[1:]): plate([a - u, a + u, b + v, b - v], .003, 'seat_web')
    with on(empty('ctl_tongue', BELT_HANG)):       # (its plate points down along -y, into the buckle; the strap goes through the slot in its head, along x)
        box(-.030, .030, -.004, .018, -.0035, .0035, 'bit_black', .003); box(-.011, .011, -.040, -.004, -.0015, .0015, 'bit_steel', 0)
    empty('mark_belt_reel', BELT_REEL); empty('mark_belt_low', BELT_LOW); empty('mark_belt_buckle', (.15 - .135, CUSH + .105, SZP - .226))

# --- The cockpit: floor, seats on their boxes, console with the instruments, pedals, the two flying controls
FLOOR, CUSH, SZP = .69, .85, .28
HX, HY, HZ = .15 - .1, CUSH + .1, SZP
prism([(-.54, -.47), (.62, -.47), (.86, -.42), (1.05, -.28), (1.05, .28), (.86, .42), (.62, .47), (-.54, .47)], FLOOR-.022, FLOOR, 'rubber', 'y', 0)
for s in both():
    with tag('seat'):
        box(-.12, .36, FLOOR-.002, CUSH-.10, SZP-.195, SZP+.195, 'console_grey', .012)
    cabin_seat('seat' if s > 0 else 'seat_passenger')
    rail([pt(-.36, 6, -.002), (-.28, 1.16, .53), (-.28, 1.38, .515), pt(-.36, 30, -.002)], .012, B, .03)      # (its feet on the post, clear of the door)
box(-.548, -.30, FLOOR, 1.12, -.44, .44, 'console_grey', .02)       # the shelf behind the seats
# the wall behind him: padded panels with their seams and buttons, a grab handle, the first-aid pouch, a headset on its hook, the plate of limits
WX = -.540
for i, (z0, z1) in enumerate(((-.415, -.145), (-.137, .137), (.145, .415))):
    for y0, y1 in ((1.135, 1.475), (1.483, 1.79)):
        if i != 1 and y1 > 1.7: y1 = 1.70
        with wall(WX, 0, 0, 'x'): loft([loopy(-z1 + e, -z0 - e, y0 + e, y1 - e, .035, d) for e, d in ((0, -.004), (.012, .018))], 'paint_lining'); lathe([(.010, .016), (.007, .021), (0, .022)], 'bit_seam', x=-(z0+z1)/2, y=(y0+y1)/2, seg=8, cap=False); frame_seam(-z1 + .022, -z0 - .022, y0 + .022, y1 - .022)
box(WX + .012, WX + .075, 1.20, 1.37, -.085, .085, 'knob_red', .016); box(WX + .074, WX + .078, 1.265, 1.305, -.050, .050, 'decal_white', 0); box(WX + .074, WX + .079, 1.235, 1.335, -.020, .020, 'decal_white', 0)
rail([(WX + .015, 1.86, -.20), (WX + .060, 1.86, -.20), (WX + .060, 1.86, .20), (WX + .015, 1.86, .20)], .011, B, .03)
with at(WX + .055, 1.60, 0):       # the passenger's headset: band, two cups, its microphone, the coiled lead
    cyl((-.045, .085, 0), (.015, .098, 0), .007, 'bit_steel', seg=6); look_sweep([Vector((0, .02 + .085*math.cos(R(a)), .085*math.sin(R(a)))) for a in range(-100, 101, 25)], .009, 'bit_black', 4)
    for z in (-1, 1): lathe([(.0, -.021), (.031, -.020), (.038, 0), (.031, .020), (0, .020)], 'bit_black', 'z', 0, .0, z*.088, 8); lathe([(.024, -.0235), (0, -.0235)] if z < 0 else [(.024, .0215), (0, .0215)], 'bit_green', 'z', 0, 0, z*.088, 10, cap=False)
    look_sweep([Vector(q) for q in ((.015, -.03, .088), (.045, -.065, .07), (.055, -.075, .03))], .004, 'bit_steel', 4); hose([(0, -.035, -.088), (-.01, -.12, -.080), (-.01, -.16, -.03), (-.015, -.20, .05)], .006, 'bit_black', 5, 3)
with wall(WX + .020, 1.60, .28, 'x'): box(-.075, .075, -.050, .050, -.002, .002, 'decal_white', 0); [quad(-.062, .062 - .03*(i % 2), .030 - i*.017, .036 - i*.017, .0035, 'bit_black') for i in range(5)]
with tag('console'):
    prism([(.76, FLOOR), (.92, FLOOR), (.93, 1.0), (.72, 1.0)], -.085, .085, 'console_grey', b=.015)
    # (a low desk that slopes to him, as a pedestal's panel does: he reads it looking down, and so does the lens of the view inside, over it from the front)
    prism([(.668, .965), (.655, 1.005), (.885, 1.205), (.925, 1.205), (.955, 1.15), (.945, .965)], -.215, .215, B, b=.014)
with at(.7676, 1.1047, 0, rz=-49), wall(-.0005, -.010, 0, '-x'):
    # seven dials as an R22 has them (airspeed, rotor and engine, altimeter; climb, manifold pressure, compass card, engine gauges): a pale ring, black face, marks, the
    # green and yellow arcs and the red line, a white needle; the lamps' row over them, the radio, the switches
    for i, (u, v) in enumerate(((-.145, .085), (-.045, .085), (.055, .085), (.150, .085), (-.145, -.015), (-.045, -.015), (.055, -.015))):
        lathe([(.0455, -.004), (.0455, .006), (.0375, .005)], 'bit_steel', x=u, y=v, seg=11, cap=False); lathe([(.0385, .0035), (0, .0035)], 'bit_black', x=u, y=v, seg=11, cap=False); a = 40 + 71*i
        for k in range(9):
            with at(u, v, .0042, rz=-132 + 33*k): flat([(-.0014, .027, 0), (.0014, .027, 0), (.0014, .035, 0), (-.0014, .035, 0)], 'decal_white')
        for c, b0, b1 in (('bit_green', -100, 20), ('decal_yellow', 20, 70), ('decal_red', 70, 78)):
            n = max(1, round((b1 - b0)/50)); w = lambda q, rr: (u + rr*math.sin(R(q)), v + rr*math.cos(R(q)), .0040); [flat([w(b0 + (b1-b0)*(e+1)/n, .0235), w(b0 + (b1-b0)*(e+1)/n, .0270), w(b0 + (b1-b0)*e/n, .0270), w(b0 + (b1-b0)*e/n, .0235)][::-1], c) for e in range(n)]
        with at(u, v, .0052, rz=a): flat([(-.004, -.008, 0), (.004, -.008, 0), (.0012, .029, 0), (-.0012, .029, 0)], 'decal_white')
        quad(u-.004, u+.004, v-.004, v+.004, .0058, 'bit_steel')
    box(.105, .195, -.060, .030, -.004, .008, 'bit_black', .003); box(.112, .188, -.012, .022, .008, .0095, 'bit_green', 0); [quad(.116 + k*.014, .124 + k*.014, -.002, .012, .0110, 'decal_black') for k in range(5)]
    for x in (.124, .150, .176): lathe([(.009, .008), (.008, .018), (0, .018)], 'bit_steel', x=x, y=-.038, seg=8, cap=False)
    for i in range(6): box(-.17+i*.05-.008, -.17+i*.05+.008, -.112, -.084, -.004, .012, 'knob_red' if i == 0 else 'bit_steel', 0)
    for i in range(5): box(-.108+i*.05-.012, -.108+i*.05+.012, .1345, .1445, -.004, .005, ('lamp_red', 'lamp_amber', 'lamp_amber', 'bit_green', 'lamp_red')[i], 0)
# the console's back, before the lens of the view inside: its cover with four screws and a vent, the wires and tubes that come out of it
with at(.9505, 1.06, 0, rz=-3), wall(0, 0, 0, 'x'):
    box(-.185, .185, -.075, .070, -.010, .008, 'console_grey', .005)
    for u in (-.165, .165):
        for v in (-.058, .054): lathe([(.009, .006), (.009, .011), (.004, .012), (0, .010)], 'bit_steel', x=u, y=v, seg=8, cap=False)
    for k in range(6): quad(-.115, .025, -.050 + k*.016, -.043 + k*.016, .0095, 'bit_black')
    box(.055, .150, -.045, .030, .0075, .0090, 'decal_white', 0); [quad(.064, .140 - .02*(k % 3), .016 - k*.013, .021 - k*.013, .0105, 'bit_black') for k in range(4)]
for z, m, r0 in ((-.12, B, .010), (.03, 'bit_steel', .007), (.07, B, .012)): hose([(.935, .985, z), (.975, .95, z*.9), (.985, .86, z*.7), (.955, .75, z*.6), (.925, .70, z*.6)], r0, m, 4, 2)
for s, nm in ((1, 'L'), (1, 'R'), (-1, 'L'), (-1, 'R')):
    dz = -.08 if nm == 'L' else .08; e = empty('ctl_pedal_' + nm, (.88, FLOOR, SZP-.03+dz)) if s > 0 else None
    def ped():
        lathe([(.02, -.012), (.02, .012)], B, 'z', 0, .008, 0, 8); rail([(0, .005, 0), (-.01, .07, 0), (-.036, .12, 0)], .010, B, .03)
        with at(-.05, .12, 0, rz=17): box(-.004, .012, -.055, .055, -.038, .038, S, .004); [box(-.010, -.002, -.04+i*.026-.005, -.04+i*.026+.005, -.034, .034, 'rubber', 0) for i in range(4)]
    if s > 0:
        with on(e): ped()
        empty('mark_pedal_' + nm, (-.05, .12, 0), parent=e)
    else:
        with at(.88, FLOOR, -(SZP-.03)+dz): ped()
cy = empty('ctl_cyclic', (.45, FLOOR, 0))
with on(cy), tag('cyclic'):
    lathe([(.05, -.004), (.045, .02), (.03, .035), (.022, .06)], 'rubber', 'y', seg=12); rail([(0, 0, 0), (.0, .2, 0), (.03, .40, 0)], .018, B, .1, 8)
    look_sweep([Vector((.06, .42, -SZP)), Vector((.045, .418, -.14)), Vector((.03, .405, 0)), Vector((.045, .418, .14)), Vector((.06, .42, SZP))], .014, B, 8); ball(.03, .405, 0, .03, S, 10)
    for z in (-SZP, SZP): lathe([(.012, -.012), (.021, 0), (.018, .035), (.021, .07), (.023, .088), (.014, .10), (0, .10)], 'rubber', 'y', .06, .41, z, 10); box(.034, .046, .475, .492, z-.007, z+.007, 'knob_red', 0)
empty('mark_cyclic_grip', (.06, .47, SZP), parent=cy)
co = empty('ctl_collective', (-.08, CUSH-.12, 0))
with on(co), tag('collective'):
    cyl((0, 0, 0), (.37, .1645, 0), .014, B, seg=10); cyl((.262, .1165, 0), (.375, .1667, 0), .022, 'rubber', seg=12); cyl((.375, .1667, 0), (.392, .1743, 0), .024, B, seg=12)
    lathe([(.035, -.02), (.035, .02)], S, 'z', 0, 0, 0, 10)
empty('mark_collective_grip', (.32, .142, 0), parent=co)
box(-.14, -.02, FLOOR, CUSH-.10, -.05, .05, 'console_grey', .008)
lathe([(.032, .0), (.032, .05), (.02, .06), (0, .06)], B, 'y', .62, pt(.62, 90)[1]-.072, 0, 10, cap=False)      # the compass under the windscreen's middle post
empty('mark_hpoint', (HX, HY, HZ)); empty('mark_eye', (HX+.07, HY+.72, HZ)); empty('mark_floor_heel', (HX+.55, FLOOR, HZ)); empty('mark_grab_R', (-.28, 1.26, .53)); empty('mark_step_1', (0, .075, SZ))

# --- The main rotor (turns about y): teetering yoke, the blades' grips on their hinges, pitch links from the swashplate, two blades of real section
with on(empty('rotor', (0, HUB, 0))):
    lathe([(.045, -.055), (.045, .045), (.025, .06), (0, .06)], S, 'y', seg=12, cap=False); cyl((0, .01, -.10), (0, .01, .10), .022, S)
    lathe([(.040, -.175), (.10, -.170), (.10, -.150), (.040, -.145)], S, 'y', seg=16)
    for a in (0, 180):
        with at(ry=a):
            for z in (-.062, .062): prism([(-.02, -.03), (.26, -.026), (.29, 0), (.26, .026), (-.02, .035)], z-.012, z+.012, A, b=.004)
            cyl((.24, 0, -.085), (.24, 0, .085), .017, S); prism([(.19, -.03), (.36, -.028), (.44, -.013), (.44, .013), (.36, .028), (.19, .03)], -.046, .046, 'frame_dark', b=.008)
            rail([(.32, 0, .04), (.30, -.005, .115), (.12, -.01, .115)], .012, S, .03); cyl((.12, -.01, .115), (.085, -.16, .06), .008, S)
            C_ = [(.045, 0), (.028, .010), (-.02, .0125), (-.135, .0), (-.02, -.0075), (.028, -.008)]      # (z, y): the round edge in front
            loft([[(x, y*k, z*-1*q) for z, y in C_] for x, q, k in ((.40, .55, 1.2), (.62, 1, 1), (3.70, 1, .9))], 'frame_dark'); loft([[(x, y*k, z*-1*q) for z, y in C_] for x, q, k in ((3.70, 1, .92), (3.80, 1, .9), (RR, .8, .5))], W)
# --- The tail rotor (about z): two blades on their hub
with on(empty('tailRotor', (TX, TY, TZ))):
    lathe([(0, -.04), (.045, -.04), (.045, .03), (.025, .045), (0, .045)], A, seg=12, cap=False)
    for a in (0, 180):
        with at(rz=a): cyl((0, 0, 0), (.15, 0, 0), .020, S, seg=8); loft([[(x, y*q, z) for y, z in ((.045, 0), (.02, .009), (-.05, 0), (.02, -.009))] for x, q in ((.10, .7), (.16, 1), (TR-.08, 1))], 'frame_dark'); loft([[(x, y*q, z) for y, z in ((.045, 0), (.02, .009), (-.05, 0), (.02, -.009))] for x, q in ((TR-.08, 1), (TR, .9))], 'paint_white')
empty('seat', (.15, .85 - .3/U, SZP))
for a, b in (('cyclic', 'console'), ('cyclic', 'seat'), ('collective', 'console'), ('seat', 'console'), ('cyclic', 'collective')): apart(a + ' and ' + b, a, b)
finish('helicopter')
