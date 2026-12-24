# The concrete mixer truck: a Mack Granite GU813 (6x4) with a McNeilus 10 yd rear-discharge drum (js/plantmodels.js
# mixerTruckModel, MIXER_DIM). blender -b --python tools/blender/vehicles/mixer.py  ->  assets/models/vehicles/mixer.glb
#
# Sizes (metres; 1.6 units a metre). The cab, hood and front end are the dump truck's Mack Granite (dumptruck.py, the
# same cab: 113.5 in (2.883 m) bumper to back of cab, Mack Granite spec sheet): back of the cab x 0.62, bumper x 3.53,
# front axle x 2.95 on 11R22.5 tyres (0.52 m), seat cushion 1.83 m, roof 3.02 m. Wheelbase 236 in (5.99 m) to the
# middle of the tandem (a dealer listing of a 2017 GU813 10.5 yd mixer). Estimates (no McNeilus sheet reachable here):
# the tandem spread 1.32 m (52 in), the drum (4.6 m long, 2.36 m across, its axis 2.4 m up at x -1.85, the open
# end up 0.19 rad), the hopper top 3.9 m, the chute, the water tank on the right side. Every pivot is the drawn model's own: the steered front
# wheels, the four dual-tyre rear wheels (one node a side an axle), the drum (it turns), the chute, the driver's door
# hinged at its front edge. The cab's control by his right hand is the drum lever (ctl_drum).
# What it is made of (looks: look.py, truckkit.py; shapes est. from pictures of rear-discharge mixers): square hood with its lamps and orange bumper,
# frame with tank, steps and fenders over the tandem, the drum with its painted spirals between the gearbox's pedestal in front and two rollers under
# its track ring behind, the charge hopper, collector and swivelling chute on the back frame, spare chutes, water tank, ladder.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

colour('paint_white', 0xeef2f6, .2, .38); colour('paint_white_cap', 0xf1f5f9, .2, .34); colour('drum_white', 0xf8fafc, .2, .38); colour('drum_stripe', 0xea580c, 0, .45); colour('chute_grey', 0x64748b, .5, .45); colour('decal_orange', 0xea580c, 0, .5); colour('water_tank', 0x2b6cb0, .3, .4)
body = begin(); glass()
P, D, B, S, O, G_ = 'paint_white', 'frame_dark', 'black', 'steel', 'drum_stripe', 'chute_grey'
FX, FZ, WR = 2.95, 1.02, .52
TM = FX - 5.994; R1, R2, RZ = TM + .66, TM - .66, FZ - .13      # the middle of the tandem: 236 in wheelbase, 52 in spread (est.)
DRX, DRY, DRT, CHX, CHY = -1.85, 2.4, -.19, -4.6, 2.4
K = SimpleNamespace(X0=.62, X1=2.08, ZW=1.15, FL=1.32, BELT=1.98, ROOF=2.90, S=.18, HX=.91, HY=1.93, HZ=-.5, DX=2.03, paint=P, cap='paint_white_cap')
dw = lambda x, y, z=0: Vector((DRX + x*math.cos(DRT) - y*math.sin(DRT), DRY + x*math.sin(DRT) + y*math.cos(DRT), z))      # from the drum's frame

# --- Frame, axles, springs, shafts, fenders over the tandem, flaps and the light bar
for s in both():
    box(-4.60, 3.48, .80, 1.005, .385, .455, D, .006); box(-4.50, .52, 1.0, 1.075, .375, .465, D, 0); leaf_springs(FX, .645, .42, 1.05)
    prism([(TM-.60, .43), (TM+.60, .43), (TM+.20, .72), (TM+.08, .83), (TM-.08, .83), (TM-.20, .72)], .440, .478, D, b=0); cyl((TM, .70, .38), (TM, .70, .485), .06, S, seg=10)
    for x in (R1, R2):
        box(x-.06, x+.06, .43, .62, .40, .478, D, 0); fender(x, WR, .625, 18 if x == R1 else 47, 133 if x == R1 else 162, .60, 1.22, P, .014, .035, 7)
        box(x-.03, x+.03, 1.075, 1.135, .42, .75, D, 0)
    mudflap(-4.31, .90, .56, .22, .80); box(-4.34, -4.27, .77, .84, .44, 1.18, D, 0)
    with wall(-4.665, .90, .86, '-x'):
        box(-.14, .14, -.075, .075, -.006, .012, B, .004)
        for u, m in ((-.085, 'lamp_red'), (0, 'lamp_red'), (.085, 'lamp_amber')): lathe([(.038, .008), (.036, .020), (0, .026)], m, x=u, seg=10, cap=False)
    with wall(-4.665, .80, .40, '-x'): stripes(.8, .06, 7, 'decal_white', 'decal_red')
