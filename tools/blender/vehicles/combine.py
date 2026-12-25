# The combine harvester (js/farmmodels.js farmCombineModel, sizes in COMBINE_DIM), without its header.
# blender -b --python tools/blender/vehicles/combine.py  ->  assets/models/vehicles/combine.glb
#
# Sizes (metres; 1.6 units a metre). Reference: John Deere S780 class (koneviesti.fi konedata, S760-S790 2017-):
# 3.99 m wide without the header, 4.0 m high to the cab; length 9.0 m here with the unloading auger folded (the S770
# on the same chassis: 9.1 m, lectura-specs). Drive tyres 1.9 m across (620/70R42 class), 0.65 m wide, centred
# +-1.67 m, so 3.99 m over them; steering tyres 1.24 m across at x -3.1 (4.7 m wheelbase: the drawn one, not checked
# against a sheet). Cab floor 2.3 m, roof underside 3.85 m, seat cushion 2.75 m: adult Kelo (about 1.03 m seated) fits.
# Pivots (all COMBINE_DIM's): the unloading auger on the grain tank's back-left corner (-2.2, 3.55, -1.58), folded
# along the left side, its spout 6.0 m out; js/farm.js swings it out (about y) while it unloads. The grain heap in
# the tank and the header hitch point stay the drawn ones.
# What it is made of (looks: look.py, farmkit.py; shapes est. from pictures of the S700s): side shields with their joints and band, the rotary screen,
# the open grain tank with its flaps and augers, the feeder house, the cab with its curved front and door, ladder and landing, chopper and spreader.
# The driver's place (John Deere CommandView III, est. from photos): the seat on the centre line, a tilting 15 in wheel on its pedestal, two brake
# pedals right of the column, the tilt pedal left, the CommandPro lever on the right armrest, the display on the corner post, the trainer's seat left.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmkit import *

colour('paint_teal', 0x1d6a86, .15, .32); colour('paint_teal_dark', 0x154d62, .15, .4); colour('rim_cream', 0xe7dcc0, .2, .4); colour('chassis_dark', 0x262b30, 0, .65)
body = begin(); glass(0x9fc4d8, .30)
P, P2, Y, D, B, S = 'paint_teal', 'paint_teal_dark', 'rim_cream', 'chassis_dark', 'black', 'steel'
SAME['frame_dark'] = D
FX, FR, FZ, FW = 1.6, .95, 1.67, .65; RX, RR, RZ, RW = -3.1, .62, 1.2, .45      # wheels (COMBINE_DIM)
AX, AY, AZ, AL = -2.2, 3.55, -1.58, 6.0; FLOOR, CUSH, ROOF = 2.3, 2.75, 3.85

# --- Wheels, axles, the frame under the body
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, FR, z))): ag_wheel(FR, FW, .55, 13, 24, side=1 if z > 0 else -1, nuts=10)
for nm, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    with on(empty(nm, (RX, RR, z))): ag_wheel(RR, RW, .33, 10, 19, side=1 if z > 0 else -1, bar=.04)
box(FX-.20, FX+.20, .75, 1.15, -1.32, 1.32, D, .03); cyl((RX, .62, -1.12), (RX, .62, 1.12), .075, D, seg=8, cap=False); box(RX-.14, RX+.14, .58, .82, -.95, .95, D, .02); prism([(RX-.40, 1.30), (RX+.40, 1.30), (RX+.12, .74), (RX-.12, .74)], -.26, .26, D, b=.02)
for s in both():
    lathe([(.30, 1.10), (.30, 1.32), (.22, 1.36), (.20, 1.52)], D, x=FX, y=FR, seg=16); prism([(FX-.28, 1.30), (FX+.28, 1.30), (FX+.20, .80), (FX-.20, .80)], .95, 1.12, D, b=.01)
    box(-4.3, 1.35, 1.12, 1.30, .86, .98, D, .008); ram((RX+.10, .72, .22), (RX+.12, .72, .84), .032, .6); hose([(-1.0, 1.15, 1.0), (.2, 1.02, 1.02), (1.35, 1.10, .95)], .018)
