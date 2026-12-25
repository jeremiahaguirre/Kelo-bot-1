# The 4WD articulated farm tractor (js/farmmodels.js farmTractorModel(true), sizes in TRACTOR4WD_DIM).
# blender -b --python tools/blender/vehicles/tractor4wd.py  ->  assets/models/vehicles/tractor4wd.glb
#
# Reference: John Deere 9R 490 (a dealer sheet, read through a web search with tractordata.com, 2026-12-15): wheelbase
# 3.912 m, 7.945 m long with the front weights (8.427 m with the hitch), 710/70R42 tyres (2.06 m across). The 9R 540 on
# the same frame: 3.74 m to the cab top, 4.40 m minimum width over the tyres (here duals: inner +-1.07, outer +-1.845,
# 0.71 m wide). Cab floor 2.1 m, seat cushion 2.55 m, roof underside 3.63 m: adult Kelo (about 1.03 m seated) fits.
# Every tyre is its own wheel node on the drawn one's pivot; the hitch point is the drawbar's pin (-4.08, 0.6).
import os, sys
# What it is made of (looks: look.py, farmkit.py; shapes est. from pictures of the 9R): two frames on the articulation joint with their steering rams,
# the long hood with screens, lamps and grille, slab weights, duals with a dished outer rim, curved mudguards over the inner tyres, the cab on its
# mounts with door, landing, steps and rails, tanks, the linkage, couplers, PTO and drawbar behind.
# The driver's place (CommandView III, est. from photos; no dimensioned sheet): the seat on the centre line, a tilting wheel on a pedestal, the clutch left of
# the column, brake and foot throttle right of it; the CommandARM on the right with the transmission lever at its front, the hand throttle and four
# hydraulic levers behind it, the main display on an arm, the corner-post display, a trainer seat on the left. H-point 0.10 m over the cushion.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmkit import *

colour('paint_teal', 0x1d6a86, .15, .32); colour('paint_teal_dark', 0x154d62, .15, .4); colour('rim_cream', 0xe7dcc0, .2, .4); colour('chassis_dark', 0x262b30, 0, .65)
body = begin(); glass(0x9fc4d8, .30)
P, P2, C_, D, B, S, I = 'paint_teal', 'paint_teal_dark', 'rim_cream', 'chassis_dark', 'black', 'steel', 'console_grey'
SAME['frame_dark'] = D
AX, R, TW, DZ = 1.956, 1.03, .71, (1.07, 1.845); FRONT, HX, HY = 4.345, -4.08, .6; FLOOR, CUSH, ROOF, ROOFTOP = 2.1, 2.55, 3.63, 3.74
# --- Eight tyres on the drawn pivots: the inner ones show tread and inner wall, the outer ones the dished rim; axles, frames, the joint
for ax, an in ((AX, 'F'), (-AX, 'R')):
    for s, sn in ((-1, 'L'), (1, 'R')):
        for o, on_ in zip(DZ, ('1', '2')):
            with on(empty('wheel_%s%s%s' % (an, sn, on_), (ax, R, s*o))):
                if on_ == '2': ag_wheel(R, TW, .56, 12, 21, side=s, nuts=7, dish=-.25, straight=True); cyl((0, 0, -s*.42), (0, 0, 0), .19, C_, seg=14, cap=False)
                else: ag_wheel(R, TW, .56, 10, 18, side=-s, nuts=0, dish=.10, plain=True); cyl((0, 0, -s*.40), (0, 0, s*.38), .17, D, seg=12)
    box(ax-.20, ax+.20, .84, 1.24, -.62, .62, D, .03); lathe([(.30, -.22), (.33, -.12), (.33, .12), (.30, .22)], D, x=ax, y=R, seg=18)
    for s in both(): lathe([(.21, .55), (.21, .68), (.17, .72)], D, x=ax, y=R, seg=14)
