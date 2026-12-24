# The town's sedan (js/lamotors.js laCarModel) and the plainer one that stands in the car parks (laParkedCars).
# blender -b --python tools/blender/la-vehicles/sedan.py  ->  assets/models/la-vehicles/sedan.glb, parked-sedan.glb
#
# A Toyota Camry XV70 (4.885 m, 1.84 m wide, 1.445 m high, wheelbase 2.825 m, tyres 0.69 m; sizes in LA_CAR_SPECS.sedan / 1.6: 4.80 m, 1.8125 m,
# 0.15 m off the ground, roof 1.45 m, wheels at x +-1.4375). The look is est. from pictures: one skin with its joints, a grille over a wide intake,
# lamps in black housings that go round the corners, windows in black with chrome under them, a roof of its own, mirrors on feet, five double spokes.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
L, HW, AX, R, SILL = 2.40, .906, 1.4375, .345, .20

def car(lite=False):
    body = start(); cab = None
    if lite: cab = empty('Cabin'); route(cab)
    F = [(2.395, 0), (2.391, .22), (2.380, .430), (2.378, .445), (2.355, .585), (2.351, .600), (2.309, .716), (2.300, .732), (2.24, .800), (2.15, .858), (2.06, .886), (1.98, .899)]
    B = [(-2.02, .899), (-2.11, .886), (-2.21, .850), (-2.29, .795), (-2.345, .712), (-2.370, .585), (-2.372, .570), (-2.382, .445), (-2.383, .430), (-2.393, .22), (-2.40, 0)]
    J = (.93, .30), (-.08, .30), (-.985, .30)      # the joints of the doors
    xs = [1.85, -1.95] + ([.9, 0, -.95] if lite else [x + d for x, _ in J for d in (0, -.009)] + [.45, -.5])
    if lite: F, B = [F[i] for i in (0, 2, 4, 6, 8, 10)], [B[i] for i in (1, 3, 5, 8, 10)]
    st = outline(F, xs, (AX, -AX), R, .055, SILL, HW, B, 6 if lite else 11, .22, .24)
    # the top edge: flat over the hood, then turning down to the nose; the boot nearly level
    hood = lambda x: max(0, (x-.9)/1.495)
    crest = lambda x, z: .925 + .012*max(0, -x-.9) - .100*hood(x)**2 - .100*hood(x)**6 - (0 if x > -2.2 else .3*(x+2.2)**2)
    inset = lambda y, x: .045*max(0, (.36-y)/.16)**1.5 + .030*max(0, (y-.62)/.31)**2 + .045*max(0, (y-crest(x, 0)+.05)/.05)**2 + (.020*max(0, (y-.72)/.2) if x < -2.1 else 0) + (.012 if .44 < y < .55 and abs(x) < 1.95 else 0)
    # the lamps' lower and upper edge: in front they climb as they go back
    t = lambda x: min(1, max(0, (2.39-x)/.39)); lb = lambda x: .600+.055*t(x) if x > 0 else .700; lt = lambda x: .670+.072*t(x) if x > 0 else .825; mid = lambda x: (lb(x)+lt(x))/2
    e = .009
    def kind(x, y, z):
        if x > 2.0:
            if .28 < y < .42 and z < .58 or .565 < y < lt(x) and z < .44: return T
            if lb(x) < y < lt(x):
                if lite: return 'HeadLamp' if x > 2.1 else P
                if x < 2.06: return P
                if y < lb(x)+e or y > lt(x)-e or .584 < z < .601: return T
                return 'HeadLamp' if x > 2.15 else 'lamp_amber'
            if not lite and 2.299 < x < 2.31 and y > crest(x, 0): return D
        elif x < -2.02:
            if z > .43 and lb(x) < y < lt(x):
                if lite: return 'BrakeLamp'
                if x > -2.11: return P
                if y < lb(x)+e or y > lt(x)-e or z < .445 or .570 < z < .586: return T
                return 'lamp_white' if z < .57 and y < mid(x) else 'BrakeLamp'
            if y < .34 and z < .62: return T
            if .515 < y < .53 and z < .72 and not lite: return D
        elif not lite and y > .30:
            if any(x0-.01 < x < x0+.001 for x0, _ in J) or .30 < y < .309 and -.985 < x < .93: return D
        return P
    Y = [.30, .42, .565, lb, lt] if lite else [.28, .30, .309, .34, .42, .44, .50, .515, .53, .565, lb, lambda x: lb(x)+e, mid, lambda x: lt(x)-e, lt]
    E = skin(st, Y, crest, inset, kind, roll=(.05, .022) if lite else (.05, .032, .014))
    deck(E, .045, (0, .5, 1) if lite else (0, .35, .65, .865, .877, 1), lambda x, f: P if lite else D if .865 < f < .877 and (.98 < x < 2.30 or x < -1.72) or f < .877 and 2.299 < x < 2.31 else P)
    out = lambda x, y, z=.906: z - inset(y, x)
    # the house: windscreen, front post, window, middle post, window, rear post, rear window; the roof on it
    Q = [(1.30, 0, .46, 0, G), (1.27, .24, .447, .20, G), (1.22, .46, .42, .39, G), (1.10, .715, .335, .570, P), (.985, .785, .285, .607, G), (-.045, .805, -.18, .627, T), (-.125, .805, -.25, .627, G), (-1.02, .790, -.80, .615, P), (-1.36, .755, -1.00, .580, G), (-1.70, .46, -1.115, .39, G), (-1.77, .24, -1.15, .20, G), (-1.80, 0, -1.16, 0, None)]
    if lite: Q = [q for i, q in enumerate(Q) if i not in (1, 10)]
    else: Q = seals(Q)
    lv = (0, .06, .94, 1) if lite else (0, .115, .14, .93, 1)
    H = [(q[2], 1.392 - .012*(q[1] < .5), q[3]) for q in Q]
    house([(q[0], .885 if q[0] > .9 else .90, q[1]) for q in Q], H, lv, lambda i, k: P if Q[i][4] == P else (S if .115 < k < .14 and -1.02 < Q[i+1][0] and Q[i][0] < 1.0 else T if k < .14 or k > .93 else Q[i][4]))
    deck(H, .052, (0, .5, 1) if lite else (0, .4, .75, 1), lambda x, f: P)
    # underneath: the floor and what closes the wheel wells
    box(-2.15, 2.15, .15, .27, -.60, .60, D, 0)
    for x in (AX, -AX): cyl((x, R, -(.749 if lite else .690)), (x, R, .749 if lite else .690), .035, D, seg=8)      # the axles' ends, in the hubs
    for s in both(): box(-1.95, 1.95, .20, .80, .52, .60, D, 0)
    for x in (1.87, -1.87): box(x-.02, x+.02, .21, .78, -.83, .83, D, 0)      # the wells' far ends
    if lite:
        for s in both(): door_mirror(.90, .945, .800, D, plain=True)
        plate_on(2.397, .492, 'x'); plate_on(-2.402, .612, '-x')
        with on(empty('Wheel', (AX, R, .74375))): car_wheel(R, .22, .235, 5, 16, 'CarRim', twin=False, plain=True)
        os.environ['BACKS'] = '0'; end('parked-sedan'); del os.environ['BACKS']; return
    # the nose: bars in the grille and the intake, fog lamps, the plate
    for y in (.588, .611, .634): [band([(2.395, 0), (2.391, .22), (2.3805, .425)], y-.005, y+.005, .006, S) for s in both()]
    for y in (.325, .36, .395): box(2.30, 2.372, y-.006, y+.006, -.42, .42, D, 0)
    for s in both():
        with wall(2.372, .350, .49, 'x'): box(-.060, .060, -.034, .034, -.05, .006, T, 0); box(-.042, .042, -.021, .021, 0, .012, 'lamp_white', 0)
        band([(-2.383, .430), (-2.372, .570), (-2.355, .650)][::-1], .400, .428, .006, 'decal_red')      # reflectors
        band([(-2.383, .425), (-2.393, .22), (-2.400, 0)], .846, .862, -.022, S, .04)
    plate_on(2.397, .492, 'x'); plate_on(-2.402, .612, '-x')
    for z in (-.55, .55): cyl((-2.25, .235, z), (-2.41, .235, z), .032, S, seg=10); cyl((-2.40, .235, z), (-2.412, .235, z), .024, D, seg=8)
    # the sides: handles, mirrors, a fuel flap; the roof's fin, the wipers on the glass
    for s in both():
        for x in (.09, -.80): handle(x, .80, out(x, .80))
        door_mirror(.90, .945, .800)
        with on(empty('Sig_' + ('R' if s > 0 else 'L'))):
            band([(2.355, .585), (2.309, .716), (2.24, .800), (2.15, .858)], .612, .628, .005, 'SigLamp'); band([(-2.21, .850), (-2.29, .795), (-2.345, .712), (-2.370, .590)], .712, .738, .006, 'SigLamp')
    with wall(-1.66, .795, out(-1.66, .795)): door(.13, .13, P, gap=.004, t=.004, hinge=0, latch=False, b=0)
    def pane(z, k): # on the windscreen: z of its lower edge, how high (0 to 1), lifted off the glass
        a = abs(z); x = 1.30 - .030*a/.24 if a < .24 else 1.27 - .05*(a-.24)/.22; u = .46 - .013*a/.24 if a < .24 else .447 - .027*(a-.24)/.22; return Vector((x + (u-x)*k + .010, .885 + (1.382-.885)*k + .014, z*(1-.15*k)))
    for z0, z1 in ((.06, .44), (-.42, -.02)): look_sweep([pane(z1, -.005), pane(z1-.02, .05), pane((z0+z1)/2, .065), pane(z0, .06)], .007, T, 4)
    loft([[(-1.02, 1.42, -.02), (-1.02, 1.42, .02), (-.80, 1.425, .006), (-.80, 1.425, -.006)], [(-1.06, 1.478, -.004), (-1.06, 1.478, .004), (-1.02, 1.478, .002), (-1.02, 1.478, -.002)]], P)
    with on(empty('Wheel', (AX, R, .74375))): car_wheel(R, .22, .235)
    end('sedan')
which = os.environ.get('ONLY', 'sedan,parked').split(',')
if 'sedan' in which: car()
if 'parked' in which: car(True)