box(-2.6, .9, .98, 1.34, -.80, .80, D, .04); box(-.6, .5, .90, 1.10, -.7, .7, 'wear_steel', 0)      # (the cleaning shoe's belly)

# --- The side shields: four doors a side, joints between them, dark below, the light band on top; the body inside them
X_ = [1.40, 1.39, .36, .35, -1.05, -1.06, -2.45, -2.46, -3.95, -3.96, -4.55, -4.78]
low = lambda x: 1.30 if x > -2.1 else 1.30 + .24*min(1, (-2.1-x)/.5) if x > -3.9 else 1.62
top = lambda x: 2.90 if x > -3.9 else 2.90 - .42*((-3.9-x)/.9)**1.5
bul = lambda t: 1.262 + .062*(1 - (2*t-1)**4)
for s in both():
    G = []
    for x in X_:
        y0, y1 = low(x), top(x); k = 0 if x > -4.4 else (.05 if x > -4.7 else .16); T = (0, .02, .22, .235, .5, .80, .97, 1)
        G.append([(x, y0 + (y1-y0)*t, bul(t) - k - (.02 if t in (0, 1) else 0)) for t in T] + [(x, y1, 1.10)])
    cells(G, lambda i, j: B if i in (0, 2, 4, 6, 8) and j < 7 else P2 if j < 2 else B if j == 2 else P, lambda q: (0, .15*(q.y-2.1), q.z))
    loft([[(x, 2.905, 1.10), (x, 2.905, 1.352), (x, 3.0, 1.352), (x, 3.0, 1.10)] for x in (1.40, -2.42)], Y); loft([[(x, y-.004, 1.10), (x, y-.004, 1.30-k), (x, y+.05, 1.30-k), (x, y+.05, 1.10)] for x, y, k in ((-2.42, 2.905, 0), (-3.9, 2.905, 0), (-4.35, 2.775, .02), (-4.78, 2.50, .16))], Y)
    for x in (.10, -1.32, -2.72, -4.22):
        with wall(x, 1.98, 1.322 if x > -4 else 1.318): box(-.075, .075, -.022, .022, -.012, .008, B, .004); box(-.05, .05, -.006, .016, .004, .020, S, .004)
    with wall(-1.75, 1.78, 1.319): louvre(1.0, .26, 5, D)
    with wall(-.35, 1.78, 1.319): louvre(1.0, .26, 5, D)
    with wall(-.35, 2.42, 1.3245): text('KELO', .24, 'decal_white')
    with wall(.86, 2.34, 1.322): sign(.13); 
    with wall(.86, 2.12, 1.322): info(.18, .10)
    with wall(-3.2, 2.02, 1.3235) if s < 0 else wall(-2.72, 2.42, 1.3235): sign(.12)
    if s < 0:
        with wall(-3.2, 2.42, 1.322): louvre(1.1, .44, 8, D)
    else:      # the big rotary screen that keeps the chaff out of the cooler
        lathe([(.44, 1.30), (.44, 1.40), (.40, 1.42), (.385, 1.415)], D, x=-3.2, y=2.42, seg=28); lathe([(.395, 1.402), (.0, 1.402)], B, x=-3.2, y=2.42, seg=24, cap=False)
        for i in range(12):
            a = math.pi*i/6; c, q = math.cos(a), math.sin(a); flat([(-3.2+.06*c-.006*q, 2.42+.06*q+.006*c, 1.408), (-3.2+.06*c+.006*q, 2.42+.06*q-.006*c, 1.408), (-3.2+.39*c+.008*q, 2.42+.39*q-.008*c, 1.408), (-3.2+.39*c-.008*q, 2.42+.39*q+.008*c, 1.408)], S)
        for r in (.14, .26): lathe([(r-.005, 1.409), (r+.005, 1.409)], S, x=-3.2, y=2.42, seg=20, cap=False)
        lathe([(.06, 1.40), (.06, 1.43), (0, 1.435)], S, x=-3.2, y=2.42, seg=12, cap=False); box(-3.225, -3.175, 2.42, 2.83, 1.405, 1.445, D, .006)
