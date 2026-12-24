# The electric lawn mower and the electric snow blower (js/chores.js), on tools/blender/vehicles/look.py (its detail kit). Original work, CC0.
# blender -b --python tools/blender/buildings/chore_machines.py   ->  assets/models/buildings/chore-mower.glb, chore-snowblower.glb
#
# Metres; the origin is on the ground straight under the middle of the handle bar, +z is the way he pushes it. Sizes, parts and places are those chore_tools.py
# had (published: EGO LM2135SP, 21 in deck, 9 and 7 in wheels, 0.61 m wide; EGO SNT2110, 45 x 22 x 35 in, 21 in clearing width, 8.5 in auger), so the
# footprints (chore-*.footprint.json) hold. The look is est. from pictures: a rolled steel deck with its rim, the motor's cowl with vents, the pack in its well under
# a lid's hinge, a lever that sets the height, the rear door with its bag hooks, tubes that slide in one another with cam locks, a bail, a control box with key and lamp;
# the auger's two ribbons wound to the middle with an impeller's opening behind, skids, a scraper bar, the chute on its ring with the crank and its rod.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'vehicles'))
from look import *
import look
GR, BK, GY, RU, AL, ST = 'ct_green', 'ct_black', 'ct_grey', 'ct_rubber', 'ct_alu', 'ct_steel'
colour(GR, 0x7ab51d, 0, .42); colour(BK, 0x1b1e22, 0, .55); colour(GY, 0x5b6168, 0, .55); colour(RU, 0x15171a, 0, .92); colour(AL, 0xb9bec4, .8, .35); colour(ST, 0x8b9198, .85, .35)
colour('bit_grass', 0x7ab51d, 0, .45); IN = .0254
def ringed(w, d, y, zc, cut=.06): x, z = w/2, d/2; return [(-x+cut, y, zc-z), (x-cut, y, zc-z), (x, y, zc-z+cut), (x, y, zc+z-cut), (x-cut, y, zc+z), (-x+cut, y, zc+z), (-x, y, zc+z-cut), (-x, y, zc-z+cut)]
def soft(w, d, y, zc, r, n=3):
    """A rectangle with round corners."""
    out = []
    for cx, cz, a0 in ((w/2-r, d/2-r, 0), (-w/2+r, d/2-r, 90), (-w/2+r, -d/2+r, 180), (w/2-r, -d/2+r, 270)): out += [(cx + r*math.cos(math.radians(a0+90*i/n)), y, zc + cz + r*math.sin(math.radians(a0+90*i/n))) for i in range(n+1)]
    return out
def wheel_(x, z, r, w, s):
    """Its face to the side s."""
    with at(x, r, z, ry=90*s):
        h = w/2; n = 20
        lathe([(r*.70, -h), (r*.90, -h), (r-.0015, -h*.7), (r-.0015, h*.7), (r*.90, h), (r*.70, h)], RU, seg=28, cap=False)
        for i in range(n):
            a = 2*math.pi*(i+.5)/n; t = math.pi/n*.62
            for z0, z1, d in ((-h*.92, 0, t), (0, h*.92, -t)):
                P = [(r*math.cos(a+u), r*math.sin(a+u), v) for u, v in ((-t+ (d if v0 else 0), v) for v0, v in ((1, z0), (0, z1)))] + [(r*math.cos(a+u), r*math.sin(a+u), v) for u, v in ((t + (d if v0 else 0), v) for v0, v in ((0, z1), (1, z0)))]; flat(P, RU)
        lathe([(r*.72, h-.004), (r*.66, h+.001), (r*.60, h-.012), (r*.26, h-.008), (r*.24, h+.004), (r*.17, h+.006), (0, h+.006)], GY, seg=24, cap=False); lathe([(0, -h+.004), (r*.72, -h+.004)], GY, seg=16, cap=False)
        lathe([(r*.15, h+.0055), (r*.13, h+.0085), (0, h+.0085)], 'bit_grass', seg=10, cap=False)
        for i in range(6): b = math.pi*i/3; flat([(q*math.cos(b+u), q*math.sin(b+u), h-.0095) for q, u in ((r*.32, -.28), (r*.55, -.22), (r*.55, .22), (r*.32, .28))], BK)
