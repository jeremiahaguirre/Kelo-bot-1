# The hot-air balloon (js/gearmodels.js hotAirBalloonModel, BALLOON_DIM).
# blender -b --python tools/blender/vehicles/balloon.py  ->  assets/models/vehicles/balloon.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cameron O-77, about 2,195 m³ (Cameron flight manual);
# 55 ft (16.8 m) across and 80 ft (24.4 m) tall (all-aero.com, an older listing). Shared with the drawn
# model (BALLOON_DIM): Cameron's Aristocrat 77/84 basket, 1.37 m long, 0.97 m wide, 1.195 m high
# (cameronballoons.co.uk); the burner 2.6 m up (est.); the envelope's mouth at 4.5 m and its crown at 24.4 m,
# 16.8 m across. 16 gores. The burner's flame stays the drawn one (js/flight.js scales it).
# The pilot's controls (est. from pictures): the blast valve lever under the burner (ctl_blast_valve), the red
# parachute-vent line hanging from the crown to the burner frame (ctl_vent_line); three fuel tanks in the corners.
# Anchors: where he stands, his eyes, the lever's and the line's grips, a toe hole and the rope handle over it on
# the outside of the long wall (how he climbs in).
# What it is made of (looks: look.py, est. from the makers' pictures): a hollow basket woven round its stakes, plywood floor on runners, leather
# round the rim and the lower edge, rope handles and toe holes; four padded poles; the double burner with its coils, cans, valves and hoses on a
# load frame; three tanks strapped into the corners with their taps; the instruments; sixteen wires up to the mouth; an envelope whose gores bulge
# between the load tapes, with the parachute valve in its crown.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

body = begin()
colour('wicker', 0xa8763f, 0, .95); colour('wicker_dark', 0x7c5230, 0, .95); colour('leather_rim', 0x5b3a1e, 0, .7); colour('floorboards', 0x9c7a4d, 0, .8)
colour('cable', 0x5b6470, .7, .4); colour('fabric_red', 0xdc2626, 0, .6); colour('fabric_yellow', 0xfacc15, 0, .6); colour('load_tape', 0xe5e7eb, 0, .7); colour('alu', 0xaab2bb, .85, .3)
colour('knob_brass', 0xc79a3a, 0, .35); colour('decal_line', 0xdc2626, 0, .6)
SAME.pop('alu', None); colour('grip_black', 0x15171a, 0, .8)
BL, BW, WALL, BURN, MOUTH = 1.37, .97, 1.195, 2.6, 4.5
PROF = [(1.6, 0), (2.6, 1.2), (5.5, 4.0), (7.6, 7.0), (8.4, 10.0), (8.1, 12.5), (6.6, 15.5), (3.6, 18.6), (.01, 19.9)]
hx, hz = BL/2, BW/2

