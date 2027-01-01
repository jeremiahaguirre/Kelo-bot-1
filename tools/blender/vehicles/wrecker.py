# The heavy recovery truck (js/towtruck.js wreckerModel): a long-nosed three-axle truck with a 25 t recovery boom, two winches, outriggers and a wheel-lift.
# blender -b --python tools/blender/vehicles/wrecker.py  ->  assets/models/vehicles/wrecker.glb
#
# Sizes (metres; 1.6 units a metre), the drawn truck's own pivots: front wheels x 3.55, z +-1.04, drive axles x -2.25 and -3.60 (1.35 m apart), tyres 0.55 in
# radius (11R24.5 class), so 6.48 m from the steer axle to the middle of the tandem; cab 1.36 to 2.95, 2.44 m wide, floor 1.5, cushion 2.03, roof's underside
# 3.06; the door hinged at 2.90, 0, -1.22; the wheel-lift hinged at -4.60, 0.75; the boom at -1.50, 2.55.
# After a real 25-ton integrated wrecker (Century 5130, zips.com listings read through a web search, 2026-12-24): a body 96 in (2.44 m) wide, 113 in (2.87 m)
# of underlift reach: here the cradles' middle is 2.95 m out from the hinge (+3 %), as the tow puts them (js/towtruck.js WRECKER_LIFT). All else est. from
# pictures of such trucks; no maker's name or mark is shown.
# What moves: 'door'; 'lift' (stowed 1.35 rad up) and 'liftReach' on it (slides 1.2 m); 'boom' (lifts), 'boomExt' on it (slides 1.6 m), 'ropes' along the
# boom's top (drawn longer as it slides), 'lines' and 'hook' at its head (hang straight down); 'outrig_L/R' (slide 0.8 m out) and 'jack_L/R' on them (down
# 0.34 m to the ground): js/towtruck.js wreckerBoomPose. The boom's two lift rams are the game's own (js/heavykit.js hvRam): they re-aim as it lifts.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

colour('paint_red', 0xb0161c, .3, .34); colour('paint_red_cap', 0xb4181e, .3, .34); colour('paint_body', 0xe6e8e6, .1, .36); colour('paint_amber', 0xf0a010, .1, .45); colour('lamp_tape', 0xc81e1e)
body = begin(); glass()
# (its lamps are lit, as the drawn truck's: glass that glows by itself, tail, light bar, beacons, headlamps, work lamps)
for n, c, e in (('glow_red', 0xe0241a, .75), ('glow_amber', 0xffa31a, .70), ('glow_white', 0xfff4d6, .45)): vkit._mats[n] = mat(n, c, metal=0, rough=.3, emit=c, emit_strength=e)
P, W, D, B, S = 'paint_red', 'paint_body', 'frame_dark', 'black', 'steel'
K = SimpleNamespace(X0=1.36, X1=2.95, ZW=1.22, FL=1.5, BELT=2.24, ROOF=3.06, S=.18, HX=1.88, HY=2.13, HZ=-.5, DX=2.90, SKIRT=.23, HANDLE=1.56, PULL=1.915, paint=P, cap='paint_red_cap')
R, FX, A1, A2 = .55, 3.55, -2.25, -3.60
FRONT, REAR, TOP, DECK = .56, -4.28, 2.16, 1.18      # the recovery body

# --- Frame, axles, springs, the walking beams, shafts, engine
for s in both():
    box(-4.40, 4.78, .84, 1.12, .39, .47, D, 0); leaf_springs(FX, .67, .43, 1.1, 2)
    prism([(-3.46, .80), (-2.44, .80), (-2.72, .98), (-3.18, .98)], .47, .57, D, b=0)
    for x in (1.55, 2.60): box(x-.05, x+.05, 1.11, 1.43, .38, .48, D, 0)
for x in (-4.20, -1.70, -.30, .75, 2.30, 4.35): box(x-.05, x+.05, .88, 1.06, -.40, .40, D, 0)
axle_beam(A1, R, 1.94, True); axle_beam(A2, R, 1.94, True); axle_beam(FX, R, 2.0)
cyl((A1+.3, .60, 0), (2.35, .82, 0), .05, S, seg=5); cyl((A2+.3, .60, 0), (A1-.18, .58, 0), .05, S, seg=5); box(2.3, 4.2, .80, 1.25, -.28, .28, D, 0)

