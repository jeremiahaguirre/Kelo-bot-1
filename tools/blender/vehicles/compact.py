# The compact farm tractor with a front loader and an open platform (js/farm2models.js farm2CompactModel).
# blender -b --python tools/blender/vehicles/compact.py  ->  assets/models/vehicles/compact.glb
#
# Sizes (metres; 1.6 units a metre), after the 50 to 55 hp compact utility tractors with a two-post roll bar; no dimensioned sheet was
# read for this one, so all are est.: 1.80 m wheelbase, rear tyres 1.24 m across, front ones 0.84 m, 1.82 m wide over the rear tyres,
# roll bar 2.55 m, platform 0.72 m, cushion 1.15 m. Wheels, hitch and roll bar stay on the drawn model's pivots.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmkit import *

colour('paint_teal', 0x1d6a86, .15, .32); colour('paint_teal_dark', 0x154d62, .15, .4); colour('rim_cream', 0xe7dcc0, .2, .4); colour('chassis_dark', 0x262b30, 0, .65)
body = begin()
P, P2, C_, D, B, S, I = 'paint_teal', 'paint_teal_dark', 'rim_cream', 'chassis_dark', 'black', 'steel', 'console_grey'
SAME['frame_dark'] = D
RX, RR, RZ, FX, FR, FZ, FLOOR = -.80, .62, .72, 1.0, .42, .60, .72
for nm, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    with on(empty(nm, (RX, RR, z))): ag_wheel(RR, .38, .36, 13, 24, side=1 if z > 0 else -1, nuts=8, bar=.045); cyl((0, 0, -.22 if z > 0 else .22), (0, 0, 0), .07, D, seg=12)
for nm, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    with on(empty(nm, (FX, FR, z))): ag_wheel(FR, .26, .23, 12, 22, side=1 if z > 0 else -1, bar=.034)

# --- Front axle, frame, engine, transmission, rear axle
prism([(-.42, .39), (-.16, .33), (.16, .33), (.42, .39), (.42, .47), (.16, .53), (-.16, .53), (-.42, .47)], FX-.07, FX+.07, D, 'x', .010)
for s in both():
    lathe([(.085, .38), (.085, .49), (.06, .52)], D, x=FX, y=FR, seg=12); lathe([(.12, .20), (.12, .44), (.15, .45), (.15, .53)], D, x=RX, y=RR, seg=16); ram((FX-.12, .43, .06), (FX-.12, .43, .36), .022, .55)
cyl((FX-.30, .44, 0), (FX+.18, .44, 0), .045, S, seg=10); box(FX-.09, FX+.09, .50, .60, -.09, .09, D, .008)      # (the axle's pivot under the frame)
loft([[(x, a, -w), (x, a, w), (x, .84, w), (x, .84, -w)] for x, a, w in ((-.30, .48, .20), (.40, .50, .18), (1.62, .60, .17))], D, b=.014)
box(.40, 1.30, .80, 1.14, -.19, .19, D, .02)
prism([(-1.24, .46), (-1.12, .38), (-.50, .38), (-.28, .48), (-.28, .70), (-.40, .92), (-1.24, .96)], -.215, .215, P2, b=.02)

# --- The hood, its side screens, band and name; nose with grille and lamps; stack
sec = lambda x, h, w, lo, r=.07: [(x, lo, -w), (x, h-r, -w), (x, h-r*.3, -w+r*.3), (x, h, -w+r*1.1), (x, h, w-r*1.1), (x, h-r*.3, w-r*.3), (x, h-r, w), (x, lo, w)]
loft([sec(.36, 1.36, .29, .84), sec(.90, 1.34, .285, .84), sec(1.40, 1.27, .265, .85), sec(1.58, 1.22, .25, .87)], P)
loft([sec(1.565, 1.205, .24, .84), sec(1.66, 1.14, .225, .86), sec(1.70, 1.06, .205, .88, .04)], D)
for s in both():
    for x0, x1 in ((.44, .84), (.92, 1.34)):
        with at((x0+x1)/2, 1.03, .2885 if x0 < .5 else .279, ry=.6 if x0 < .5 else 2.2): door(x1-x0, .27, P, hinge=0, latch=x0 < .5, t=.008); louvre((x1-x0)*.74, .16, 5, D)
    with at(.74, 1.225, .2885, ry=.4): text('KELO', .065, 'decal_white')
    loft([[(x, 1.19, w-.004), (x, 1.21, w-.004), (x, 1.21, w+.004), (x, 1.19, w+.004)] for x, w in ((.38, .290), (.90, .285), (1.38, .266))], C_)
    with wall(1.675, 1.10, .125, 'x'): box(-.070, .070, -.030, .030, -.04, .010, B, .005); box(-.062, .062, -.024, .024, .006, .016, 'lamp_white', .004)
with wall(1.70, .97, 0, 'x'): mesh_grille(.34, .13, 8, 3, D)
box(1.60, 1.76, .52, .84, -.17, .17, D, .012); box(1.70, 1.78, .52, .70, -.30, .30, D, .008)
exhaust(.62, 1.25, .17, .62, .036, 'exhaust_steel')