box(-4.67, -4.59, .765, .985, -1.05, 1.05, D, .010)
for x in (-4.2, TM, -.9, .30, 1.6, 3.2): box(x-.05, x+.05, .82, .985, -.39, .39, D, 0)
axle_beam(R1, WR, 1.7, True); axle_beam(R2, WR, 1.7, True); axle_beam(FX, WR, 1.95); cyl((R1+.3, .58, 0), (1.3, .80, 0), .05, S, seg=8); cyl((R2+.3, .56, 0), (R1-.18, .56, 0), .05, S, seg=8); box(1.25, 3.0, .72, 1.16, -.30, .30, D, .03)

# --- Left the fuel tank, right the exhaust cleaner in its box, the steps on both, the stack
tank(.66, 1.80, .78, -.80, .28)
box(.68, 1.78, .52, 1.02, .455, 1.06, S, .03); box(.62, .70, .80, .98, .42, .62, D, 0)
with wall(.98, .78, 1.06): door(.46, .38, S, hinge=0); info(.16, .10)
steps_on(1.12, 1.56, -1.19, -.90, (.64, 1.0), .21); steps_on(1.12, 1.56, 1.19, 1.0, (.64, 1.0), .21)
stack(.60, 1.345, 1.30, 3.20, .072, 'chrome', (1.66, 2.60)); rail([(.60, 1.34, 1.345), (.60, 1.16, 1.345), (.60, 1.02, 1.20), (.72, .90, 1.0)], .058, 'exhaust_steel', .12, 8, 2)
for y in (1.52, 2.72): box(.57, .66, y-.02, y+.02, 1.12, 1.30, D, 0)

# --- The nose: a square hood, upright mesh grille in a painted frame, big oblong lamps, the orange bumper
ring_ = lambda x, h, w, lo=1.08, c=.06: [(x, lo, -w), (x, h-c, -w), (x, h-.018, -w+c*.6), (x, h, -w+c*1.8), (x, h, w-c*1.8), (x, h-.018, w-c*.6), (x, h-c, w), (x, lo, w)]
loft([ring_(2.13, 1.965, .90), ring_(2.80, 1.935, .86), ring_(3.36, 1.87, .78), ring_(3.45, 1.80, .76)], P); box(2.09, 2.14, 1.06, 1.945, -.93, .93, B, 0)
box(3.42, 3.51, .97, 1.795, -.60, .60, P, .03); box(3.505, 3.517, 1.03, 1.66, -.51, .51, B, 0)
for i in range(15): z = -.476 + i*.068; box(3.515, 3.528, 1.03, 1.66, z-.010, z+.010, 'chrome', 0)
for y in (1.03, 1.345, 1.66): box(3.512, 3.533, y-.014, y+.014, -.52, .52, 'chrome', 0)
with wall(3.511, 1.728, 0, 'x'): quad(-.52, .52, -.032, .032, .002, 'decal_orange'); text('KELO 1', .05, 'decal_white', .0035)
n = 10; ro = .655
for s in both():
    F = [(math.cos(math.radians(16 + 170*i/n)), math.sin(math.radians(16 + 170*i/n))) for i in range(n+1)]
    loft([[(FX+ro*c, WR+ro*q, .70), (FX+ro*c, WR+ro*q, 1.17), (FX+(ro-.012)*c, WR+(ro-.012)*q, 1.20), (FX+(ro-.075)*c, WR+(ro-.075)*q, 1.215), (FX+(ro-.07)*c, WR+(ro-.07)*q, 1.18), (FX+(ro-.03)*c, WR+(ro-.03)*q, 1.15), (FX+(ro-.03)*c, WR+(ro-.03)*q, .70)] for c, q in F], P)
    loft([[(x, y0, z0), (x, y1, z0), (x, y1-.02, z1), (x, y0, z1)] for x, y0, y1, z0, z1 in ((2.95, 1.12, 1.20, .74, 1.16), (3.22, 1.00, 1.30, .70, 1.16), (3.44, .92, 1.30, .62, 1.14), (3.485, .94, 1.28, .60, 1.12))], P)
    with wall(3.485, 1.11, .855, 'x'):
        box(-.185, .185, -.115, .115, -.006, .012, 'chrome', .010); box(-.170, .170, -.100, .100, .008, .015, B, 0); box(-.160, .02, -.088, .088, .012, .026, 'lamp_white', .010); box(.035, .160, -.088, .088, .012, .024, 'lamp_amber', .010)
    with at(2.62, 1.46, .8725, ry=3.4): box(-.42, .42, -.045, .045, -.02, .004, O, 0); 
    with at(2.62, 1.68, .8725, ry=3.4): louvre(.44, .14, 4, D)
    with wall(2.24, 1.30, .8935): cyl((-.05, 0, .0), (.05, 0, .0), .014, B)
    west_coast_mirror(K, 1.86, 2.60, 1.47)
    cyl((.67, 1.45, 1.21), (.67, 2.50, 1.21), .015, 'chrome', seg=6); [cyl((.67, y, 1.21), (.67, y, 1.14), .013, 'chrome', seg=6) for y in (1.47, 2.48)]
    box(3.42, 3.52, .78, .98, .38, .46, D, 0); rail([(3.50, .60, .60), (3.575, .60, .60), (3.575, .67, .60), (3.51, .68, .60)], .016, S, .02)
