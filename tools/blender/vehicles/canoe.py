# The canoe (js/gearmodels.js canoeBoatModel, CANOE_DIM): an Old Town Discovery 158.
# blender -b --python tools/blender/vehicles/canoe.py  ->  assets/models/vehicles/canoe.glb
#
# Reference: Old Town Discovery 158 (Old Town / Johnson Outdoors listing; MEC; Paddling Magazine buyer's guide):
# 477.5 cm long, 90 cm (35.5 in) beam, 34 cm centre depth, 55 cm bow height, three-layer polyethylene, two web seats.
# Estimates (no published figure): rocker 3 cm, seat positions (stern -1.62 m, bow +1.45 m from the middle) and their
# height (0.27 m over the keel), the paddle (a 57 in / 1.45 m T-grip paddle, 50 x 20 cm blade), the draft (the keel
# 0.02 m under the model's origin, which floats 0.05 units under the water: js/vehicles.js) and the floor over the water
# line at floorY 0.07 m (so the lake does not show inside, as the rowboat's floorboards).
#
# Moving part: paddle (its origin the T-grip, rest = in Kelo's hands, blade in the water on his left (-z); the game
# lays it in the boat when parked: js/gearmodels.js rowboatOarPose). Paddling on the left, his right hand is the top
# hand: mark_grip_R on the T-grip, mark_grip_L (lower hand) 0.5 m down the shaft; both ride on it.
# Sides as every cab: the driver's left is -z (he faces +x, the bow), his right +z.
# Anchors: seat (Kelo's origin seated: the drawn userData.seat), mark_hpoint over the stern seat, mark_eye,
# mark_foot_L/R on the floor ahead of him, mark_step_1 where he steps in, mark_seat_bow on the bow seat.
# What it is made of (looks: look.py, est. from the maker's pictures): the moulded hull with its rounded stems, vinyl gunwales with
# their inner lip and screws, end decks with a carrying handle under them, two seats of webbing woven on an ash frame that hangs on bolts, the
# carved carrying yoke and a thwart; the paddle with its pear grip, tapering shaft and a blade with a spine.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import boatkit as bk

U = 1.6
D = bk.js_dim('CANOE_DIM')
body = begin()
colour('hull_green', 0x2f6b3a, 0, .5); colour('hull_inside', 0x3d7a48, 0, .7); colour('gunwale_vinyl', 0x1f2937, 0, .6); colour('seat_web', 0x111827, 0, .8); colour('thwart', 0xb98d58, 0, .55); colour('paddle_wood', 0xc8a06a, 0, .5); colour('floor', 0x3d7a48, 0, .8)
RK, DP, K, L2 = .17, 2.2, D['keel'], D['len']/2
P = lambda t, g, i=0: boat_point(bk, D, t, g, i, RK, DP)
sheer = lambda x: (lambda st: (K + st[2], st[1]))(bk.station(D, x/L2))

boat_skin(bk, D, 'hull_green', 0, False, RK, DP); boat_skin(bk, D, 'hull_inside', .006, True, RK, DP, 32, 14)
# the floor over the water line, drawn in at the stems as the hull is, with the grooves of its foam core
side = [(x, w*(1 - .5*max(0, abs(x)/L2 - .55)/.45)) for x, w in bk.floor_outline(D) if abs(x) < L2 - .36]
loft([[(x, D['floorY'] + h, z) for x, z in [(x, w) for x, w in side] + [(x, -w) for x, w in reversed(side)]] for h in (-.01, 0)], 'floor')
for z in (-.18, -.06, .06, .18): flat([(-1.25, D['floorY']+.0008, z-.004), (-1.25, D['floorY']+.0008, z+.004), (1.1, D['floorY']+.0008, z+.004), (1.1, D['floorY']+.0008, z-.004)], 'hull_green')
# --- The gunwales: a rounded rail over the edge, its inner lip, screws
for s in (1, -1):
    pts = [Vector(P(t, 0 if s > 0 else math.pi)) for t in boat_ts(36)]; look_sweep(pts, .018, 'gunwale_vinyl', 8)
    for x in [i*.3 - 2.1 for i in range(15)]:
        y, w = sheer(x); cyl((x, y - .012, s*(w + .012)), (x, y - .012, s*(w + .0205)), .005, 'bit_steel', seg=6)
# --- The end decks: a crowned plate between the gunwales, the handle through the hull under it, the skid plate on the forefoot
for e in (1, -1):
    R = []
    for i in range(6):
        t = e*(.90 + .099*i/5); y, w = sheer(t*L2); x = P(t, 0)[0]; R.append([(x, y + .016 + .012*math.cos(math.pi/2*u), w*u*.98) for u in (-1, -.6, 0, .6, 1)] + [(x, y + .004, w*u*.98) for u in (1, 0, -1)])
    loft(R, 'gunwale_vinyl'); x = e*.90*L2; y, w = sheer(x)
    rail([(x - e*.10, y - .055, -sheer(x - e*.10)[1] + .008), (x - e*.10, y - .075, -.05), (x - e*.10, y - .075, .05), (x - e*.10, y - .055, sheer(x - e*.10)[1] - .008)], .014, 'thwart', .05, 8)
    ball(e*(L2 - .012), K + D['bowH'] + .002, 0, .024, 'gunwale_vinyl', 10)