box(-4.6, 1.38, 1.34, 2.90, -1.18, 1.18, D, .02)
# the deck behind the tank: the engine's hood with louvres, the stack, a rail
loft([[(x, 2.86, -w), (x, h-.06, -w), (x, h, -w+.08), (x, h, w-.08), (x, h-.06, w), (x, 2.86, w)] for x, h, w in ((-2.46, 3.36, 1.10), (-3.7, 3.32, 1.08), (-4.25, 3.10, 1.0), (-4.45, 2.90, .95))], P)
for z in (-.62, 0, .62):
    with wall(-3.1, 3.341, z, 'y'): louvre(.8, .44, 6, D)
for s in both():
    with wall(-3.1, 3.10, 1.087): louvre(.9, .24, 4, D)
exhaust(-2.75, 3.30, .98, .70, .06, 'exhaust_steel')
# the back: hood, chopper with its knives' cover, tailboard with vanes, spreader discs, lamps, the slow-vehicle sign, a ladder
box(-4.80, -4.56, 1.62, 2.46, -1.05, 1.05, P2, .03)
prism([(-4.42, 1.66), (-4.86, 1.70), (-4.98, 1.30), (-4.98, 1.10), (-4.50, 1.04), (-4.20, 1.30)], -1.02, 1.02, D, b=.02)
for s in both():
    lathe([(0, .98), (.33, .98), (.34, .99), (.34, 1.01), (.10, 1.03), (.06, 1.08), (0, 1.08)], S, 'y', -4.70, 0, .50, 18, cap=False)
    for i in range(4):
        with at(-4.70, .985, .50, ry=90*i+20): box(.07, .33, -.055, .0, -.006, .006, S, 0)
    for z in (.20, .45, .70, .95): prism([(-4.97, 1.115), (-4.55, 1.065), (-4.60, .97), (-5.0, 1.03)], z-.005, z+.005, S, b=0)
    with wall(-4.80, 2.02, .90, '-x'):
        box(-.075, .075, -.17, .17, -.004, .012, B, .006)
        for v, m in ((.10, 'lamp_red'), (0, 'lamp_amber'), (-.10, 'lamp_white')): lathe([(.046, .010), (.043, .024), (0, .030)], m, y=v, seg=12, cap=False)
    with wall(-4.80, 2.32, .58, '-x'): stripes(.40, .08, 5, 'decal_white', 'decal_red')
with wall(-4.8005, 2.05, 0, '-x'): flat([(-.19, -.13, .003), (.19, -.13, .003), (.03, .20, .003), (-.03, .20, .003)], 'decal_red'); flat([(-.14, -.10, .0045), (.14, -.10, .0045), (.0, .15, .0045)], 'lamp_amber')
ladder_z = -.45
for z in (ladder_z-.17, ladder_z+.17): cyl((-4.86, 1.75, z), (-4.86, 2.62, z), .015, S, seg=6); [cyl((-4.86, y, z), (-4.78, y, z), .012, S, seg=6) for y in (1.82, 2.40)]
for y in (1.80, 2.05, 2.30, 2.55): cyl((-4.86, y, ladder_z-.17), (-4.86, y, ladder_z+.17), .013, S, seg=6)

# --- The grain tank: sheet walls on ribs, flaps that widen it, the filling auger, the cross augers' covers, the window behind the cab
T0, T1, TB, TH = -2.40, 1.0, 3.0, 3.60
for s in both():
    box(T0, T1, 2.96, TH, 1.352, 1.375, P, 0); 
    for i in range(6): x = T0+.12+i*.632; box(x-.03, x+.03, 2.99, TH, 1.372, 1.394, P, 0)
    plate([(T0, TH-.01, 1.365), (T1, TH-.01, 1.365), (T1+.05, 3.93, 1.392), (T0-.05, 3.93, 1.392)], .014, P2); box(T0-.05, T1+.05, 3.915, 3.945, 1.375, 1.40, S, 0)
    for x in (-1.9, -.7, .5): prism([(1.366, TH-.05), (1.398, TH-.05), (1.398, 3.90), (1.386, 3.90)], x-.02, x+.02, D, 'x', b=0)
