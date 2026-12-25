# The low-loader (js/lowloader.js lowloaderModel): a three-axle heavy-haul tractor with a long square nose, and its lowboy trailer with a telescopic well.
# blender -b --python tools/blender/vehicles/lowloader.py  ->  assets/models/vehicles/lowloader.glb
#
# Sizes (metres; 1.6 units a metre), the drawn model's own: tractor x 3.9 to -2.1, cab 0.5 to 2.0, 2.44 m wide, roof 3.1 (underside), floor 1.5, seat
# cushion 2.03; the kingpin 0.6 m behind the tractor's origin ('trailer' turns there), the well 0.85 m up and 2.6 m wide from x -2.6 to -11.6 (9.0 m).
# The two drive axles stand at x -0.2 and -1.5 (1.30 m apart, the fifth wheel 0.25 m ahead of their middle, as real ones have it): at -1.2 and -2.55,
# where the drawn ones stood, the last tyres stood inside the trailer's neck and deck. The front corners of the neck are cut off, so they pass the cab
# at the most the trailer folds (60 degrees).
# The well is telescopic, as on the lowbeds that carry tracked crushers and screens (Faymonville MegaMAX, double extendable, faymonville.com: a 6.85 m
# well out to 17.45 m on two stages of 5.5 and 5.1 m). Here two stages of 5.0 m (est.: the most that nests under the 5.0 m fixed well) slide back from
# the split line at x -7.6: 'deck_ext1' on the trailer and 'deck_ext2' on it, each with a filler deck that lies under the one before it when closed. The
# rear section rides on deck_ext2: the rear deck, the three axles, the lamps and the ramps ('ramps', hinged at the back of the deck, folded up 1.35 rad
# at rest). Opened right out the well is 19.0 m: the 18.7 m screen plant (Chieftain 2100X) fits.
# Looks: est. from makers' pictures of long-nosed heavy-haul tractors (Peterbilt 389, Kenworth W900) and gooseneck lowboys; no brand is shown.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

colour('paint_blue', 0x1a4bb8, .3, .34); colour('paint_trailer', 0x30343b, .3, .5); colour('floorboards', 0x7a5a38, 0, .85); colour('lamp_tape', 0xc81e1e)
body = begin(); glass()
P, D, B, S, T = 'paint_blue', 'frame_dark', 'black', 'steel', 'paint_trailer'
K = SimpleNamespace(X0=.5, X1=2.0, ZW=1.22, FL=1.5, BELT=2.24, ROOF=3.04, S=.14, HX=.93, HY=2.13, HZ=-.5, DX=1.95, SKIRT=.23, paint=P)
R, A1, A2, FX = .55, -.2, -1.5, 3.0

# --- Tractor: frame, axles, springs, the fifth wheel on its slide, deck plate, air lines
for s in both():
    box(-2.05, 3.62, .84, 1.12, .39, .47, D, .008)
    leaf_springs(FX, .67, .43, 1.1); prism([(-1.36, .80), (-.34, .80), (-.62, .98), (-1.08, .98)], .47, .57, D, b=.008)
    fender(A2, R, .655, 28, 152, .64, 1.13, S, .012, .03, 6)
    box(A2-.03, A2+.03, 1.115, 1.20, .40, .70, D, 0); [box(x-.05, x+.05, 1.11, 1.43, .38, .48, D, 0) for x in (.72, 1.80)]
    mudflap(-2.09, .88, .50, .28, 1.02); box(-2.12, -2.04, .93, 1.02, 0, 1.13, D, 0)
    for z in (.66, .82):
        with wall(-2.121, .975, z, '-x'): lathe([(.05, -.01), (.05, .012), (0, .02)], 'lamp_red', seg=10, cap=False)
