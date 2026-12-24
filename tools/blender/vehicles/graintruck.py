# The farm grain truck (js/farmmodels.js farmGrainTruckModel, sizes in GRAIN_DIM).
# blender -b --python tools/blender/vehicles/graintruck.py  ->  assets/models/vehicles/graintruck.glb
#
# Reference: Freightliner M2 106 day cab, 106 in (2.69 m) bumper to back of cab (freightliner.com, quoted by
# rentalyard.com; read through a web search, 2026-12-15), on a tandem chassis with a 20 ft (6.1 m) grain box and a
# roll tarp. Here: bumper face x 4.14, back of cab x 1.45; front wheels x 3.0 (+-1.0), the tandem at x -1.6 and -2.95
# (1.35 m spread, 5.28 m wheelbase to its middle: the drawn one, not checked against a sheet), duals at +-0.78 +-0.165,
# 11R22.5 class tyres 0.52 m in radius; 2.44 m over the box. The cab roof (its underside 2.85 m, not checked against a
# sheet) is set so adult Kelo (about 1.03 m seated) clears it from the 1.75 m cushion. The box tips about its back
# edge (bed pivot -4.8, 1.15: its front wall 0.15 m behind the cab); the grain heap stays the drawn one.
# What it is made of (looks: look.py, truckkit.py; shapes est. from pictures of the M2 and of steel farm boxes): the wide sloping hood that runs into
# the wings, big corner lamps, tank and steps, the tandem on its springs, the scissor hoist, the box with its posts, bows, rolled tarp and grain door.
# The stack stands outside the box's corner (it used to stand in the box's front wall).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

colour('paint_white', 0xc9ccc6, .25, .35); colour('paint_box', 0x1d6a86, .25, .4); colour('tarp', 0x3d4a3a, 0, .9)
body = begin(); glass()
P, D, B, S, X = 'paint_white', 'frame_dark', 'black', 'steel', 'paint_box'
FX, FZ, R1, R2, RZ, WR = 3.0, 1.0, -1.6, -2.95, .78, .52
FL, CUSH, BX, BY, BL = 1.25, 1.75, -4.8, 1.15, 6.1
K = SimpleNamespace(X0=1.45, X1=2.95, ZW=1.12, FL=FL, BELT=1.95, ROOF=2.85, S=.16, HX=2.08, HY=CUSH+.1, HZ=-.5, DX=2.9, paint=P, SX=2.2, pad=0, BRX=2.885, TX=2.735)

# --- Frame, axles on their springs, shaft, the scissor hoist, tail lamps and flaps
for s in both():
    box(-4.76, 4.05, .80, 1.045, .355, .425, D, .006); leaf_springs(FX, .645, .39, 1.05)
    for x in (R1, R2): leaf_springs(x, .665, .39, 1.0)
    box(-4.90, -4.72, 1.0, 1.14, .30, .40, D, .008); cyl((BX, BY-.01, .28), (BX, BY-.01, .49), .042, S, seg=10)
    mudflap(-3.62, .80, .56, .22, .88); box(-3.65, -3.58, .85, .92, .41, 1.08, D, 0)
    with wall(-4.81, .90, .93, '-x'):
        box(-.14, .14, -.07, .07, -.006, .012, B, .004)
        for u, m in ((-.085, 'lamp_red'), (0, 'lamp_red'), (.085, 'lamp_amber')): lathe([(.036, .008), (.034, .020), (0, .026)], m, x=u, seg=10, cap=False)
    with wall(-4.81, .80, .45, '-x'): stripes(.9, .05, 8, 'decal_white', 'decal_red')
    prism([(-1.50, .84), (-1.40, .84), (-.42, 1.03), (-.46, 1.09), (-.54, 1.09)], .20, .24, D, b=0); prism([(-.50, .84), (-.60, .84), (-1.46, 1.03), (-1.44, 1.09), (-1.36, 1.09)], .26, .30, D, b=0)
