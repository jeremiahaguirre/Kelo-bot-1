# The tandem-axle dump truck (js/heavymodels.js hvDumpTruckModel, which the game uses as dumpTruckModel).
# blender -b --python tools/blender/vehicles/dumptruck.py  ->  assets/models/vehicles/dumptruck.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is already in metres (HV_U) and every pivot here is its own:
# the steered front wheels at x 2.95, z +-1.02, the two driven rear axles (dual tyres) at x -1.32 and -2.68, all
# tyres 0.52 m in radius (11R22.5 class, 1.04 m across), so the wheelbase to the middle of the tandem is 4.95 m
# (Mack Granite GR64F with a 194 in wheelbase: 4.93 m); the tipping box hinged at the back (-3.42, 1.12, 0); the
# driver's door hinged at its front edge (2.03, 0, -1.15); the driver's seat cushion 1.83 m up.
# Reference for the body: Mack Granite day cab, 113.5 in (2.88 m) bumper to back of cab (macktrucks.com Granite page,
# read through a web search, 2026-12-15): the back of the cab stays at x 0.62 (the drawn one), so the bumper face is
# at x 3.53 here; the drawn model's hood is 0.6 m longer. One used GR64F listing gives 112 in (2.84 m) overall
# height and 96 in (2.44 m) width: the cab roof here is 3.02 m (raised 0.18 m over that listing so adult
# Kelo, about 1.03 m tall seated, clears it from the 1.83 m cushion), the box 2.48 m wide (2.57 m over its posts),
# the exhaust stack the highest point. The hoist ram and the load heap stay the drawn ones (the ram re-aims every
# frame between the frame and the box; the heap is shown and recoloured by the hauling code).
# What it is made of (looks: look.py, truckkit.py; shapes est. from pictures of the Granite and of steel dump bodies): the sloping hood with its
# grille, lamps in the wings, bumper, tank and steps on the frame, a walking-beam tandem, the box with posts, tarp roll, tailgate on its pins.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

colour('paint_red', 0xa3121a, .3, .36); colour('paint_red_cap', 0xa8151d, .3, .34); colour('paint_box', 0x4b5058, .35, .5); colour('bit_oil', 0xd08a12)
body = begin(); glass()
P, D, B, S, X = 'paint_red', 'frame_dark', 'black', 'steel', 'paint_box'
FX, R1, R2, FZ, WR = 2.95, -1.32, -2.68, 1.02, .52
K = SimpleNamespace(X0=.62, X1=2.08, ZW=1.15, FL=1.32, BELT=1.98, ROOF=2.90, S=.18, HX=.91, HY=1.93, HZ=-.5, DX=2.03, paint=P, cap='paint_red_cap')
BX, BY = -3.42, 1.12

# --- Frame, axles, the tandem's walking beams, shafts, the hoist's cradle, the box's hinge, the light bar with its flaps
for s in both():
    box(-3.58, 3.48, .80, 1.005, .385, .455, D, .006); leaf_springs(FX, .645, .42, 1.05)
    prism([(-2.60, .43), (-1.40, .43), (-1.80, .72), (-1.92, .83), (-2.08, .83), (-2.20, .72)], .440, .478, D, b=.0); cyl((-2.0, .70, .38), (-2.0, .70, .485), .06, S, seg=10)
    for x in (R1, R2): box(x-.06, x+.06, .43, .62, .40, .478, D, 0)
    box(-3.50, -3.34, .98, 1.16, .30, .39, D, .008); cyl((BX, BY, .28), (BX, BY, .53), .045, S, seg=10)
    mudflap(-3.40, .82, .56, .22, .86); box(-3.43, -3.36, .83, .90, .44, 1.10, D, 0)
    with wall(-3.645, .90, .93, '-x'):
        box(-.14, .14, -.075, .075, -.004, .012, B, .004)
        for u, m in ((-.085, 'lamp_red'), (0, 'lamp_red'), (.085, 'lamp_amber')): lathe([(.038, .008), (.036, .020), (0, .026)], m, x=u, seg=10, cap=False)
    with wall(-3.645, .80, .45, '-x'): stripes(.9, .06, 8, 'decal_white', 'decal_red')
