# The crawler dozer, a Cat D6 (2019 on) with the SU blade (js/heavymodels.js hvDozerModel, D6_DIM; the game uses it
# as rwDozerModel). blender -b --python tools/blender/vehicles/dozer.py  ->  assets/models/vehicles/dozer.glb
#
# Sizes (metres; 1.6 units a metre), Cat D6/D6 XE technical specifications (AEXQ2470, quoted from Cat dealer copies):
# track gauge 2.08 m, 2.69 m over the 610 mm shoes, 2.96 m of track on the ground, ground clearance 0.36 m, machine
# height 3.19 m (top of the cab), 5.44 m long with the SU blade and drawbar, SU blade 3.31 m wide. Estimates (from
# pictures): the blade's height (about 1.2 m), the elevated sprocket, the hood, the cab (floor 1.55 m, roof 2.99 m
# inside), the seat (cushion 1.88 m) and the controls.
# Every pivot is the drawn model's own (hvDozerModel scaled by D6_DIM.k 1.15): the blade on its push-arm trunnions
# (the game lifts it), the drive sprockets (they turn), the cab door hinged at its back pillar. The lift rams stay the
# drawn ones (they re-aim between the parts every frame).
# The operator's station (Cat D6, est. from pictures): the seat on the centre line between two armrest consoles,
# the steering/direction joystick on the left (ctl_steer), the blade joystick on the right (ctl_blade), the
# decelerator pedal and the brake pedal on the floor ahead (ctl_decel, ctl_brake), the display on the front post.
# His hands: mark_grip_L on the steering joystick's knob, mark_grip_R on the blade joystick's (they ride on them).
# What it is made of (looks: look.py; shapes est. from the maker's pictures): the chains of shoes on their links round idlers, rollers and the high
# sprocket (0.72 m across: at 0.92 m it stood in the fenders), the semi-U blade with its wings, ribs, bolted edges and braces, the push arms outside the
# tracks, the hood with its doors and cooler guard, the tank behind, the ROPS cab.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

colour('paint_yellow', 0xf2a900, .12, .38); colour('paint_yellow_cap', 0xf5b20c, .12, .35); colour('track', 0x3b3a39, .55, .6)
body = begin(); glass(0x9fb8cc, .30)
Y, YC, D, B, S, I, T = 'paint_yellow', 'paint_yellow_cap', 'frame_dark', 'black', 'steel', 'console_grey', 'track'
deg = math.radians; K = 1.15
TZ, SHOE = 1.04, .61; IX, IY, IR = 1.3*K, .34*K, .35; PX_, PY_, PR = -.82*K, 1.08*K, .36
X0, X1, Z1, Y0, Y1 = -1.42*K, -.16*K, .7*K, 1.35*K, 2.6*K      # the cab
SX, CUSH = -.8*K, 1.88; HX, HY = SX - .1, CUSH + .1; BH = 3.312/2

# --- Undercarriage: chain and shoes, idlers in their yokes, rollers, the roller frame, the drives behind the sprockets
for s in both():
    crawler(TZ, SHOE, [(IX, IY, IR), (PX_, PY_, PR), (-IX, IY, IR)], .203, None, t=.038, grouser=.045, m=T, gap=.05, chain=.40)
    for e in (-1, 1):
        lathe([(.12, TZ-.15), (.30, TZ-.15), (.322, TZ-.12), (.322, TZ+.12), (.30, TZ+.15), (.25, TZ+.15), (.22, TZ+.11), (.12, TZ+.09), (.12, TZ+.17), (0, TZ+.18)], D, x=e*IX, y=IY, seg=18, cap=False)
        for z in (TZ-.20, TZ+.165): prism([(e*1.02, .33), (e*1.02, .56), (e*(IX+.02), .47), (e*(IX+.07), .39), (e*(IX+.02), .32)], z, z+.035, Y, b=0)
    for i in range(7): x = -1.13 + i*.377; lathe([(.128, TZ-.13), (.128, TZ+.13), (.07, TZ+.15), (.06, TZ+.21), (0, TZ+.21)], S, x=x, y=.195, seg=8); box(x-.05, x+.05, .16, .35, TZ+.17, TZ+.20, D, 0); box(x-.05, x+.05, .16, .35, TZ-.20, TZ-.17, D, 0)
    prism([(-1.22, .33), (1.22, .33), (1.22, .54), (1.05, .66), (-.55, .70), (-1.05, .66), (-1.22, .54)], TZ-.20, TZ+.20, Y, b=.02)
    with wall(.62, .50, TZ+.20): door(.52, .20, Y, hinge=0, latch=False); bolts([(-.22, .06), (.22, .06), (-.22, -.06), (.22, -.06)], .014, h=.022)
    with wall(-.62, .50, TZ+.20): door(.60, .20, Y, hinge=0, latch=False); bolts([(-.26, .06), (.26, .06), (-.26, -.06), (.26, -.06)], .014, h=.022)
    lathe([(.085, TZ-.12), (.085, TZ+.12), (0, TZ+.13)], S, x=.42, y=1.022, seg=10); box(.36, .48, .66, .98, TZ-.17, TZ-.13, D, 0)      # the carrier roller on its post
    # the final drive in its housing between the frame and the sprocket, the support down to the pivot shaft
    lathe([(.30, .60), (.30, .74), (.27, .80), (.22, .84), (.22, TZ-.10)], Y, x=PX_, y=PY_, seg=20); prism([(-1.22, .62), (-.50, .62), (-.66, 1.15), (-1.20, 1.15)], .64, .72, Y, b=.01)
    lathe([(.12, .60), (.12, 1.18), (.09, 1.20), (.09, 1.33)], D, x=.15*K, y=.4*K, seg=14)      # the pivot shaft and the trunnion's pin on the frame
