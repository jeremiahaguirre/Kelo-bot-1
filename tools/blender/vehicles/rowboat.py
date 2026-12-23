# The rowboat (js/gearmodels.js rowboatModel).
# blender -b --python tools/blender/vehicles/rowboat.py  ->  assets/models/vehicles/rowboat.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Lowe V1260 (12 ft): 3.68 m long, 1.52 m beam. The drawn boat is
# 4.6 x 1.9 x 0.75 units scaled by ROWBOAT_SCALE (3.68 * 1.6 / 4.6), so one drawn unit is 0.8 m here: hull 3.68 m
# long, 1.52 m beam, 0.6 m deep amidships.
# Kelo-1 rows as a real rower does (Jeremiah, 2026-12-15: "Face the back like a real rower"): he sits on the
# rowing thwart facing the STERN (-x), his back to the bow, and the boat still goes bow first. So the oarlocks are
# AFT of the rowing thwart, 13 in (0.33 m) back from its aft edge (Small Craft Advisor, 'Fixed Seat Rowing
# Geometry': "approximately 13 in back from the aft edge of the rowing seat"; builders' 12 in, boatdesign.net), on
# the gunwales (ROWBOAT_LOCK_Z); the oar grips in front of his chest, between him and the oarlocks; the foot brace
# toward the stern. The drive pulls the handles toward his chest (toward the bow): the blades sweep sternward in
# the water and the boat moves bow first (js/vehicles.js turns the oars, unchanged: a negative turn about up moves a
# blade on +z toward -x and its handle toward +x).
# Parked, the game ships the oars inside the hull (js/gearmodels.js rowboatOarPose); here they are at the oarlocks.
#
# Moving parts: oarL (s = +1, the stern-facing rower's left, +z) and oarR (-z) turn on the oarlocks, as the drawn oars do
# (js/vehicles.js sets their rotation each frame); their grips are mark_grip_L / mark_grip_R inside them.
# Anchors: seat (Kelo's origin seated, as the drawn userData.seat), mark_hpoint over the rowing thwart, turned to
# face the stern (a half turn about up: js/kelo-cab.js seats him facing the way it points), mark_eye (facing the
# stern too), mark_foot_L/R against the foot brace aft of him (L on +z: his left as he faces the stern),
# mark_step_1 (where he steps in), mark_oarlock_L/R.
# The thwarts are material 'thwart' (no body_seat: js/kelo-cab.js slides a body_seat on its rail; a thwart is fixed).
# What it is made of (looks: look.py; est. from pictures of clinker-built 12 ft skiffs): six overlapping planks a side, the top one teal, on steam-bent
# ribs; keel, stem and a transom 4 cm thick with its cap; the gunwale outside and in, knees, a breasthook, thwarts on their risers; oars with leather
# collars, a drawn-down shaft and a blade with a spine, in horned oarlocks on pads.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

U = 1.6; S = 3.68/4.6                    # metres per drawn unit (ROWBOAT_SCALE / 1.6)
LEN, BEAM, DEPTH, SHEER, LIFT = 4.6*S, 1.9*S, .75*S, .25*S, .35*S; L2 = LEN/2
body = begin()
colour('hull_white', 0xf4f5f2, 0, .42); colour('hull_teal', 0x0d9488, 0, .40); colour('hull_inside', 0xb7793e, 0, .7); colour('gunwale_wood', 0x8a5a2b, 0, .55); colour('floorboards', 0x9a6b3f, 0, .8); colour('thwart', 0xa1692a, 0, .5)
colour('oarlock_steel', 0x64748b, .8, .35); colour('oar_wood', 0xd6a35c, 0, .5); colour('oar_grip', 0x3b2f2a, 0, .85)
W = 'gunwale_wood'
def at_(t):
    """The hull at t (-1 the stern, 1 the bow), as js/gearmodels.js hullGeometry: x, top, half width, depth."""
    taper = math.sqrt(max(0, 1 - t**1.8)) if t > 0 else max(.55, math.sqrt(max(0, 1 - (-t)**3.5))); return t*L2, SHEER*t*t + LIFT, max(.02*S, BEAM/2*taper), DEPTH*(1 - .35*abs(t)**3)
def P(t, g, i=0): x, top, w, d = at_(t); w = max(.004, w - i); return (x, top - (d - i)*math.sin(g), w*math.cos(g))
def half(x, y, i=0):
    """Half the width inside at x and height y."""
    _, top, w, d = at_(x/L2); k = (top - y)/(d - i); return 0 if k >= 1 else (w - i)*math.sqrt(1 - k*k)
TT = boat_ts(26); GP = [0, .26, .53, .80, 1.07, 1.33, math.pi/2]      # where the planks meet, from the sheer down

# --- The planks: each stands 9 mm proud of the next at its lower edge; the inside skin, the ribs
for s in (1, -1):
    G = [[(q[0], q[1], s*q[2]) for a, b in zip(GP, GP[1:]) for q in (P(t, a, .009), P(t, b, 0 if b < 1.5 else .004))] for t in TT]
    cells(G, lambda i, j: 'hull_teal' if j < 1 else 'hull_white', lambda q: (0, q.y - .30, q.z))