for x, k in ((T0, -1), (T1, 1)):
    box(x-.012, x+.012, 2.96, TH, -1.37, 1.37, P, 0); plate([(x, TH-.01, -1.365), (x, TH-.01, 1.365), (x+.05*k, 3.93, 1.39), (x+.05*k, 3.93, -1.39)], .014, P2); box(x+.05*k-.012, x+.05*k+.012, 3.915, 3.945, -1.40, 1.40, S, 0)
box(T0, T1, 2.95, 3.02, -1.36, 1.36, 'wear_steel', 0)
for z in (-.45, .45): prism([(z-.17, 3.01), (z+.17, 3.01), (z, 3.16)], T0+.02, T1-.02, 'wear_steel', 'x', b=0)
cyl((.55, 3.0, .85), (-.55, 3.74, .10), .13, S, seg=12); box(-.75, -.45, 3.70, 3.72, -.10, .30, S, 0); cyl((-.68, 3.01, .1), (-.60, 3.72, .1), .022, D)
for z in (-.7, 0, .7): cyl((T0+.01, 3.55, z), (T1-.01, 3.55, z), .018, D, seg=6)
with wall(T1+.012, 3.30, -.0, 'x'): box(-.45, .45, -.20, .20, -.004, .008, B, 0); quad(-.42, .42, -.17, .17, .0095, 'screen')

# --- The feeder house down to the header's face, its rams, the drive shaft's coupler, the platform's front beam
prism([(1.30, 1.30), (3.02, .80), (3.06, .82), (3.06, 1.66), (2.98, 1.76), (1.30, 2.18)], -.70, .70, P, b=.02)
for s in both():
    with at(1.30, 1.72, .701, rz=-14.5): box(.10, 1.60, -.02, .02, -.004, .012, P2, 0); box(.10, 1.60, .22, .25, -.004, .012, P2, 0)
    ram((1.72, .80, .80), (2.76, 1.12, .80), .055, .55); box(1.62, 1.80, .72, .88, .72, .88, D, 0); box(2.70, 2.82, 1.02, 1.20, .69, .83, D, .006)
    box(3.03, 3.11, .80, 2.0, .60, .75, D, .008); prism([(3.05, 1.88), (3.18, 2.02), (3.18, 1.90), (3.10, 1.80)], .62, .73, D, b=0)
box(3.03, 3.11, .80, .92, -.75, .75, D, .008); box(3.03, 3.10, 1.62, 1.74, -.75, .75, D, .008); box(3.055, 3.065, .9, 1.65, -.62, .62, B, 0)
for i in range(4): box(3.062, 3.075, 1.0+i*.17, 1.03+i*.17, -.60, .60, S, 0)
cyl((2.92, 1.0, -.68), (3.24, 1.0, -.68), .035, S, seg=8); lathe([(.10, 3.0), (.12, 3.16), (.105, 3.16), (.09, 3.0)], 'lever_yellow', 'x', 0, 1.0, -.68, 14); box(2.95, 3.05, .90, 1.10, -.80, -.62, D, 0)
box(1.40, 3.12, 2.16, 2.225, -.89, .89, D, .012); prism([(1.36, 1.80), (1.70, 2.17), (1.36, 2.17)], -.8, -.72, D, b=0); prism([(1.36, 1.80), (1.70, 2.17), (1.36, 2.17)], .72, .8, D, b=0)
box(1.33, 1.50, 2.10, 2.90, -.86, .86, D, .012)

