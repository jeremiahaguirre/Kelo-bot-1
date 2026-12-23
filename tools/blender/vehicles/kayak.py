# The kayak (js/gearmodels.js kayakBoatModel, KAYAK_DIM): a Wilderness Systems Pungo 120.
# blender -b --python tools/blender/vehicles/kayak.py  ->  assets/models/vehicles/kayak.glb
#
# Reference: Wilderness Systems Pungo 120 (Wilderness Systems listing; Paddling Magazine buyer's guide; REI):
# 12 ft 2 in (3.71 m) long, 29 in (0.74 m) wide, 13 in (0.33 m) deck height, 57 x 22 in (1.47 x 0.56 m) cockpit.
# Estimates (no published figure): sheer 0.24 m and end deck 0.26 m over the keel, rocker 2 cm, the cockpit's centre
# 0.12 m aft of the middle, the seat (0.11 m over the keel, on the floor, 0.5 m aft), the paddle (230 cm, 46 x 17 cm blades), the
# draft (keel 0.02 m under the origin, as the canoe) and the floor at floorY 0.07 m.
#
# Moving part: paddle (its origin the shaft's middle, rest = across in front of Kelo's chest; the game lays it fore
# and aft over the cockpit when parked: js/gearmodels.js rowboatOarPose). Grips mark_grip_L (+z, his left) and
# mark_grip_R (-z) ride on it, 0.32 m either side of the middle.
# Anchors: seat (the drawn userData.seat), mark_hpoint over the seat pad, mark_eye, mark_foot_L/R on the floor under
# the fore deck (his legs out in front, as in a real sit-inside kayak), mark_step_1 in the cockpit.
# What it is made of (looks: look.py, est. from the maker's pictures): the moulded hull with rounded stems, the seam and its rub strip, the deck with
# its ridge, the hatch with straps astern, deck bungees, toggles, the coaming's lip, the console over his knees left out so he can sit down, the
# padded seat with side bolsters and a strap-hung back, foot braces on their rails; the two-piece paddle with spoon blades and drip rings.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import boatkit as bk

U = 1.6
D = bk.js_dim('KAYAK_DIM')
body = begin()
for n in ('hull_orange', 'deck_orange'): colour(n, 0xe8742c, 0, .45)
colour('hull_inside', 0xd9692a, 0, .7); colour('floor', 0xd9692a, 0, .8); colour('coaming', 0x1f2937, 0, .6); colour('seat_pad', 0x111827, 0, .85); colour('paddle_shaft', 0x334155, 0, .4); colour('paddle_blade', 0xfacc15, 0, .5)
RK, DP, K, L2 = .30, 1.8, D['keel'], D['len']/2
P = lambda t, g, i=0: boat_point(bk, D, t, g, i, RK, DP)
CX, CL, CW = D['cockX'], D['cockLen']/2, D['cockW']/2
dy = lambda x, z: bk.deck_y(D, x, z)