for nm, s in (('wheel_SL', -1), ('wheel_SR', 1)):
    with on(empty(nm, (PX_, PY_, s*TZ))), at(mirror=s < 0):
        n = 11; q = []
        for k in range(n):
            for f, r in ((-.32, .285), (-.12, .352), (.12, .352), (.32, .285)): a = 2*math.pi*(k+f)/n; q.append((r*math.cos(a), r*math.sin(a)))
        prism(q, -.045, .045, D, b=0)
        lathe([(.25, .04), (.25, .10), (.22, .13), (.13, .14), (.12, .19), (.10, .20), (0, .20)], Y, seg=20, cap=False); ring(.185, 10, .013, S, .135, .014); lathe([(.05, .195), (.045, .215), (0, .22)], S, seg=10, cap=False)

# --- The main frame, belly guards, the hood with its doors, the cooler's guard, lamps, stack, the mounts of the lift rams
prism([(-1.55, .60), (-1.30, .42), (1.45, .42), (1.85, .62), (1.86, 1.10), (-1.55, 1.42)], -.60, .60, D, b=.02)
for x in (-.75, .10, .95): box(x-.38, x+.38, .400, .425, -.50, .50, S, 0)
sec = lambda x, h, w, r=.12: [(x, 1.05, -w), (x, h-r, -w), (x, h-r*.3, -w+r*.35), (x, h, -w+r*1.1), (x, h, w-r*1.1), (x, h-r*.3, w-r*.35), (x, h-r, w), (x, 1.05, w)]
loft([sec(X1-.02, 2.265, .621), sec(.60, 2.255, .621), sec(1.55, 2.205, .60), sec(1.80, 2.16, .59)], Y)
loft([sec(1.79, 2.18, .605), sec(1.885, 2.165, .60)], D)
with wall(1.885, 1.60, 0, 'x'): mesh_grille(.98, .92, 9, 9, D)
for z in (-.36, 0, .36): prism([(1.88, 1.10), (1.935, 1.13), (1.935, 2.09), (1.88, 2.12)], z-.022, z+.022, Y, b=0)
for y in (1.13, 2.08): box(1.88, 1.935, y-.03, y+.03, -.54, .54, Y, .006)
with wall(1.935, 2.08, 0, 'x'): text('KELO 1', .042, 'decal_black')
for s in both():
    for x, w in ((.24, .74), (1.05, .70)):
        with wall(x, 1.52, .6215 if x < .6 else .611): door(w, .70, Y, hinge=-1 if x < .5 else 1)
        with wall(x, 1.62, .633 if x < .6 else .623): louvre(w*.66, .30, 6, D)
    with wall(1.05, 1.31, .6265): text('KD5', .15)
    with wall(.24, 1.32, .6355): sign(.10)
    with wall(-.158, 1.75, .6215): info(.05, .10)
    # the lift rams (drawn, js/heavymodels.js) hang here, their hoses
    box(1.36, 1.63, 1.74, 1.985, .585, .628, D, 0); lathe([(.075, .60), (.075, .70), (.05, .765), (0, .77)], D, x=1.495, y=1.863, seg=12)
    hose([(1.40, 1.96, .64), (1.22, 2.10, .64), (.95, 2.13, .634)], .014, n=3); box(.90, .98, 2.10, 2.16, .58, .645, D, 0)
    with wall(1.86, 2.165, .42, 'x'): box(-.10, .10, -.015, .01, -.10, .0, D, 0)
    with wall(1.80, 2.24, .42, 'x'): lamp(.17, .11, .07)