# --- The cab: floor, posts, the curved front glass from the floor up, the door on the left, the roof with its lamps
xf = lambda z: 3.06 + .13*(1 - (z/.86)**2); RZ_ = [-.86 + 1.72*i/8 for i in range(9)]
prism([(1.47, -.88), (3.06, -.88)] + [(xf(z)+.02, z) for z in RZ_[1:-1]] + [(3.06, .88), (1.47, .88)], 2.222, FLOOR, D, 'y', b=0); prism([(1.52, -.82), (3.02, -.82), (3.10, -.4), (3.13, 0), (3.10, .4), (3.02, .82), (1.52, .82)], FLOOR-.002, FLOOR+.006, 'rubber', 'y', b=0)
cells([[(xf(z), y, z) for y in (FLOOR-.01, 3.86)] for z in RZ_], lambda i, j: 'glass', lambda q: (1, 0, q.z*.3))
for y0, y1 in ((FLOOR-.01, FLOOR+.045), (3.78, 3.86)): loft([[(xf(z)-.014, y0, z), (xf(z)+.012, y0, z), (xf(z)+.012, y1, z), (xf(z)-.014, y1, z)] for z in RZ_], B)
for s in both():
    box(3.02, 3.09, FLOOR-.01, 3.87, .825, .885, B, .012); box(1.47, 1.56, FLOOR-.01, 3.87, .80, .885, B, .012)
    a, b, z = 1.555, 3.025, .862
    if s > 0:      # (the right side's fixed window; the left is the door, a part of its own)
        for x0, x1, y0, y1 in ((a, a+.045, FLOOR+.02, 3.83), (b-.045, b, FLOOR+.02, 3.83), (a+.04, b-.04, 3.785, 3.83), (a+.04, b-.04, FLOOR+.02, FLOOR+.07)): box(x0, x1, y0, y1, z-.014, z+.014, B, 0)
        box(a+.03, b-.03, FLOOR+.06, 3.80, z-.003, z+.003, 'glass', 0)
    if s > 0: [cyl((3.03, y-.05, .892), (3.03, y+.05, .892), .012, S, seg=6) for y in (2.55, 3.60)]
    mirror([(3.06, 3.74, .87), (3.03, 3.72, 1.12), (3.03, 3.56, 1.12)], .17, .34)
    with wall(3.262, 3.915, .30, 'x'): lamp(.17, .075, .05)
    with wall(3.250, 3.915, .58, 'x'): lamp(.17, .075, .05)
    with at(3.13, 3.915, .84, ry=-40):
        with wall(0, 0, 0, 'x'): lamp(.14, .075, .05)
    with wall(1.44, 3.90, .72, '-x'): lamp(.15, .075, .04)
with at(mirror=True):      # (left: a narrow fixed window behind the door's post)
    for x0, x1, y0, y1 in ((1.555, 1.60, FLOOR+.02, 3.83), (2.165, 2.212, FLOOR+.02, 3.83), (1.59, 2.18, 3.785, 3.83), (1.59, 2.18, FLOOR+.02, FLOOR+.07)): box(x0, x1, y0, y1, .848, .876, B, 0)
    box(1.585, 2.18, FLOOR+.06, 3.80, .859, .865, 'glass', 0)
with on(empty('door', (2.22, 0, -.862))):      # (js/boarding.js swings it open for him, back over the landing: he climbed in and out through the glass, BUG-541)
    W, lo, hi = 3.022-2.22, FLOOR+.02, 3.83
    for x0, x1, y0, y1 in ((0, .04, lo, hi), (W-.045, W, lo, hi), (.03, W-.04, hi-.045, hi), (.03, W-.04, lo, lo+.05)): box(x0, x1, y0, y1, -.014, .014, B, 0)
    box(.03, W-.03, lo+.04, hi-.03, -.003, .003, 'glass', 0)
    for y in (2.55, 3.60): box(-.012, .010, y-.05, y+.05, -.034, -.012, S, 0)
    # (handle and rail as on the big tractor's door, tractor4wd.py)
    for y in (2.40, 3.22): box(W-.160, W-.100, y-.03, y+.03, -.020, -.010, B, 0)
    rail([(W-.13, 2.40, -.014), (W-.13, 2.40, -.093), (W-.13, 3.22, -.093), (W-.13, 3.22, -.014)], .011, S, .03)
    rail([(.10, 3.20, .014), (.10, 3.20, .072), (W-.08, 3.20, .072), (W-.08, 3.20, .014)], .010, B, .02)