for x in (-1.95, .45, 1.3, 2.35): box(x-.05, x+.05, .88, 1.06, -.40, .40, D, 0)
axle_beam(A1, R, 1.94, True); axle_beam(A2, R, 1.94, True); axle_beam(FX, R, 2.0); cyl((.13, .61, 0), (1.45, .80, 0), .05, S, seg=8); cyl((A2+.3, .60, 0), (A1-.18, .58, 0), .05, S, seg=8); box(1.3, 2.75, .80, 1.25, -.28, .28, D, .03)
box(-1.08, -.12, 1.115, 1.15, -.47, .47, S, 0)
a_ = [math.radians(-140 + 20*k) for k in range(15)]
prism([(-.60+.46*math.cos(a), .46*math.sin(a)) for a in a_] + [(-1.12, .17), (-.66, .05), (-.66, -.05), (-1.12, -.17)], 1.225, 1.275, 'wear_steel', 'y', .005)
for s in both(): prism([(-.80, 1.14), (-.40, 1.14), (-.50, 1.23), (-.70, 1.23)], .30, .40, D, b=0)
box(-.02, .42, 1.12, 1.135, -.60, .60, S, 0); [box(.02+i*.09, .05+i*.09, 1.134, 1.142, -.56, .56, S, 0) for i in range(5)]
rail([(.44, 1.13, -.34), (.44, 1.75, -.34), (.44, 1.75, .34), (.44, 1.13, .34)], .02, B, .05)
for i, (z, m) in enumerate(((-.12, 'knob_red'), (0, 'rubber'), (.12, 'lamp_amber'))): hose([(.44, 1.72, z), (.30, 1.45, z), (.16, 1.38, z*1.3), (.24, 1.60, z*1.2), (.40, 1.72, z*.9)], .012, 'rubber', 4, 2); box(.42, .47, 1.70, 1.77, z-.025, z+.025, m if m != 'rubber' else B, 0)

# --- Tanks with the steps up to the doors, battery box, stacks, air cleaners
for s in both():
    tank(.62, 1.86, .80, .86, .30); steps_on(1.06, 1.52, 1.20, .92, (.56, .96), .21)
    stack(.36, 1.12, 1.05, 3.72, .075, 'chrome', (1.62, 2.62)); box(.30, .56, 1.42, 1.47, .98, 1.17, D, 0); box(.30, .50, 2.70, 2.74, 1.02, 1.16, D, 0); cyl((.36, 1.10, 1.12), (.36, 1.00, .45), .06, 'exhaust_steel', seg=6, cap=False)
    lathe([(.0, 1.66), (.13, 1.66), (.17, 1.71), (.17, 2.16), (.14, 2.22), (.19, 2.25), (.19, 2.31), (0, 2.38)], 'chrome', 'y', 2.30, 0, 1.20, 12, cap=False); box(2.10, 2.50, 1.88, 1.96, .93, 1.05, D, 0); cyl((2.30, 1.80, 1.10), (2.30, 1.80, .90), .06, 'chrome', seg=6, cap=False)