box(-3.65, -3.58, .77, .985, -1.16, 1.16, D, .010); box(.30, .54, .80, .99, -.39, .39, D, .012); lathe([(.10, -.16), (.10, .16)], S, 'z', .42, .90, 0, 12)
for x in (-3.1, -2.0, -.60, 1.6, 3.2): box(x-.05, x+.05, .82, .985, -.39, .39, D, 0)
axle_beam(R1, WR, 1.5, True); axle_beam(R2, WR, 1.5, True); axle_beam(FX, WR, 1.95); cyl((R1+.3, .58, 0), (1.3, .80, 0), .05, S, seg=8); cyl((R2+.3, .56, 0), (R1-.18, .56, 0), .05, S, seg=8); box(1.25, 3.0, .72, 1.16, -.30, .30, D, .03)
for x in (-1.05, -.85):      # the brakes' air tanks across the frame
    cyl((x, .70, -.36), (x, .70, .36), .085, B, seg=12); box(x-.02, x+.02, .77, .83, -.36, .36, D, 0)

# --- Left the tank, right the exhaust cleaner in its box and the batteries, the steps on both, the stack
tank(.66, 1.80, .78, -.80, .28)
box(.68, 1.78, .52, 1.02, .455, 1.06, S, .03); box(.62, .70, .80, .98, .42, .62, D, 0)
for i in range(4):
    with wall(.80+i*.27, .78, 1.06): quad(-.085, .085, -.17, .17, .003, 'decal_black'); [quad(-.075, .075, -.15+k*.06, -.125+k*.06, .006, 'bit_steel') for k in range(6)]
steps_on(1.12, 1.56, -1.19, -.90, (.64, 1.0), .21); steps_on(1.12, 1.56, 1.19, 1.0, (.64, 1.0), .21)
# --- Behind the left steps the hoist's oil tank on its brackets, 0.74 x 0.50 x 0.58 m (about 190 L; wet kits for a tandem dump body hold 30 to 50 US
# gal), its filler cap on the sloping edge, the return filter's head on top; on its side a level gauge with a thermometer, 254 mm between its two
# hollow bolts (the common long size, as Hydac FSA-254 and its like; the short one is 127), 36 mm wide, 30 mm deep, est. beyond that
HX0, HX1, HZI, HZO, HY0, HY1 = -.32, .42, -.50, -1.08, .50, 1.00
prism([(HZI, HY0), (HZO+.04, HY0), (HZO, HY0+.04), (HZO, HY1-.12), (HZO+.12, HY1), (HZI, HY1)], HX0, HX1, D, 'x', .016, 2)
for x in (HX0+.13, HX1-.13):      # brackets off the frame, a strap over each
    box(x-.03, x+.03, HY0-.045, HY0+.002, -1.02, -.41, D, .004); box(x-.03, x+.03, HY0-.045, .98, -.50, -.45, D, .004)
    rail([(x, HY0-.03, HZO+.07), (x, HY0-.008, HZO+.045), (x, HY0+.036, HZO-.006), (x, HY1-.118, HZO-.006), (x, HY1+.006, HZO+.118), (x, HY1+.006, HZI)], .009, S, .02, 6, 2)
lathe([(.062, 0), (.062, .045), (.048, .055), (0, .057)], 'alu', 'y', -.18, HY1, -.68, 14); rail([(-.18, 1.03, -.64), (-.18, 1.03, -.47), (-.30, .96, -.44), (-.60, .92, -.42)], .020, 'rubber', .05, 7, 2)
rail([(.30, HY0+.05, -.505), (.30, HY0+.05, -.44), (.10, .60, -.36), (-.40, .66, -.30)], .024, 'rubber', .05, 7, 2); cyl((.05, HY0-.03, -.80), (.05, HY0+.01, -.80), .020, S, seg=6)
HF = (-.02, HY1-.06, HZO+.06); HN = math.sqrt(.5)      # the filler's neck, square to the sloping edge
cyl(HF, (HF[0], HF[1]+.045*HN, HF[2]-.045*HN), .042, S, seg=16); cyl(HF, (HF[0], HF[1]+.010*HN, HF[2]-.010*HN), .056, S, seg=16)
empty('mark_hydfill', (HF[0], HF[1]+.045*HN, HF[2]-.045*HN))
GX, GY = .16, .707
with wall(GX, GY, HZO, '-z'):
    box(-.018, .018, -.150, .150, -.002, .010, 'alu', .004); box(-.0145, .0145, -.100, .100, .009, .0115, 'decal_white', 0)
    for s in (-1, 1): cb(0, s*.127, .014, .036, .046, .026, B, .005); lathe([(.0125, .027), (.0125, .034), (.009, .036), (0, .036)], S, 'z', 0, s*.127, 0, 6, cap=False)
    for s in (-1, 1): box(s*.0165-.0015, s*.0165+.0015, -.104, .104, .008, .027, 'alu', 0)
    for i in range(9): y = -.08 + i*.02; quad(-.0135, -.0135+(.008 if i % 2 == 0 else .005), y-.0008, y+.0008, .0236, 'decal_black')
    quad(.0070, .0100, -.090, .088, .0232, 'decal_white'); quad(.0076, .0094, -.090, .010, .0236, 'decal_red'); quad(.0062, .0108, -.096, -.088, .0238, 'decal_red')      # (its thermometer)
    box(-.015, .015, -.104, .104, .0125, .0265, 'glass', .002)