box(1.50, 1.53, FLOOR, 2.95, -.81, .81, 'console_grey', 0); box(1.512, 1.518, 2.94, 3.86, -.81, .81, 'glass', 0); box(1.50, 1.53, 2.93, 2.98, -.81, .81, B, 0)
RO = [(1.42, -.80), (1.50, -.94), (2.95, -.96), (3.20, -.82), (3.29, -.40), (3.30, 0), (3.29, .40), (3.20, .82), (2.95, .96), (1.50, .94), (1.42, .80)]; mid = lambda k: [(2.36+(x-2.36)*k, z*k) for x, z in RO]
loft([[(x, y, z) for x, z in mid(k)] for y, k in ((3.845, .97), (3.86, 1.0), (3.95, 1.0), (3.985, .95), (4.0, .75))], P); box(1.58, 3.0, 3.825, 3.848, -.80, .80, 'console_grey', 0)
rail([(xf(-.1)+.014, 3.80, -.1), (xf(-.1)+.016, 2.95, .20)], .008, B); cyl((xf(.3)+.014, 2.72, .32), (xf(.05)+.016, 3.42, .02), .008, 'rubber', seg=5)
lathe([(.045, 0), (.045, .03), (.03, .05), (0, .052)], 'lamp_amber', 'x', 1.37, 3.93, -.62, 10, cap=False); box(1.36, 1.46, 3.90, 3.96, -.66, -.58, B, 0)
rail([(2.44, 3.14, -.860), (2.44, 3.14, -.90), (2.40, 3.30, -.90), (2.40, 3.30, -.860)], .010, S, .01)

# --- The landing left of the cab, its rails, the steps down before the tyre. They lean in, and the landing ends where they begin: straight under one
# another he went up through each of them and through the landing's grating, both ways, 2.3 s (BUG-541; the big tractor's way, tractor4wd.py)
grating(1.85, 2.55, 2.295, -1.42, -.88, S, 7); box(1.85, 2.55, 2.15, 2.255, -.95, -.88, D, 0); box(1.85, 1.90, 2.17, 2.27, -1.42, -.88, D, 0); box(2.50, 2.55, 2.17, 2.27, -1.42, -.88, D, 0)
rail([(2.13, 2.29, -1.40), (2.13, 3.25, -1.40), (1.86, 3.25, -1.40), (1.86, 3.25, -.90)], .020, Y, .08); rail([(2.13, 2.80, -1.40), (1.86, 2.80, -1.40), (1.86, 2.80, -.90)], .014, Y); cyl((1.86, 2.29, -1.40), (1.86, 3.20, -1.40), .018, Y)      # (it ends where the open door hangs)
LZ = [-1.74+i*.185 for i in range(5)]; LY = [.47+i*.3825 for i in range(5)]; SX = 2.80
for y, z in zip(LY, LZ):
    box(SX-.19, SX+.19, y-.022, y+.0125, z-.09, z+.09, S, .003); [box(SX-.17+k*.15, SX-.13+k*.15, y+.012, y+.017, z-.085, z+.085, B, 0) for k in range(3)]
for x in (SX-.196, SX+.196):
    loft([[(x-.006, y, z-.03), (x+.006, y, z-.03), (x+.006, y, z+.03), (x-.006, y, z+.03)] for y, z in ((.43, -1.76), (2.0, -1.0))], D); box(x-.006, x+.006, 1.86, 2.23, -1.01, -.86, D, 0)
box(SX-.196, SX+.196, 2.21, 2.228, -.90, -.86, D, 0)
for i in range(5): empty('mark_step_%d' % (i+1), (SX, LY[i]+.0125, LZ[i]-.05))
RZ = lambda y: -1.766 + (y-1.1)*.45
rail([(SX+.198, .66, -1.64), (SX+.30, .74, -1.74), (SX+.30, 1.10, RZ(1.10)), (SX+.30, 3.0, RZ(3.0)), (SX+.30, 3.07, -.87)], .018, Y, .06)
rail([(SX-.198, .66, -1.64), (SX-.23, .74, -1.74), (SX-.23, 1.10, RZ(1.10)), (SX-.23, 2.05, RZ(2.05)), (SX-.23, 2.07, -1.12)], .018, Y, .05); box(2.53, SX-.21, 2.03, 2.23, -1.14, -1.10, D, 0)

