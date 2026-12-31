# The row-crop farm tractor (js/farmmodels.js farmTractorModel(false)).
# blender -b --python tools/blender/vehicles/tractor.py  ->  assets/models/vehicles/tractor.glb
#
# Sizes (metres; 1.6 units a metre). Reference: John Deere 6R 155 (MFWD): wheelbase 2.765 m, rear tyres
# 480/80R42 (about 1.84 m across), transport height 3.03 m (dealer listing). Pivots shared with the drawn
# model (js/farmmodels.js, FARM_U): rear wheels x -1.30, radius 0.93 (1.86 m), track +-0.95; front wheels
# on steering pivots at x +1.465 (2.765 m wheelbase), radius 0.66, +-0.82; roof 3.08 m; 2.54 m wide over the
# fender lamps (2.49 m listed). Overall length 4946 mm (deere.com 6R 155 MFWD; CEG 194.8 in): 4.93 m here, front
# (2026-12-24, BUG-541: the cab 0.50 m further forward, its driver ahead of the rear axle as in the 6R, the hood that much shorter: the doorway beside
# the mudguard was 15 cm wide at the floor, now 0.50 m, its door on a hinge at the back that swings clear of the mudguard)
# weights to the PTO stub (it was 5.81 m: the hood, weights and 3-point hitch were 0.9 m too long); the hitch
# (drawbar pin) at x -2.72, 1.42 m behind the rear axle (est.: 0.42 m clear of the tyres for the tool and whoever hitches it, BUG-770). Cab floor 1.50 m (est.).
import os, sys
# What it is made of (looks: look.py, farmkit.py; shapes est. from pictures of the 6R): cast front frame and engine under a falling hood with its side
# screens and lamps in the nose, suitcase weights, the steered axle with its rams, tank and tool box, curved mudguards with a lip, the glass cab with
# its doors, roof lamps and mirrors, the three-point linkage, couplers, PTO and drawbar.
# The driver's place (6R, est. from cab pictures; no dimensioned sheet): an air-suspended seat over the rear axle, the CommandARM on its right
# (transmission lever, hand throttle, hitch dial), the left reverser on the column, a tilting 15 in wheel on a narrow console, clutch on the left, two
# split brake pedals and a floor-hinged throttle on the right. The cushion is 0.43 m over the 1.50 m floor; his eyes are 2.75 m up, the roof 2.89 m.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmkit import *

colour('paint_teal', 0x1d6a86, .15, .32); colour('paint_teal_dark', 0x154d62, .15, .4); colour('rim_cream', 0xe7dcc0, .2, .4); colour('chassis_dark', 0x262b30, 0, .65)
HITCH = -2.72      # the pins of the tool behind it (js/farmhitch.js FARM_LINKS, js/farmmodels.js have it too)
body = begin(); glass(0x9fc4d8, .30)
P, P2, C_, D, B, S, I = 'paint_teal', 'paint_teal_dark', 'rim_cream', 'chassis_dark', 'black', 'steel', 'console_grey'
SAME['frame_dark'] = D
RX, RR, RZ, FX, FR, FZ = -1.30, .93, .95, 1.465, .66, .82; CY, FLOOR, RF, WH, HF = 1.55, 1.50, 2.89, 1.98, -.96; U = 1.6; K = .50; DH, DW = -.42, .50      # (K: the cab's own x to the tractor's; the door's hinge and width)
for nm, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    with on(empty(nm, (RX, RR, z))): ag_wheel(RR, .55, .55, 14, 26, side=1 if z > 0 else -1, nuts=10); cyl((0, 0, -.30 if z > 0 else .30), (0, 0, 0), .10, D, seg=12)
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, FR, z))): ag_wheel(FR, .42, .37, 12, 22, side=1 if z > 0 else -1, bar=.042)

# --- Front axle, frame, engine; the tank left, the tool box right; transmission and rear axle housings
prism([(-.56, .60), (-.24, .52), (.24, .52), (.56, .60), (.56, .74), (.24, .82), (-.24, .82), (-.56, .74)], FX-.11, FX+.11, D, 'x', .014)
for s in both():
    box(FX-.10, FX+.10, .50, .84, .54, .64, D, .02); lathe([(.13, .60), (.13, .74), (.10, .78)], D, x=FX, y=FR, seg=14); ram((FX-.17, .66, .10), (FX-.17, .66, .55), .030, .55); box(FX-.20, FX-.08, .62, .70, .52, .60, D, 0)
    lathe([(.17, .42), (.17, .60), (.21, .62), (.21, .70)], D, x=RX, y=RR, seg=16); lathe([(.24, .30), (.24, .44)], P2, x=RX, y=RR, seg=18)