with wall(.80, 2.245, 0, 'y', rz=0): door(.70, .80, YC, hinge=0, latch=False, t=.012)
for z in (-.22, .22):
    with wall(.80, 2.257, z, 'y'): louvre(.5, .22, 5, D)
exhaust(1.2075, 2.21, .345, .60, .062, 'exhaust_steel')
lathe([(.075, 0), (.075, .08), (.125, .095), (.13, .17), (.105, .215), (0, .225)], B, 'y', 1.2075, 2.21, -.322, 14, cap=False)
# --- Fenders with their treads, the tank, lamps, the drawbar's frame
for s in both():
    box(-1.60, .17, 1.700, 1.732, .70, 1.36, Y, .006); box(-1.60, .17, 1.62, 1.705, 1.335, 1.36, Y, 0); box(-1.60, -1.575, 1.45, 1.705, .70, 1.36, Y, 0); box(-1.62, .02, 1.42, 1.72, .69, .735, D, 0)
    for i in range(8): box(-1.48+i*.20, -1.34+i*.20, 1.731, 1.7365, .90, 1.30, S, 0)
    for x in (-1.45, -.3, .12): prism([(.72, 1.50), (1.30, 1.70), (.72, 1.70)], x-.012, x+.012, D, 'x', b=0)
    with wall(-2.10, 1.60, .80, '-x'): lamp(.17, .11, .06)
    with wall(-2.10, 1.42, .80, '-x'): box(-.085, .085, -.045, .045, -.004, .022, 'lamp_red', 0)
    box(-1.66, -1.60, 1.10, 1.50, .30, .62, D, 0)
prism([(-1.68, .98), (-2.04, .98), (-2.10, 1.06), (-2.10, 1.68), (-2.02, 1.78), (-1.68, 1.78)], -.978, .978, Y, b=.035, seg=2)
for z in (-.55, .55): box(-2.112, -1.70, .965, 1.0, z-.03, z+.03, D, 0); box(-2.112, -2.095, .97, 1.72, z-.03, z+.03, D, 0)
lathe([(.075, 0), (.075, .03), (.06, .045), (0, .045)], S, 'y', -1.90, 1.778, -.70, 12, cap=False)
with wall(-2.10, 1.36, 0, '-x'): stripes(.55, .12, 6)
# (the right end of it is the hydraulic tank: on a D6N it is at the right rear corner (getmaintainx.com, its oil check, read through a web search, 2027-01-01). Gauge and filler on the back, est., he reads it standing behind)
hyd_tank('-x', (-2.10, 1.17, .69), (-2.10, 1.17, .40))
prism([(-1.52, .50), (-2.36, .52), (-2.40, .60), (-2.40, .90), (-2.30, .98), (-1.52, 1.12)], -.50, .50, D, b=.025); box(-2.5875, -2.30, .665, .705, -.13, .13, D, 0); box(-2.5875, -2.30, .765, .805, -.13, .13, D, 0); cyl((-2.50, .62, 0), (-2.50, .86, 0), .032, S); cyl((-2.50, .855, 0), (-2.50, .875, 0), .05, S)