# --- The open platform ahead of the rear tyres, its rubber mat, a step each side, the mudguards with a rail to hold on, lamps on them
box(-.40, .36, FLOOR-.05, FLOOR-.006, -.58, .58, D, .008); box(-.36, .33, FLOOR-.008, FLOOR, -.56, .56, 'rubber', 0)
for i in range(9): box(-.34+i*.08, -.31+i*.08, FLOOR-.001, FLOOR+.004, -.54, -.18, 'rubber', 0); box(-.34+i*.08, -.31+i*.08, FLOOR-.001, FLOOR+.004, .18, .54, 'rubber', 0)
for x in (-.22, .26): box(x-.025, x+.025, .54, FLOOR-.045, -.52, .52, D, .004)
for s in both():
    step(.10, .38, .68, .28, .20)
    for x in (-.046, .246): prism([(.60, .35), (.76, .35), (.58, FLOOR-.01), (.50, FLOOR-.01)], x-.005, x+.005, D, 'x', b=0)
    arc_fender(RX, RR, .69, 14, 158, .555, .925, P, 14)
    prism([(-.13, FLOOR), (-.16, .92), (-.30, 1.12), (-.52, 1.26), (-.80, 1.31), (-1.10, 1.24), (-1.24, 1.12), (-1.24, .80), (-.40, FLOOR)], .545, .560, P, b=0)
    rail([(-.24, .92, .60), (-.20, .96, .64), (-.20, 1.40, .64), (-.30, 1.46, .64), (-.52, 1.30, .64)], .013, B, .05)
    with wall(-.86, 1.312, .80, 'y'): box(-.05, .05, -.04, .04, -.004, .014, B, 0); box(-.04, .04, -.03, .03, .012, .042, 'lamp_amber', .006)
    with wall(-1.41, 1.02, .78, '-x'): box(-.09, .09, -.04, .04, -.05, .020, B, 0); box(-.08, -.01, -.030, .030, .018, .028, 'lamp_red', 0); box(.01, .08, -.030, .030, .018, .028, 'lamp_amber', 0)
    # the roll bar: two posts on the axle, their fold joints with pins
    box(-1.245, -1.155, .66, 1.02, .30, .53, D, .01); box(-1.232, -1.168, .98, 1.72, .468, .532, D, .012); box(-1.226, -1.174, 1.70, 2.44, .474, .526, D, .012)
    box(-1.252, -1.148, 1.66, 1.78, .455, .470, S, 0); box(-1.252, -1.148, 1.66, 1.78, .530, .545, S, 0); cyl((-1.20, 1.74, .44), (-1.20, 1.74, .56), .013, S, seg=8); cyl((-1.20, 1.69, .44), (-1.20, 1.69, .56), .010, 'knob_red', seg=8)
rail([(-1.20, 2.36, -.50), (-1.20, 2.525, -.50), (-1.20, 2.525, .50), (-1.20, 2.36, .50)], .026, D, .10)
with wall(-1.235, 2.10, 0, '-x'): flat([(-.17, -.12, .003), (.17, -.12, .003), (.03, .18, .003), (-.03, .18, .003)], 'decal_red'); flat([(-.125, -.09, .0045), (.125, -.09, .0045), (0, .135, .0045)], 'lamp_amber')
box(-1.234, -1.216, 2.05, 2.09, -.48, .48, D, 0); box(-1.234, -1.222, 1.985, 2.07, -.165, .165, D, 0)      # (the bar and the sign's plate)
linkage(-1.23, .90, -1.03, .50, .62, .28, -1.65, D, .36)
cyl((-1.22, .68, 0), (-1.66, .68, 0), .019, S, seg=8); prism([(-.10, .63), (-.10, .77), (.10, .77), (.10, .63), (.088, .63), (.088, .758), (-.088, .758), (-.088, .63)], -1.62, -1.20, 'lever_yellow', 'x', b=0); box(-1.68, -1.10, .475, .505, -.04, .04, D, 0)

# --- The front loader: towers on the frame, arms over the front tyres, their rams, the bucket
for s in both():
    box(.44, .62, .56, .66, .16, .42, D, .008); box(.47, .59, .58, 1.36, .385, .445, D, .012); cyl((.53, 1.33, .36), (.53, 1.33, .50), .030, S, seg=10)
    loft([[(x, y-.055, .455), (x, y+.055, .455), (x, y+.055, .515), (x, y-.055, .515)] for x, y in ((.44, 1.33), (1.20, 1.24), (1.52, 1.02), (1.93, .36))], C_)
    ram((.60, .74, .475), (1.24, 1.15, .485), .030, .55); ram((1.40, 1.15, .53), (1.99, .62, .53), .024, .55); box(1.36, 1.44, 1.10, 1.20, .505, .545, D, 0)
    hose([(.60, 1.25, .46), (.80, 1.36, .485), (1.20, 1.31, .485), (1.40, 1.19, .50)], .009, 'rubber', 5, 5); cyl((1.93, .36, .44), (1.93, .36, .57), .028, S, seg=10); box(1.90, 1.98, .28, .66, .515, .545, D, .004)