loft([[(x, a, -w), (x, a, w), (x, b, w), (x, b, -w)] for x, a, b, w in ((.42, .98, 1.46, .34), (.9, .90, 1.46, .44), (3.95, .92, 1.44, .44))], D, b=.02)
loft([[(x, a, -w), (x, a, w), (x, b, w), (x, b, -w)] for x, a, b, w in ((-.40, 1.0, 1.72, .30), (-.95, .92, 1.90, .52), (-3.35, .92, 1.90, .52))], P2, b=.02)
for y in (1.08, 1.60): prism([(-.45, -.26), (.02, -.14), (.12, -.06), (.12, .06), (.02, .14), (-.45, .26)], y-.035, y+.035, D, 'y', .006)
box(-.05, .50, 1.20, 1.46, -.12, .12, D, .01); cyl((.02, 1.0, 0), (.02, 1.68, 0), .075, S, seg=12)
for s in both():
    ram((-.72, 1.34, .52), (.72, 1.30, .50), .055, .55); box(-.80, -.62, 1.24, 1.44, .44, .56, D, 0); box(.62, .80, 1.20, 1.40, .40, .55, D, 0)
    for k in (0, 1): hose([(-.85, 1.62, .34-k*.06), (-.4, 1.52, .42-k*.06), (.1, 1.48, .36-k*.06), (.55, 1.42, .32-k*.06)], .018, n=2)

# --- The hood: joints, screens, band and lettering, nose with grille and lamps, the weights, the stack and the air cleaner
sec = lambda x, h, w, lo, r=.13: [(x, lo, -w), (x, h-r, -w), (x, h-r*.3, -w+r*.3), (x, h, -w+r*1.1), (x, h, w-r*1.1), (x, h-r*.3, w-r*.3), (x, h-r, w), (x, lo, w)]
loft([sec(.56, 2.57, .65, 1.40), sec(1.6, 2.56, .65, 1.40), sec(3.2, 2.50, .625, 1.42), sec(3.78, 2.44, .60, 1.46), sec(3.95, 2.40, .585, 1.50)], P)
loft([sec(3.93, 2.375, .57, 1.50), sec(4.08, 2.30, .545, 1.50), sec(4.165, 2.16, .51, 1.52, .08)], D)
hw = lambda x: .65 if x < 1.6 else .65 - (x-1.6)*.0156 if x < 3.2 else .625 - (x-3.2)*.043
for s in both():
    for x0, x1 in ((2.62, 3.20), (3.27, 3.82)):
        a = math.degrees(math.atan2(hw(x0)-hw(x1), x1-x0))
        with at((x0+x1)/2, 1.86, (hw(x0)+hw(x1))/2+.001, ry=a):
            door(x1-x0, .66, P, hinge=0, latch=x0 < 3, t=.008)
            with at(0, 0, .006): louvre((x1-x0)*.78, .50, 9, D)
    with wall(.86, 2.02, .65): door(.44, .56, P, hinge=0, t=.008)
    loft([[(x, 2.255, hw(x)-.004), (x, 2.305, hw(x)-.004), (x, 2.305, hw(x)+.005), (x, 2.255, hw(x)+.005)] for x in (.58, 1.6, 3.2, 3.76)], C_)
    with at(3.02, 2.365, hw(3.02)-.0005, ry=.9): text('KELO', .10, 'decal_white')
    with at(4.13, 2.17, .36, ry=-14), wall(.012, 0, 0, 'x'): box(-.17, .14, -.065, .055, -.06, .012, B, .006); box(-.155, -.01, -.052, .042, .008, .020, 'lamp_white', .004); box(.01, .125, -.052, .042, .008, .020, 'lamp_white', .004)
with wall(4.165, 1.80, 0, 'x'): mesh_grille(.84, .46, 11, 6, D)
with wall(4.150, 2.19, 0, 'x'): box(-.07, .07, -.05, .05, -.06, .008, C_, 0)
box(3.85, 4.14, .96, 1.52, -.40, .40, D, .02); box(4.08, 4.17, 1.0, 1.42, -.70, .70, D, .01)
for i in range(7): z = (i-3)*.205; prism([(4.13, .96), (4.27, .92), (4.33, .97), (FRONT, 1.06), (FRONT, 1.42), (4.31, 1.50), (4.15, 1.52), (4.11, 1.46)], z-.088, z+.088, D, b=0)
exhaust(1.0, 2.50, .55, 1.09, .075, 'exhaust_steel'); box(.90, 1.10, 2.44, 2.56, .47, .63, D, 0)
lathe([(.09, 2.46), (.09, 2.95), (.14, 2.97), (.145, 3.16), (.11, 3.22), (0, 3.24)], D, 'y', 1.0, 0, -.50, 16, cap=False)
for z in (-.24, .24):
    with at(2.1, 2.5425, z, rz=-2.1), wall(0, 0, 0, 'y'): louvre(.20, .8, 4, D)