# --- The cab: floor on mounts, posts, glass, back panel over the tank, roof with lamps; handholds; the door
box(X0-.02, X1+.02, Y0-.14, Y0, -Z1, Z1, D, .010); box(X0+.05, X1-.05, Y0-.002, Y0+.006, -Z1+.07, Z1-.07, 'rubber', 0)
XP = -.36
for s in both():
    for x in (X0+.03, X1-.03): box(x-.045, x+.045, Y0-.01, Y1+.02, Z1-.095, Z1, B, .012)
    box(XP-.025, XP+.025, Y0-.01, Y1+.02, Z1-.065, Z1-.005, B, .008); box(XP+.02, X1-.06, Y0+.04, Y1-.03, Z1-.040, Z1-.034, 'glass', 0)
    box(X0, X1, Y1-.05, Y1+.01, Z1-.06, Z1-.008, B, 0); box(XP, X1, Y0, Y0+.05, Z1-.06, Z1-.012, B, 0)
    rail([(X1-.02, 1.8025, Z1-.01), (X1-.02, 1.8025, .865), (X1-.02, 2.89, .865), (X1-.02, 2.89, Z1-.01)], .017, B, .05)
    mirror([(X1-.02, 2.86, .86), (X1+.09, 2.86, .89), (X1+.09, 2.70, .925)], .13, .26)
    with wall(X1+.17, Y1+.055, Z1-.13, 'x'): lamp(.15, .085, .05)
    with wall(X1+.17, Y1+.055, Z1-.36, 'x'): lamp(.15, .085, .05)
    with wall(X0-.11, Y1+.055, Z1-.13, '-x'): lamp(.15, .085, .05)
box(X0+.05, XP-.02, Y0+.04, Y1-.03, Z1-.040, Z1-.034, 'glass', 0); box(X0+.05, XP, Y0, Y0+.05, Z1-.06, Z1-.012, B, 0); box(-1.02, -.98, Y0, Y1, Z1-.055, Z1-.015, B, 0)
box(X1-.030, X1-.024, 2.24, Y1-.03, -Z1+.08, Z1-.08, 'glass', 0); box(X1-.05, X1-.005, Y0, 2.25, -Z1+.08, Z1-.08, I, 0); box(X1-.055, X1, Y1-.05, Y1, -Z1+.08, Z1-.08, B, 0); box(X1-.055, X1, 2.22, 2.28, -Z1+.08, Z1-.08, B, 0)
for s in both(): box(X1-.032, X1-.022, Y0+.05, 2.25, .625, Z1-.08, 'glass', 0)
box(X0+.005, X0+.045, Y0, 2.05, -Z1+.08, Z1-.08, Y, 0); box(X0+.044, X0+.055, Y0, 2.05, -Z1+.09, Z1-.09, I, 0); box(X0+.022, X0+.028, 2.04, Y1-.03, -Z1+.08, Z1-.08, 'glass', 0); box(X0, X0+.055, 2.03, 2.08, -Z1+.08, Z1-.08, B, 0); box(X0, X0+.055, Y1-.05, Y1, -Z1+.08, Z1-.08, B, 0)
RO = lambda k, y: [(X0-.11+k, y, -Z1-.08+k), (X1+.17-k, y, -Z1-.08+k), (X1+.17-k, y, Z1+.08-k), (X0-.11+k, y, Z1+.08-k)]
loft([RO(.03, Y1), RO(0, Y1+.02), RO(0, Y1+.10), RO(.05, Y1+.135)], Y); loft([RO(.10, Y1+.13), RO(.12, Y1+.18), RO(.20, Y1+.20)], YC); box(X0+.05, X1-.05, Y1-.014, Y1+.002, -Z1+.07, Z1-.07, I, 0)
lathe([(.055, 0), (.055, .03), (.045, .04)], B, 'y', X0+.17, Y1+.17, Z1-.2, 12); lathe([(.045, .035), (.045, .10), (.032, .135), (0, .14)], 'lamp_amber', 'y', X0+.17, Y1+.17, Z1-.2, 12, cap=False)
cyl((X1-.04, 2.32, .15), (X1+.015, 2.32, .15), .02, B); rail([(X1+.008, 2.32, .15), (X1+.008, 2.68, .02)], .007, B); rail([(X1-.018, 2.45, -.08), (X1-.018, 2.90, .10)], .008, 'rubber')
dr = empty('door', (X0+.05*K, 0, -Z1-.01*K)); dl = 1.18; HA = 1.5525 + (Y1-Y0)*.45
with on(dr):
    for x0, x1, y0, y1 in ((0, .05, Y0+.02, Y1-.02), (dl-.05, dl, Y0+.02, Y1-.02), (.04, dl-.04, Y1-.07, Y1-.02), (.04, dl-.04, Y0+.02, Y0+.08), (.04, dl-.04, 1.98, 2.025)): box(x0, x1, y0, y1, -.016, .016, B, .005)
    for y0, y1 in ((Y0+.07, 1.99), (2.015, Y1-.06)): box(.04, dl-.04, y0, y1, -.003, .003, 'glass', 0)
    rail([(.12, HA, -.012), (.12, HA, -.055), (dl-.10, HA, -.055), (dl-.10, HA, -.012)], .011, S, .02); box(.04, dl-.04, HA-.018, HA+.018, -.012, .012, B, 0)
    # (upright at the free edge, 9 cm out: he has it standing on the track; the rail inside at his shoulder's height, he draws it shut by it: js/cabdoors.js)
    rail([(1.076, 2.34, -.002), (1.076, 2.34, -.093), (1.076, 2.76, -.093), (1.076, 2.76, -.002)], .011, S, .012, seg=4, arc=1); rail([(.42, 2.60, .002), (.42, 2.60, .072), (1.02, 2.60, .072), (1.02, 2.60, .002)], .010, B, 0, seg=4)
    box(dl-.13, dl-.03, 2.06, 2.12, -.028, -.014, B, 0); box(dl-.12, dl-.06, 2.08, 2.10, -.044, -.026, S, 0); box(dl-.13, dl-.03, 2.06, 2.10, .012, .04, B, 0)
    for y in (1.78, 2.75): cyl((.0, y-.06, .012), (.0, y+.06, .012), .016, S, seg=8)