box(-4.81, -4.74, .765, .985, -1.12, 1.12, D, .010); cyl((-.96, .93, -.34), (-.96, .93, .34), .045, S, seg=10); cyl((-1.42, .87, -.36), (-1.42, .87, .36), .035, S, seg=8); cyl((-.56, .87, -.36), (-.56, .87, .36), .035, S, seg=8); cyl((-1.40, .87, 0), (-.80, .97, 0), .07, B, seg=12); cyl((-.80, .97, 0), (-.45, 1.03, 0), .04, 'chrome', seg=8)
for x in (-.44, -1.42): cyl((x, 1.055, -.36), (x, 1.055, .36), .03, S, seg=8)
for x in (-4.3, -3.6, -2.28, -.1, 1.2, 3.8): box(x-.05, x+.05, .82, 1.0, -.36, .36, D, 0)
axle_beam(R1, WR, 1.5, True); axle_beam(R2, WR, 1.5, True); axle_beam(FX, WR, 1.92); cyl((R1+.3, .58, 0), (2.2, .80, 0), .05, S, seg=8); cyl((R2+.3, .56, 0), (R1-.18, .56, 0), .05, S, seg=8); box(2.1, 3.6, .72, 1.12, -.30, .30, D, .03)
for z in (-.6, .6): cyl((-.25, .74, z-.14), (-.25, .74, z+.14), .11, B, seg=12); box(-.28, -.22, .80, .92, min(z*.55, z*1.1), max(z*.55, z*1.1), D, 0)

# --- Left the tank, right the batteries and the air drier, the steps on both, the stack behind the cab's corner
tank(1.26, 2.20, .76, -.76, .27); box(1.28, 2.18, .50, .98, .43, 1.02, S, .025); box(1.22, 1.32, .80, .96, .39, .60, D, 0)
with wall(1.50, .74, 1.02): door(.36, .38, S, hinge=0); sign(.09)
steps_on(1.69, 2.07, -1.11, -.86, (.62, .97), .21); steps_on(1.69, 2.07, 1.11, .96, (.62, .97), .21)
stack(1.385, 1.31, 1.25, 3.52, .068, 'chrome', (1.62, 2.55)); rail([(1.385, 1.34, 1.31), (1.385, 1.14, 1.31), (1.42, .98, 1.15), (1.55, .86, .98)], .056, 'exhaust_steel', .12, 8, 2)
for y in (1.45, 2.66): box(1.36, 1.46, y-.02, y+.02, 1.08, 1.27, D, 0)

# --- The nose: wide sloping hood, trapezoid grille in its chrome frame, corner lamps, wings, bumper
ring_ = lambda x, h, w, lo=1.0, c=.13: [(x, lo, -w), (x, h-c, -w), (x, h-.03, -w+c*.7), (x, h, -w+c*2.2), (x, h, w-c*2.2), (x, h-.03, w-c*.7), (x, h-c, w), (x, lo, w)]
loft([ring_(3.0, 1.945, .97), ring_(3.40, 1.905, .97), ring_(3.75, 1.80, .93), ring_(4.0, 1.655, .86), ring_(4.06, 1.56, .82)], P)
box(2.955, 3.01, 1.0, 1.92, -.98, .98, B, 0)
for z in (-.45, .45): look_sweep([Vector(p) for p in ((3.05, 1.942, z*1.2), (3.40, 1.906, z*1.15), (3.75, 1.801, z*1.05), (3.98, 1.668, z))], .012, P, 6)
grl = lambda k, x: [(x, 1.50*k+1.29*(1-k), -.50*k), (x, 1.50*k+1.29*(1-k), .50*k), (x, 1.05*k+1.29*(1-k), .40*k), (x, 1.05*k+1.29*(1-k), -.40*k)]
loft([grl(1.0, 4.04), grl(1.0, 4.095), grl(.90, 4.105)], 'chrome'); flat(grl(.885, 4.1075)[::-1], B)
for i in range(6): y = 1.115+i*.066; w = .355+.075*(i/5); prism([(4.105, y-.013), (4.120, y-.003), (4.120, y+.006), (4.105, y+.013)], -w, w, 'chrome', b=0)
with wall(4.108, 1.50, 0, 'x'): quad(-.12, .12, -.018, .018, .002, 'decal_white')
n = 10; ro = .635
for s in both():
    F = [(math.cos(math.radians(12 + 174*i/n)), math.sin(math.radians(12 + 174*i/n))) for i in range(n+1)]
    loft([[(FX+ro*c, WR+ro*q, .74), (FX+ro*c, WR+ro*q, 1.13), (FX+(ro-.015)*c, WR+(ro-.015)*q, 1.175), (FX+(ro-.06)*c, WR+(ro-.06)*q, 1.185), (FX+(ro-.055)*c, WR+(ro-.055)*q, 1.15), (FX+(ro-.03)*c, WR+(ro-.03)*q, 1.11), (FX+(ro-.03)*c, WR+(ro-.03)*q, .74)] for c, q in F], P)
    loft([[(x, y0, z0), (x, y1, z0), (x, y1-.05, z1), (x, y0, z1)] for x, y0, y1, z0, z1 in ((2.75, 1.05, 1.16, .80, 1.13), (3.20, 1.05, 1.34, .85, 1.14), (3.70, .90, 1.53, .80, 1.13), (3.93, .88, 1.50, .72, 1.08), (4.02, .92, 1.44, .55, 1.00))], P)
    # the big corner lamp, swept back round the corner
    L = lambda e, g=0: [[(x+e, y0+g, z), (x+e, y1-g, z)] for x, y0, y1, z in ((4.022, 1.08, 1.36, .60), (4.020, 1.07, 1.38, .80), (4.005, 1.07, 1.39, .985), (3.94, 1.08, 1.39, 1.062))]
    a, b = L(-.03, -.012), L(.014, -.012); loft([[p[0], p[1], q[1], q[0]] for p, q in zip(a, b)], B)
    for z, r0 in ((.70, .082), (.895, .092)):
        with wall(4.030, 1.225, z, 'x'): lathe([(r0, -.01), (r0, .010), (r0-.010, .016)], 'chrome', seg=14, cap=False); lathe([(r0-.010, .012), (r0*.6, .022), (0, .026)], 'lamp_white', seg=12, cap=False)
    with at(3.975, 1.23, 1.036, ry=48): box(-.035, .035, -.13, .13, -.02, .012, 'lamp_amber', .004)
    with wall(3.23, 1.62, .971): louvre(.24, .20, 5, D)
    with wall(3.23, 1.28, .971): cyl((-.05, 0, .0), (.05, 0, .0), .014, B)
    west_coast_mirror(K, 1.85, 2.55, 1.40)
    cyl((1.50, 1.30, 1.17), (1.50, 2.12, 1.17), .015, 'chrome', seg=6); [cyl((1.50, y, 1.17), (1.50, y, 1.11), .013, 'chrome', seg=6) for y in (1.32, 2.10)]
    box(4.0, 4.09, .74, .98, .35, .43, D, 0); rail([(4.08, .58, .42), (4.128, .58, .42), (4.128, .64, .42), (4.09, .65, .42)], .012, S, .02)