# --- The driver's place
HX, HY, HZ = 2.02, CUSH+.1, 0
seat(2.1, CUSH, 0, 'seat', w=.50, base=FLOOR-CUSH, back=.58)
with tag('seat'): box(1.70, 1.80, CUSH+.56, CUSH+.80, -.15, .15, 'seat', .03); box(1.86, 2.26, CUSH+.17, CUSH+.23, -.375, -.285, 'seat', .015); box(1.84, 1.90, CUSH-.06, CUSH+.20, -.36, -.30, 'seat', 0); box(1.84, 1.90, CUSH-.07, CUSH-.03, -.35, -.18, 'seat', 0)
with tag('console'):
    prism([(1.78, CUSH+.02), (1.80, CUSH+.15), (2.34, CUSH+.15), (2.42, CUSH+.08), (2.40, CUSH-.02), (2.2, CUSH-.05)], .295, .465, 'console_grey', b=.014); box(1.90, 2.16, FLOOR, CUSH+.0, .31, .45, D, .01)
    prism([(2.66, FLOOR), (2.90, FLOOR), (2.86, FLOOR+.50), (2.70, FLOOR+.50)], -.12, .12, 'console_grey', b=.014)
box(1.80, 2.14, CUSH+.145, CUSH+.185, .315, .445, 'seat_passenger', .012)
for i in range(4): box(2.17+(i % 2)*.05, 2.20+(i % 2)*.05, CUSH+.148, CUSH+.162, .32+(i//2)*.04, .345+(i//2)*.04, ('lever_yellow', 'bit_steel', 'knob_red', 'bit_steel')[i], 0)
A = math.radians(60); WX, WY, R_ = HX+.495, HY+.38, .19
sw = empty('ctl_steering', (WX, WY, 0), rz=-A)
with on(sw): steering(R_, .016, column=.10); cyl((.09, 0, 0), (.60, 0, 0), .032, B, seg=10); box(.02, .06, -.0, .09, -.06, .06, B, .01)
for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_'+nm, (0, R_*math.sin(math.radians(a)), R_*math.cos(math.radians(a))), parent=sw)
cyl((2.80, FLOOR+.32, .10), (2.80, FLOOR+.32, .285), .015, S)
for nm, z in (('brake_L', .162), ('brake_R', .24)):
    bp = empty('ctl_'+nm, (2.80, FLOOR+.32, z))
    with on(bp):
        cyl((0, 0, -.018), (0, 0, .018), .022, S, seg=8); cyl((0, 0, 0), (.055, -.16, 0), .010, S, seg=6)
        with at(.07, -.17, 0, rz=17): box(-.012, .008, -.045, .045, -.031, .031, 'rubber', .004); [box(-.016, -.011, -.03+i*.03-.005, -.03+i*.03+.005, -.028, .028, 'rubber', 0) for i in range(3)]
    empty('mark_pedal_'+nm, (.055, -.17, 0), parent=bp)
tp = empty('ctl_tilt', (2.78, FLOOR+.03, -.17), rz=.35)
with on(tp): box(-.12, .01, .002, .022, -.035, .035, 'rubber', .004); box(-.01, .02, -.035, .01, -.03, .05, S, 0)
empty('mark_pedal_tilt', (-.06, .03, 0), parent=tp)
hv = empty('ctl_hydro', (2.33, CUSH+.15, .38))
with on(hv): lathe([(.04, -.02), (.032, .01), (.018, .02), (.010, .04)], 'rubber', 'y', seg=10, cap=False); cyl((0, 0, 0), (.004, .08, 0), .010, S, seg=6); prism([(-.045, .072), (.05, .072), (.065, .10), (.052, .13), (-.035, .135), (-.052, .10)], -.027, .027, 'bit_black', b=.012); box(.02, .045, .128, .140, -.016, .016, 'lever_yellow', 0)
empty('mark_hydro_grip', (.01, .1, 0), parent=hv)
with on(empty('ctl_throttle', (2.32, CUSH+.16, .44))): box(-.022, .022, -.045, .018, -.013, .013, 'bit_steel', .003)
with at(2.90, 3.18, .60, ry=33): box(-.016, .016, -.11, .11, -.145, .145, B, .008); box(-.0185, -.0165, -.095, .095, -.13, .13, 'screen', 0)
rail([(2.91, 3.16, .62), (2.98, 3.12, .72), (3.04, 3.12, .83)], .016, B, .04); box(2.98, 3.05, 2.86, 3.04, .74, .84, 'console_grey', .008); box(2.975, 2.982, 2.90, 3.01, .76, .82, 'screen', 0)
box(1.60, 1.96, CUSH-.10, CUSH-.01, -.80, -.50, 'seat_passenger', .025); box(1.62, 1.94, CUSH-.06, CUSH+.40, -.835, -.785, 'seat_passenger', .02); box(1.68, 1.88, FLOOR, CUSH-.09, -.78, -.60, D, 0)      # (the second seat: behind the door, beside him. In the doorway he went 10 cm through it, in and out)
box(1.55, 1.75, 3.60, 3.83, -.45, .45, 'console_grey', .012)
empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.62, FLOOR, 0)); empty('mark_grab_L', (SX+.30, 2.5, RZ(2.5))); empty('mark_door_L', (2.892, 2.45, -.955))
empty('seat', (2.1, CUSH-.3/1.6, 0))