empty('mark_door_L', (.2, HA, -.06), parent=dr)

# --- Inside: the seat between its two armrest consoles, the joysticks, pedals, the dash with its display
seat(SX, CUSH, 0, 'seat', base=Y0-CUSH, back=.62)
for s in both():
    with tag('console'): prism([(SX-.16, CUSH-.13), (SX+.30, CUSH-.13), (SX+.36, CUSH-.02), (SX+.35, CUSH+.17), (SX+.18, CUSH+.19), (SX-.16, CUSH+.19)], .305, .455, I, b=.016)
    box(SX-.02, SX+.20, Y0, CUSH-.12, .32, .44, D, 0); box(SX-.15, SX+.17, CUSH+.185, CUSH+.245, .32, .44, 'seat_passenger', .018)
    for k in range(3): box(SX+.29, SX+.315, CUSH+.165, CUSH+.182, .33+k*.04, .35+k*.04, ('knob_red', 'bit_steel', 'lever_yellow')[k], 0)
for nm, s in (('steer', -1), ('blade', 1)):
    j = empty('ctl_'+nm, (SX+.24, CUSH+.19, s*.38))
    with on(j):
        lathe([(.040, -.012), (.034, .012), (.020, .022), (.026, .034), (.014, .05)], 'bit_black', 'y', seg=10, cap=False); cyl((0, -.03, 0), (0, .13, 0), .010, 'bit_steel', seg=6)
        prism([(-.024, .115), (.022, .115), (.028, .165), (.036, .20), (.010, .222), (-.024, .215), (-.030, .17)], -.021, .021, 'bit_black', b=.008); box(.0, .016, .215, .228, -.010, .010, 'lever_yellow', 0)
    empty('mark_%s_grip' % nm, (0, .17, 0), parent=j); empty('mark_grip_' + ('L' if s < 0 else 'R'), (0, .17, 0), parent=j)
for nm, z, w in (('decel', -.18, .08), ('brake', .12, .05)):
    pd = empty('ctl_'+nm, (HX+.8, Y0+.02, z), rz=.5)
    with on(pd): box(-.10, .10, .030, .050, -w, w, 'rubber', 0); [box(-.075+k*.045, -.060+k*.045, .049, .055, -w+.006, w-.006, 'rubber', 0) for k in range(4)]; box(-.10, -.055, -.012, .034, -.03, .03, D, 0)
    empty('mark_pedal_'+nm, (0, .06, 0), parent=pd)
with at(X1-.13, Y0+.92, Z1-.24, ry=22): box(-.016, .016, -.10, .10, -.13, .13, B, .008); box(-.0185, -.0165, -.085, .085, -.115, .115, 'screen', 0); box(.0, .12, -.03, .03, .0, .05, B, 0)
extinguisher(X0+.14, Y0, -.62); box(X0+.04, X0+.10, Y0+.2, Y0+.24, -.65, -.59, B, 0)