# --- The nose: square hood with its side doors, tall chrome grille, flared fenders, round double lamps, bumper with its OVERSIZE LOAD board
ring_ = lambda x, h, w, lo=1.14, c=.10: [(x, lo, -w), (x, h-c, -w), (x, h-.02, -w+c*.8), (x, h, -w+c*2.2), (x, h, w-c*2.2), (x, h-.02, w-c*.8), (x, h-c, w), (x, lo, w)]
loft([ring_(2.05, 2.235, .90), ring_(2.6, 2.21, .86), ring_(3.55, 2.13, .74), ring_(3.585, 2.10, .72)], P)
box(2.02, 2.055, 1.2, 2.20, -.93, .93, B, 0); box(2.07, 3.54, 2.17, 2.232, -.012, .012, 'chrome', .004)
box(3.54, 3.66, .98, 2.165, -.66, .66, 'chrome', .03); box(3.655, 3.672, 1.06, 2.05, -.57, .57, B, 0)
for i in range(17): z = -.535 + i*.0669; prism([(3.67, z-.014), (3.687, z), (3.67, z+.014)], 1.06, 2.05, 'chrome', 'y', 0)
with wall(3.662, 2.108, 0, 'x'): quad(-.10, .10, -.028, .028, .002, 'decal_red'); quad(-.08, .08, -.006, .006, .004, 'decal_white')
lathe([(0, .05), (.012, .05), (.03, 0), (.03, -.02)], 'chrome', 'y', 3.60, 2.18, 0, 8, cap=False)
for s in both():
    with at(2.62, 1.70, .853, ry=7.2): 
        door(.80, .56, P, hinge=0); louvre(.50, .22, 6, 'chrome')
    # the fender: a wing over the wheel that runs down to the bumper in front and into the step behind
    n = 9; ro = .70
    F = [(math.cos(math.radians(-6 + 186*i/n)), math.sin(math.radians(-6 + 186*i/n))) for i in range(n+1)]
    loft([[(FX+ro*c*1.02, R+ro*s*1.04, .70), (FX+ro*c*1.02, R+ro*s*1.04, 1.16), (FX+ro*c, R+ro*s, 1.215), (FX+(ro-.055)*c, R+(ro-.055)*s, 1.22), (FX+(ro-.045)*c, R+(ro-.045)*s, 1.19), (FX+(ro-.03)*c, R+(ro-.03)*s, 1.15), (FX+(ro-.03)*c, R+(ro-.03)*s, .70)] for c, s in F], P)
    box(2.10, 2.36, .50, .58, .72, 1.20, P, .02); box(1.96, 2.12, .52, 1.16, .90, .93, B, 0)
    for u, z in ((0, .82), (0, 1.03)):
        lathe([(.05, 3.50), (.10, 3.61), (.102, 3.68), (.0, 3.682)], B, 'x', 0, 1.42, z, 9, cap=False); lathe([(.09, 3.676), (.06, 3.694), (0, 3.698)], 'lamp_white', 'x', 0, 1.42, z, 9, cap=False)
    box(3.50, 3.60, 1.38, 1.46, .70, .95, D, 0); box(3.46, 3.54, 1.12, 1.40, .90, .96, D, 0); lathe([(.0, 3.665), (.035, 3.655), (.04, 3.52), (0, 3.51)], 'lamp_amber', 'x', 0, 1.27, .93, 8, cap=False)
    west_coast_mirror(K, 2.05, 2.86, 1.52)
    lathe([(.022, 0), (.028, .30), (.065, .44), (.0, .40)], 'chrome', 'x', 1.18, K.ROOF+.19, .42, 8, cap=False); box(1.24, 1.30, K.ROOF+.12, K.ROOF+.175, .40, .44, 'chrome', 0)
    cyl((.545, 1.62, 1.262), (.545, 2.62, 1.262), .015, 'chrome', seg=6); [cyl((.545, y, 1.262), (.545, y, 1.21), .013, 'chrome', seg=6) for y in (1.64, 2.60)]
loft([[(x, y0, -z), (x, y1, -z), (x, y1, z), (x, y0, z)] for x, y0, y1, z in ((3.66, .50, .93, 1.22), (3.84, .50, .93, 1.22), (3.90, .56, .90, 1.10))], 'chrome', b=0)
for s in both(): box(3.56, 3.70, .60, .86, .37, .49, D, 0); cyl((3.88, .66, .55), (3.945, .66, .55), .035, S, seg=8)
with wall(3.905, .765, 0, 'x'): box(-.88, .88, -.105, .105, -.02, .004, 'decal_yellow', 0); text('OVERSIZE LOAD', .125, z=.0055)
box(-.04+1.1, .04+1.1, K.ROOF+.12, K.ROOF+.18, -.62, .62, D, 0)      # the beacon bar
for z in (-.5, .5): lathe([(.075, 0), (.068, .09), (.035, .125), (0, .128)], 'lamp_amber', 'y', 1.1, K.ROOF+.175, z, 8, cap=False)

cab(K, split=True, visor='chrome'); inside(K, .25, shift='lever')
door_side(K)
door_node(K)
empty('mark_grab_L', (.545, 2.35, -1.262)); empty('mark_step_1', (1.29, .56, -1.20)); empty('mark_step_2', (1.29, .96, -1.20))
for nm, z, s in (('wheel_FL', -1.04, -1), ('wheel_FR', 1.04, 1)):
    with on(empty(nm, (FX, R, z))): steer_wheel(R, .32, side=s, seg=20)
for nm, x in (('wheel_R1', A1), ('wheel_R2', A2)):
    with on(empty(nm, (x, R, 0))):
        for s in both():
            with at(0, 0, .80): dual(R, .29, .33, nuts=5, inner=9)

# --- The trailer: the gooseneck with its cut corners over the fifth wheel, the winch, the fixed well
KP, FRONT, SPLIT, REAR, DY, STAGE, RAMP_LEN = -.6, -2.6, -7.6, -11.6, .85, 5.0, 2.6
def deck(x0, x1, cx, w=1.17, y=DY, m='floorboards', edge=True):
    """The deck between two lines: boards with their dark joints, cross members under it, side beams with their tape and rings."""
    a, b = sorted((cx(x0), cx(x1))); box(a, b, y-.05, y, -w, w, m, 0)
    for i in range(-5, 6): z = i*w/5.5; quad_y(a, b, y+.0015, z-.006, z+.006, 'decal_black')