cyl((FX-.17, .66, -.11), (FX-.17, .66, .11), .045, D, seg=10); cyl((FX-.24, .67, 0), (FX+.24, .67, 0), .07, S, seg=12)
loft([[(x, a, -w), (x, a, w), (x, b, w), (x, b, -w)] for x, a, b, w in ((-1.0, .74, 1.24, .30), (.10, .80, 1.24, .27), (1.0, .90, 1.24, .24), (2.30, .92, 1.24, .24))], D, b=.02)
box(.27, 1.75, 1.18, 1.72, -.27, .27, D, .03); box(.25, 1.25, .62, .84, -.19, .19, D, .03)
prism([(-1.86, .72), (-1.70, .58), (-.86, .58), (-.42, .74), (-.42, 1.34), (-1.86, 1.40)], -.33, .33, P2, b=.03)
for z in (-.24, .24):
    for x in (-1.36, -.55): cyl((x, 1.30, z), (x, FLOOR-.09, z), .05, 'rubber', seg=10)
for s in both():
    prism([(-.02, .62), (.50, .62), (.55, .68), (.55, 1.14), (.48, 1.22), (-.02, 1.22)], .24, .66, P if s < 0 else D, b=.03, seg=2)
    if s < 0: lathe([(.05, 1.21), (.05, 1.25), (.04, 1.265), (0, 1.265)], S, 'y', .22, 0, .50, 12, cap=False)
    else:
        with wall(.24, .92, .66): door(.40, .44, D, hinge=-1)
    with wall(.24 if s < 0 else .12, 1.02, .66 if s < 0 else .674): info(.12, .07)
    for x in (.05, .42): box(x-.02, x+.02, .60, 1.235, .23, .672, S, 0)
    # two open steps a side, hung from the cab's floor
    for y, z in ((.775, .84), (1.155, .76)): step(-.04, y, z, .29, .26)      # (the upper one further in)
    for x in (-.195, .115): prism([(.80, .74), (.86, .74), (.74, FLOOR-.04), (.68, FLOOR-.04)], x-.006, x+.006, D, 'x', b=0)
    box(-.20, .12, FLOOR-.10, FLOOR-.04, .56, .70, D, 0)

# --- The hood: falling to the nose, joints, side screens, the band with its number; the nose with its grille and lamps; stack; weights
sec = lambda x, h, w, lo, r=.10: [(x, lo, -w), (x, h-r, -w), (x, h-r*.3, -w+r*.3), (x, h, -w+r*1.1), (x, h, w-r*1.1), (x, h-r*.3, w-r*.3), (x, h-r, w), (x, lo, w)]
loft([sec(.23, 2.075, .43, 1.24), sec(.50, 2.065, .43, 1.24), sec(1.50, 1.985, .405, 1.27), sec(2.05, 1.90, .375, 1.32), sec(2.22, 1.855, .355, 1.36)], P)
loft([sec(2.20, 1.835, .345, 1.36), sec(2.32, 1.77, .325, 1.38), sec(2.385, 1.66, .30, 1.42, .06)], D)
hw = lambda x: .43 if x < .5 else .43 - (x-.5)*.025 if x < 1.5 else .405 - (x-1.5)*.0545
for s in both():
    for x0, x1, y0, y1 in ((.29, .64, 1.33, 1.78), (.70, 1.40, 1.35, 1.75), (1.48, 2.08, 1.40, 1.70)):
        a = math.degrees(math.atan2(hw(x0)-hw(x1), x1-x0))
        with at((x0+x1)/2, (y0+y1)/2, (hw(x0)+hw(x1))/2+.001, ry=a):
            door(x1-x0, y1-y0, P, hinge=0, latch=x0 < .3, t=.008)
            with at(0, -.02, .006): louvre((x1-x0)*.78, (y1-y0)*.62, 7, D)
    loft([[(x, 1.795, hw(x)-.004), (x, 1.835, hw(x)-.004), (x, 1.835, hw(x)+.005), (x, 1.795, hw(x)+.005)] for x in (.25, .5, 1.5, 2.04)], C_)
    with at(.95, 1.905, hw(.95)+.0005, ry=1.43): text('KELO', .10, 'decal_white')
    with at(2.345, 1.705, .20, ry=-22, rz=0), wall(.015, 0, 0, 'x'): box(-.115, .095, -.045, .040, -.04, .012, B, .006); box(-.105, .085, -.036, .031, .008, .020, 'lamp_white', .004)
