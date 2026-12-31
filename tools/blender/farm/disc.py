# A 7.6 m mounted tandem disc harrow (js/farmmodels.js farmImplementModel('disc')).  blender -b --python tools/blender/farm/disc.py -> assets/models/farm/disc.glb
# Real size: 7.6 m wide; blades 610 mm (24 in), 248 mm apart, 4 mm thick (drawn 8), dished 90 mm; two gangs before, notched, that throw out, two behind, plain, that
# throw in, all 14 degrees to the way driven; category 3 hitch; two gauge wheels. 3.5 m from the pins to its end (est.: a trailed one of this width is twice as long, the
# yard has no room to turn with that). Est. from pictures of tandem harrows; no maker's badge. Its wings do not fold in the game, their hinges and cylinders are drawn.
# Origin on the ground under the hitch pins, blades and stand on the ground (parked). Nodes: stand, pin_L, pin_R, pin_top, gang_FL, gang_FR, gang_RL, gang_RR (each turns
# about its own z), wheel_L, wheel_R. js/farmhitch.js FARM_RAISE.disc has the same places.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmtoolkit import *
R, W, GAP, A, FY = .305, 7.6, .248, math.radians(14), .92      # blade, width, spacing, the gangs' angle, the frame's height
colour('blade_steel', 0xa9afb5, .85, .30); colour('blade_worn', 0x5d5a56, .55, .6)
begin(); headstock()
XF, XR = -1.38, -2.62                     # the middle of the front and of the back gangs
# --- The frame: two long beams over the gangs, the middle frame between them, the wings' hinges and cylinders
for x in (-1.12, -2.86): rhs((x, FY, -1.55), (x, FY, 1.55), .13, .13, P)
for s in both():
    rhs((-.22, PIN_Y+.02, .42), (-1.12, FY, .55), .11, .09, P); rhs((-.18, PIN_Y+MAST-.10, .06), (-1.12, FY+.05, .34), .08, .06, P2); rhs((-1.05, FY, .60), (-2.93, FY, .60), .13, .11, P); rhs((-1.05, FY, 1.48), (-2.93, FY, 1.48), .11, .09, P)
    prism([(-1.02, FY-.10), (-1.24, FY-.10), (-1.24, FY+.16), (-1.10, FY+.16)], .54, .66, P2, b=.004)
    # the wing: its own two beams and the ribs between, the hinge pins, the cylinder that would lift it
    for x in (-1.12, -2.86): rhs((x, FY, 1.66), (x, FY, W/2-.42), .11, .11, P); [prism([(x-.075, FY-.075), (x+.075, FY-.075), (x+.075, FY+.12), (x-.075, FY+.12)], z, z+.018, P2, b=0) for z in (1.545, 1.645)]; cyl((x-.11, FY+.085, 1.602), (x+.11, FY+.085, 1.602), .022, S, seg=10)
    for z in (1.80, 2.65, W/2-.47): rhs((-1.05, FY, z), (-2.93, FY, z), .09, .08, P)
    box(-2.05, -1.93, FY+.05, FY+.26, .74, .86, P2, .006); cyl((-1.99, FY+.21, .80), (-1.99, FY+.21, 1.46), .040, D, seg=14); cyl((-1.99, FY+.21, 1.46), (-1.99, FY+.21, 1.86), .020, 'chrome', seg=10); box(-2.05, -1.93, FY+.04, FY+.26, 1.80, 1.92, P2, .006)
    hose([(-1.99, FY+.255, .86), (-1.80, FY+.30, .60), (-1.40, FY+.16, .34), (-.60, PIN_Y+.42, .26)], .009, D, n=4)
    # the lamp and reflector plates, looking back, at the outer ends
    rhs((-2.90, FY, W/2-.75), (-3.12, FY, W/2-.75), .05, .05, P2, 0)
    with wall(-3.125, FY+.02, W/2-.75, '-x'): box(-.14, .14, -.09, .09, -.012, .004, D, .004); box(-.12, .0, -.06, .06, .002, .012, 'bit_red', 0); box(.02, .12, -.06, .06, .002, .012, 'bit_amber', 0)
rhs((-1.12, FY+.02, 0), (-2.86, FY+.02, 0), .15, .15, P)
with at(-1.99, FY+.02, 0), wall(0, 0, .0765): text('KELO', .085, 'decal_white')
with at(-1.99, FY+.02, 0, ry=180), wall(0, 0, .0765): text('KELO', .085, 'decal_white')
# --- One gang: its beam under the frame on two standoffs, bearing hangers, scrapers; the shaft with its blades, on a node of its own
def blade(z, s, notched):
    """A dished blade at z, hollow to s: notched ones cut the trash, plain ones finish."""
    n = 18 if notched else 14; o = []
    for i in range(n):
        a = 2*math.pi*i/n; r = R*(.915 if notched and i % 2 else 1); o.append((r*math.cos(a), r*math.sin(a)))
    ring_ = lambda k, dz: [Vector((x*k, y*k, z + s*dz)) for x, y in o]
    front = [ring_(k, d) for k, d in ((1, 0), (.62, .058), (.02, .088))]; back = [ring_(k, d) for k, d in ((1, .008), (.62, .070), (.02, .100))]
    cells([front[0] + front[0][:1], back[0] + back[0][:1]], lambda i, j: 'blade_steel', lambda q: (q.x, q.y, 0))
    cells([r + r[:1] for r in front], lambda i, j: 'blade_steel' if i < 1 else 'blade_worn', lambda q: (0, 0, -s)); cells([r + r[:1] for r in back], lambda i, j: 'blade_steel', lambda q: (0, 0, s))