def battery(y, z):
    """The 56 V pack, standing with its handle up on the middle of its base."""
    with on(empty('battery')):
        loft([soft(.128, .228, y, z, .018), soft(.13, .23, y+.012, z, .02), soft(.13, .23, y+.095, z, .02), soft(.118, .212, y+.122, z, .02), soft(.108, .198, y+.130, z, .018)], BK)
        loft([soft(.1335, .2335, y+.040, z, .021), soft(.1335, .2335, y+.066, z, .021)], GR, cap=False)
        for s in (1, -1):
            box(-.017, .017, y+.124, y+.160, z+s*.070-.011, z+s*.070+.011, GY, .004); box(s*.030-.012, s*.030+.012, y+.128, y+.134, z-.05, z+.05, GY, .002)
            with wall(s*.0655, y+.083, z, 'x' if s > 0 else '-x'): text('56V', .019, 'decal_white', .0008)
            for i in range(4):
                with wall(s*.0655, y+.018+i*.006, z, 'x' if s > 0 else '-x'): quad(-.085, .085, -.0012, .0012, .0006, GY)
        box(-.016, .016, y+.150, y+.166, z-.079, z+.079, GY, .005)
        for i in range(4): box(-.021+i*.012, -.015+i*.012, y+.129, y+.1325, z+.084, z+.092, 'bit_grass' if i < 3 else 'bit_black', 0)
def handles(gx, y1, w, pod):
    """The bar across, foam grips, the bail in its ends, the control box: at the origin, y1 high."""
    cyl((-w/2, y1, 0), (w/2, y1, 0), .013, BK, seg=12)
    for s in (1, -1):
        lathe([(.013, -.072), (.0178, -.070), (.0185, 0), (.0178, .070), (.013, .072)], RU, 'x', s*gx, y1, 0, 12, cap=False)
        for i in range(5): lathe([(.0186, -.003), (.0196, 0), (.0186, .003)], RU, 'x', s*gx + (i-2)*.024, y1, 0, 12, cap=False)
    box(-pod, pod, y1-.040, y1+.008, -.016, .058, GY, .010); quad_top(-pod+.010, pod-.010, y1+.0088, -.006, .048, BK)
    lathe([(.010, 0), (.010, .004), (0, .005)], 'knob_red', 'y', -pod*.45, y1+.0085, .022, 10, cap=False); box(pod*.30, pod*.62, y1+.0085, y1+.013, .008, .036, 'bit_grass', 0); flat([(-.010, y1+.0094, .010), (-.010, y1+.0094, .036), (.010, y1+.0094, .036), (.010, y1+.0094, .010)], 'lamp_white')
def quad_top(x0, x1, y, z0, z1, m): flat([(x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)], m)
def bail(y, w, y1):
    with on(empty('bail')): rail([(-w, y1, .012), (-w, y, .045), (w, y, .045), (w, y1, .012)], .006, ST, .025, 6)
def tubes(x0, a, b, x1, c, d):
    """A lower tube from a to b [(y, z)] at x0, the upper one slid into it from c to d at x1, its cam lock where they meet."""
    for s in (1, -1):
        cyl((s*x0, *a), (s*x0, *b), .014, AL, seg=12); cyl((s*x1, *c), (s*x1, *d), .0112, BK, seg=10)
        y, z = b; box(s*x0-.019, s*x0+.019, y-.026, y+.026, z-.022, z+.022, GR, .006); cyl((s*(x0+.012), y, z), (s*(x0+.026), y, z), .011, BK, seg=10); box(s*(x0+.022)-.004, s*(x0+.022)+.004, y-.012, y+.030, z-.007, z+.007, BK, .003)