with at(2.385, 1.52, 0, rz=0), wall(0, 0, 0, 'x'): mesh_grille(.50, .16, 9, 3, D)
with wall(2.372, 1.70, 0, 'x'): box(-.05, .05, -.035, .035, -.06, .006, C_, 0)
box(2.10, 2.42, .90, 1.40, -.20, .20, D, .02); box(2.36, 2.44, .90, 1.10, -.44, .44, D, .01)
for i in range(6):
    z = (i-2.5)*.150; prism([(2.40, .84), (2.52, .78), (2.60, .82), (2.62, .90), (2.62, 1.06), (2.58, 1.12), (2.42, 1.14), (2.38, 1.08)], z-.060, z+.060, D, b=.012); box(2.47, 2.56, 1.125, 1.155, z-.016, z+.016, S, 0)
exhaust(.4, 1.95, .33, 1.08, .055, 'exhaust_steel'); box(.33, .47, 1.94, 2.02, .27, .40, D, 0)
lathe([(.065, 1.98), (.065, 2.30), (.10, 2.315), (.105, 2.42), (.08, 2.46), (0, 2.47)], D, 'y', .4, 0, -.33, 14, cap=False)

# --- Mudguards, their lamps, the back: linkage, couplers, PTO in its guard, the drawbar, the slow-vehicle sign
for s in both():
    arc_fender(RX, RR, 1.0, 27, 168, .69, 1.245, P, 14)
    loft([[(RX+q*math.cos(math.radians(a)), RR+q*math.sin(math.radians(a)), z) for q, z in ((.62, .628), (1.02, .628), (1.02, .695), (.62, .640))] for a in range(31, 161, 13)], D)
    with wall(RX+.10, 1.944, 1.10, 'y'): box(-.07, .07, -.05, .05, -.004, .02, B, 0); box(-.055, .055, -.035, .035, .018, .055, 'lamp_amber', .008)
    with at(RX+1.015*math.cos(math.radians(150)), RR+1.015*math.sin(math.radians(150)), 1.02), wall(0, 0, 0, '-x'): box(-.13, .13, -.055, .055, -.03, .030, B, 0); box(-.12, -.01, -.042, .042, .028, .040, 'lamp_red', 0); box(.01, .12, -.042, .042, .028, .040, 'lamp_amber', 0)
# (the lower links 1.17 m long, their balls 0.42 m behind the tyres: at 0.75 m they ended level with the tyres, ISO 730 wants 0.1 m at the least, and nobody could get in to the pins, BUG-770)
linkage(-1.98, 1.26, -1.55, .66, 1.17, .40, HITCH, D)
box(-1.98, -1.84, .74, 1.36, -.26, .26, D, .015)
for i in range(4):
    for y in (1.02, 1.10): cyl((-2.26, y, -.12+i*.08+.0), (-2.32, y, -.12+i*.08), .022, ('knob_red', 'bit_steel', 'bit_green', 'lever_yellow')[i], seg=8)
cyl((-1.96, .85, 0), (-2.20, .85, 0), .024, S, seg=8); prism([(-.13, .80), (-.13, .97), (.13, .97), (.13, .80), (.115, .80), (.115, .955), (-.115, .955), (-.115, .80)], -2.21, -1.95, 'lever_yellow', 'x', b=0)
box(-2.27, -1.97, .985, 1.135, -.155, .155, D, .008)
box(HITCH, -1.60, .565, .605, -.055, .055, D, 0); box(-1.80, -1.62, .55, .66, -.10, .10, D, 0); cyl((HITCH+.026, .53, 0), (HITCH+.026, .72, 0), .016, S); cyl((HITCH+.026, .715, 0), (HITCH+.026, .73, 0), .026, S)      # (the drawbar's pin half a metre behind the PTO stub, as ISO 500 has it)