empty('mark_hydglass', (GX, GY, HZO-.0265)); empty('mark_hydplug', ((HX0+HX1)/2, HY0, (HZI+HZO)/2))      # (hydplug: the middle of its underside, the drain, the filter and the leaking line are there: js/oilchange.js)
# (the oil in it: as high as js/trackservice.js hydGlass sets it, from its foot up, 0.20 m when the glass is full)
with on(empty('ctl_hydoil', (GX, GY-.100, HZO))): box(-.0143, .0143, 0, .200, -.0222, -.0118, 'bit_oil', 0)
# (and its cap, turned up on its hinge as he fills it)
with on(empty('ctl_hydcap', (HF[0], HF[1]+.045*HN+.052*HN, HF[2]-.045*HN+.052*HN))):
    with at(0, -.052*HN, -.052*HN, rx=-135): lathe([(0, 0), (.048, 0), (.050, .006), (.050, .030), (.044, .036), (0, .037)], 'chrome', 'z', seg=18, cap=False); [box(.049*math.cos(math.radians(q))-.004, .049*math.cos(math.radians(q))+.004, .049*math.sin(math.radians(q))-.004, .049*math.sin(math.radians(q))+.004, .006, .030, 'chrome', 0) for q in range(0, 360, 45)]
    cyl((-.02, 0, 0), (.02, 0, 0), .006, S, seg=6)
stack(.60, 1.345, 1.30, 3.20, .072, 'chrome', (1.66, 2.60)); rail([(.60, 1.34, 1.345), (.60, 1.16, 1.345), (.60, 1.02, 1.20), (.72, .90, 1.0)], .058, 'exhaust_steel', .12, 8, 2)
for y in (1.52, 2.72): box(.57, .66, y-.02, y+.02, 1.12, 1.30, D, 0)