def mower():
    body = begin(); RW, FW, ZR, ZF, FRONT = 4.5*IN, 3.5*IN, .92, 1.59, 1.70; zc, dl, DW = (.86+FRONT)/2, FRONT-.86, .553
    # the deck: a rolled rim, straight sides, a round shoulder, the flat the motor stands on
    loft([soft(DW-.012, dl-.012, .060, zc, .12, 5), soft(DW, dl, .064, zc, .125, 5), soft(DW, dl, .076, zc, .125, 5), soft(DW-.010, dl-.010, .080, zc, .12, 5), soft(DW-.012, dl-.012, .165, zc, .12, 5), soft(DW-.028, dl-.030, .192, zc, .115, 5), soft(DW-.075, dl-.10, .222, zc, .10, 5), soft(.42, .66, .236, zc, .09, 5)], BK, cap=True)
    # the cowl in two pieces with the joint between, its vents, the well with the pack
    loft([soft(.385, .60, .230, zc, .09, 4), soft(.385, .60, .262, zc, .09, 4)], GY); loft([soft(.378, .592, .262, zc, .088, 4), soft(.376, .590, .268, zc, .088, 4)], BK, cap=False)
    loft([soft(.386, .60, .268, zc, .09, 4), soft(.372, .585, .300, zc, .088, 4), soft(.335, .545, .328, zc, .08, 4), soft(.270, .47, .346, zc, .07, 4)], GR)
    loft([soft(.180, .285, .344, zc, .025), soft(.176, .281, .356, zc, .025)], BK); 
    for s in (1, -1):
        with wall(s*.1925, .247, zc, 'x' if s > 0 else '-x'):
            for i in range(9): quad(-.17+i*.041, -.146+i*.041, -.010, .010, .0008, BK)
        with wall(s*.1895, .284, zc+.0, 'x' if s > 0 else '-x'), at(rx=-12.3): text('KELO', .024, 'decal_white', .001)      # (on the slope of the cowl)
    box(-.075, .075, .268, .296, zc+.292, zc+.303, BK, .004); quad_z(-.066, .066, .273, .291, zc+.3036, 'lamp_white')      # the lamp bar
    rail([(-.17, .205, FRONT-.030), (-.17, .232, FRONT-.040), (.17, .232, FRONT-.040), (.17, .205, FRONT-.030)], .010, GY, .03, 6)
    # behind: the discharge door on its rod, bag hooks, the trailing flap
    with at(0, .205, .872, rx=-20): box(-.20, .20, -.072, .072, -.008, .008, GY, .006); [box(x-.004, x+.004, -.06, .06, -.013, -.006, GY, 0) for x in (-.14, -.07, 0, .07, .14)]; box(-.05, .05, -.055, -.035, -.026, -.006, BK, .005)
    cyl((-.225, .272, .893), (.225, .272, .893), .006, ST, seg=8); box(-.21, .21, .035, .085, .862, .869, RU, 0)
    for s in (1, -1): box(s*.215-.012, s*.215+.012, .235, .295, .880, .905, BK, .004)
    battery(.31, zc)
    with on(empty('blade')):
        loft([[(x, .085 + dy + h, zc + z*w) for h, z in ((-.002, -1), (-.002, 1), (.002, 1), (.002, -1))] for x, w, dy in ((-.262, .022, .010), (-.17, .026, .001), (-.05, .030, 0), (.05, .030, 0), (.17, .026, .001), (.262, .022, .010))], ST); lathe([(.022, -.010), (.022, .004), (0, .004)], ST, 'y', 0, .085, zc, 10); cyl((0, .085, zc), (0, .235, zc), .014, ST, seg=8)
    for nm, z, r in (('wheels_rear', ZR, RW), ('wheels_front', ZF, FW)):
        with on(empty(nm)):
            for s in (1, -1): wheel_(s*.2755, z, r, .045, s)
        cyl((-.245, r, z), (.245, r, z), .009, ST, seg=8)
        for s in (1, -1): box(s*.250-.006, s*.250+.006, r-.020, .185, z-.028, z+.028, ST, .004)
    # the lever for the height with its notched plate, on the left
    box(.236, .243, .165, .245, 1.02, 1.16, GY, 0); [box(.2425, .2445, .175+i*0, .225, 1.035+i*.020, 1.039+i*.020, BK, 0) for i in range(6)]; rail([(.246, .150, .96), (.247, .205, 1.06), (.262, .290, 1.075)], .005, ST, .03, 5); lathe([(.009, -.012), (.011, 0), (.009, .014), (0, .016)], BK, 'y', .262, .292, 1.076, 8)
    for s in (1, -1): prism([(.965, .19), (.965, .245), (.935, .295), (.905, .295), (.895, .19)], s*.235-.0045, s*.235+.0045, ST, 'x', b=0); cyl((s*.222, .268, .918), (s*.252, .268, .918), .010, BK, seg=8)
    tubes(.235, (.268, .912), (.655, .44), .235, (.57, .548), (.965, .030)); 
    for s in (1, -1): rail([(s*.235, .955, .040), (s*.235, .980, .004), (s*.215, .980, 0)], .0112, BK, .02, 7)
    handles(.15, .98, .46, .060); bail(1.004, .222, .984)
    hose([(.050, .945, .020), (.150, .90, .075), (.214, .80, .235), (.216, .60, .50), (.205, .36, .80), (.150, .285, .99)], .0042, BK, 5)
    for y, z in ((.80, .245), (.50, .625)): box(.205, .250, y-.006, y+.006, z-.016, z+.016, BK, 0)
    finish('chore-mower', folder='buildings')