# --- The cab: floor, housings over the axle, posts, glass, doors, back window, roof with its lamps, mirrors, wipers
with at(K):
    box(-1.95, -.36, FLOOR-.09, FLOOR, -.585, .585, D, .008); box(-.95, -.33, FLOOR-.09, FLOOR, -.655, .655, D, .008); [box(-.95, -.33, FLOOR-.035, FLOOR, s*.69-.04, s*.69+.04, D, .004) for s in (-1, 1)]      # (a thin sill); box(-1.90, -.40, FLOOR-.002, FLOOR+.006, -.57, .57, 'rubber', 0)
    xw = lambda z: -.36 + .055*(1 - (z/.70)**2); ZG = [-.68 + 1.36*i/6 for i in range(7)]
    cells([[(xw(z), y, z) for y in (FLOOR+.03, RF-.02)] for z in ZG], lambda i, j: 'glass', lambda q: (1, 0, 0))
    for y0, y1 in ((FLOOR-.0, FLOOR+.045), (RF-.05, RF+.01)): loft([[(xw(z)-.016, y0, z), (xw(z)+.014, y0, z), (xw(z)+.014, y1, z), (xw(z)-.016, y1, z)] for z in ZG], B)
    for s in both():
        box(-.405, -.335, FLOOR-.01, RF+.01, .665, .735, B, .014); box(-1.965, -1.895, WH-.02, RF+.01, .665, .735, B, .014)
        box(-1.94, HF, FLOOR-.02, WH, .588, .604, I, 0); box(-1.94, HF, WH-.018, WH+.006, .588, .725, B, 0); box(HF-.012, HF+.012, FLOOR-.02, WH, .588, .725, B, 0)
        zd = .712
        # over the mudguard the fixed quarter window, its post in front of the mudguard, where the door hangs
        for a, b, c, d in ((HF-.02, HF+.03, FLOOR, RF), (-1.90, -.40, RF-.05, RF), (-1.90, HF, WH, WH+.035)): box(a, b, c, d, zd-.018, zd+.014, B, 0)
        for y in (1.72, 2.62): box(-.955, -.925, y-.04, y+.04, .720, .745, S, 0)      # (the hinges' leaves on the post)
        box(-1.90, HF-.02, WH+.03, RF-.04, zd-.004, zd+.002, 'glass', 0)
        rail([(-.36, FLOOR+.30, .72), (-.33, FLOOR+.30, .757), (-.33, FLOOR+1.0, .757), (-.36, FLOOR+1.0, .72)], .014, B, .03)
        mirror([(-.35, RF-.03, .72), (-.33, RF-.03, 1.08), (-.33, RF-.17, 1.13)], .17, .30)
        for z in (.20, .52):
            with wall(-.145 if z < .3 else -.185, RF+.085, z, 'x'): lamp(.17, .075, .055)
            with wall(-2.05, RF+.085, z, '-x'): lamp(.17, .075, .055)
    box(-1.945, -1.937, WH+.02, RF-.04, -.66, .66, 'glass', 0); box(-1.965, -1.925, FLOOR-.02, WH, -.60, .60, D, 0); box(-1.925, -1.915, FLOOR, WH, -.59, .59, I, 0)
    for y0, y1 in ((WH-.02, WH+.03), (RF-.05, RF)): box(-1.96, -1.92, y0, y1, -.67, .67, B, 0)
    with wall(-1.965, 1.72, 0, '-x'): flat([(-.17, -.12, .003), (.17, -.12, .003), (.03, .18, .003), (-.03, .18, .003)], 'decal_red'); flat([(-.125, -.09, .0045), (.125, -.09, .0045), (0, .135, .0045)], 'lamp_amber')
    RO = [(-2.08, -.62), (-2.00, -.80), (-.52, -.80), (-.20, -.68), (-.12, -.36), (-.12, .36), (-.20, .68), (-.52, .80), (-2.00, .80), (-2.08, .62)]; mid = lambda k, y: [(-1.12+(x+1.12)*k, y, z*k) for x, z in RO]
    loft([mid(.96, RF-.002), mid(1, RF+.03), mid(1, RF+.13), mid(.95, RF+.165)], P); loft([mid(.86, RF+.15), mid(.84, RF+.185), mid(.72, RF+.19)], C_); box(-1.90, -.42, RF-.016, RF, -.64, .64, I, 0)
    lathe([(.05, 0), (.05, .025), (.042, .035)], B, 'y', -1.7, RF+.15, .50, 12); lathe([(.042, .03), (.042, .10), (.03, .13), (0, .135)], 'lamp_amber', 'y', -1.7, RF+.15, .50, 12, cap=False)
    rail([(xw(.10)+.012, RF-.03, .10), (xw(0)+.014, 2.15, -.16)], .007, B); rail([(xw(.1)+.008, 2.62, .12), (xw(-.2)+.010, 1.98, -.30)], .008, 'rubber'); cyl((xw(.1)-.0, RF-.04, .10), (xw(.1)+.03, RF-.04, .10), .018, B)