b_ = lambda x, z: [(x-.02, .50, z), (x, .52, z), (x, .885, z), (x-.02, .905, z), (x-.07, .905, z), (x-.07, .50, z)]
loft([b_(3.42, -1.23), b_(3.53, -1.14), b_(3.54, 0), b_(3.53, 1.14), b_(3.42, 1.23)], O)
for s in both():
    with wall(3.537, .79, .72, 'x'): stripes(.62, .12, 6, 'decal_white', 'decal_black')
with wall(3.541, .70, 0, 'x'): box(-.155, .155, -.052, .052, -.004, .005, 'decal_white', 0); text('KELO 1', .06, 'decal_black', .0065)
cab(K, split=True, visor=O); inside(K, .255, shift='pad', hoist=('drum', 1.05, 1.62, -.18))
door_side(K); door_node(K)
empty('mark_grab_L', (.67, 2.3, -1.21)); empty('mark_step_1', (1.38, .64, -1.2)); empty('mark_step_2', (1.32, 1.0, -1.2))
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, WR, z))): steer_wheel(WR, .30, side=1 if z > 0 else -1)
for nm, x in (('wheel_R1', R1), ('wheel_R2', R2)):
    for s, sd in ((-1, 'L'), (1, 'R')):
        with on(empty(nm + sd, (x, WR, s*RZ))): dual(WR, .27, .32, side=s)

# --- The drum (turns about its own length): shell, painted spirals, the track ring its back rides on, the blades' edge in the mouth
prof = [(0, 2.30), (.27, 2.30), (.30, 2.27), (.54, 2.11), (1.00, 1.32), (1.14, .82), (1.18, .35), (1.18, -.50), (1.09, -1.02), (.80, -1.75), (.555, -2.27), (.54, -2.30), (.50, -2.29), (.66, -1.85), (.70, -1.70)]
rad = lambda x: next(r0 + (r1-r0)*(x0-x)/(x0-x1) for (r0, x0), (r1, x1) in zip(prof[3:11], prof[4:11]) if x1 <= x <= x0)
with on(empty('drum', (DRX, DRY, 0), rz=DRT)):
    lathe(prof[:13], 'drum_white', 'x', seg=28, cap=False); lathe([(.505, -2.285), (.72, -1.6), (0, -1.6)], B, 'x', seg=20, cap=False)
    lathe([(.76, -1.695), (.86, -1.70), (.86, -1.80), (.74, -1.805)], S, 'x', seg=28, cap=False)
    for x in (1.32, .35, -.50, -1.02): r = rad(x)+.001; lathe([(r, x-.012), (r+.004, x), (r, x+.012)], 'drum_white', 'x', seg=28, cap=False)      # the welds
    for k in range(3):
        N = 30; rows = []
        for i in range(N+1):
            x = 1.75 - 3.25*i/N; a = 2*math.pi*(k/3 + .85*i/N); w = .11; rows.append([((x+e), (rad(x+e)+.016)*math.cos(a+e*1.3), (rad(x+e)+.016)*math.sin(a+e*1.3)) for e in (w, 0, -w)])
        cells(rows, lambda i, j: O, lambda q: (0, q.y, q.z))
    for k in (0, 1):
        R = []
        for i in range(9): a = math.pi*k + i*.35; x = -2.27 + i*.07; r = .50 + i*.022; R.append([(x, r*math.cos(a), r*math.sin(a)), (x, (r-.17)*math.cos(a), (r-.17)*math.sin(a)), (x+.012, (r-.17)*math.cos(a), (r-.17)*math.sin(a)), (x+.012, r*math.cos(a), r*math.sin(a))])
        loft(R, S)