# --- Tanks with the steps up to the doors, stacks behind the cab, the bar he pulls himself up by
for s in both():
    tank(.62, 1.86, .80, .86, .30); steps_on(1.42, 1.82, 1.24, .92, (.615, 1.015), .22)
    stack(1.20, 1.10, 1.14, 3.78, .075, 'chrome', (1.72, 2.72)); cyl((1.20, 1.19, 1.10), (1.20, 1.19, .42), .05, 'exhaust_steel', seg=10)
    for y in (1.52, 2.80): box(1.14, 1.36, y, y+.045, .98, 1.17, D, 0)
    cyl((1.405, 1.56, 1.28), (1.405, 2.56, 1.28), .015, 'chrome', seg=6); [cyl((1.405, y, 1.28), (1.405, y, 1.21), .013, 'chrome', seg=6) for y in (1.60, 2.52)]

# --- The nose: a sloping hood with its side vents, chrome grille, wings with the lamps in them, the push bumper with its winch
ring_ = lambda x, h, w, lo=1.12, c=.11: [(x, lo, -w), (x, h-c, -w), (x, h-.022, -w+c*.8), (x, h, -w+c*2.4), (x, h, w-c*2.4), (x, h-.022, w-c*.8), (x, h-c, w), (x, lo, w)]
loft([ring_(3.00, 2.235, .94), ring_(3.50, 2.19, .90), ring_(4.20, 2.06, .79), ring_(4.60, 1.95, .70), ring_(4.65, 1.90, .68)], P)
box(2.96, 3.01, 1.14, 2.21, -.96, .96, B, 0)
loft([[(x, y+.002, z-.05), (x, y+.020, z-.02), (x, y+.020, z+.02), (x, y+.002, z+.05)] for x, y, z in ((3.05, 2.231, 0), (3.50, 2.19, 0), (4.20, 2.06, 0), (4.58, 1.956, 0))], P)
box(4.60, 4.72, .98, 1.87, -.54, .54, 'chrome', .035); box(4.717, 4.728, 1.05, 1.79, -.47, .47, B, 0)
for i in range(9): y = 1.09+i*.080; prism([(4.727, y-.014), (4.745, y-.004), (4.745, y+.006), (4.727, y+.014)], -.47, .47, 'chrome', b=0)
box(4.727, 4.750, 1.05, 1.79, -.014, .014, 'chrome', 0)
with wall(4.722, 1.83, 0, 'x'): quad(-.09, .09, -.022, .022, .002, 'decal_red'); quad(-.07, .07, -.005, .005, .004, 'decal_white')
n = 8; ro = .69
for s in both():
    F = [(math.cos(math.radians(8 + 178*i/n)), math.sin(math.radians(8 + 178*i/n))) for i in range(n+1)]
    loft([[(FX+ro*c, R+ro*q, .72), (FX+ro*c, R+ro*q, 1.16), (FX+(ro-.015)*c, R+(ro-.015)*q, 1.215), (FX+(ro-.06)*c, R+(ro-.06)*q, 1.225), (FX+(ro-.055)*c, R+(ro-.055)*q, 1.19), (FX+(ro-.03)*c, R+(ro-.03)*q, 1.15), (FX+(ro-.03)*c, R+(ro-.03)*q, .72)] for c, q in F], P)
    loft([[(x, y0, z0), (x, y1, z0), (x, y1-.03, z1), (x, y0, z1)] for x, y0, y1, z0, z1 in ((3.46, 1.17, 1.28, .76, 1.18), (3.95, 1.09, 1.41, .74, 1.19), (4.45, .92, 1.42, .66, 1.16), (4.60, .92, 1.40, .64, 1.12), (4.63, .95, 1.37, .64, 1.09))], P)
    with wall(4.628, 1.17, .87, 'x'):
        box(-.185, .165, -.115, .115, -.006, .012, B, .012)
        for u in (-.095, .070): lathe([(.076, .010), (.072, .024), (0, .032)], 'glow_white', x=u, seg=10, cap=False)
    box(4.52, 4.615, 1.10, 1.24, 1.105, 1.155, 'lamp_amber', .010)
    with at(3.62, 1.68, .888, ry=8.0): louvre(.46, .22, 5, D)
    with wall(3.10, 1.36, .934): cyl((-.05, 0, .0), (.05, 0, .0), .014, B); box(-.02, .02, -.05, .05, -.01, .02, 'rubber', .004)
    west_coast_mirror(K, 2.05, 2.86, 1.52)
    box(4.60, 4.97, .80, 1.00, .36, .48, D, 0)
    box(5.035, 5.120, .62, .95, .74, .92, 'rubber', .018)      # the push pads
    rail([(4.98, .54, .42), (5.10, .54, .42), (5.10, .61, .42), (5.02, .62, .42)], .020, S, .03, 5, 1)
    with wall(5.03, .80, .57, 'x'): box(-.093, .093, -.058, .058, -.012, .012, B, 0); box(-.080, .080, -.046, .046, .010, .017, 'glow_white', 0)