def quad_z(x0, x1, y0, y1, z, m): flat([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], m)
def blower():
    body = begin(); Z1, W, H = 1.143, .559, .889; AY, AZ, AR = .135, Z1-.155, 4.25*IN
    # the housing: two cheeks with turned edges, the round back between them, its top lip
    for s in (1, -1):
        prism([(Z1, .02), (Z1, .05), (Z1-.085, .335), (Z1-.12, .357), (Z1-.32, .357), (Z1-.34, .32), (Z1-.34, .03), (Z1-.32, .02)], s*(W/2-.0065)-.0065, s*(W/2-.0065)+.0065, GR, 'x', b=.004)
        lathe([(.030, 0), (.030, .002), (.014, .0035), (0, .0035)], ST, 'x', s*(W/2) - (0 if s > 0 else .0), AY, AZ, 10, cap=False) if s > 0 else lathe([(0, -.0035), (.014, -.0035), (.030, -.002), (.030, 0)], ST, 'x', -W/2, AY, AZ, 10, cap=False)
        box(s*(W/2-.018)-.012, s*(W/2-.018)+.012, .0, .012, Z1-.30, Z1-.14, BK, .003); box(s*(W/2-.018)-.004, s*(W/2-.018)+.004, .010, .060, Z1-.27, Z1-.17, BK, 0)      # skids
        with wall(s*(W/2), .255, Z1-.235, 'x' if s > 0 else '-x'): text('KELO', .040, 'decal_white', .001)
    A = [(.030, Z1-.285), (.055, Z1-.302), (.10, Z1-.322), (.16, Z1-.332), (.22, Z1-.330), (.28, Z1-.308), (.325, Z1-.265), (.347, Z1-.20), (.350, Z1-.115)]; x = W/2-.012
    loft([[(x, y, z) for y, z in A] + [(x, y+.010, z-.012) for y, z in A[::-1]], [(-x, y, z) for y, z in A] + [(-x, y+.010, z-.012) for y, z in A[::-1]]], GR)
    box(-.2665, .2665, .008, .034, Z1-.300, Z1-.270, BK, .003); lathe([(.085, 0), (.085, .004), (0, .004)], BK, 'z', 0, .165, Z1-.331, 16, cap=False)      # the scraper, the impeller's opening
    # the auger: a shaft, two ribbons wound to the middle on their arms, paddles in the middle
    with on(empty('auger')):
        cyl((-.262, AY, AZ), (.262, AY, AZ), .0165, ST, seg=12)
        for s in (1, -1):
            n = 26; tr = 1.55; pts = []
            for i in range(n+1): t = i/n; a = 2*math.pi*tr*t*s + (0 if s > 0 else math.pi); pts.append((s*(.040 + t*.212), a))
            def rib(r): return [(X, AY + r*math.cos(a), AZ + r*math.sin(a)) for X, a in pts]
            o, q = rib(AR), rib(AR-.036); loft([[o[k], q[k], (q[k][0]+s*.007, *q[k][1:]), (o[k][0]+s*.007, *o[k][1:])] for k in range(n+1)], BK)
            for k in (3, 11, 19, 25): X, a = pts[k]; cyl((X+s*.003, AY, AZ), (X+s*.003, AY + (AR-.02)*math.cos(a), AZ + (AR-.02)*math.sin(a)), .0062, ST, seg=6)
        for i in range(4): 
            with at(0, AY, AZ, rx=90*i): box(-.036, .036, .012, AR-.004, -.004, .004, BK, .002)
    # the motor's cowl with its vents, the pack's bay
    loft([soft(.35, .29, .100, .70, .05, 4), soft(.36, .30, .112, .70, .05, 4), soft(.36, .30, .300, .70, .05, 4), soft(.345, .285, .345, .70, .05, 4), soft(.30, .24, .385, .70, .045, 4)], BK)
    loft([soft(.362, .302, .205, .70, .051, 4), soft(.362, .302, .232, .70, .051, 4)], GR, cap=False); loft([soft(.178, .252, .380, .70, .03), soft(.172, .246, .398, .70, .03)], GY); box(-.12, .12, .15, .33, .845, .885, BK, .010)
    for s in (1, -1):
        for i in range(6):
            with wall(s*.1801, .275-.0*i, .625+i*.030, 'x' if s > 0 else '-x'): quad(-.010, .010, -.022, .022, .0006, GY)
    battery(.365, .70)
    # the chute: its toothed ring, the bent pipe open in front, the deflector on its hinge, the crank's rod back to the bar
    lathe([(.075, 0), (.085, 0), (.085, .022), (.092, .024), (.092, .036), (.075, .036)], GY, 'y', 0, .343, Z1-.20, 24, cap=False)
    for i in range(20): a = 2*math.pi*i/20; box(.090*math.cos(a)-.004, .090*math.cos(a)+.004, .367, .379, Z1-.20+.090*math.sin(a)-.004, Z1-.20+.090*math.sin(a)+.004, GY, 0)
    with on(empty('chute')):
        U_ = lambda w, d, y, z, t: [(w/2, y, z+d/2), (w/2, y, z-d/2+.02), (w/2-.02, y, z-d/2), (-w/2+.02, y, z-d/2), (-w/2, y, z-d/2+.02), (-w/2, y, z+d/2), (-w/2+t, y, z+d/2), (-w/2+t, y, z-d/2+.024), (-w/2+.024, y, z-d/2+t), (w/2-.024, y, z-d/2+t), (w/2-t, y, z-d/2+.024), (w/2-t, y, z+d/2)]
        loft([U_(.150, .140, .372, Z1-.20, .006), U_(.138, .125, .44, Z1-.198, .006), U_(.128, .115, .56, Z1-.185, .006), [(a, b - (.052 if c > Z1-.16 else 0), c) for a, b, c in U_(.124, .105, .640, Z1-.155, .006)]], BK)
        with at(0, .650, Z1-.200, rx=28): loft([[(w, h, z) for w, h, z in ((.066, -.030, z), (.066, .004, z), (.050, .012, z), (-.050, .012, z), (-.066, .004, z), (-.066, -.030, z), (-.061, -.030, z), (-.061, .001, z), (-.048, .007, z), (.048, .007, z), (.061, .001, z), (.061, -.030, z))] for z in (0, .150)], GR); cyl((-.072, -.006, .012), (.072, -.006, .012), .006, ST, seg=8); lathe([(0, .070), (.013, .070), (.013, .084), (0, .086)], BK, 'x', 0, -.006, .012, 8, cap=False)
    rail([(.10, .385, Z1-.235), (.10, .43, Z1-.30), (.125, .70, .30), (.125, .80, .115)], .0055, ST, .03, 6); box(.080, .112, .362, .398, Z1-.255, Z1-.215, BK, .004); rail([(.125, .795, .122), (.125, .815, .080), (.165, .815, .080)], .0055, ST, .01, 5); cyl((.158, .815, .080), (.185, .815, .080), .011, BK, seg=8); box(.112, .180, .735, .752, .200, .222, BK, 0)
    with on(empty('wheels_rear')):
        for s in (1, -1): wheel_(s*.215, .62, 3.5*IN, .045, s)
    cyl((-.19, 3.5*IN, .62), (.19, 3.5*IN, .62), .009, ST, seg=8)
    for s in (1, -1): box(s*.186-.005, s*.186+.005, 3.5*IN-.018, .26, .590, .650, ST, .003)
    for s in (1, -1): cyl((s*.170, .245, .598), (s*.204, .245, .598), .010, BK, seg=8)
    tubes(.190, (.235, .603), (.55, .36), .190, (.49, .406), (.856, .030))
    for s in (1, -1): rail([(s*.190, .845, .038), (s*.192, H-.018, .004), (s*.176, H-.018, 0)], .0112, BK, .02, 7)
    handles(.14, H-.018, .42, .050); bail(H-.004, .202, H-.018); hose([(-.045, .835, .020), (-.12, .79, .09), (-.176, .66, .24), (-.176, .46, .43), (-.150, .36, .60)], .0042, BK, 5)
    finish('chore-snowblower', folder='buildings')
which = os.environ.get('ONLY', 'mower,blower')
if 'mower' in which: mower()
if 'blower' in which: blower()