# --- The blade (the game lifts it on its trunnions): a rolled plate whose ends turn forward, ribs behind, edges and bits, the push arms, the braces
bl = empty('blade', (.15*K, .4*K, 0))
with on(bl):
    arc_ = lambda r, a: (3.25 + r*math.cos(deg(a)), .092 + r*math.sin(deg(a))); N = 9; AA = [138 + 74*i/N for i in range(N+1)]; W0 = 1.10
    fwd = lambda z: max(0, abs(z)-W0)*.235; ZZ = (-BH+.02, -W0, W0, BH-.02)
    loft([[(x+fwd(z), y, z) for x, y in [arc_(.93, a) for a in AA] + [arc_(.96, a) for a in AA[::-1]]] for z in ZZ], Y)
    loft([[(x+fwd(z), y, z) for x, y in ((2.455, .70), (2.575, .70), (2.575, .735), (2.455, .735))] for z in ZZ], Y)      # the top edge
    loft([[(x+fwd(z), y, z) for x, y in ((2.42, -.33), (2.445, -.35), (2.545, -.47), (2.52, -.48))] for z in ZZ], D)
    for i in range(12): z = -1.45 + i*2.9/11; x, y = 2.474, -.394; n_ = Vector((.77, .64)); nutp = (x+fwd(z), y, z); cyl(nutp, (nutp[0]+n_.x*.012, nutp[1]+n_.y*.012, z), .017, S, seg=6)
    for y0, y1 in ((-.32, -.20), (.18, .30)):
        for a, b in ((-BH+.10, -W0), (-W0, W0), (W0, BH-.10)): loft([[(x+fwd(z), y, z) for x, y in ((2.18, y0), (2.33, y0), (2.33, y1), (2.18, y1))] for z in (a, b)], Y)
    for z in (-1.02, -.40, .40, 1.02): prism([(2.36, -.36), (2.20, -.30), (2.20, .30), (2.36, .64)], z-.02, z+.02, Y, b=0)
    for s in both():
        e = fwd(BH); prism([(2.50+e, .73), (2.40+e, .70), (2.27+e, .30), (2.26+e, -.10), (2.40+e, -.42), (2.50+e, -.47), (2.548+e, -.47)], BH-.036, BH, Y, b=0)
        prism([(2.39+e, -.24), (2.52+e, -.24), (2.5505+e, -.47), (2.44+e, -.47)], BH-.10, BH-.002, D, b=0)
        # lugs for the lift rams (drawn: they end at 2.231, 0.483, +-0.667)
        for z in (.60, .72): prism([(2.17, .42), (2.36, .36), (2.40, .58), (2.25, .56), (2.17, .52)], z-.016, z+.016, D, b=0)
        cyl((2.231, .483, .575), (2.231, .483, .745), .034, S, seg=10)
        # the push arm outside the track, its eye on the trunnion, the lug on the blade, the tilt brace
        loft([[(x, y-h, 1.375), (x, y+h, 1.375), (x, y+h, 1.455), (x, y-h, 1.455)] for x, y, h in ((.10, 0, .09), (.60, .0, .115), (1.7, -.02, .115), (2.20, -.03, .09))], Y)
        lathe([(.15, 1.36), (.15, 1.47), (.12, 1.485), (0, 1.485)], Y, y=0, seg=18); ring_z = 1.485
        with at(0, 0, ring_z): ring(.09, 5, .013, S)
        box(2.14, 2.36, -.13, .07, 1.34, 1.49, D, 0); cyl((2.17, -.03, 1.31), (2.17, -.03, 1.52), .035, S, seg=10)
        ram((.95, .16, 1.415), (2.26, .56, 1.415), .055 if s > 0 else .05, .55); prism([(.82, .08), (1.08, .08), (1.0, .22), (.90, .22)], 1.375, 1.455, D, b=0); prism([(2.18, .50), (2.42, .44), (2.48, .64), (2.24, .64)], 1.375, 1.455, D, b=0)
        with wall(1.35, -.01, 1.455): text('KELO 1', .13)

empty('seat', (SX, CUSH-.3/1.6, 0)); empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.5, Y0, 0))
empty('mark_step_1', (1.0, .985, -TZ)); empty('mark_step_2', (-.12, 1.51*K+.01, -1.20)); empty('mark_step_3', (-.50, 1.51*K+.01, -1.02)); empty('mark_grab_L', (X1-.02, 2.75, -(Z1+.06)))
apart('seat and console', 'seat', 'console')
finish('dozer')