b_ = lambda x, z: [(x-.05, .50, z), (x, .53, z), (x, .95, z), (x-.05, .98, z), (x-.16, .98, z), (x-.16, .50, z)]
loft([b_(4.84, -1.235), b_(4.94, -1.20), b_(5.04, -1.00), b_(5.05, 0), b_(5.04, 1.00), b_(4.94, 1.20), b_(4.84, 1.235)], S)
box(5.02, 5.075, .66, .92, -.30, .30, B, .010); [cyl((5.085, .70, z), (5.085, .88, z), .016, S, seg=8) for z in (-.15, .15)]; box(5.06, 5.10, .685, .70, -.18, .18, S, 0); box(5.06, 5.10, .88, .895, -.18, .18, S, 0)      # the front winch's rollers
rail([(5.07, .79, 0), (5.095, .79, 0), (5.105, .73, .02), (5.095, .69, 0)], .013, S, .02)
with wall(5.054, .58, 0, 'x'): box(-.155, .155, -.045, .045, -.012, .004, 'decal_white', 0); text('KELO 25', .055, 'decal_black', .0055)

cab(K, visor=P); inside(K, .25, shift='lever', hoist=('boom', 2.04, 1.80, -.18)); door_side(K); door_node(K)
empty('mark_grab_L', (1.405, 2.2, -1.28)); empty('mark_step_1', (1.62, .615, -1.4)); empty('mark_step_2', (1.62, 1.015, -1.4))
# the light bar and the horns on the roof
y = K.ROOF + .135; box(2.38, 2.70, y+.03, y+.075, -.84, .84, B, .012)
for z in (-.6, .6): box(2.46, 2.62, y-.03, y+.04, z-.05, z+.05, B, 0)
for i in range(5): z = -.66 + i*.33; box(2.40, 2.68, y+.07, y+.165, z-.150, z+.150, 'glow_amber' if i != 2 else 'glow_white', .022)
for s in both(): lathe([(.022, 0), (.028, .30), (.065, .44), (.0, .40)], 'chrome', 'x', 1.62, y+.075, .46, 8, cap=False); box(1.68, 1.74, y-.03, y+.065, .44, .48, 'chrome', 0)

for nm, z, s in (('wheel_FL', -1.04, -1), ('wheel_FR', 1.04, 1)):
    with on(empty(nm, (FX, R, z))): steer_wheel(R, .32, side=s, seg=20)
for nm, x in (('wheel_R1', A1), ('wheel_R2', A2)):
    with on(empty(nm, (x, R, 0))):
        for s in both():
            with at(0, 0, .80): dual(R, .29, .33, seg=13, bars=12, nuts=5, holes=6)

# --- The recovery body: deck, headboard with the light bridge and the chains, lockers along both sides, over the wheels too
box(REAR, FRONT, DECK-.065, DECK, -.75, .75, S, 0)
for i in range(9): x = .20 - i*.52; flat([(x-.012, DECK+.0018, -.70), (x-.012, DECK+.0018, .70), (x+.012, DECK+.0018, .70), (x+.012, DECK+.0018, -.70)], S)
box(FRONT-.055, FRONT-.010, DECK-.055, 2.34, -1.02, 1.02, W, 0)
for z in (-.75, 0, .75): prism([(z-.04, 1.24), (z+.04, 1.24), (z+.03, 2.30), (z-.03, 2.30)], FRONT-.075, FRONT-.045, W, 'x', 0)
box(FRONT-.076, FRONT+.002, 2.864, 2.936, -1.00, 1.00, D, 0)
for z in (-.56, -.32, .32, .56):      # chains on their hooks
    box(FRONT-.12, FRONT-.05, 2.125, 2.150, z-.045, z+.045, S, 0); L_ = .62 if abs(z) > .4 else .50
    hose([(FRONT-.10, 2.145, z-.03), (FRONT-.10, 1.86, z-.055), (FRONT-.10, 2.145-L_, z), (FRONT-.10, 1.86, z+.055), (FRONT-.10, 2.145, z+.03)], .015, 'chain', 3, 2)