# --- What carries it: the gearbox on its pedestal in front, two rollers in their yokes behind
cyl(dw(2.27, 0), dw(2.40, 0), .235, D, seg=18); cyl(dw(2.385, 0), dw(2.44, 0), .13, S, seg=12)
prism([(-.42, 1.06), (.42, 1.06), (.25, 1.95), (.14, 2.16), (-.14, 2.16), (-.25, 1.95)], .455, .525, D, 'x', .010)
for s in both(): prism([(.10, 1.06), (.47, 1.06), (.47, 1.52)], .36, .40, D, b=0)
hose([(.49, 1.90, .10), (.40, 1.40, .30), (.20, 1.12, .33)], .018); hose([(.49, 1.86, -.10), (.40, 1.36, -.30), (.20, 1.12, -.33)], .018)
for s in both():
    c = dw(-1.75, -.84, .485); u = Vector((math.cos(DRT), math.sin(DRT), 0)); cyl(c - u*.075, c + u*.075, .112, S, seg=14); cyl(c - u*.14, c + u*.14, .035, D, seg=8)
    for e in (-.11, .11): p = c + u*e; prism([(p.x-.012, 1.30), (p.x+.012, 1.30), (p.x+.012, p.y+.06), (p.x-.012, p.y+.06)], .42, .55, D, b=0)
    box(c.x-.16, c.x+.16, 1.24, 1.32, .36, .60, D, 0); prism([(c.x-.30, 1.06), (c.x+.30, 1.06), (c.x+.14, 1.26), (c.x-.14, 1.26)], .40, .46, D, b=0)
# --- The back frame with the hopper, the collector, the chute on its pivot, the ladder with its landing
for s in both():
    prism([(-4.50, 1.0), (-4.38, 1.0), (-4.38, 3.20), (-4.50, 3.20)], .52, .60, D, b=.006); box(-4.50, -4.38, .98, 1.08, .37, .60, D, 0)
    cyl((-4.40, 2.05, .56), (-3.75, 1.10, .43), .035, D, seg=8)
    plate([(-4.83, 3.86, .52), (-3.87, 3.86, .52), (-4.02, 3.22, .27), (-4.46, 3.22, .27)], .016, G_)
    plate([(-4.52, 2.95, .53), (-4.10, 2.75, .45), (-4.30, 2.22, .18), (-4.66, 2.26, .18)], .016, G_)      # the collector's cheek
    box(-4.50, -4.38, 3.14, 3.22, .24, .60, D, 0); box(-4.48, -4.40, 2.45, 2.52, .30, .56, D, 0)
plate([(-4.83, 3.86, -.52), (-4.83, 3.86, .52), (-4.46, 3.22, .27), (-4.46, 3.22, -.27)], .016, G_); plate([(-3.87, 3.86, -.52), (-3.87, 3.86, .52), (-4.02, 3.22, .27), (-4.02, 3.22, -.27)], .016, G_)
plate([(-4.52, 2.95, -.53), (-4.52, 2.95, .53), (-4.66, 2.26, .18), (-4.66, 2.26, -.18)], .016, G_)
look_sweep([Vector(p) for p in ((-4.83, 3.86, -.52), (-4.83, 3.86, .52), (-3.87, 3.86, .52), (-3.87, 3.86, -.52), (-4.83, 3.86, -.52))], .020, D, 6)
plate([(-4.45, 3.24, -.24), (-4.45, 3.24, .24), (-3.98, 2.96, .20), (-3.98, 2.96, -.20)], .014, G_)      # the slide into the mouth
box(-4.66, -4.40, 2.14, 2.24, -.20, .20, D, 0); box(-4.48, -4.40, 1.62, 1.72, -.56, .56, D, 0); cyl((CHX, 1.55, 0), (CHX, 2.24, 0), .055, D, seg=12); box(CHX-.05, -4.40, 1.62, 1.72, -.06, .06, D, 0)
with on(empty('chute', (CHX, CHY, 0))):
    tr = lambda t, r: [(-.02 - 1.25*t + .42*(r*math.cos(a)), -.13 - .60*t + .90*(r*math.cos(a)), r*math.sin(a)) for a in [math.pi/2 + math.pi*i/8 for i in range(9)]]
    loft([tr(t, .27 - .03*t) + tr(t, .255 - .03*t)[::-1] for t in (0, 1)], G_)
    for t in (.03, .5, .97): loft([tr(t+e, .285 - .03*t) + tr(t+e, .262 - .03*t)[::-1] for e in (-.02, .02)], D)
    lathe([(.075, -.20), (.075, -.05), (.05, -.04), (.05, -.20)], S, 'y', seg=12, cap=False); box(-.10, .06, -.34, -.18, -.05, .05, D, .006); cyl((-.05, -.30, 0), (-.80, -.70, 0), .025, S, seg=8)
