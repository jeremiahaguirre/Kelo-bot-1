# The town's sedan (js/lamotors.js laCarModel) and the plainer one that stands in the car parks (laParkedCars).
# blender -b --python tools/blender/la-vehicles/sedan.py  ->  assets/models/la-vehicles/sedan.glb, parked-sedan.glb
#
# A Toyota Camry XV70 (4.885 m, 1.84 m wide, 1.445 m high, wheelbase 2.825 m, tyres 0.69 m; sizes in LA_CAR_SPECS.sedan / 1.6: 4.80 m, 1.8125 m,
# 0.15 m off the ground, roof 1.45 m, wheels at x +-1.4375). The look is est. from pictures: one skin with its joints, a grille over a wide intake,
# lamps that go round the corners, windows in black with chrome under them, a roof of its own, mirrors on feet, five double spokes.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
L, HW, AX, R, SILL = 2.40, .906, 1.4375, .345, .20

def car(lite=False):
    body = start(); cab = None
    if lite: cab = empty('Cabin'); route(cab)
    F = [(2.395, 0), (2.388, .30), (2.372, .50), (2.335, .66), (2.265, .78), (2.15, .86), (2.0, .895)]; B = [(-2.05, .895), (-2.19, .862), (-2.29, .80), (-2.355, .68), (-2.385, .50), (-2.395, .30), (-2.40, 0)]
    J = (.93, .30), (-.08, .30), (-.985, .30)      # the joints of the doors
    xs = [1.85, -1.95] + ([.9, 0, -.95] if lite else [x + d for x, _ in J for d in (0, -.009)] + [.45, -.5])
    if lite: F, B = F[::2], B[::2]
    st = outline(F, xs, (AX, -AX), R, .055, SILL, HW, B, 5 if lite else 9, .22, .24)
    crest = lambda x, z: .925 + .012*max(0, -x-.9) - (0 if x < .9 else .035*((x-.9)/1.1) if x < 2 else .035 + .165*((x-2)/.4)**1.5) - (0 if x > -2.2 else .3*(x+2.2)**2)
    inset = lambda y, x: .045*max(0, (.36-y)/.16)**1.5 + .055*max(0, (y-.62)/.31)**2 + (.10*max(0, (y-.58)/.17)**2 if x > 2 else 0) + (.030*max(0, (y-.72)/.2) if x < -2.1 else 0) + (.012 if .44 < y < .55 and abs(x) < 1.95 else 0)
    def kind(x, y, z):
        if x > 2.0:
            if .28 < y < .42 and z < .58 or .565 < y < .665 and z < .44: return T
            if .605 < y < .70 and .46 < z: return 'HeadLamp'
        elif x < -2.12:
            if .70 < y < .83 and z > .40: return 'BrakeLamp'
            if y < .34 and z < .62: return T
            if .515 < y < .53 and z < .7 and not lite: return D
        elif not lite and y > .30:
            if any(x0-.01 < x < x0+.001 for x0, _ in J) or .30 < y < .309 and -.985 < x < .93: return D
        return P
    Y = [.30, .42, .56, .60, .67, .70, .83] if lite else [.28, .30, .309, .34, .42, .44, .50, .515, .53, .565, .605, .665, .70, .76, .83, .88]
    E = skin(st, Y, crest, inset, kind)
    deck(E, .045, (0, .5, 1) if lite else (0, .35, .65, .855, .865, 1), lambda x, f: D if .85 < f < .87 and (.98 < x < 2.2 or x < -1.72) else P)
    # the house: windscreen, front post, window, middle post, window, rear post, rear window; the roof on it
    Q = [(1.30, 0, .46, 0, G), (1.24, .42, .42, .36, G), (1.10, .725, .335, .575, P), (.985, .795, .285, .612, G), (-.045, .815, -.18, .632, T), (-.125, .815, -.25, .632, G), (-1.02, .800, -.80, .620, P), (-1.36, .765, -1.00, .585, G), (-1.72, .42, -1.12, .36, G), (-1.80, 0, -1.16, 0, None)]
    lv = (0, .06, .94, 1) if lite else (0, .115, .14, .93, 1)
    H = [(q[2], 1.392 - .012*(i in (0, 1, 8, 9)), q[3]) for i, q in enumerate(Q)]
    house([(q[0], .885 if q[0] > .9 else .90, q[1]) for q in Q], H, lv, lambda i, k: P if Q[i][4] == P else (S if .115 < k < .14 and 2 < i < 6 else T if k < .14 or k > .93 else Q[i][4]))
    deck(H, .052, (0, .5, 1) if lite else (0, .4, .75, 1), lambda x, f: P)
    # underneath: the floor and what closes the wheel wells
    box(-2.15, 2.15, .15, .27, -.60, .60, D, 0)
    for x in (AX, -AX): cyl((x, R, -(.749 if lite else .690)), (x, R, .749 if lite else .690), .035, D, seg=8)      # the axles' ends, in the hubs
    for s in both(): box(-1.95, 1.95, .20, .80, .52, .60, D, 0)
    if lite:
        for s in both(): door_mirror(.90, .955, .815, D)
        with on(empty('Wheel', (AX, R, .74375))): car_wheel(R, .22, .235, 5, 16, 'CarRim', twin=False, plain=True)
        os.environ['BACKS'] = '0'; end('parked-sedan'); del os.environ['BACKS']; return
    # the nose: bars in the grille and the intake, the badge, lamp frames, fog lamps, plate
    for y in (.590, .615, .640): box(2.355, 2.392 - .05*(y-.59), y-.005, y+.005, -.43, .43, S, 0)
    with wall(2.385, .620, 0, 'x'): lathe([(.050, -.03), (.050, .004), (.040, .010), (0, .011)], S, seg=14, cap=False)
    for y in (.325, .36, .395): box(2.33, 2.372, y-.006, y+.006, -.56, .56, D, 0)
    for s in both():
        with wall(2.325, .345, .665, 'x'): box(-.05, .05, -.03, .03, -.05, .006, T, 0); box(-.032, .032, -.017, .017, 0, .014, 'lamp_white', 0)
        with wall(-2.345, .40, .60, '-x'): box(-.09, .09, -.014, .014, -.03, .020, 'decal_red', 0)
    plate_on(2.387, .485, 'x'); plate_on(-2.392, .615, '-x')
    with wall(-2.355, .795, 0, '-x'): box(-.36, .36, -.012, .012, -.04, .004, S, 0)
    for s in both():
        with wall(-2.372, .765, .52, '-x'): box(-.055, .055, -.028, .028, -.05, .006, 'lamp_white', 0)
    for z in (-.55, .55): cyl((-2.25, .235, z), (-2.41, .235, z), .032, S, seg=10); cyl((-2.40, .235, z), (-2.412, .235, z), .024, D, seg=8)
    # the sides: handles, mirrors, a fuel flap; the roof's fin, the wipers, the seals along the roof
    for s in both():
        for x in (.09, -.80): handle(x, .80, .877)
        door_mirror(.90, .955, .815)
        for i in range(1): rail([(.36, 1.390, .600), (-.18, 1.408, .640), (-.78, 1.392, .628)], .006, T, .03, 4, 1)
        with on(empty('Sig_' + ('R' if s > 0 else 'L'))):
            box(2.225, 2.332, .572, .597, .66, .775, 'SigLamp', 0); box(-2.335, -2.262, .672, .696, .70, .81, 'SigLamp', 0)
    with wall(-1.62, .745, .882): door(.13, .13, P, gap=.004, t=.004, latch=False, b=0)
    for z0, z1 in ((.10, .66), (-.46, .08)): look_sweep([Vector((1.262, .936, z1-.02)), Vector((1.236, .958, z0+.02)), Vector((1.230, .958, z0))], .007, T, 4)
    loft([[(-1.02, 1.42, -.02), (-1.02, 1.42, .02), (-.80, 1.425, .006), (-.80, 1.425, -.006)], [(-1.06, 1.478, -.004), (-1.06, 1.478, .004), (-1.02, 1.478, .002), (-1.02, 1.478, -.002)]], P)
    with on(empty('Wheel', (AX, R, .74375))): car_wheel(R, .22, .235)
    end('sedan')
which = os.environ.get('ONLY', 'sedan,parked').split(',')
if 'sedan' in which: car()
if 'parked' in which: car(True)