for s in both():
    box(FRONT-.08, FRONT+.006, DECK-.05, 2.94, .98, 1.06, D, 0)
    with wall(FRONT-.07, 2.80, .62, '-x'): box(-.128, .128, -.073, .073, -.004, .07, B, 0); box(-.115, .115, -.060, .060, .066, .076, 'glow_white', 0); box(-.02, .02, .06, .10, .0, .03, D, 0)
    lathe([(.072, 0), (.066, .09), (.034, .125), (0, .128)], 'glow_amber', 'y', FRONT-.04, 2.935, .82, 10, cap=False)
    prism([(FRONT, .66), (FRONT, TOP), (REAR, TOP), (REAR, 1.27), (-.42, 1.27), (-.42, .66)], .74, 1.21, W, b=.012)
    for i in range(2):      # the tall lockers ahead of the wheels, then the row over them
        # (left, the lower half of the second is the hydraulic tank's own side)
        with wall(.315 - i*.485, 1.335 if s > 0 or not i else 1.67, 1.208): door(.455, 1.23 if s > 0 or not i else .56, W, hinge=0, b=0)
    for i in range(6):
        with wall(-.745 - i*.641, 1.645, 1.208): door(.60, .61, W, hinge=0, b=0)
    box(REAR+.02, FRONT-.02, 1.975, 2.14, 1.205, 1.219, P, 0)      # the red band with his name on it
    with wall(-1.86, 2.0575, 1.219): text('RECOVERY', .125, 'decal_white')
    box(REAR, -.42, 1.245, 1.285, 1.19, 1.235, 'rubber', 0)
    for i in range(9): u = -.66 - i*.41; quad(u-.15, u+.15, 1.297, 1.327, 1.2115, 'lamp_tape' if i % 2 else 'decal_white')
    for i in range(3): u = .40 - i*.32; quad(u-.12, u+.12, .672, .702, 1.2115, 'lamp_tape' if i % 2 else 'decal_white')
    box(REAR+.02, FRONT-.10, TOP-.004, TOP+.006, .78, 1.17, S, 0)
    box(-4.27, -4.20, .90, 1.27, .56, .62, D, 0); mudflap(-4.235, .80, .56, .20, .92); box(-4.28, -4.20, .90, .96, .44, 1.08, D, 0)
    # the tail: lamps, the cross tube with its stripes, the wheel-lift's levers on their valve box
    box(REAR-.055, REAR+.01, 1.20, 1.98, .80, 1.20, W, .008)
    with wall(REAR-.054, 1.60, 1.00, '-x'):
        box(-.12, .12, -.24, .24, -.004, .014, B, .004)
        for v, m in ((.15, 'glow_red'), (0, 'glow_red'), (-.15, 'glow_amber')): lathe([(.066, .010), (.062, .026), (0, .034)], m, y=v, seg=9, cap=False)
    box(-4.46, -4.36, .95, 1.11, .24, 1.12, D, 0)
    with wall(-4.46, 1.03, .62, '-x'): stripes(.66, .10, 7)
    box(-4.56, -4.34, .84, 1.02, 1.08, 1.37, D, 0); box(-4.54, -4.36, 1.018, 1.030, 1.20, 1.36, S, 0)
    for x, m in ((-4.51, 'knob_red'), (-4.39, 'bit_black')): cyl((x, 1.03, 1.3), (x, 1.12, 1.3), .008, S, seg=6); ball(x, 1.13, 1.3, .021, m, 8, 1.1)
    # the wheel-lift's bracket under the tail
    prism([(-4.645, .70), (-4.60, .60), (-4.32, .60), (-4.32, 1.14), (-4.50, 1.14), (-4.645, .84)], .182, .235, D, b=0); box(-4.46, -4.32, .86, 1.10, .22, .41, D, 0)