for s in (-1, 1):
    look_sweep([Vector((-4.70, .80, .80 + s*.22)), Vector((-4.60, 3.22, .80 + s*.22)), Vector((-4.60, 3.62, .80 + s*.22)), Vector((-4.45, 3.72, .80 + s*.22))], .018, S, 6)
for i in range(9): y = .92 + i*.28; x = -4.70 + .10*(y-.80)/2.42; cyl((x, y, .57), (x, y, 1.03), .014, S, seg=6)
for y in (1.10, 2.55, 3.10): x = -4.70 + .10*(y-.80)/2.42; cyl((x, y, .59), (-4.42, y, .57), .016, S, seg=6)
box(-4.62, -4.05, 2.60, 2.63, .60, 1.04, S, 0); cyl((-4.10, 2.61, 1.0), (-4.42, 1.95, .59), .02, S, seg=6); rail([(-4.09, 2.61, .62), (-4.09, 3.45, .62), (-4.09, 3.45, 1.02), (-4.09, 2.61, 1.02)], .016, S, .05)

# --- Along the sides: the water tank with its glass, hose and valve on the right, spare chutes on the left, the driver's outside controls
lathe([(0, -1.75), (.16, -1.75), (.24, -1.69), (.25, -1.66), (.25, -.34), (.24, -.31), (.16, -.25), (0, -.25)], 'water_tank', 'x', 0, 1.20, .90, 18, cap=False)
for x in (-1.5, -.5): lathe([(.256, x-.025), (.256, x+.025)], S, 'x', 0, 1.20, .90, 18, cap=False); box(x-.04, x+.04, .92, 1.02, .42, .98, D, 0)
with at(-1.0, 1.20, 1.150): text('WATER', .13, 'decal_white', r=.25)
cyl((-.30, 1.05, 1.12), (-.30, 1.35, 1.12), .010, 'chrome'); [box(-.315, -.285, y-.01, y+.01, 1.0, 1.13, S, 0) for y in (1.07, 1.33)]
# a spare chute on its hooks
loft([[(-1.62 + 1.2*t , 1.08 + (r*math.cos(a)) + .06, -.72 - r*math.sin(a)) for r, L in ((.25, 1), (.235, -1)) for a in ([math.pi*i/8 for i in range(9)][::L])] for t in (0, 1)], G_)
for x in (-1.45, -.60): box(x-.02, x+.02, .86, .92, -.95, -.42, D, 0); box(x-.02, x+.02, .88, 1.40, -.74, -.70, D, 0)
box(-.26, .06, 1.02, 1.42, -.96, -.72, S, .012); box(-.20, .0, .90, 1.04, -.86, -.40, D, 0)
with wall(-.10, 1.22, -.96, '-z'):
    box(-.11, .11, -.14, .14, -.004, .006, B, .003); [cyl((u, -.04, .004), (u, .05, .035), .008, 'bit_steel', seg=6) for u in (-.06, 0, .06)]; [ball(u, .055, .037, .016, m, 6) for u, m in ((-.06, 'knob_red'), (0, 'lever_yellow'), (.06, 'bit_black'))]
empty('mark_hopper', (-4.35, 3.86, 0))      # (js/plantsite.js: this stops under the plant's chute, tests/plant-loading-bay.test.js)
finish('mixer', share=True)