# --- The seats: ash rails bolted under the gunwales, webbing woven over the frame; the bow seat faces the same way
CUSH = K + D['seatY']
for x in (D['seatX'], D['bowSeatX']):
    y, w = sheer(x); wi = w*.93; f = .115
    for dx in (-f, f):
        yy, ww = sheer(x + dx); wo = min(ww - .020, boat_wide(bk, D, x + dx, CUSH - .045) - .013); box(x+dx-.018, x+dx+.018, CUSH-.030, CUSH-.004, -wo-.006, wo+.006, 'thwart', .006)
        for s in (1, -1): cyl((x+dx, CUSH-.036, s*wo), (x+dx, yy-.006, s*wo), .010, 'thwart', seg=8); cyl((x+dx, CUSH-.044, s*wo), (x+dx, CUSH-.034, s*wo), .010, 'bit_steel', seg=6)
    for s in (1, -1): box(x-f, x+f, CUSH-.028, CUSH-.006, s*.20-.016, s*.20+.016, 'thwart', .004)
    n = 7
    for i in range(n): u = -.165 + .33*i/(n-1); box(x-f-.021, x+f+.021, CUSH-.0065-(.0035 if i % 2 else 0), CUSH-(.0035 if i % 2 else 0), u-.021, u+.021, 'seat_web', .002)
    for i in range(5): u = x - .084 + .042*i; box(u-.017, u+.017, CUSH-.0055, CUSH-.0005, -.215, .215, 'seat_web', .002)
# --- The yoke, carved to lie on his shoulders, and the thwart behind the bow seat
y, w = sheer(0); w -= .012
R = []
for z, h, d in ((-w, .012, .035), (-w*.62, .012, .034), (-.17, .013, .055), (-.09, .012, .060), (0, .011, .038), (.09, .012, .060), (.17, .013, .055), (w*.62, .012, .034), (w, .012, .035)):
    c = .018 * math.exp(-(abs(z)-.0)**2/.012); R.append([(sx*d - (c if sx < 0 else -c*.2)*.6, y - .020 + sy*h, z) for sx, sy in ((-1, -.5), (-.7, -1), (.7, -1), (1, -.5), (1, .5), (.7, 1), (-.7, 1), (-1, .5))])
loft(R, 'thwart')
for tx in (0, .78):
    yy, ww = sheer(tx)
    if tx: box(tx-.024, tx+.024, yy-.032, yy-.010, -ww+.010, ww-.010, 'thwart', .007)
    for s in (1, -1): cyl((tx, yy-.03, s*(ww-.045)), (tx, yy-.004, s*(ww-.045)), .008, 'bit_steel', seg=6)

# --- The paddle, along its own x from the T-grip, turned to the stroke by the node's rest rotation (the axes of js/gearmodels.js paddleCanoeAxes)
d = Vector((.2, -1, -.6)).normalized(); width = d.cross(Vector((1, 0, 0))).normalized(); thick = width.cross(d).normalized()
m = [[d.x, thick.x, width.x], [d.y, thick.y, width.y], [d.z, thick.z, width.z]]
ry = math.asin(max(-1.0, min(1.0, m[0][2]))); rx, rz = math.atan2(-m[1][2], m[2][2]), math.atan2(-m[0][1], m[0][0])
paddle = empty('paddle', (D['seatX'] + .3, K + D['seatY'] + .6, -.1), rx=rx, ry=ry, rz=rz)
with on(paddle):
    LP, BL, BW = D['paddle'], D['blade'], D['bladeW']; el = lambda x, a, b, n=8: [(x, a*math.sin(2*math.pi*k/n), b*math.cos(2*math.pi*k/n)) for k in range(n)]
    # one piece: the grip, the neck, the oval shaft, its spine dying away down the blade
    loft([el(-.022, .006, .030), el(-.014, .013, .056), el(.002, .015, .060), el(.020, .013, .046), el(.05, .0135, .022), el(.10, .0145, .0155), el(.45, .015, .016), el(LP-BL-.05, .0145, .0155), el(LP-BL+.10, .013, .012), el(LP-BL+.32, .008, .006), el(LP-.05, .0045, .003)], 'paddle_wood')
    prof = [(-.02, .016), (.03, .028), (.09, .060), (.17, .088), (.26, .099), (.36, .100), (.43, .092), (.47, .072), (.492, .040), (.50, .008)]
    prof = [(a/.5*BL, b/.1*BW/2) for a, b in prof]; e = lambda i: .0045 if i < 9 else .003
    loft([[(LP-BL+a, 0, -b), (LP-BL+a, e(i), -b*.75), (LP-BL+a, e(i)*1.1, 0), (LP-BL+a, e(i), b*.75), (LP-BL+a, 0, b), (LP-BL+a, -e(i), b*.75), (LP-BL+a, -e(i)*1.1, 0), (LP-BL+a, -e(i), -b*.75)] for i, (a, b) in enumerate(prof)], 'paddle_wood')
empty('mark_grip_R', (0, 0, 0), paddle)       # top hand (his right) on the T-grip
empty('mark_grip_L', (.5, 0, 0), paddle)      # lower hand (his left) down the shaft, on the blade's side

# Kelo seated on the stern seat (the drawn userData.seat), facing the bow
SX, FY = D['seatX'], D['floorY']
empty('seat', (SX, CUSH - .3 / U, 0)); empty('mark_hpoint', (SX, CUSH + .1, 0)); empty('mark_eye', (SX + .03, CUSH + .1 + .72, 0))
for s, nm in ((-1, 'L'), (1, 'R')): empty('mark_foot_' + nm, (SX + .6, FY, s * .12))            # his left foot on the -z side
empty('mark_step_1', (SX + .8, FY, 0)); empty('mark_seat_bow', (D['bowSeatX'], CUSH, 0))
finish('canoe', angle=60)