def gang(name, x, sz, front):
    """sz: 1 right half, -1 left; the outer end of a front gang stands further forward, of a back one further back."""
    n = 15; L = (n-1)*GAP; mid = .10 + L/2; k = 1 if front else -1; ry = -sz*k*A
    c, s_ = math.cos(ry), math.sin(ry); zc = sz*(mid*math.cos(A) + .02)
    P_ = lambda t: (x + s_*t, zc + c*t)                      # along the shaft, t from its middle
    hx = lambda t, y0, y1, a, b, m=P2: None
    with at(x, 0, zc, ry=math.degrees(ry)):
        rhs((0, FY-.26, -L/2-.02), (0, FY-.26, L/2+.02), .10, .10, P2)
        for t in (-1.30, -.42, .42, 1.30):                    # hangers with their bearings, a C spring over each
            box(-.012, .012, R+.02, FY-.30, t-.045, t+.045, 'blade_worn', .003); cyl((0, R, t-.050), (0, R, t+.050), .062, D, seg=12); box(-.075, .075, FY-.32, FY-.20, t-.06, t+.06, P2, .004)
            rail([(0, FY-.21, t), (.13, FY-.17, t), (.13, FY-.09, t), (0, FY-.06, t)], .016, D, .04, 6)
        rhs((-k*.27, FY-.24, -L/2), (-k*.27, FY-.24, L/2), .045, .045, P2, 0)      # the scrapers' bar, behind the blades
        for t in (-1.30, 1.30): rhs((0, FY-.24, t), (-k*.27, FY-.24, t), .045, .045, P2, 0)
        for i in range(n): t = (i-(n-1)/2)*GAP + sz*k*.07; loft([[(-k*.27, FY-.24, t-.012), (-k*.27, FY-.24, t+.012), (-k*.262, FY-.24, t+.012), (-k*.262, FY-.24, t-.012)], [(-k*.15, R+.12, t-.03), (-k*.15, R+.12, t+.03), (-k*.142, R+.12, t+.03), (-k*.142, R+.12, t-.03)]], 'blade_worn')
    with on(empty(name, (x, R, zc), ry=ry)):
        cyl((0, 0, -L/2-.06), (0, 0, L/2+.06), .022, S, seg=8)
        for i in range(n):
            t = (i-(n-1)/2)*GAP; blade(t, sz*k, front)
            if i < n-1: lathe([(.030, t+.09), (.052, t+.10), (.036, t+GAP/2+.03), (.052, t+GAP-.012), (.030, t+GAP-.004)], D, seg=7, cap=False)
    # up to the frame's beams: two standoffs each
    for t in (-1.05, 1.05):
        X, Z = P_(t); beam = -1.12 if front else -2.86; rhs((X, FY-.20, Z), (X, FY+.02, Z), .09, .09, P2, .004); rhs((X, FY+.0, Z), (beam, FY+.0, Z), .08, .08, P2, .004)
gang('gang_FR', XF, 1, True); gang('gang_FL', XF, -1, True); gang('gang_RR', XR, 1, False); gang('gang_RL', XR, -1, False)
# --- The gauge wheels in the middle, each on its arm with a screw
for s, nm in ((1, 'wheel_R'), (-1, 'wheel_L')):
    z = s*1.02
    rhs((-1.99, FY-.02, z), (-1.99, .38, z), .08, .07, P2); cyl((-1.99, .38, z), (-1.99, .38, z+s*.20), .026, S, seg=10); cyl((-1.99, FY+.02, z), (-1.99, FY+.24, z), .016, S, seg=8); cyl((-2.06, FY+.24, z), (-1.92, FY+.24, z), .010, S, seg=6)
    rhs((-1.99, FY, s*.60), (-1.99, FY, s*1.48), .09, .08, P)
    with on(empty(nm, (-1.99, .335, z+s*.14))): ag_wheel(.335, .18, .19, 14, 22, side=s, nuts=5, dish=.2, hub='rim_cream', bar=.018, straight=True)
for k in (0, 1): hose([(-.28, .84, -.25-.10*k+.10), (-.42, .96, -.20+.05*k), (-.80, 1.02, -.10+.05*k), (-1.12, FY+.10, -.05+.05*k)], .011, D, n=5)
with wall(-.16, PIN_Y+.33, .175, 'x'): sign(.07)
finish('disc', folder='farm')