# --- The basket's weave: round the rounded corners the withies pass before and behind the stakes, one row the other way from the next
def ringpts(inset, n):
    r = .10; a, b = hx - inset, hz - inset; L = [2*(b-r), math.pi/2*r, 2*(a-r), math.pi/2*r]*2; T = sum(L); out = []
    for i in range(n):
        s = T*i/n; k = 0
        while s >= L[k]: s -= L[k]; k += 1
        cx, cz = ((a-r, 0), (a-r, b-r), (0, b-r), (-a+r, b-r), (-a+r, 0), (-a+r, -b+r), (0, -b+r), (a-r, -b+r))[k]; q = (k//2)*math.pi/2
        if k % 2: u = q + s/r; p, nn = (cx + r*math.cos(u), cz + r*math.sin(u)), (math.cos(u), math.sin(u))
        else: nn = (math.cos(q), math.sin(q)); d = (-nn[1], nn[0]); m = s - L[k]/2; p = (nn[0]*a + d[0]*m if k in (0, 4) else d[0]*m, d[1]*m if k in (0, 4) else nn[1]*b)
        out.append((p, nn))
    return out
def weave(inset, n, rows, m, amp, y0=.001, y1=WALL):
    P = ringpts(inset, n); loft([[(p[0] + q[0]*amp*(1 if (i + j) % 2 else -1), y0 + (y1 - y0)*j/rows, p[1] + q[1]*amp*(1 if (i + j) % 2 else -1)) for i, (p, q) in enumerate(P)] for j in range(rows + 1)], m, cap=False)
weave(.004, 40, 1, 'wicker', 0); weave(.045, 32, 1, 'wicker', 0)
for y in (.32, .62, .92):                                    # (three bands of darker withies)
    P = ringpts(.004, 40); loft([[(p[0] + q[0]*d, y + e, p[1] + q[1]*d) for p, q in P] for d, e in ((-.004, -.040), (.004, -.034), (.004, .034), (-.004, .040))], 'wicker_dark', cap=False)
def band(inset, y, r, m, n=36, seg=8):
    Q = [Vector((p[0], y, p[1])) for p, _ in ringpts(inset, n)]; look_sweep(Q + [Q[0]], r, m, seg)
band(.022, WALL + .03, .045, 'leather_rim'); band(.022, .075, .030, 'leather_rim', 36, 6); band(.002, WALL - .028, .010, 'wicker_dark', 36, 5)
for s in (-1, 1):                                            # (stitching under the rim: loops of cord)
    for i in range(9): x = -.56 + i*.14; look_sweep([Vector((x, WALL + .01, s*(hz + .012))), Vector((x + .035, WALL - .045, s*(hz + .004))), Vector((x + .07, WALL + .01, s*(hz + .012)))], .005, 'wicker_dark', 4)
box(-hx+.04, hx-.04, .028, .05, -hz+.04, hz-.04, 'floorboards', 0)
for z in (-.36, 0, .36): box(-hx+.02, hx-.02, 0, .034, z-.03, z+.03, 'floorboards', .008)
for x in (-.40, 0, .40): flat([(x-.002, .0508, -hz+.05), (x-.002, .0508, hz-.05), (x+.002, .0508, hz-.05), (x+.002, .0508, -hz+.05)], 'wicker_dark')
# rope handles on their leather patches, the toe holes under them (on the outside of the long walls)
colour('hole', 0x2a1a0c, 0, 1)
for s in (1, -1):
    for x in ((.2, -.35) if s > 0 else (.35, -.35)):
        hose([(x-.15, WALL-.005, s*(hz+.012)), (x-.12, WALL-.032, s*(hz+.04)), (x, WALL-.036, s*(hz+.04)), (x+.12, WALL-.032, s*(hz+.04)), (x+.15, WALL-.005, s*(hz+.012))], .012, 'leather_rim', 6, 3)
        with wall(x, .35, s*(hz+.0005), 'z' if s > 0 else '-z'):
            box(-.085, .085, -.045, .045, -.02, .010, 'hole', .012); rail([(-.09, -.05, .008), (-.09, .05, .008), (.09, .05, .008), (.09, -.05, .008), (-.09, -.05, .008)], .011, 'leather_rim', .03, 6)
empty('mark_step_1', (.2, .31, hz + .05)); empty('mark_grab_1', (.2, WALL - .03, hz + .04))
# --- Three tanks strapped in the corners: domed ends, collar, tap, gauge
TANKS = ((-.47, -.27), (.47, -.27), (-.47, .27))
for x, z in TANKS:
    lathe([(.12, 0), (.155, .02), (.17, .07), (.17, .70), (.155, .755), (.10, .79), (.03, .80)], 'alu', 'y', x, .05, z, 18); lathe([(.105, .775), (.112, .775), (.112, .85), (.105, .85)], 'steel', 'y', x, .05, z, 14, cap=False)
    for h in (.22, .55): lathe([(.171, h), (.176, h), (.176, h+.04), (.171, h+.04)], 'bit_black', 'y', x, .05, z, 18, cap=False); sx, sz = math.copysign(1, x), math.copysign(1, z); box(min(x, sx*(hx-.03)), max(x, sx*(hx-.03)), .055+h, .085+h, z-.02, z+.02, 'bit_black', 0)
    cyl((x, .84, z), (x, .90, z), .016, 'knob_brass', seg=8); cyl((x-.03, .885, z), (x+.05, .885, z), .010, 'knob_brass', seg=6); lathe([(0, .90), (.028, .90), (.028, .915), (0, .92)], 'knob_red', 'y', x, 0, z, 10); cyl((x, .885, z), (x, .885, z+.055), .022, 'decal_white', seg=10); lathe([(.024, .035), (.026, .056), (.022, .058)], 'bit_black', 'z', x, .885, z, 10, cap=False)
# --- Four poles in their padded covers, the load frame, a karabiner at each corner, the wires to the mouth's sixteen tapes
N = 16; F = .3
for sx in (-1, 1):
    for sz in (-1, 1):
        a, c = Vector((sx*hx*.93, WALL+.02, sz*hz*.90)), Vector((sx*F, BURN-.11, sz*F)); cyl(a, c, .020, 'alu', seg=8); cyl(a.lerp(c, .02), a.lerp(c, .90), .032, 'leather_rim', seg=8)
        cyl(a.lerp(c, .02), a.lerp(c, .035), .036, 'bit_black', seg=8); lathe([(.024, -.008), (.034, -.008), (.034, .008), (.024, .008)], 'steel', 'x', sx*F, BURN-.04, sz*F, 10, ring=True); cyl((sx*F, BURN-.13, sz*F), (sx*F, BURN-.05, sz*F), .024, 'steel', seg=8)
        look_sweep([Vector((sx*hx*.96, .06, sz*hz*.90)), Vector((sx*hx*.945, WALL, sz*hz*.90)), Vector((sx*F*1.10, BURN-.11, sz*F*1.10)), Vector((sx*F, BURN-.02, sz*F))], .006, 'cable', 4)
for i in range(N):
    a = 2*math.pi*(i + .5)/N; x, z = 1.585*math.cos(a), 1.585*math.sin(a); look_sweep([Vector((math.copysign(F, x if abs(x) > 1e-6 else 1), BURN-.015, math.copysign(F, z if abs(z) > 1e-6 else 1))), Vector((x, MOUTH + .02, z))], .0045, 'cable', 3)
Fr = [(F, F), (F, -F), (-F, -F), (-F, F)]
for i in range(4): (a, b), (c, d) = Fr[i], Fr[(i+1) % 4]; cyl((a, BURN-.12, b), (c, BURN-.12, d), .020, 'steel', seg=8)
for z in (-.10, .10): cyl((-F, BURN-.12, z), (F, BURN-.12, z), .014, 'steel', seg=8)
# --- The double burner: can, vaporising coils, jet ring, pilot light, valve blocks; the hoses down the poles to the tanks
for s in (-1, 1):
    x = s*.15; lathe([(.10, -.10), (.125, -.06), (.135, .20), (.128, .20), (.118, -.05), (.10, -.10)], 'alu', 'y', x, BURN, 0, 18, cap=False)
    Q = [Vector((x + .110*math.cos(t), BURN - .035 + .044*t/(2*math.pi), .110*math.sin(t))) for t in [2*math.pi*k/9 for k in range(41)]]; look_sweep(Q, .0095, 'steel', 5)
    lathe([(.04, .02), (.06, .02), (.06, .036), (.04, .036)], 'knob_brass', 'y', x, BURN, 0, 12, ring=True); cyl((x, BURN-.12, 0), (x, BURN+.03, 0), .016, 'steel', seg=8); [cyl((x, BURN+.026, 0), (x + .055*math.cos(a), BURN+.026, .055*math.sin(a)), .006, 'steel', seg=5) for a in (0, 2.09, 4.19)]
    for a in (.8, 2.4, 3.9, 5.5): cyl((x + .10*math.cos(a), BURN-.12, .10*math.sin(a)), (x + .115*math.cos(a), BURN-.04, .115*math.sin(a)), .008, 'steel', seg=5)
    box(x-.045, x+.045, BURN-.185, BURN-.105, -.105, .105, 'steel', .010); cyl((x, BURN-.11, -.115), (x, BURN-.11, .115), .02, 'steel', seg=8); cyl((x, BURN-.15, -.10), (x, BURN-.15, .10), .012, 'knob_brass', seg=6); lathe([(0, 0), (.018, 0), (.018, .025), (0, .028)], 'knob_red' if s > 0 else 'lever_yellow', 'z', x, BURN-.15, -.125, 8)
    tx, tz = TANKS[0 if s < 0 else 1]; hose([(x, BURN-.15, -.09), (s*.24, BURN-.32, -.24), (s*.42, 1.90, -.33), (s*.60, WALL+.10, -.40), (s*.56, 1.0, -.34), (tx + .04, .885, tz)], .011, 'rubber', 6, 4)
hose([(-.42, .885, .27), (-.52, .98, .10), (-.52, .98, -.08), (-.44, .885, -.27)], .011, 'rubber', 6, 4)
# the blast valve: a lever under the burner, hinged at the frame; pulled it opens; a long pull handle, its grip 1.15 m up, where he reaches it (at 2.05 m his hand was 60 cm short of it); it hangs 38 cm out from the middle of his head, clear of every skin's ears (tests/skin-cab.test.js)
box(.02, .16, BURN-.17, BURN-.13, .02, .235, 'steel', .008)
bv = empty('ctl_blast_valve', (.05, BURN - .15, .22))
with on(bv): cyl((0, .012, 0), (.11, -.37, .105), .010, 'steel', seg=8); cyl((-.0, 0, -.022), (0, 0, .022), .016, 'steel', seg=8); cyl((.11, -.36, .105), (.11, -1.22, .105), .007, 'steel', seg=6); lathe([(.010, -1.38), (.021, -1.375), (.024, -1.34), (.021, -1.30), (.024, -1.27), (.012, -1.21)], 'grip_black', 'y', .11, 0, .105, 10)
empty('mark_blast_grip', (.11, -1.30, .105), parent=bv)
# the parachute vent's red line: from the crown down the envelope's middle, tied off at the burner frame, its loose end by the pilot
vl = empty('ctl_vent_line', (-.3, BURN - .12, -.3))
with on(vl):
    look_sweep([Vector((0, .0, 0)), Vector((.3, MOUTH + PROF[-1][1] - .02 - (BURN - .12), .3))], .006, 'decal_line', 4); look_sweep([Vector((0, 0, 0)), Vector((.008, -.5, .02)), Vector((.02, -1.05, .04))], .008, 'decal_line', 5); ball(.02, -1.06, .04, .02, 'decal_line', 8)
empty('mark_vent_grip', (.02, -1.0, .04), parent=vl)
# --- The instruments on the rim: altimeter, climb, envelope heat; the extinguisher and a map bag on the wall
with at(.0, WALL + .08, -hz + .02): box(-.13, .13, -.05, .09, -.02, .03, 'bit_black', .012); [lathe([(0, .030), (.032, .030), (.034, .035), (.032, .036), (0, .034)], c, 'z', x, .03, 0, 12) for x, c in ((-.075, 'decal_white'), (0, 'decal_white'), (.075, 'screen'))]; [box(x-.002, x+.002, .03, .055, .0365, .038, 'decal_red', 0) for x in (-.075, 0)]; box(-.10, .10, -.10, -.03, -.03, .0, 'bit_black', .004)
extinguisher(.58, .30, .30); box(.52, .655, .34, .40, .26, .34, 'bit_black', 0)
box(-.02, .24, .45, .75, hz-.075, hz-.04, 'leather_rim', .012); box(-.03, .25, .66, .77, hz-.082, hz-.05, 'leather_rim', .010)

# --- The envelope: each gore bulges between its load tapes; the profile drawn smooth through its points; cross tapes; the crown with the
# parachute valve lying inside its ring
def smooth(P, k):
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i-1)], P[i], P[i+1], P[min(len(P)-1, i+2)]
        for j in range(k): t = j/k; out.append(tuple(.5*((2*b[q]) + (c[q]-a[q])*t + (2*a[q]-5*b[q]+4*c[q]-d[q])*t*t + (3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in (0, 1)))
    return out + [P[-1]]
R2 = [(min(r, 8.4), y) for r, y in smooth(PROF, 3)]; ST = 4
def rad(r, k): return min(8.4, r*1.001) * (1 - .022*(1 - math.sin(math.pi*k/ST)) * min(1, r/3))
for i in range(N):
    A = [2*math.pi*(i - .5 + k/ST)/N for k in range(ST + 1)]
    loft([[(rad(r, k)*math.cos(a), MOUTH + y, rad(r, k)*math.sin(a)) for k, a in enumerate(A)] for r, y in R2], 'fabric_red' if i % 2 else 'fabric_yellow', cap=False, closed=False)
    a = A[0]; c, s = math.cos(a), math.sin(a); w = .035
    loft([[((rad(r, 0) + .014)*c + sgn*w*s, MOUTH + y, (rad(r, 0) + .014)*s - sgn*w*c) for sgn in (-1, 1)] for r, y in R2 if r > .3], 'load_tape', cap=False, closed=False)
for r, y in (R2[4], R2[17], R2[21]):                         # (the parachute's edge near the crown, two cross tapes)
    loft([[((rad(r, k % ST) + .012)*math.cos(2*math.pi*(k/ST - .5)/N), MOUTH + y + h, (rad(r, k % ST) + .012)*math.sin(2*math.pi*(k/ST - .5)/N)) for k in range(N*ST)] for h in (-.03, .03)], 'load_tape', cap=False)
lathe([(.09, .0), (.12, .0), (.12, .03), (.09, .03)], 'steel', 'y', 0, MOUTH + 19.88, 0, 14, ring=True); ball(0, MOUTH + 19.86, 0, .05, 'steel', 8)
# the skirt hangs from the mouth on its hem, a hoop in its lower edge
loft([[(q*math.cos(a), y, q*math.sin(a)) for a, q in ((2*math.pi*k/48, r*(1 - (.012 if k % 3 == 0 else 0))) for k in range(48))] for r, y in ((1.27, MOUTH-.88), (1.33, MOUTH-.60), (1.47, MOUTH-.28), (1.585, MOUTH+.02))], 'fabric_red', cap=False)
Q = [Vector((1.265*math.cos(2*math.pi*k/40), MOUTH-.88, 1.265*math.sin(2*math.pi*k/40))) for k in range(41)]; look_sweep(Q, .014, 'load_tape', 5)
Q = [Vector((1.585*math.cos(2*math.pi*k/40), MOUTH+.01, 1.585*math.sin(2*math.pi*k/40))) for k in range(41)]; look_sweep(Q, .022, 'load_tape', 5)

FLOOR = .05
empty('seat', (0, (.75 - .3) / 1.6, 0)); empty('mark_stand', (0, FLOOR, 0)); empty('mark_eye', (0, FLOOR + 1.62, 0))
finish('balloon', angle=55)