def quad_y(x0, x1, y, z0, z1, m): flat([(x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)], m)
def beams(a, b, lo=.55, tape=True):
    for s in both():
        box(a, b, lo, DY+.03, 1.20, 1.28, T, .006); box(a, b, lo, lo+.03, 1.14, 1.30, T, 0); box(a, b, DY+.005, DY+.032, 1.165, 1.30, T, 0)
        n = int((b-a)/.5)
        for i in range(n): u = a + (b-a)*(i+.5)/n; quad(u-.17, u, DY-.13, DY-.08, 1.2825, 'lamp_tape'); quad(u, u+.17, DY-.13, DY-.08, 1.2825, 'decal_white')
def dring(x, s=1): box(x-.06, x+.06, DY-.06, DY-.02, 1.27, 1.30, S, 0); box(x-.045, x+.045, DY-.14, DY-.05, 1.29, 1.312, S, 0); box(x-.022, x+.022, DY-.118, DY-.075, 1.308, 1.3135, B, 0)
def bracket(x): box(x-.03, x+.03, lo_-.0, lo_+.16, 1.275, 1.31, S, 0); box(x-.24, x+.24, lo_+.05, lo_+.10, 1.295, 1.315, S, 0)
lo_ = .55
k = lambda x: x - KP
trailer = empty('trailer', (KP, 0, 0))
with on(trailer):
    N = [(.30, .55), (-.50, 1.25), (k(-2.45), 1.25), (k(-2.45), -1.25), (-.50, -1.25), (.30, -.55)]; prism(N, 1.285, 1.34, T, 'y', 0); prism([(x*.98-.01, z*.985) for x, z in N], 1.34, 1.52, T, 'y', .02)
    for s in both():
        prism([(-.9, 1.50), (-1.05, 1.74), (k(-2.40), 1.74), (k(-2.85), 1.28), (k(-2.85), .55), (k(-2.60), .55), (k(-2.60), 1.02), (k(-2.45), 1.30), (k(-2.45), 1.50)], .98, 1.25, T, b=0)      # the arms down to the deck
        cyl((-1.15, 1.60, .66), (-1.55, 1.36, .66), .06, B, seg=8); cyl((-1.55, 1.36, .66), (k(-2.66), .98, .66), .035, 'chrome', seg=6); box(-1.25, -1.05, 1.50, 1.72, .60, .72, T, .01); box(k(-2.72), k(-2.60), .88, 1.06, .58, .74, T, 0)
        with wall(-1.45, 1.625, 1.25): text('80 T', .13, 'decal_white')
        with wall(k(-2.62), 1.14, 1.25): sign(.12)
        dring(k(-3.2)); dring(k(-5.8)); [bracket(k(x)) for x in (-4.2, -6.5)]
        cyl((k(SPLIT+.3), DY-.20, 1.27), (k(SPLIT+.3), DY-.20, 1.34), .035, S, seg=8)
    box(k(-2.62), k(-2.55), .55, 1.10, -1.0, 1.0, T, .01); cyl((0, 1.18, 0), (0, 1.29, 0), .045, S, seg=6)
    # power pack and winch on the neck's step: engine cover, tank, the drum in its frame with cable wound on it
    box(-1.62, -.88, 1.51, 1.86, -.50, .50, T, .03)
    with wall(-1.25, 1.861, 0, 'y'): louvre(.5, .6, 6, D)
    for z in (-.38, .38): prism([(k(-2.68), DY-.01), (k(-3.12), DY-.01), (k(-3.02), DY+.38), (k(-2.78), DY+.38)], z-.02, z+.02, B, b=0)
    cyl((k(-2.9), DY+.24, -.38), (k(-2.9), DY+.24, .38), .11, D, seg=8, cap=False); lathe([q for i in range(4) for q in ((.12 if i else .10, -.27+i*.135), (.137, -.202+i*.135))] + [(.10, .27)], 'chain', 'z', k(-2.9), DY+.24, 0, 8, cap=False); [cyl((k(-2.9), DY+.24, z-.012), (k(-2.9), DY+.24, z+.012),   .19, D, seg=10) for z in (-.33, .33)]; box(k(-3.0), k(-2.78), DY+.12, DY+.36, .39, .60, D, .02); box(k(-3.12), k(-2.62), DY-.03, DY+.012, -.62, .62, S, 0)
    deck(FRONT, SPLIT, k); beams(k(SPLIT), k(FRONT))
    for x in (-3.1, -4.2, -5.3, -6.4, -7.4): box(k(x)-.04, k(x)+.04, DY-.20, DY-.05, -1.2, 1.2, T, 0)