box(-4.40, -4.32, .62, .74, -.20, .20, D, 0); cyl((-4.60, .75, -.262), (-4.60, .75, .262), .040, S, seg=8)

box(-.395, .055, .735, 1.365, -1.224, -1.20, D, 0); hyd_tank('-z', (-.27, 1.02, -1.224), (-.07, 1.06, -1.224))      # the hydraulic tank low in the left side, its level gauge and filler (est.)

# --- The mast the boom stands on, its lift rams' feet
box(-1.80, -1.20, DECK-.01, 2.12, -.235, .235, P, .02); box(-2.05, -.95, DECK-.01, DECK+.035, -.44, .44, D, 0)
for s in both():
    prism([(-2.02, DECK), (-.98, DECK), (-1.24, 2.66), (-1.34, 2.74), (-1.66, 2.74), (-1.76, 2.66)], .232, .280, P, b=.008)
    lathe([(.10, .278), (.10, .300), (.06, .312), (0, .312)], S, 'z', -1.50, 2.55, 0, 12, cap=False)
    box(-1.84, -1.68, DECK+.0, 1.36, .310, .335, D, 0); box(-1.84, -1.68, DECK+.0, 1.36, .465, .490, D, 0); cyl((-1.76, 1.29, .29), (-1.76, 1.29, .505), .032, S, seg=8)
cyl((-1.50, 2.55, -.27), (-1.50, 2.55, .27), .055, S, seg=10)

# --- The boom: outer beam with its winches on top, the beam inside it with the head, ropes and hooks
boom = empty('boom', (-1.50, 2.55, 0))
with on(boom):
    box(-2.66, .24, -.205, .205, -.215, .215, P, .022); box(-2.74, -2.64, -.232, .232, -.236, .236, P, .008); box(-2.20, -.80, -.222, -.20, -.13, .13, P, 0)
    for s in both():
        box(-1.44, -1.26, -.25, -.08, .21, .30, P, .008)
        with wall(-1.10, -.01, .216): text('KELO 25 T', .13, 'decal_white')
        with wall(-2.52, 0, .216): stripes(.18, .30, 3)
        # a winch: drum with its rope, flanges, gearbox
        cyl((-.45, .37, .05), (-.45, .37, .26), .119, S, seg=10)
        for z in (.045, .262): cyl((-.45, .37, z-.009), (-.45, .37, z+.009), .165, D, seg=10)
        cyl((-.45, .37, .27), (-.45, .37, .37), .10, D, seg=10); prism([(-.62, .20), (-.28, .20), (-.38, .42), (-.52, .42)], .285, .305, D, b=0)
    cyl((-1.35, -.18, -.475), (-1.35, -.18, .475), .034, S, seg=8); box(-.68, -.22, .200, .232, -.34, .34, D, .004); prism([(-.60, .22), (-.30, .22), (-.40, .42), (-.50, .42)], -.020, .020, D, b=0)
ropes = empty('ropes', (-.45, .25, 0), parent=boom)
with on(ropes):
    for z in (-.13, .13): cyl((0, 0, z), (-2.48, 0, z), .009, S, seg=5)
ext = empty('boomExt', (-2.70, 0, 0), parent=boom)
with on(ext):
    box(-.20, 1.78, -.150, .150, -.165, .165, W, .012)
    for z0, z1 in ((-.205, -.180), (-.080, -.060), (.060, .080), (.180, .205)): prism([(.0-.05, -.15), (-.05, .19), (-.16, .275), (-.30, .275), (-.375, .20), (-.375, .06), (-.24, -.15)], z0, z1, D, b=0)
    cyl((-.23, .13, -.225), (-.23, .13, .225), .026, S, seg=8); cyl((-.20, -.09, -.2), (-.20, -.09, .2), .022, S, seg=8)
    for z in (-.13, .13): lathe([(.0, -.024), (.130, -.024), (.119, -.006), (.119, .006), (.130, .024), (0, .024)], S, 'z', -.23, .13, z, 11, cap=False)
lines = empty('lines', (-.35, .13, 0), parent=ext)
with on(lines):
    for z in (-.13, .13): cyl((0, 0, z), (0, -.87, z), .009, S, seg=5)
