# What every farm implement shares (CC0, own work), on the vehicles' look.py and farmkit.py. Metres, x forward to the tractor, y up, z right; the origin on the
# ground under the hitch, the tool as it stands parked. js/farmhitch.js FARM_PINS has the same pin places: change both.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from farmkit import *
PIN_Y, PIN_Z, MAST = .62, .4825, .685      # category 3 (ISO 730): the lower pins 965 mm apart, the mast 685 mm over them
colour('paint_teal', 0x1d6a86, .15, .32); colour('paint_teal_dark', 0x154d62, .15, .4); colour('rim_cream', 0xe7dcc0, .2, .4); colour('share_steel', 0xb9bec4, .85, .28); colour('soil_worn', 0x5b4a3a, 0, .9); colour('bit_red', 0xb3261e, 0, .35); colour('bit_amber', 0xf08a00, 0, .35)
P, P2, D, S = 'paint_teal', 'paint_teal_dark', 'black', 'steel'
def rhs(a, b, h, w, m=P, b_=.010):
    """A square tube from a to b, h high and w wide."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = Vector((1, 0, 0) if abs(d.y) > .95 else (0, 1, 0)); u = (u - d*u.dot(d)).normalized(); n = d.cross(u)
    loft([[p + u*(sy*h/2) + n*(sz*w/2) for sy, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))] for p in (a, b)], m, b=b_)
def drawpin(name, at_, r, long, side=0):
    """A pin on its own node, its axis along z, its bow handle outside: he pulls it out and pushes it in."""
    with on(empty(name, at_)), same(steel='share_steel'):
        k = side or 1; cyl((0, 0, -k*long/2), (0, 0, k*long/2), r, S, seg=10); cyl((0, 0, k*long/2), (0, 0, k*(long/2+.012)), r*1.7, S, seg=10)
        look_sweep([Vector((0, .052*math.sin(a), k*(long/2+.050-.052*math.cos(a)))) for a in [math.radians(28 + 304*i/14) for i in range(15)]], .0065, S, 6)      # (its round pull ring)
        with at(0, 0, -k*(long/2-.014)): cyl((0, -r*2.1, 0), (0, r*1.9, 0), .0045, S, seg=6); look_sweep([Vector((0, -r*2.1-.016+.016*math.cos(a), .016*math.sin(a))) for a in [2*math.pi*i/10 for i in range(11)]], .0025, S, 4)      # (the lynch pin through its other end, on a ring)
def plug(name, p):
    """The end of a hose, on its own node, its origin where a hand takes it, its nipple forward: bend guard, a ribbed grip with a red band, the collar, the nipple."""
    with on(empty(name, p)):
        lathe([(.0125, -.085), (.0150, -.050), (.0175, -.048)], D, 'x', seg=10, cap=False)
        lathe([q for i in range(4) for q in ((.0205, -.048+i*.018), (.0205, -.037+i*.018), (.0178, -.034+i*.018), (.0178, -.031+i*.018))], D, 'x', seg=12, cap=True)
        lathe([(.0212, -.004), (.0212, .006)], 'bit_red', 'x', seg=12, cap=True)
        lathe([(.0165, .020), (.0190, .024), (.0190, .044), (.0165, .049), (.0120, .050), (.0120, .078), (.0085, .088), (0, .088)], S, 'x', seg=12, cap=False)
def headstock(x=-.12, foot=.0, stand_z=-.62):
    """The hitch frame of every tool: cross tube, clevis plates round the lower balls, the mast, the hose holder with two sockets, the folding stand."""
    rhs((x-.10, PIN_Y, -.66), (x-.10, PIN_Y, .66), .13, .13)
    for s in both():
        for z in (PIN_Z-.055, PIN_Z+.055): prism([(x-.12, PIN_Y-.09), (.045, PIN_Y-.06), (.06, PIN_Y), (.045, PIN_Y+.06), (x-.12, PIN_Y+.10)], z-.009, z+.009, P, b=.003)
        rhs((x-.08, PIN_Y+.04, .20), (-.05, PIN_Y+MAST+.02, .055), .09, .022); rhs((x-.12, PIN_Y+.05, .24), (x-.30, PIN_Y+.24, .20), .06, .06, P2)
        with wall(-.052, PIN_Y+MAST, .068, 'z'): bolts([(-.03, -.12), (-.045, -.20)], .010)
    for s in both(): prism([(-.11, PIN_Y+MAST-.14), (.035, PIN_Y+MAST-.05), (.045, PIN_Y+MAST), (.03, PIN_Y+MAST+.045), (-.05, PIN_Y+MAST+.055)], .042, .058, P, b=.003)
    drawpin('pin_L', (0, PIN_Y, -PIN_Z), .0185, .15, -1); drawpin('pin_R', (0, PIN_Y, PIN_Z), .0185, .15, 1); drawpin('pin_top', (0, PIN_Y+MAST, 0), .016, .15, -1)
    # the hose holder: a plate beside the mast, its two sockets looking back, so that a plug goes in as it does at the tractor
    rhs((x-.08, PIN_Y+.05, -.30), (x+.030, PIN_Y+.37, -.30), .04, .04, D, 0); box(x+.012, x+.052, PIN_Y+.35, PIN_Y+.45, -.40, -.20, D, .006)
    for z in (-.35, -.25): lathe([(.027, x+.013), (.027, x-.016), (.0205, x-.020), (.0145, x-.020), (.0145, x+.002), (0, x+.002)], S, 'x', 0, PIN_Y+.40, z, 12, cap=False)
    for k in (0, 1): plug('plug_%d' % k, (x-.070, PIN_Y+.40, -.35+.10*k))
    for z in (-.35, -.25): cyl((x-.10, PIN_Y+.22, z+.10), (x-.16, PIN_Y+.22, z+.10), .016, S, seg=8)
    # the stand folds up forward about its pin (node `stand`)
    box(x-.17, x-.03, PIN_Y-.10, PIN_Y+.10, stand_z-.06, stand_z-.045, P2, .004)
    with on(empty('stand', (x-.10, PIN_Y, stand_z-.09))):
        rhs((0, .05, 0), (0, foot+.02-PIN_Y, 0), .055, .055, D, .004); box(-.10, .10, foot-PIN_Y, foot+.018-PIN_Y, -.09, .09, D, .004); cyl((0, 0, -.045), (0, 0, .05), .016, S, seg=8); rail([(0, -.18, -.02), (0, -.18, -.09), (0, -.30, -.09), (0, -.30, -.02)], .008, S, .02)
    empty('mark_hose_in', (x-.16, PIN_Y+.22, -.20)); empty('mark_hose_rest', (x-.07, PIN_Y+.40, -.30)); empty('mark_stand_grip', (x-.10, PIN_Y-.24, stand_z-.18))
def rear_marks(x, y, z0, z1):
    """Reflectors looking back on a small cross plate, and an amber one each side."""
    for z in (z0, z1):
        with wall(x, y, z, '-x'): box(-.10, .10, -.06, .06, -.02, .004, D, .004); box(-.085, .085, -.035, .035, .002, .010, 'bit_red', 0)