# --- The two stages on the split line, the rear section with its three axles, lamps and ramps
r_ = lambda x: x - SPLIT
def filler(y, w):
    box(0, STAGE, y-.035, y, -w, w, S, 0)
    for s in both(): box(0, STAGE, y-.17, y-.03, w-.30, w-.18, S, 0)
    for i in range(12): quad_y(.2+i*.4, .23+i*.4, y+.0015, -w+.05, w-.05, 'bit_tread')
e1 = empty('deck_ext1', (k(SPLIT), 0, 0), parent=trailer)
with on(e1): filler(DY-.052, 1.13)
e2 = empty('deck_ext2', (0, 0, 0), parent=e1)
AX3 = (-8.6, -9.65, -10.7)
with on(e2):
    box(0, STAGE, DY-.125, DY-.09, -1.10, 1.10, S, 0)
    for s in both(): box(0, STAGE, DY-.24, DY-.12, .50, .62, S, 0)
    for i in range(12): quad_y(.2+i*.4, .23+i*.4, DY-.0885, -1.05, 1.05, 'bit_tread')
    a, b = r_(REAR), 0; box(a, b, DY-.035, DY, -1.17, 1.17, 'floorboards', 0)
    for i in range(-5, 6): z = i*1.17/5.5; quad_y(a, b, DY+.0015, z-.006, z+.006, 'decal_black')
    beams(a, b, .70); lo_ = .70
    box(a, b, .56, DY-.03, -.50, -.40, T, 0); box(a, b, .56, DY-.03, .40, .50, T, 0)
    for x in (-7.68, -8.1, -9.12, -10.18, -11.25, -11.52): box(r_(x)-.04, r_(x)+.04, .62, DY-.03, -1.2, 1.2, T, 0)
    for s in both():
        for x in AX3: box(r_(x)-.09, r_(x)+.09, .34, .60, .41, .49, D, 0)
        dring(r_(-7.95)); dring(r_(-11.2))
    for x in AX3: cyl((r_(x), .4, -1.03), (r_(x), .4, 1.03), .06, D, seg=5)
    box(a-.025, a+.02, .52, DY, -1.28, 1.28, T, .008)
    for s in both():
        for z, m in ((1.12, 'lamp_red'), (.98, 'lamp_red'), (.84, 'lamp_amber')):
            with wall(a-.026, .70, z, '-x'): lathe([(.055, 0), (.055, .012), (0, .022)], m, seg=10, cap=False)
        with wall(a-.026, .585, .62, '-x'): stripes(.9, .08, 9)
        mudflap(r_(-11.38), .9, .56, .16, .83)
    with wall(a-.026, .70, 0, '-x'): box(-.16, .16, -.05, .05, -.002, .004, 'decal_white', 0); text('KELO 80', .06, z=.0055)
for i, x in enumerate(AX3):
    with on(empty('wheel_T%d' % (i+1), (r_(x), .4, 0), parent=e2)):
        for s in both():
            with at(0, 0, .90): dual(.4, .25, .286, seg=12, bars=0, nuts=0, holes=5, inner=8)
with on(empty('ramps', (r_(REAR), DY, 0), parent=e2, rz=-1.35)):
    for s in both():
        for z in (.465, 1.035): prism([(.0, -.035), (.0, .035), (-RAMP_LEN+.12, .035), (-RAMP_LEN, -.02), (-RAMP_LEN, -.04)], z-.02, z+.02, T, b=0)
        box(-RAMP_LEN+.05, -.03, .015, .030, .48, 1.02, S, 0)
        for i in range(9): box(-.18-i*.265, -.14-i*.265, .028, .055, .47, 1.03, S, 0)
        for x in (-.5, -1.3, -2.1): box(x-.03, x+.03, -.035, .015, .47, 1.03, T, 0)
        cyl((-.0, 0, .42), (-.0, 0, 1.08), .035, S, seg=8)
apart('steering wheel and dash', 'wheel', 'dash'); apart('steering wheel and seat', 'wheel', 'seat')
finish('lowloader', share=True)