b_ = lambda x, z: [(x-.045, .52, z), (x, .54, z), (x, .86, z), (x-.045, .88, z), (x-.07, .86, z), (x-.07, .54, z)]
loft([b_(3.88, -1.21), b_(4.0, -1.17), b_(4.115, -.96), b_(4.14, 0), b_(4.115, .96), b_(4.0, 1.17), b_(3.88, 1.21)], 'chrome')
for s in both():
    with wall(4.122, .68, .70, 'x'): lathe([(.055, -.01), (.055, .006), (.045, .008)], B, seg=12, cap=False); lathe([(.045, .004), (0, .007)], 'lamp_white', seg=10, cap=False)
with wall(4.133, .70, 0, 'x'): box(-.155, .155, -.052, .052, -.02, .003, 'decal_white', 0); text('KELO 1', .06, 'decal_black', .0045)

cab(K); inside(K, .23, shift='pad', hoist=('hoist', 2.25, FL+.37, -.17))
for s in both(): door_side(K)
empty('mark_door_L', (1.80, 1.85, -1.18)); empty('mark_grab_L', (1.50, 1.9, -1.17)); empty('mark_step_1', (1.90, .62, -1.12)); empty('mark_step_2', (1.87, .97, -1.12))
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, WR, z))): steer_wheel(WR, .28, side=1 if z > 0 else -1)
for nm, x, z in (('wheel_R1L', R1, -RZ), ('wheel_R1R', R1, RZ), ('wheel_R2L', R2, -RZ), ('wheel_R2R', R2, RZ)):
    with on(empty(nm, (x, WR, z))): dual(WR, .27, .32, side=1 if z > 0 else -1)