bm = bmesh.new(); R = [[bm.verts.new(P(t, math.pi*j/14, .020)) for j in range(15)] for t in [-.99] + TT[1:-1] + [.9975]]
for a, c in zip(R, R[1:]):
    for j in range(14): bm.faces.new((a[j], a[j+1], c[j+1], c[j]))
put(bm, 'hull_inside')
for k in range(10):
    x = -1.62 + k*.33; t0, t1 = (x-.011)/L2, (x+.011)/L2; gs = [.03 + (math.pi-.06)*j/12 for j in range(13)]
    loft([[P(t0, g, .0212), P(t1, g, .0212), P(t1, g, .034), P(t0, g, .034)] for g in gs], W)
# --- Keel, stem, transom with its cap and quarter knees, breasthook, ring
kl = lambda t: at_(t)[1] - at_(t)[3]
loft([[(t*L2, kl(t)-.004, -.016), (t*L2, kl(t)-.004, .016), (t*L2, kl(t)+.03, .016), (t*L2, kl(t)+.03, -.016)] for t in [-.99 + 1.93*i/16 for i in range(17)]], W)
loft([[(x-.030, y-.004, -.018), (x+.012, y-.003, -.010), (x+.012, y-.003, .010), (x-.030, y-.004, .018)] for x, y in ((1.72, kl(.935)), (1.80, kl(.978)+.006), (1.822, kl(1)+.03), (1.830, .28), (1.833, .505))], W)
xs, tp, ws, ds = at_(-1); tr = lambda k, o: [(tp - (ds+o)*math.sin(math.pi*j/14), (ws+o)*math.cos(math.pi*j/14)) for j in range(15)]
loft([[(x, y, z) for y, z in [(tp+.035*math.sin(math.pi*u/8), -ws+2*ws*u/8) for u in range(1, 8)] + tr(0, o)] for x, o in ((xs-.006, -.004), (xs+.034, -.004))], 'hull_white')
loft([[(xs-.012, y-.006, z), (xs+.038, y-.006, z), (xs+.038, y+.020, z), (xs-.012, y+.020, z)] for y, z in [(tp+.035*math.sin(math.pi*u/8), (-ws+2*ws*u/8)*1.01) for u in range(9)]], W)
with wall(xs-.006, .36, 0, '-x'): text('KELO 1', .085, 'decal_black')
for s in both():
    prism([(xs+.02, .16), (xs+.02, .385), (xs+.20, .385), (xs+.17, .355), (xs+.05, .32)][::-1], tp-.022, tp+.004, W, 'y', b=0)
q = [(x, at_(x/L2)[2]-.012) for x in (1.42, 1.52, 1.62, 1.71, 1.78, 1.82)]; loft([[(x, at_(x/L2)[1]+dy, z) for x, z in [(1.47, 0)] + [(x, w) for x, w in q] + [(x, -w) for x, w in q[::-1]]] for dy in (-.018, .012)], W)
lathe([(.034 + .007*math.cos(math.pi*k/3), .007*math.sin(math.pi*k/3)) for k in range(6)], 'oarlock_steel', 'z', 1.68, .497, 0, 12, ring=True); lathe([(.026, .452), (.026, .464), (0, .467)], 'oarlock_steel', 'y', 1.68, 0, 0, 10)
# --- The gunwale: the outside rail and the inner one on the ribs' heads
for s in (1, -1):
    ts = [t for t in TT if t < .985] + [.992]
    loft([[(x, y, s*max(.004, w+o)) for o, y in ((.026, top-.026), (.030, top+.006), (.022, top+.018), (-.036, top+.018), (-.042, top+.010), (-.042, top-.022))] for x, top, w, d in (at_(t) for t in ts)], W)

# --- Floorboards over the bilge (above the water line), their gaps, the bars across
FY = .13*S
side = [(x, half(x, FY, .02)*.985) for x in [-1.70 + 3.24*i/22 for i in range(23)] if half(x, FY, .02) > .02]
loft([[(x, h, z) for x, z in side + [(x, -z) for x, z in side[::-1]]] for h in (FY-.012, FY)], 'floorboards')
for k in range(-3, 4):
    z = k*.115 + .0; e = [x for x, w in side if w > abs(z)+.02]; flat([(e[0], FY+.0012, z-.0035), (e[0], FY+.0012, z+.0035), (e[-1], FY+.0012, z+.0035), (e[-1], FY+.0012, z-.0035)], 'bit_black')
for x in (-1.45, -.45, .05, .85): w = half(x, FY, .02)*.9; box(x-.02, x+.02, FY-.002, FY+.010, -w, w, W, 0)
# --- The thwarts on their risers, a post under each, knees up to the gunwale
TOP = FY + .1775*S; TH = .07*S; CUSHION = TOP
for x in (-.9*S, .5*S):
    f = .16*S; o = .024; y0 = TOP - TH + .018
    loft([[(x+dx, y, z) for dx, y in ((-f, y0), (f, y0), (f, TOP-.006), (f-.008, TOP), (-f+.008, TOP), (-f, TOP-.006))] for z in [-min(half(x-f, y0, o), half(x+f, y0, o)), min(half(x-f, y0, o), half(x+f, y0, o))]], 'thwart')
    box(x-.02, x+.02, FY-.002, y0+.004, -.03, .03, W, 0)
    for s in both():
        w = half(x, TOP, o); g = at_(x/L2)[2]; h = at_(x/L2)[1]; prism([(w-.16, TOP-.002), (w-.0, TOP-.002), (g-.024, h-.01), (g-.050, h-.01), (w-.05, TOP+.05)], x-.012, x+.012, W, 'x', b=0)