cyl((1.66, .80, -.46), (1.66, .80, .46), .035, C_, seg=10)
prism([(1.96, .68), (1.98, .30), (2.04, .18), (2.42, .12), (2.42, .135), (2.05, .20), (1.995, .31), (1.975, .68)], -.80, .80, C_, b=0); box(2.38, 2.48, .112, .132, -.80, .80, S, 0); box(1.94, 1.985, .66, .70, -.80, .80, D, .004)
for z in (-.80, .79): prism([(1.96, .68), (1.98, .30), (2.04, .18), (2.42, .12), (2.40, .30), (2.10, .66)], z, z+.012, C_, b=0)

# --- A saddle tank each side ahead of the step (est.): its filler is where he can stand, between step and front tyre (js/fuelhose.js)
for s in both(): box(.36, .50, .72, 1.02, .24, .48, D, .02)
# --- The driver's place: seat, the console with the wheel, clutch and brakes left and right, the levers on the mudguards, the loader's joystick
SX, CUSH = -.70, 1.15; HX, HY = SX - .1, CUSH + .1
seat(SX, CUSH, 0, 'seat', w=.46, base=.94-CUSH, back=.42, arms=False)
SWX, SWY, R = HX + .45, HY + .40, .18
sw = empty('steeringWheel', (SWX, SWY, 0), rx=-math.pi/2, ry=-.6)
with on(sw), at(ry=90): steering(R, .015, column=.20)
with on(sw): cyl((0, 0, -.18), (0, 0, -.80), .024, B, seg=10)      # (the column, down into the console)
for nm, a in (('grip_L', 60), ('grip_R', -60)): empty('mark_'+nm, (R*math.cos(math.radians(a)), R*math.sin(math.radians(a)), 0), parent=sw)
with tag('dash'):
    prism([(.10, FLOOR), (.37, FLOOR), (.37, 1.36), (.20, 1.40), (.02, 1.30), (.04, 1.18), (.10, 1.10)], -.15, .15, I, b=.014)
with at(.105, 1.352, 0, rz=60): box(-.006, .006, -.075, .075, -.115, .115, B, .004); box(-.0085, -.006, -.055, .055, -.095, .095, 'screen', 0)
box(.345, .375, FLOOR, 1.35, -.27, .27, D, .006); [rail([(.36, .96, s*.26), (.36, .96, s*.33), (.36, 1.33, s*.33), (.36, 1.33, s*.26)], .012, B, .03) for s in (-1, 1)]      # (a handhold each side of the console)
for nm, x, z in (('clutch', .06, -.20), ('brake_L', .06, .20), ('brake_R', .06, .285)):
    pv = empty('ctl_'+nm, (x, FLOOR+.40, z))
    with on(pv):
        cyl((0, 0, {'clutch': .055, 'brake_L': -.055, 'brake_R': -.14}[nm]), (0, 0, 0), .011, S, seg=8); cyl((0, 0, 0), (-.05, -.26, 0), .010, S, seg=6)
        with at(-.05, -.26, 0, rz=-12): box(-.012, .012, -.04, .04, -.034, .034, 'rubber', 0)
    empty('mark_pedal_'+nm, (-.05, -.26, 0), parent=pv)
tp = empty('ctl_throttle', (HX+.98, FLOOR+.02, .37), rz=-.4)
with on(tp): box(-.18, 0, 0, .018, -.03, .03, 'rubber', 0); box(-.03, .02, -.022, .006, -.022, .022, D, 0)
empty('mark_pedal_throttle', (-.1, .03, 0), parent=tp)
for nm, x, z, m in (('transmission', -.52, -.40, 'bit_black'), ('hitch', -.60, .40, 'lever_yellow'), ('pto', -.74, .46, 'lever_yellow')):
    box(x-.09, x+.09, .94, 1.16, z-.045, z+.045, I, .010) if nm != 'pto' else box(x-.06, x+.06, 1.0, 1.15, z-.03, z+.03, I, .008)
    box(x-.03, x+.03, 1.02, 1.05, *((-.553, z) if z < 0 else (z, .553)), D, 0)      # (its arm from the mudguard)
    lv = empty('ctl_'+nm, (x, 1.16 if nm != 'pto' else 1.15, z))
    with on(lv): lever(.13, (-.02, 0), m)
    empty('mark_%s_grip' % nm, (-.02, .13, 0), parent=lv)
jy = empty('ctl_loader', (-.36, 1.15, .42)); box(-.40, -.30, FLOOR-.02, 1.15, .38, .46, D, .008)
with on(jy): lever(.20, (-.03, 0), 'bit_black')
empty('mark_loader_grip', (-.03, .20, 0), parent=jy)
empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.55, FLOOR, 0)); empty('mark_step_1', (.10, .38, -.70)); empty('mark_grab_L', (-.20, 1.18, -.64))
empty('hitch', (-1.65, .5, 0)); empty('seat', (SX, CUSH - .3/1.6, 0))
apart('wheel and dash', 'wheel', 'dash'); apart('wheel and seat', 'wheel', 'seat')
finish('compact')