# --- The nose: sloping hood, grille, lamps in the wings, bumper with its hooks
ring_ = lambda x, h, w, lo=1.08, c=.11: [(x, lo, -w), (x, h-c, -w), (x, h-.022, -w+c*.8), (x, h, -w+c*2.4), (x, h, w-c*2.4), (x, h-.022, w-c*.8), (x, h-c, w), (x, lo, w)]
loft([ring_(2.13, 1.975, .94), ring_(2.65, 1.955, .90), ring_(3.20, 1.86, .81), ring_(3.44, 1.77, .74), ring_(3.475, 1.72, .72)], P)
box(2.09, 2.14, 1.06, 1.955, -.96, .96, B, 0)
loft([[(x, y+.004, z-.05), (x, y+.022, z-.02), (x, y+.022, z+.02), (x, y+.004, z+.05)] for x, y, z in ((2.3, 1.966, 0), (2.65, 1.955, 0), (3.20, 1.86, 0), (3.42, 1.775, 0))], P)
box(3.43, 3.525, .97, 1.69, -.53, .53, 'chrome', .035); box(3.522, 3.532, 1.03, 1.61, -.46, .46, B, 0)
for i in range(8): y = 1.065+i*.073; prism([(3.53, y-.014), (3.548, y-.004), (3.548, y+.006), (3.53, y+.014)], -.46, .46, 'chrome', b=0)
box(3.53, 3.553, 1.03, 1.61, -.014, .014, 'chrome', 0)
with wall(3.527, 1.65, 0, 'x'): quad(-.09, .09, -.022, .022, .002, 'decal_red'); quad(-.07, .07, -.005, .005, .004, 'decal_white')
n = 10; ro = .655
for s in both():
    F = [(math.cos(math.radians(16 + 170*i/n)), math.sin(math.radians(16 + 170*i/n))) for i in range(n+1)]
    loft([[(FX+ro*c, WR+ro*q, .72), (FX+ro*c, WR+ro*q, 1.15), (FX+(ro-.015)*c, WR+(ro-.015)*q, 1.205), (FX+(ro-.06)*c, WR+(ro-.06)*q, 1.215), (FX+(ro-.055)*c, WR+(ro-.055)*q, 1.18), (FX+(ro-.03)*c, WR+(ro-.03)*q, 1.14), (FX+(ro-.03)*c, WR+(ro-.03)*q, .72)] for c, q in F], P)
    # the lamp's housing grows out of the wing up to the hood
    loft([[(x, y0, z0), (x, y1, z0), (x, y1-.03, z1), (x, y0, z1)] for x, y0, y1, z0, z1 in ((2.90, 1.10, 1.24, .74, 1.17), (3.25, 1.02, 1.34, .72, 1.17), (3.46, .90, 1.34, .70, 1.13), (3.49, .93, 1.31, .70, 1.10))], P)
    with wall(3.488, 1.13, .87, 'x'):
        box(-.175, .155, -.105, .105, -.006, .012, B, .012)
        for u in (-.09, .065): lathe([(.070, .010), (.066, .022), (0, .030)], 'lamp_white', x=u, seg=12, cap=False)
    box(3.40, 3.475, 1.06, 1.20, 1.115, 1.165, 'lamp_amber', .010)
    with at(2.88, 1.56, .8635, ry=9.3): text('KT12', .11, 'decal_white'); 
    with at(2.42, 1.60, .9185, ry=4.4): louvre(.30, .20, 5, D)
    with wall(2.22, 1.32, .932): cyl((-.05, 0, .0), (.05, 0, .0), .014, B); box(-.02, .02, -.05, .05, -.01, .02, 'rubber', .004)
    west_coast_mirror(K, 1.86, 2.60, 1.47)
    cyl((.67, 1.45, 1.21), (.67, 2.50, 1.21), .015, 'chrome', seg=6); [cyl((.67, y, 1.21), (.67, y, 1.14), .013, 'chrome', seg=6) for y in (1.47, 2.48)]
    box(3.42, 3.52, .84, .98, .38, .46, D, 0); rail([(3.48, .60, .40), (3.60, .60, .40), (3.60, .66, .40), (3.52, .67, .40)], .018, S, .03)
b_ = lambda x, z: [(x-.045, .50, z), (x, .52, z), (x, .88, z), (x-.045, .90, z), (x-.07, .88, z), (x-.07, .52, z)]
loft([b_(3.36, -1.235), b_(3.46, -1.20), b_(3.545, -1.02), b_(3.55, 0), b_(3.545, 1.02), b_(3.46, 1.20), b_(3.36, 1.235)], S)
box(3.542, 3.562, .655, .745, -.95, .95, 'rubber', .006)
with wall(3.55, .82, 0, 'x'): box(-.155, .155, -.052, .052, -.004, .005, 'decal_white', 0); text('KELO 1', .06, 'decal_black', .0065)

cab(K, visor=B); inside(K, .255, shift='pad', hoist=('hoist', 1.05, 1.62, -.18))
door_side(K); door_node(K)
empty('mark_grab_L', (.67, 2.3, -1.21)); empty('mark_step_1', (1.38, .64, -1.2)); empty('mark_step_2', (1.32, 1.0, -1.2))
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, WR, z))): steer_wheel(WR, .30, side=1 if z > 0 else -1)
for nm, x in (('wheel_R1', R1), ('wheel_R2', R2)):
    with on(empty(nm, (x, WR, 0))):
        for s in both():
            with at(0, 0, .78): dual(WR, .27, .32)