# --- The grain box, hinged at its back edge: floor on cross members, sides with posts, rails, bows, the tarp rolled up on the right, the grain door
bed = empty('bed', (BX, BY, 0))
with on(bed):
    box(0, BL, .04, .12, -1.18, 1.18, X, 0)
    for i in range(12): x = .25+i*.51; box(x-.03, x+.03, -.02, .045, -1.14, 1.14, D, 0)
    for s in both():
        box(.02, BL-.05, -.10, -.0, .355, .435, D, .006); box(.0, BL, .10, 1.45, 1.145, 1.175, X, 0)
        prism([(1.14, 1.43), (1.215, 1.43), (1.215, 1.50), (1.19, 1.52), (1.14, 1.52)], -.03, BL+.04, X, 'x', 0); prism([(1.15, .0), (1.215, .0), (1.215, .11), (1.17, .16), (1.15, .16)], -.02, BL+.03, X, 'x', 0)
        box(0, BL, .76, .81, 1.17, 1.19, X, 0)
        for i in range(8): x = .28 + i*.79; prism([(x-.045, 1.17), (x+.045, 1.17), (x+.030, 1.212), (x-.030, 1.212)], .10, 1.45, X, 'y', 0)
        for i in range(7):
            with wall(.675+i*.79, .055, 1.2151): quad(-.20, .20, -.024, .024, .003, 'decal_red' if i % 2 else 'decal_white')
        for x in (0.02, BL): box(x-.045, x+.045, .0, 1.51, 1.135, 1.22, X, .006)
        cyl((-.055, 1.47, 1.02), (-.055, 1.47, 1.18), .028, S, seg=8); box(-.08, .0, 1.38, 1.50, 1.05, 1.10, D, 0); box(-.05, .03, 1.44, 1.50, 1.12, 1.18, D, 0)
        with wall(-.026, .30, 1.178, '-x'): lathe([(.034, -.004), (.032, .012), (0, .018)], 'lamp_red', seg=10, cap=False)
        rail([(-.02, .10, 1.17), (-.085, .09, 1.15), (-.085, .19, 1.08)], .014, S, .02)
        box(BL*.5-.90, BL*.5+.90, 1.0, 1.28, 1.205, 1.218, 'console_grey', 0)      # the name board on the posts
        with wall(BL*.5, 1.14, 1.2182): text('KELO 1 FARM', .17, 'decal_white', .002)
    box(BL-.035, BL+.005, .10, 1.45, -1.16, 1.16, X, 0); box(BL-.045, BL+.035, 1.43, 1.51, -1.18, 1.18, X, 0)
    for z in (-.8, -.27, .27, .8): box(BL+.0, BL+.035, .10, 1.45, z-.04, z+.04, X, 0)
    with wall(BL+.006, 1.08, .535, 'x'): box(-.13, .13, -.09, .09, -.004, .008, B, 0); quad(-.115, .115, -.075, .075, .0095, 'screen')
    # the end gate hangs on its two pins at the top and swings out and up (js/farmhaul.js: he loads what came by post there); at rest shut
    with on(empty('ctl_endgate', (.02, 1.42, 0), bed)), at(-.02, -1.42):
        box(-.045, .0, .12, 1.43, -1.13, 1.13, X, .006)
        for z in (-1.0, -.42, .42, 1.0): box(-.070, -.04, .14, 1.42, z-.035, z+.035, X, .004)
        for y in (.16, .82, 1.39): box(-.068, -.04, y-.035, y+.035, -1.12, 1.12, X, 0)
        # the grain door slides up in two channels, its lever, the spout under it
        for z in (-.29, .29): box(-.085, -.04, .14, 1.02, z-.022, z+.022, S, 0)
        box(-.075, -.05, .16, .60, -.275, .275, 'wear_steel', .003); rail([(-.07, .52, -.10), (-.090, .52, -.10), (-.090, .52, .10), (-.07, .52, .10)], .011, B, .02); prism([(-.095, .115), (-.04, .15), (-.04, .168), (-.095, .13)], -.27, .27, S, b=0)
        cyl((-.065, .56, .05), (-.085, .98, .20), .012, S); 
        with wall(-.0455, 1.10, .70, '-x'): sign(.15)
    # bows from rail to rail, the tarp on its roll with the crank at the back
    for i in range(5): x = .55 + i*1.25; look_sweep([Vector((x, y, z)) for y, z in ((1.49, -1.17), (1.58, -.75), (1.635, 0), (1.58, .75), (1.49, 1.17))], .016, S, 6)
    lathe([(0, .02), (.10, .02)] + [(.105 + .006*(i % 2), .05 + i*.545) for i in range(12)] + [(.10, BL-.02), (0, BL-.02)], 'tarp', 'x', 0, 1.62, 1.135, 12, cap=False); rail([(.05, 1.62, 1.135), (-.07, 1.62, 1.135), (-.07, 1.30, 1.16), (-.090, 1.30, 1.16)], .012, S, .03)
    for x in (.2, BL-.2): box(x-.03, x+.03, 1.50, 1.56, 1.12, 1.16, D, 0)
    with at(z=-1.217):      # the ladder on the left front corner
        for x in (5.42, 5.74): box(x-.012, x+.012, .12, 1.48, -.055, .0, S, 0)
        for y in (.20, .50, .80, 1.10, 1.40): box(5.42, 5.74, y-.012, y+.012, -.055, -.02, S, 0)
finish('graintruck', share=True)