# --- Mudguards over the inner duals; tanks and deck behind the cab, lamps, the linkage, couplers, PTO, drawbar
for s in both():
    arc_fender(AX, R, 1.10, 38, 142, .645, 1.47, P, 9); arc_fender(-AX, R, 1.10, 30, 146, .92, 1.47, P, 10)
    for x, k in ((AX-.55, 1), (AX+.55, 1)): prism([(.44, 1.30), (.64, 1.40), (.70, 1.96), (.64, 1.96), (.60, 1.46), (.44, 1.40)], x-.03, x+.03, D, 'x', b=0)
    for x in (-AX-.55, -AX+.55): prism([(.50, 1.62), (.96, 1.92), (.96, 1.99), (.50, 1.74)], x-.03, x+.03, D, 'x', b=0)
    with wall(-AX-.93, 1.62, 1.18, '-x'): box(-.19, .19, -.075, .075, -.06, .02, B, 0); box(-.17, -.01, -.055, .055, .018, .032, 'lamp_red', 0); box(.01, .17, -.055, .055, .018, .032, 'lamp_amber', 0)
    with wall(-2.3, 2.03, .741): info(.18, .10)
prism([(-1.42, 1.84), (-3.32, 1.84), (-3.42, 1.94), (-3.42, 2.20), (-3.30, 2.30), (-1.60, 2.34), (-1.42, 2.28)], -.74, .74, P, b=.035, seg=2)
for x in (-1.95, -2.75): box(x-.035, x+.035, 1.83, 2.350, -.755, .755, D, 0)
lathe([(.09, 2.29), (.09, 2.345), (.07, 2.365), (0, 2.365)], S, 'y', -3.0, 0, .45, 14, cap=False)
for i in range(5): box(-2.62+i*.12, -2.54+i*.12, 2.315, 2.332, -.45, .45, S, 0)
box(-3.60, -3.30, .84, 1.74, -.42, .42, D, .02)
with wall(-3.42, 2.07, 0, '-x'): flat([(-.17, -.12, .003), (.17, -.12, .003), (.03, .12, .003), (-.03, .12, .003)], 'decal_red'); flat([(-.12, -.095, .0045), (.12, -.095, .0045), (0, .085, .0045)], 'lamp_amber')
linkage(-3.58, -3.99, .74, .30, .47, 1.42, D)
for i in range(5):
    for y in (1.14, 1.24): cyl((-3.59, y, -.20+i*.10), (-3.65, y, -.20+i*.10), .026, ('knob_red', 'bit_steel', 'bit_green', 'lever_yellow', 'bit_steel')[i], seg=8)
cyl((-3.58, .95, 0), (-3.82, .95, 0), .028, S, seg=8); prism([(-.15, .88), (-.15, 1.08), (.15, 1.08), (.15, .88), (.133, .88), (.133, 1.063), (-.133, 1.063), (-.133, .88)], -3.84, -3.58, 'lever_yellow', 'x', b=0)
box(HX, -2.9, HY-.04, HY+.04, -.09, .09, D, .006); box(-3.40, -3.05, HY-.05, .95, -.16, .16, D, .01); box(HX, HX+.22, HY+.13, HY+.17, -.09, .09, D, 0); box(HX+.17, HX+.25, HY-.04, HY+.17, -.09, .09, D, 0); cyl((HX+.06, HY-.09, 0), (HX+.06, HY+.22, 0), .025, S); cyl((HX+.06, HY+.21, 0), (HX+.06, HY+.235, 0), .042, S)

# --- The cab on its mounts: floor, posts, the curved front glass, the door left, back and right glass, the roof, mirrors, landing, steps and rails
X0, X1, Z1 = -1.27, .47, .85; DH, DL = -.90, -.335      # (the door: hinged at DH, its back edge, shut at DL)
box(-1.34, .54, FLOOR-.20, FLOOR, -.86, .86, D, .012); box(X0+.06, X1-.05, FLOOR-.002, FLOOR+.006, -.79, .79, 'rubber', 0)
for s in both():
    cyl((-1.05, 1.72, .42), (-1.05, FLOOR-.18, .42), .08, 'rubber', seg=12); cyl((.62-.30, 1.42, .30), (.62-.30, FLOOR-.18, .30), .07, 'rubber', seg=10)
