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
colour('paint_blue', 0x1f55d6, .3, .3); colour('paint_lining', 0x9aa0a6, 0, .85); colour('lamp_green', 0x16a34a, 0, .3); colour('lamp_red', 0xd81e1e, 0, .3)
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
        with wall(0, 0, 0, 'x'): lathe([(.052, -.03), (.052, .010), (.044, .012)], B, seg=14, cap=False); lathe([(.044, .006), (0, .012)], 'lamp_white', seg=12, cap=False)
rail([(1.30, .90, 0), (1.31, .86, 0), (1.345, .86, 0)], .007, S, .01)
# (from inside, js/insidecam.js: the shell is lined, and the wall behind the seats meets it all round; its few corners left slits of sky)
for s in both(): skin(XS, TH, (lambda *q: kind(*q) != 'glass' and not (s > 0 and leafs(*q)), 'paint_lining'), -.012, True)
bulk = [pt(-.55, a) for a in TH]; plate(bulk + [(x, y, -z) for x, y, z in bulk[-2:0:-1]], .012, 'paint_lining')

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
loft([[(x, y if x < -.60 else 1.074 + 1.04*(1 - (abs(z)/.58)**2.4)**(1/2.4), z) for x, y, z in foil(1.90, -.98, .20, .17)]] + [foil(*q) for q in ((2.13, -.80, .19, .155), (2.24, -.56, .15, .12), (2.38, -.32, .11, .085), (2.45, -.24, .08, .06))], P)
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

# --- The cockpit: floor, seats on their boxes, console with the instruments, pedals, the two flying controls
FLOOR, CUSH, SZP = .69, .85, .28
HX, HY, HZ = .15 - .1, CUSH + .1, SZP
prism([(-.54, -.47), (.62, -.47), (.86, -.42), (1.05, -.28), (1.05, .28), (.86, .42), (.62, .47), (-.54, .47)], FLOOR-.022, FLOOR, 'rubber', 'y', 0)
for s in both():
    with tag('seat'):
        box(-.12, .36, FLOOR-.002, CUSH-.10, SZP-.195, SZP+.195, 'console_grey', .012)
    seat(.15, CUSH, SZP, 'seat' if s > 0 else 'seat_passenger', w=.42, back=.58, belt=True)
    hose([(-.17, CUSH+.56, SZP-.10), (-.06, CUSH+.50, SZP-.10), (-.04, CUSH+.26, SZP-.12), (-.03, CUSH+.05, SZP-.16)], .009, B, 4, 3)
    rail([pt(-.36, 6, -.002), (-.28, 1.16, .53), (-.28, 1.38, .515), pt(-.36, 30, -.002)], .012, B, .03)      # (its feet on the post, clear of the door)
box(-.548, -.30, FLOOR, 1.12, -.44, .44, 'console_grey', .02)       # the shelf behind the seats
with tag('console'):
    prism([(.76, FLOOR), (.92, FLOOR), (.93, 1.0), (.72, 1.0)], -.085, .085, 'console_grey', b=.015)
    prism([(.665, .97), (.705, 1.27), (.735, 1.30), (.80, 1.29), (.94, 1.10), (.93, .97)], -.215, .215, B, b=.018)
with at(.685, 1.12, 0, rz=-7.6), wall(-.0005, 0, 0, '-x'):
    for i, (u, v) in enumerate(((-.145, .085), (-.045, .085), (.055, .085), (.150, .085), (-.145, -.015), (-.045, -.015), (.055, -.015))):
        lathe([(.043, -.004), (.043, .005), (.036, .006)], S, x=u, y=v, seg=14, cap=False); lathe([(.036, .0035), (0, .0035)], 'screen', x=u, y=v, seg=14, cap=False); a = 40 + 71*i
        with at(u, v, .0052, rz=a): flat([(-.004, -.006, 0), (.004, -.006, 0), (.001, .028, 0), (-.001, .028, 0)], 'decal_white')
    box(.105, .19, -.06, .03, -.004, .006, 'screen', .002)
    for i in range(6): box(-.17+i*.05-.008, -.17+i*.05+.008, -.112, -.084, -.004, .012, 'knob_red' if i == 0 else 'bit_steel', 0)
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