def door_leaf():
    """One door, its frame, glass, hinges and handle, x from its hinge at the back edge, z out from its middle (his side is the mirrored one)."""
    y0, y1 = FLOOR+.012, RF-.055
    for a, b, c, d in ((0, .035, y0, y1), (DW-.035, DW, y0, y1), (.03, DW-.03, y0, y0+.05), (.03, DW-.03, y1-.04, y1)): box(a, b, c, d, .002, .030, B, .004)
    box(.03, DW-.03, y0+.045, y1-.035, .012, .018, 'glass', 0)
    for y in (1.72, 2.62): cyl((0, y-.05, .028), (0, y+.05, .028), .013, S, seg=6)
    box(DW-.12, DW-.02, 1.68, 1.80, .028, .038, B, 0); rail([(DW-.10, 1.74, .036), (DW-.10, 1.74, .062), (DW-.035, 1.74, .062), (DW-.035, 1.74, .036)], .009, S, .01)
    rail([(.06, 2.42, .014), (.06, 2.42, -.04), (DW-.07, 2.42, -.04), (DW-.07, 2.42, .014)], .010, B, .02)      # at his shoulder's height, he draws it shut by it standing inside (js/cabdoors.js)
with on(empty('door', (DH, 0, -.722))):
    with at(mirror=True): door_leaf()
with at(DH, 0, .722): door_leaf()

# --- The driver's place
SX, CUSH = -1.30 + K, CY + .38; HX, HY = SX - .1, CUSH + .1
seat(SX, CUSH, 0, 'seat', w=.48, base=FLOOR-CUSH, back=.60)
box(SX-.20, SX+.10, CUSH+.11, CUSH+.17, -.335, -.255, 'seat_passenger', .018); box(SX-.20, SX-.15, CUSH-.13, CUSH+.13, -.315, -.275, B, 0); box(SX-.20, SX-.15, CUSH-.14, CUSH-.10, -.30, -.10, B, 0)
AT = CUSH + .19
with tag('console'):
    prism([(SX-.16, CUSH+.05), (SX+.10, CUSH+.02), (SX+.34, CUSH+.07), (SX+.36, CUSH+.15), (SX+.32, AT), (SX-.16, AT)], .255, .415, I, b=.014); box(SX-.09, SX+.05, FLOOR, CUSH+.06, .285, .375, D, .008)