xf = lambda z: X1 + .015 + .07*(1 - (z/.82)**2); ZG = [-.80 + 1.60*i/8 for i in range(9)]
cells([[(xf(z), y, z) for y in (FLOOR+.03, ROOF-.02)] for z in ZG], lambda i, j: 'glass', lambda q: (1, 0, 0))
for y0, y1 in ((FLOOR-.0, FLOOR+.05), (ROOF-.05, ROOF+.01)): loft([[(xf(z)-.016, y0, z), (xf(z)+.014, y0, z), (xf(z)+.014, y1, z), (xf(z)-.016, y1, z)] for z in ZG], B)
for s in both():
    for x in (X0, X1): box(x-.038, x+.038, FLOOR-.01, ROOF+.01, .79, .866, B, .014)
    zd = .842
    for a, b, c, d in (*(((-.625, -.580, FLOOR+.02, ROOF-.0),) if s > 0 else ((DH-.045, DH-.004, FLOOR+.02, ROOF), (DL+.004, DL+.045, FLOOR+.02, ROOF))), (X1-.075, X1-.035, FLOOR+.02, ROOF), (X0+.03, X1-.03, ROOF-.05, ROOF), (X0+.03, X1-.03, FLOOR-.0, FLOOR+.05)): box(a, b, c, d, zd-.018, zd+.014, B, 0)
    for a, b in (((X0+.03, X1-.05),) if s > 0 else ((X0+.03, DH-.02), (DL+.02, X1-.05))): box(a, b, FLOOR+.04, ROOF-.04, zd-.004, zd+.002, 'glass', 0)
    for y in (2.40, 3.40): cyl((X1-.045, y-.06, zd+.022), (X1-.045, y+.06, zd+.022), .014, S, seg=6)
    mirror([(X1, ROOF-.04, .85), (X1+.03, ROOF-.04, 1.18), (X1+.03, ROOF-.20, 1.24)], .20, .36)
    for z in (.18, .46, .72):
        with wall(.605 if z < .7 else .585, ROOF+.052, z, 'x'): lamp(.17, .068, .050, b=0)
    for z in (.30, .66):
        with wall(-1.415, ROOF+.052, z, '-x'): lamp(.17, .068, .050, b=0)
    with wall(-1.40, ROOF+.052, .955, 'z'): box(-.05, .05, -.03, .03, -.03, .012, B, 0); box(-.04, .04, -.022, .022, .010, .024, 'lamp_amber', 0)
box(X0-.035, X0-.028, 2.44, ROOF-.04, -.80, .80, 'glass', 0); box(X0-.05, X0-.01, FLOOR, 2.44, -.80, .80, D, 0); box(X0-.012, X0-.002, FLOOR, 2.43, -.79, .79, I, 0)
for y0, y1 in ((2.42, 2.47), (ROOF-.05, ROOF)): box(X0-.045, X0-.005, y0, y1, -.80, .80, B, 0)
RO = [(-1.44, -.80), (-1.36, -.955), (.40, -.955), (.60, -.84), (.63, -.50), (.63, .50), (.60, .84), (.40, .955), (-1.36, .955), (-1.44, .80)]; mid = lambda k, y: [(-.40+(x+.40)*k, y, z*k) for x, z in RO]
loft([mid(.97, ROOF-.002), mid(1, ROOF+.015), mid(1, ROOF+.075), mid(.96, ROOF+.095)], P); loft([mid(.88, ROOF+.085), mid(.86, ROOFTOP-.006), mid(.78, ROOFTOP)], C_); box(X0+.05, X1-.04, ROOF-.016, ROOF, -.78, .78, I, 0)
rail([(xf(.10)+.012, ROOF-.03, .10), (xf(0)+.014, 2.85, -.22)], .008, B); rail([(xf(.1)+.008, 3.38, .14), (xf(-.3)+.010, 2.60, -.36)], .009, 'rubber'); cyl((xf(.1)-.0, ROOF-.04, .10), (xf(.1)+.03, ROOF-.04, .10), .02, B)
with on(empty('door', (DH, 0, -.842))):      # (js/boarding.js swings it open for him: he climbed in and out through the glass, BUG-504)
    W, lo, hi = DL-DH, FLOOR+.055, ROOF-.055
    for a, b, c, d in ((0, .035, lo, hi), (W-.035, W, lo, hi), (0, W, lo, lo+.05), (0, W, hi-.04, hi)): box(a, b, c, d, -.014, .014, B, 0)
    box(.02, W-.02, lo+.02, hi-.02, -.003, .003, 'glass', 0)
    for y in (2.40, 3.40): cyl((-.004, y-.06, -.020), (-.004, y+.06, -.020), .012, S, seg=6)
    # (a long upright handle, down to where he has it standing on the third step, 9 cm out so that his arm is clear of the glass; the rail inside at his shoulder's height, he draws it shut by it: js/cabdoors.js)
    for y in (2.38, 3.02): box(W-.150, W-.090, y-.03, y+.03, -.020, -.010, B, 0)
    rail([(W-.12, 2.38, -.014), (W-.12, 2.38, -.093), (W-.12, 3.02, -.093), (W-.12, 3.02, -.014)], .011, S, .03)
    rail([(.10, 3.00, .014), (.10, 3.00, .072), (W-.08, 3.00, .072), (W-.08, 3.00, .014)], .010, B, .02)