boat_skin(bk, D, 'hull_orange', 0, False, RK, DP); boat_skin(bk, D, 'hull_inside', .005, True, RK, DP, 30, 12)
side = [(x, w*(1 - .5*max(0, abs(x)/L2 - .5)/.5)) for x, w in bk.floor_outline(D) if abs(x) < L2 - .45]
loft([[(x, D['floorY'] + h, z) for x, z in side + [(x, -w) for x, w in reversed(side)]] for h in (-.01, 0)], 'floor')
# --- The deck, from the seam up over the ridge, its rows ending on the cockpit's own round edge
def deck(m, x0, x1, nx, nz=8):
    bm = bmesh.new(); X = [x0 + (x1 - x0)*i/nx for i in range(nx + 1)]
    for sgn in (1, -1):
        R = []
        for x in X:
            w = bk.station(D, max(-1, min(1, x/L2)))[1]; q = 1 - ((x - CX)/CL)**2; lo = CW*math.sqrt(q) if q > 0 else 0
            R.append([bm.verts.new((x, dy(x, z), sgn*z)) for z in (lo + (w - lo)*(j/nz)**.85 for j in range(nz + 1))])
        for a, c in zip(R, R[1:]):
            for j in range(nz): q = (a[j], a[j+1], c[j+1], c[j]); bm.faces.new(q if sgn > 0 else q[::-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); put(bm, m)
XS = [-L2 + .0005, CX - CL] ; k = 22
deck('deck_orange', -L2*.9995, CX - CL, 9)
edges = [CX - CL*math.cos(math.pi*i/k) for i in range(k + 1)]
for a, c in zip(edges, edges[1:]): deck('deck_orange', a, c, 1)
deck('deck_orange', CX + CL, L2*.9995, 10)
# --- The seam's rub strip, the coaming with its lip for the spray skirt
for s in (0, math.pi): look_sweep([Vector(P(t, s)) for t in boat_ts(30)], .006, 'coaming', 6)
n = 36; prof = [(-.006, -.02), (.004, .022), (.022, .026), (.024, .017), (.010, .012), (.004, -.02)]; R = []
for i in range(n + 1):
    a = 2*math.pi*i/n; c, s = math.cos(a), math.sin(a); x, z = CX + c*CL, s*CW; nx, nz = c/CL, s/CW; q = math.hypot(nx, nz); nx, nz = nx/q, nz/q; y = dy(x, z); R.append([(x + nx*o, y + h, z + nz*o) for o, h in prof])
loft(R, 'coaming', cap=False)
for e in (1, -1): ball(e*(L2 - .006), K + bk.station(D, 1)[2], 0, .0065, 'coaming', 8)
# --- On deck: the stern hatch with its rim and straps, bungees through their eyes, toggles, the drain plug, a compass seat
hx, a, b = -1.18, .19, .115
def ell(k, h, n=18): return [(hx + a*k*math.cos(2*math.pi*i/n), dy(hx + a*k*math.cos(2*math.pi*i/n), b*k*math.sin(2*math.pi*i/n)) + h, b*k*math.sin(2*math.pi*i/n)) for i in range(n)]
loft([ell(1.10, -.004), ell(1.08, .012), ell(1.0, .020), ell(.94, .020), ell(.5, .024), ell(.05, .025)], 'coaming')
for x in (hx - .085, hx + .085): look_sweep([Vector((x, dy(x, z) + (.026 if abs(z) < .11 else .006), z)) for z in (-.165, -.13, -.10, -.05, 0, .05, .10, .13, .165)], .0075, 'seat_pad', 4); [cb(x, dy(x, z) + .012, z, .035, .018, .02, 'bit_black', .004) for z in (-.15, .15)]
def cord(pts):
    look_sweep([Vector((x, dy(x, z) + .006, z)) for x, z in pts], .0032, 'coaming', 4)
    for x, z in pts[::2]: cb(x, dy(x, z) + .004, z, .022, .014, .014, 'bit_black', .003)
for s in (1, -1): cord([(.88, .20*s), (1.0, .02*s), (1.12, -.15*s)]); cord([(-.90, .19*s), (-.90, 0), (-.90, -.19*s)]) if s > 0 else cord([(1.12, .15), (1.12, 0), (1.12, -.15)])
for e in (1, -1):
    x = e*(L2 - .10); y = dy(x, 0); cb(x, y + .004, 0, .05, .016, .022, 'bit_black', .004); hose([(x, y + .008, 0), (x + e*.05, y + .012, .010), (x + e*.075, y + .010, .012)], .003, 'coaming', 4, 3); cyl((x + e*.072, y + .014, -.045), (x + e*.072, y + .014, .055), .009, 'bit_black', seg=8)
cyl((-1.62, dy(-1.62, .05) - .006, .05), (-1.62, dy(-1.62, .05) + .006, .05), .015, 'bit_black', seg=10)
# --- The seat: pan with side bolsters, back hung on straps from the coaming, foot braces on their rails
SX, CUSH, FY = D['seatX'], K + D['seatY'], D['floorY']
box(SX-.21, SX+.21, CUSH-.030, CUSH, -.17, .17, 'seat_pad', .010); box(SX+.10, SX+.235, CUSH-.012, CUSH+.018, -.16, .16, 'seat_pad', .012)
for s in (1, -1): box(SX-.20, SX+.20, CUSH-.030, CUSH+.035, s*.185-.022, s*.185+.022, 'seat_pad', .014); box(SX-.12, SX+.02, FY-.004, CUSH-.025, s*.12-.02, s*.12+.02, 'seat_pad', 0)
with at(SX-.235, CUSH, 0, rz=11.5):
    box(-.026, .010, -.02, .19, -.185, .185, 'seat_pad', .012); box(-.024, .014, .17, .30, -.15, .15, 'seat_pad', .014); [box(.008, .018, .02+i*.09, .08+i*.09, -.14, .14, 'seat_pad', .005) for i in range(3)]
for s in (1, -1): x1 = SX + .10; hose([(SX-.27, CUSH+.16, s*.183), (SX-.10, CUSH+.13, s*.235), (x1, dy(x1, .26) - .012, s*(CW*math.sqrt(max(0, 1-((x1-CX)/CL)**2)) + .004))], .006, 'seat_pad', 4, 4)
for s in (1, -1):
    z = s*.262; x0, x1 = SX + .74, SX + 1.12; y = FY + .075
    box(x0, x1, y-.012, y+.012, z-.006*s-.004, z-.006*s+.004, 'alu', 0); [box(x-.012, x+.012, y-.016, y+.016, min(z, s*(boat_wide(bk, D, x, y) - .009)), max(z, s*(boat_wide(bk, D, x, y) - .009)), 'coaming', 0) for x in (x0+.02, x1-.02)]
    [box(x-.012, x+.012, FY-.005, y, z-.012, z+.012, 'coaming', 0) for x in (x0+.02, x1-.02)]
    box(SX+.985, SX+1.0, y-.05, y+.055, z-s*.075-.035, z-s*.075+.035, 'coaming', .008); box(SX+.99, SX+1.03, y-.012, y+.012, min(z-s*.05, z), max(z-s*.05, z), 'coaming', 0)

# --- The paddle, across in front of his chest (shaft along z): carbon shaft, its middle joint, drip rings, spoon blades with a spine
paddle = empty('paddle', (SX + .42, CUSH + .42, 0))
with on(paddle):
    H, B, W = D['paddle']/2, D['blade'], D['bladeW']; cyl((0, 0, -H+B*.96), (0, 0, H-B*.96), .0155, 'paddle_shaft', seg=12); cyl((0, 0, -.05), (0, 0, .05), .0185, 'bit_black', seg=12, b=.004); cyl((.016, 0, .02), (.021, 0, .02), .006, 'bit_steel', seg=6)
    prof = [(0, .018, 0), (.05, .030, 0), (.12, .060, .004), (.20, .080, .008), (.30, .085, .011), (.38, .080, .010), (.43, .064, .008), (.455, .036, .006), (.46, .010, .005)]
    for s in both():
        lathe([(.016, H-B-.10), (.034, H-B-.094), (.034, H-B-.088), (.016, H-B-.080)], 'bit_black', 'z', seg=12)
        loft([[(-c - .0, u*w/.085*W/2, H-B+a/.46*B) for u in (-1, -.5, 0, .5, 1)] for a, w, c in prof] and [[(c*(1-u*u) + d - .004, u*w/.085*W/2 + (.006*(a/.46) if u else 0), H-B+a/.46*B) for u, d in ((-1, 0), (-.5, -.002), (0, -.003), (.5, -.002), (1, 0), (.5, .004), (0, .007), (-.5, .004))] for a, w, c in prof], 'paddle_blade')
        loft([[(.013*k*math.cos(2*math.pi*i/6) + .002, .012*k*math.sin(2*math.pi*i/6), z) for i in range(6)] for z, k in ((H-B*1.03, 1.36), (H-B*.9, 1.1), (H-B*.5, .7), (H-B*.12, .25))], 'paddle_blade')
empty('mark_grip_L', (0, 0, -.32), paddle); empty('mark_grip_R', (0, 0, .32), paddle)

empty('seat', (SX, CUSH - .3 / U, 0)); empty('mark_hpoint', (SX, CUSH + .1, 0)); empty('mark_eye', (SX + .03, CUSH + .1 + .72, 0))
for s, nm in ((-1, 'L'), (1, 'R')): empty('mark_foot_' + nm, (SX + .95, FY, s * .15))            # his left foot on the -z side
empty('mark_step_1', (CX, FY, 0))
finish('kayak', angle=60)