box(SX-.15, SX+.0, AT-.004, AT+.03, .27, .40, 'seat_passenger', .012)
for i in range(3): box(SX+.20, SX+.225, AT-.002, AT+.012, .27+i*.028, .29+i*.028, ('knob_red', 'bit_steel', 'bit_green')[i], 0)
box(SX+.33, SX+.36, AT-.05, AT+.02, .38, .41, D, 0); rail([(SX+.345, AT, .395), (SX+.37, AT+.10, .43), (SX+.38, AT+.16, .46)], .012, B, .04)
with at(SX+.39, AT+.22, .47, ry=38): box(-.014, .014, -.085, .085, -.115, .115, B, .006); box(-.0165, -.0145, -.07, .07, -.10, .10, 'screen', 0)
SWX, SWY, R = HX + .49, HY + .40, .19      # (.49 before his hip joint, the column drawn out: 4 cm nearer his belly was in the rim, 5 cm deep, all the way of a drive)
sw = empty('steeringWheel', (SWX, SWY, 0), rx=-math.pi/2, ry=-.6)      # (the drawn model's pivot: it turns about its own z, the column's axis)
with on(sw), at(ry=90): steering(R, .016, column=.20)
with on(sw): cyl((0, 0, -.18), (0, 0, -.36), .026, B, seg=10)
for nm, a in (('grip_L', 60), ('grip_R', -60)): empty('mark_'+nm, (R*math.cos(math.radians(a)), R*math.sin(math.radians(a)), 0), parent=sw)
CT = SWY - .36*math.cos(.6) + .02
with at(K), tag('dash'): prism([(-.80, FLOOR), (-.49, FLOOR), (-.49, FLOOR+.48), (-.55, CT+.02), (-.60, CT+.06), (-.70, CT+.03), (-.80, CT-.05)], -.08, .08, I, b=.014)
with at(-.655+K, CT+.05, 0, rz=28): box(-.02, .02, -.045, .065, -.12, .12, B, .010); box(-.0225, -.0205, -.03, .055, -.105, .105, 'screen', 0)
rv = empty('ctl_reverser', (-.72+K, CT-.04, -.09))
with on(rv): cyl((0, 0, .02), (-.2, .02, -.17), .009, 'bit_black', seg=6); box(-.235, -.185, .005, .035, -.195, -.165, 'bit_black', .008); lathe([(.022, -.012), (.022, .012), (0, .014)], 'bit_black', seg=8)
empty('mark_reverser_grip', (-.21, .02, -.18), parent=rv)
tr = empty('ctl_transmission', (SX+.28, AT, .33))
with on(tr): lathe([(.030, -.014), (.026, .008), (.010, .030)], 'bit_black', 'y', seg=8, cap=False); cyl((0, -.03, 0), (0, .10, 0), .009, 'bit_steel', seg=6); prism([(-.03, .090), (.045, .092), (.052, .115), (.040, .148), (-.022, .150), (-.034, .12)], -.024, .024, 'bit_black', b=.010); box(.0, .02, .147, .157, -.012, .012, 'knob_red', 0)
empty('mark_transmission_grip', (.01, .12, 0), parent=tr)
ht = empty('ctl_handthrottle', (SX+.16, AT, .38))
with on(ht): box(-.02, .02, -.012, .040, -.010, .010, 'lever_yellow', .004)
empty('mark_handthrottle_grip', (0, .03, 0), parent=ht)
hd = empty('ctl_hitch', (SX+.04, AT, .31))
with on(hd): lathe([(.024, -.012), (.024, .020), (.018, .025), (0, .025)], 'bit_black', 'y', seg=10, cap=False)
empty('mark_hitch_grip', (0, .025, 0), parent=hd)
for nm, x, z, zc in (('clutch', HX+.88, -.2, -.075), ('brake_L', HX+.85, .125, .075), ('brake_R', HX+.85, .21, .13)):
    pv = empty('ctl_'+nm, (x, FLOOR+.42, z))
    with on(pv):
        cyl((0, 0, zc-z), (0, 0, .015 if z > 0 else -.015), .012, S, seg=8); cyl((0, 0, 0), (-.05, -.28, 0), .010, S, seg=6)
        with at(-.05, -.28, 0, rz=-12): box(-.012, .012, -.045, .045, -.035, .035, 'rubber', 0); [box(-.0165, -.011, -.03+i*.03-.005, -.03+i*.03+.005, -.03, .03, 'rubber', 0) for i in range(3)]
    empty('mark_pedal_'+nm, (-.05, -.28, 0), parent=pv)
tp = empty('ctl_throttle', (HX+1.02, FLOOR+.02, .24), rz=-.4)
with on(tp): box(-.2, 0, .0, .020, -.03, .03, 'rubber', 0); [box(-.18+k*.05, -.165+k*.05, .019, .024, -.026, .026, 'rubber', 0) for k in range(4)]; box(-.03, .02, -.035, .006, -.025, .025, D, 0)
empty('mark_pedal_throttle', (-.1, .03, 0), parent=tp)
empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.55, FLOOR, 0)); empty('mark_step_1', (-.04, .775, -.84)); empty('mark_step_2', (-.04, 1.155, -.76)); empty('mark_grab_L', (-.33+K, FLOOR+.65, -.757)); empty('mark_door', (DH+DW-.07, 1.74, -.784))
empty('hitch', (HITCH, .6, 0)); empty('seat', (-1.3+K, CY + .38 - .3/1.6, 0))
apart('wheel and console', 'wheel', 'console'); apart('wheel and dash', 'wheel', 'dash'); apart('wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console')
finish('tractor')