# (the landing is open over the steps, and they lean in: straight under one another he went up through each of them and through the landing)
LZ = [-1.72+i*.185 for i in range(5)]; LY = [.47+i*.3825 for i in range(5)]
for a, b in ((-1.02, -.81), (-.39, .20)): box(a, b, FLOOR-.05, FLOOR-.012, -1.12, -.85, D, 0)
box(-.81, -.39, FLOOR-.05, FLOOR-.012, -.875, -.85, D, 0)
for x in (-1.0, -.90, -.34, -.20, -.06, .08): box(x, x+.08, FLOOR-.013, FLOOR-.006, -1.10, -.87, S, 0)
for y, z in zip(LY, LZ): step(-.6, y, z, .38, .18)
for x in (-.796, -.404):
    e = [(y, z) for y, z in ((.43, -1.74), (2.0, -.98))]
    loft([[(x-.006, y, z-.03), (x+.006, y, z-.03), (x+.006, y, z+.03), (x-.006, y, z+.03)] for y, z in e], D)
    box(x-.006, x+.006, 1.86, FLOOR-.02, -.99, -.84, D, 0); box(x-.006, x+.006, 1.52, 1.86, -.92, -.84, D, 0)
rail([(-.97, FLOOR-.03, -1.10), (-.97, FLOOR+.92, -1.10), (-1.02, FLOOR+.98, -.98), (-1.24, FLOOR+.98, -.87)], .018, 'rim_cream', .08)
# (a rail on each side of the steps, leaning in with them, a hand on each: the front one stood upright over the top step, out of his reach
# from the ground and the lowest steps, and there was none for his other hand. The rear one ends under the door's sweep, js/kelo-cab.js KELO_GRAB_BARS)
RZ = lambda y: -1.746 + (y-1.1)*.45
rail([(-.402, .66, -1.62), (-.30, .74, -1.72), (-.30, 1.10, RZ(1.10)), (-.30, 3.0, RZ(3.0)), (-.30, 3.07, -.85)], .018, 'rim_cream', .06); box(-.315, -.285, FLOOR-.045, FLOOR-.015, RZ(2.07), -1.08, D, 0)
rail([(-.798, .66, -1.62), (-.83, .74, -1.72), (-.83, 1.10, RZ(1.10)), (-.83, 2.05, RZ(2.05)), (-.83, 2.07, -1.10)], .018, 'rim_cream', .05)

# --- The driver's place
HPX, HPY = -.57, CUSH + .1
seat(-.5, CUSH, 0, 'seat', w=.48, base=FLOOR-CUSH, back=.58)
with tag('seat'): box(-.90, -.80, CUSH+.56, CUSH+.79, -.15, .15, 'seat', .03)
box(-.86, -.80, CUSH+.15, CUSH+.57, -.375, -.285, 'seat_passenger', .015); box(-.85, -.79, CUSH-.13, CUSH+.19, -.355, -.305, B, 0); box(-.85, -.67, CUSH-.14, CUSH-.10, -.34, -.10, B, 0)      # (the armrest at the door, folded up: he gets in and out over that side)
with tag('console'):
    prism([(-.82, CUSH-.02), (-.80, CUSH+.17), (-.26, CUSH+.17), (-.19, CUSH+.13), (-.19, CUSH+.02), (-.40, CUSH-.05)], .295, .465, I, b=.014); box(-.62, -.40, FLOOR, CUSH-.03, .32, .44, D, .008)
    prism([(.08, FLOOR), (.32, FLOOR), (.29, FLOOR+.44), (.24, FLOOR+.50), (.11, FLOOR+.45)], -.11, .11, I, b=.014)