# --- The unloading auger (js/farm.js swings it out about y): turret, elbow, tube with its joints, the rubber spout, a lamp; its cradle on the tank
lathe([(.20, 2.95), (.27, 2.95), (.27, 3.02), (.22, 3.04), (.22, 3.10)], D, 'y', AX, 0, AZ, 18); box(AX-.20, AX+.20, 2.88, 2.96, AZ-.20, -1.30, D, .01); prism([(AX-.18, 2.60), (AX+.18, 2.60), (AX+.18, 2.92), (AX-.18, 2.92)], -1.42, -1.31, D, b=0)
box(.70, .80, 3.18, 3.36, -1.62, -1.37, D, .008)
auger = empty('auger', (AX, AY, AZ))
with on(auger):
    lathe([(.20, -.50), (.20, -.10), (.215, -.08), (.215, .02), (.17, .12), (.08, .185), (0, .19)], Y, 'y', seg=18, cap=False)
    cyl((0, 0, 0), (AL, 0, 0), .168, Y, seg=18)
    for x in (.45, 1.6, 3.2, 4.8): lathe([(.166, x-.05), (.19, x-.05), (.19, x-.012), (.178, x-.012), (.178, x+.012), (.19, x+.012), (.19, x+.05), (.166, x+.05)], D, 'x', seg=18, cap=False)
    prism([(.22, .10), (3.1, .155), (3.1, .19), (.30, .30), (.18, .24)], -.012, .012, Y, b=0)
    lathe([(.166, AL-.02), (.185, AL), (.185, AL+.03), (.10, AL+.12), (0, AL+.13)], D, 'x', seg=18, cap=False)
    with wall(AL-.35, -.02, -.167, '-z'): lamp(.10, .06, .05)
    with wall(2.4, .0, -.1685, '-z'): text('KELO 1', .17, 'decal_black', .002, r=.1685)
sp = empty('spout', (AL, -.3, 0), parent=auger)
with on(sp): loft([[(w*math.cos(2*math.pi*k/14)+o, y, w*math.sin(2*math.pi*k/14)) for k in range(14)] for y, w, o in ((.30, .165, 0), (.08, .185, 0), (-.10, .165, .01), (-.30, .135, .02))], 'rubber', cap=False); lathe([(.178, .05), (.195, .05), (.195, .09), (.178, .09)], S, 'y', seg=14, ring=True)
apart('wheel and console', 'wheel', 'console'); apart('wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console')
finish('combine')