for s in (1, -1): y = TOP - TH + .006; loft([[(x, y+dy, s*(half(x, y, .018)-dz)) for dy, dz in ((-.014, -.004), (.014, -.004), (.014, .020), (-.014, .020))] for x in [-1.45 + 2.55*i/14 for i in range(15)]], W)
box(-.72-.6-.09, -.72-.6-.05, FY-.002, FY+.08, -.25, .25, W, .008)      # the foot brace
for z in (-.18, .18): prism([(-1.41, FY), (-1.41, FY+.06), (-1.50, FY)], z-.012, z+.012, W, b=0)

# --- Oarlocks: a pad across the rails, the socket, the two horns; the oars in them
LX, LY, LZ = -1.47*S, .52*S, .8*S; gt = at_(LX/L2)[1]
for s in (1, -1):
    z = s*LZ; box(LX-.085, LX+.085, gt-.004, gt+.030, z-.045, z+.050, W, .008); lathe([(.026, gt+.028), (.026, gt+.036), (.014, gt+.040)], 'oarlock_steel', 'y', LX, 0, z, 10); cyl((LX, gt+.02, z), (LX, LY-.036, z), .010, 'oarlock_steel', seg=8)
    look_sweep([Vector((LX + .046*math.cos(a), LY + .004 + .046*math.sin(a), z)) for a in [math.radians(-215 + 250*i/12) for i in range(13)]], .009, 'oarlock_steel', 6)
    empty('mark_oarlock_' + ('L' if s == 1 else 'R'), (LX, .56*S, z))
G_ = Vector((.0725, .19, -.55)); UN = G_.normalized(); IN_END, GH, OUT_END = .681, .094, 1.606      # ROWBOAT_OAR: the grip from the oarlock, along the oar
for s, nm in ((1, 'L'), (-1, 'R')):
    oar = empty('oar' + nm, (LX, LY, s*LZ)); f = lambda k: Vector((UN.x*k*S, UN.y*k*S, s*UN.z*k*S))
    with on(oar):
        d = f(-1).normalized(); ac = d.cross(Vector((0, 1, 0))).normalized(); up = ac.cross(d).normalized(); g0 = G_.length - GH
        el = lambda k, a, b, n=10: [tuple(f(-k) + ac*(a*math.cos(2*math.pi*i/n)) + up*(b*math.sin(2*math.pi*i/n))) for i in range(n)]
        r = .04*S; loft([el(k, a, b) for k, a, b in ((-g0-.02, r*.8, r*.8), (-g0+.02, r, r), (.55, r, r), (1.2, r*.80, r*.80), (1.56, r*.72, r*.72), (1.80, .015, .013), (2.0, .009, .009), (2.14, .004, .0085))], 'oar_wood')
        rg = .046*S; loft([el(k, a, a) for k, a in ((-IN_END, rg*.82), (-IN_END+.012, rg), (-g0-.012, rg), (-g0, rg*.86))], 'oar_grip'); loft([el(k, a, a) for k, a in ((-.13, r), (-.128, .0355), (.085, .0355), (.087, .042), (.115, .042), (.117, r))], 'oar_grip')
        # the blade: from the shaft out to a rounded tip, flat to the water, thin at its edges
        B0, B1 = OUT_END - .05, OUT_END + .575; hw = .1*S
        prof = [(0, .020), (.08, .032), (.2, .058), (.36, .075), (.6, hw), (.85, hw), (.95, hw*.93), (.985, hw*.80), (1, hw*.55)]
        loft([[tuple(f(-(B0+(B1-B0)*u)) + ac*(w*c) + up*e) for c, e in ((-1, 0), (-.8, .005), (0, .007), (.8, .005), (1, 0), (.8, -.005), (0, -.007), (-.8, -.005))] for u, w in prof], 'oar_wood')
    empty('mark_grip_' + nm, tuple(Vector((G_.x*S, G_.y*S, s*G_.z*S))), parent=oar)

# Kelo-1 on the rowing thwart (the drawn userData.seat), facing the stern
SX = -.9*S; empty('seat', (SX, CUSHION - .3/U, 0)); empty('mark_hpoint', (SX, CUSHION + .1, 0), ry=math.pi); empty('mark_eye', (SX - .03, CUSHION + .1 + .72, 0), ry=math.pi)
for s, nm in ((1, 'L'), (-1, 'R')): empty('mark_foot_' + nm, (SX - .6, FY, s*.15))
empty('mark_step_1', (SX + .45, FY, 0))
finish('rowboat', angle=60)