hook = empty('hook', (-.35, -.74, 0), parent=ext)
with on(hook):
    for z in (-.13, .13):
        with same(steel='frame_dark'):
            cyl((0, .03, z), (0, -.10, z), .034, S, seg=8); ball(0, -.12, z, .040, S, 8)
            rail([(0, -.14, z), (0, -.20, z), (.050, -.235, z), (.048, -.300, z), (0, -.325, z), (-.050, -.300, z), (-.052, -.255, z)], .014, S, .03, 5, 1)

# --- The wheel-lift, stowed up against the tail: the arm, and on the beam that slides out of it the cross bar with its two cradles
lift = empty('lift', (-4.60, .75, 0), rz=-1.35)
with on(lift):
    cyl((0, 0, -.172), (0, 0, .172), .118, D, seg=10); box(-1.24, .02, -.105, .105, -.150, .150, D, .010); box(-1.27, -1.18, -.118, .118, -.165, .165, D, .006)
    with wall(-.66, .106, 0, 'y'): text('KELO 11 T', .10, 'decal_white')
    for s in both():
        with wall(-1.02, 0, .151): stripes(.22, .16, 3)
        hose([(-.10, .06, .150), (-.45, .075, .172), (-.85, .065, .172), (-1.18, .06, .160)], .012, 'rubber', 4, 1)
reach = empty('liftReach', (-.20, 0, 0), parent=lift)
with on(reach):
    box(-1.20, .28, -.060, .095, -.118, .118, S, .008); lathe([(.0, -.06), (.115, -.06), (.115, .15), (.05, .16), (0, .16)], D, 'y', -1.20, 0, 0, 12, cap=False)
    box(-1.30, -1.10, -.052, .125, -1.10, 1.10, D, .012)      # (nothing on the beam is lower than its forks: js/machinepark.js parkBody measures the truck by the boxes of its parts, stowed)
    for s in both():
        box(-1.325, -1.075, -.060, .140, .66, .955, 'paint_amber', .010); prism([(-1.30, -.060), (-1.30, .0), (-1.62, .0), (-1.93, .064), (-1.93, .044), (-1.55, -.046)], .72, .895, 'paint_amber', b=0)      # (a dished wedge: flat on the ground when the arm is down, the tyre in its hollow 0.42 m up when it lifts)
       
        box(-1.96, -1.86, .048, .225, .655, .960, 'paint_amber', .012); prism([(-1.87, .045), (-1.70, .010), (-1.87, .17)], .79, .825, 'paint_amber', b=0)
        for x in (-1.40, -1.50, -1.60): box(x-.012, x+.012, -.004, .004, .74, .875, S, 0)
        cyl((-1.20, .13, .81), (-1.20, .17, .81), .030, S, seg=8)
        box(-1.27, -1.13, .12, .18, .42, .55, S, 0); cyl((-1.20, .155, .41), (-1.20, .155, .56), .030, 'belt', seg=8)      # the wheel strap on its ratchet
        with wall(-1.302, .032, .38, '-x'): stripes(.40, .13, 5)

# (just behind the front lockers: from -0.75 back to the tyres it is open down low, there the garage hall's rolling lift puts its forks in,
# js/garagehall.js HALL_COLUMNS)
# --- Outriggers: the beam slides out of its housing across the frame, the jack goes down to the ground
box(-.715, -.475, .59, .85, -1.00, 1.00, D, .008)
for nm, s in (('L', -1), ('R', 1)):
    o = empty('outrig_' + nm, (-.595, .72, s*1.11))
    with on(o), at(mirror=s < 0): box(-.085, .085, -.095, .095, -.95, .0, S, 0); box(-.10, .10, -.24, .44, -.085, .085, P, .012); box(-.112, .112, .40, .455, -.097, .097, D, .004); [quad(-.09, .09, v, v+.035, .0865, 'decal_white') for v in (.30, .20)]
    j = empty('jack_' + nm, (0, -.20, 0), parent=o)
    with on(j): box(-.065, .065, -.14, .50, -.052, .052, S, 0); lathe([(0, -.18), (.145, -.18), (.145, -.155), (.07, -.125), (0, -.125)], D, 'y', seg=12, cap=False)
apart('steering wheel and dash', 'wheel', 'dash'); apart('steering wheel and seat', 'wheel', 'seat')
finish('wrecker', share=True)