box(-.82, -.58, CUSH+.165, CUSH+.20, .32, .44, 'seat_passenger', .012)
WX, WY, RW = HPX + .46, HPY + .38, .19; A = math.radians(60)
sw = empty('ctl_steering', (WX, WY, 0), rz=-A)
with on(sw): steering(RW, .016, column=.18); cyl((.16, 0, 0), (.60, 0, 0), .030, B, seg=10); box(.03, .07, -.0, .09, -.06, .06, B, .01)
for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_'+nm, (0, RW*math.sin(math.radians(a)), RW*math.cos(math.radians(a))), parent=sw)
for nm, z0, z in (('clutch', -.10, -.165), ('brake', .10, .165)):
    bp = empty('ctl_'+nm, (.21, FLOOR+.32, z))
    with on(bp):
        cyl((0, 0, z0-z), (0, 0, .015 if z > 0 else -.015), .014, S, seg=8); cyl((0, 0, 0), (.05, -.16, 0), .010, S, seg=6)
        with at(.068, -.17, 0, rz=17): box(-.012, .008, -.045, .045, -.031, .031, 'rubber', 0); [box(-.0165, -.011, -.03+i*.03-.005, -.03+i*.03+.005, -.027, .027, 'rubber', 0) for i in range(3)]
    empty('mark_pedal_'+nm, (.055, -.17, 0), parent=bp)
th = empty('ctl_throttle', (.12, FLOOR+.02, .24), rz=.5)
with on(th): box(0, .2, .001, .022, -.027, .027, 'rubber', 0); [box(.03+k*.05, .045+k*.05, .021, .026, -.023, .023, 'rubber', 0) for k in range(4)]; box(-.02, .03, -.035, .006, -.022, .022, D, 0)
empty('mark_pedal_throttle', (.17, .03, 0), parent=th)
tl = empty('ctl_shift', (-.24, CUSH+.15, .38))
with on(tl): lathe([(.036, -.01), (.030, .022), (.012, .045)], 'bit_black', 'y', seg=8, cap=False); cyl((0, -.03, 0), (0, .08, 0), .010, 'bit_steel', seg=6); prism([(-.042, .072), (.05, .072), (.062, .10), (.050, .128), (-.034, .132), (-.050, .10)], -.026, .026, 'bit_black', b=.011); box(.015, .04, .126, .137, -.014, .014, 'lever_yellow', 0)
empty('mark_shift_grip', (.01, .1, 0), parent=tl)
with on(empty('ctl_hand_throttle', (-.36, CUSH+.17, .43))): box(-.015, .015, -.012, .050, -.014, .014, 'lever_yellow', 0)
for i in range(4):
    with on(empty('ctl_scv_%d' % (i+1), (-.43-i*.04, CUSH+.17, .35))): box(-.0075, .0075, -.012, .050, -.0125, .0125, ('knob_red', 'bit_steel', 'bit_green', 'lever_yellow')[i], 0)
empty('mark_scv_grip', (-.43, CUSH+.21, .35))
rail([(-.22, CUSH+.10, .46), (-.18, CUSH+.12, .52), (-.17, CUSH+.36, .54)], .016, B, .04)
with at(-.15, CUSH+.42, .54, ry=57): box(-.015, .015, -.10, .10, -.13, .13, B, .008); box(-.0175, -.0155, -.085, .085, -.115, .115, 'screen', 0)
box(.385, .455, 2.73, 2.97, .68, .80, I, .008); box(.381, .386, 2.77, 2.93, .70, .78, 'screen', 0)
box(-.38, -.02, CUSH-.09, CUSH-.01, -.80, -.49, 'seat_passenger', .02); box(-.35, -.05, CUSH-.04, CUSH+.40, -.812, -.765, 'seat_passenger', 0); box(-.32, -.08, FLOOR, CUSH-.08, -.76, -.58, D, 0)
box(-.55, -.25, ROOF-.10, ROOF-.012, -.25, .25, I, .012)
empty('mark_hpoint', (HPX, HPY, 0)); empty('mark_eye', (HPX+.07, HPY+.72, 0)); empty('mark_floor_heel', (HPX+.62, FLOOR, 0))
for i in range(5): empty('mark_step_%d' % (i+1), (-.6, LY[i], LZ[i]-.05))      # (the balls of his feet, on the outer half)
empty('mark_grab_L', (-.3, FLOOR+.4, RZ(FLOOR+.4))); empty('mark_door_L', (-.455, 2.42, -.935)); empty('hitch', (HX, HY, 0)); empty('seat', (-.5, CUSH-.3/1.6, 0))
apart('wheel and console', 'wheel', 'console'); apart('wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console')
finish('tractor4wd')