# --- The tipping box, hinged at the back: floor on its sub-frame, sides with posts, top rail, the front with the cab shield and the tarp's roll, the tailgate
with on(empty('bed', (BX, BY, 0))):
    box(0, 3.94, .03, .12, -1.17, 1.17, X, 0)
    for x in [.25+i*.49 for i in range(8)]: box(x-.03, x+.03, -.01, .035, -1.14, 1.14, X, 0)
    for s in both():
        box(-.02, 3.90, -.11, .032, .385, .515, D, .006); box(.0, 3.94, .10, 1.12, 1.17, 1.20, X, 0)
        prism([(1.165, 1.09), (1.285, 1.09), (1.285, 1.18), (1.25, 1.21), (1.165, 1.21)], -.02, 3.96, X, 'x', .0); prism([(1.18, -.0), (1.265, .0), (1.265, .12), (1.20, .17), (1.18, .17)], -.02, 3.96, X, 'x', 0)
        for i in range(6): x = .28 + i*.68; prism([(x-.05, 1.195), (x+.05, 1.195), (x+.032, 1.262), (x-.032, 1.262)], .10, 1.10, X, 'y', 0)
        for i in range(5):
            with wall(.62+i*.68, .055, 1.265): quad(-.22, .22, -.025, .025, .003, 'decal_red' if i % 2 else 'decal_white')
        # the corner post that carries the tailgate: pin, spreader chain, latch
        box(-.03, .05, .02, 1.27, 1.165, 1.275, X, .008); cyl((-.045, 1.20, 1.06), (-.045, 1.20, 1.30), .032, S); box(-.085, -.005, 1.06, 1.24, 1.08, 1.15, D, .006)
        hose([(-.025, .92, 1.21), (-.09, .62, 1.215), (-.025, .38, 1.21)], .010, 'chain', 4, 3); rail([(-.02, .06, 1.20), (-.115, .04, 1.18), (-.115, .13, 1.12)], .016, S, .02)
        with wall(-.03, 1.02, 1.22, '-x'): lathe([(.036, -.004), (.034, .012), (0, .018)], 'lamp_red', seg=10, cap=False)
        # the shield's gussets and edge
        prism([(3.93, 1.50), (4.55, 1.885), (3.93, 1.90)], 1.205, 1.235, X, b=0)
    box(3.905, 3.945, .10, 1.93, -1.24, 1.24, X, .006)
    for z in (-1.0, -.5, 0, .5, 1.0): prism([(z-.05, .10), (z+.05, .10), (z+.05, 1.88), (z-.05, 1.88)], 3.94, 3.985, X, 'x', b=.012)
    box(3.94, 3.985, .92, 1.02, -1.2, 1.2, X, 0)
    prism([(3.90, 1.90), (4.62, 1.868), (4.62, 1.90), (3.90, 1.945)], -1.24, 1.24, X, b=0); box(4.59, 4.63, 1.84, 1.91, -1.24, 1.24, X, .008)
    for z in (-.7, 0, .7): prism([(3.94, 1.86), (4.60, 1.835), (4.60, 1.872), (3.94, 1.905)], z-.03, z+.03, X, b=0)
    cyl((3.98, 2.015, -1.145), (3.98, 2.015, 1.145), .072, 'rubber', seg=12); [box(3.94, 4.02, 1.92, 2.09, z-.012, z+.012, D, .004) for z in (-1.15, 1.15)]
    box(-.085, -.02, .12, 1.10, -1.16, 1.16, X, .006)
    for z in (-1.08, -.55, 0, .55, 1.08): prism([(z-.05, .13), (z+.05, .13), (z+.05, 1.09), (z-.05, 1.09)], -.115, -.08, X, 'x', b=.010)
    for y in (.17, 1.05): box(-.112, -.08, y-.05, y+.05, -1.14, 1.14, X, .006)
    with wall(-.0855, .62, .28, '-x'): info(.3, .12)
    with wall(-.0855, .62, -.28, '-x'): sign(.16)
    with at(z=-1.262):      # a ladder on the left front corner
        for x in (3.36, 3.62): box(x-.012, x+.012, .10, 1.16, -.05, .0, S, 0)
        for y in (.18, .48, .78, 1.06): box(3.36, 3.62, y-.012, y+.012, -.05, -.02, S, 0)
finish('dumptruck', share=True)
