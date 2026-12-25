# The motor grader, a Cat 140 (lever steer) (js/heavymodels.js hvGraderModel, CAT140_DIM; the game uses it as
# rwGraderModel). blender -b --python tools/blender/vehicles/grader.py  ->  assets/models/vehicles/grader.glb
#
# Sizes (metres; 1.6 units a metre), Cat 140 / 140 AWD technical specifications (quoted from Cat and dealer copies):
# front axle to mid tandem 6.123 m, tandem wheels 1.523 m apart, height to the top of the cab 3.308 m, 2.511 m over
# the front tyres, 10.1 m long push plate to ripper, moldboard 3.7 m (12 ft) x 610 mm, 14.0-24 tyres (1.32 m across).
# Estimates (from pictures): the engine module, the arch, the push plate (ahead of the front tyres), the ripper, the
# cab (floor 1.5 m, roof 3.15 m inside), the seat (cushion 2.0 m) and the controls.
# Every pivot is the drawn model's own: the front frame on the articulation joint (x -0.375) with the steered front
# wheels and the moldboard (resting turned 0.45 rad) on it, the two tandem axles (one node each, both sides), the cab
# door hinged at its back pillar. The lift rams stay the drawn ones.
# The operator's station (Cat 140 lever steer, est. from pictures): the seat on the centre line, a 15 in. wheel on
# the steering pedestal, four implement levers each side of it (ctl_lever_L1..4, R1..4), the inching, brake and
# throttle pedals (ctl_inch, ctl_brake, ctl_throttle).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
# What it is made of (looks: look.py, farmkit.py; shapes est. from the maker's pictures): the bent box beam that rises ahead of the cab (it passes
# under the cab's floor: it stood in the front glass before), the drawbar on its ball, the toothed circle with its drive, the moldboard on its slide
# rails with bolted edges, the leaning front axle, the engine module with doors and cooler, the ripper on its parallel arms, the cab.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmkit import *

colour('paint_yellow', 0xf2a900, .12, .38); colour('paint_yellow_cap', 0xf5b20c, .12, .35); colour('rim_yellow', 0xe8a000, .2, .4)
body = begin(); glass(0x9fb8cc, .30)
Y, YC, D, B, S, I = 'paint_yellow', 'paint_yellow_cap', 'frame_dark', 'black', 'steel', 'iron'
SAME['iron'] = D
deg = math.radians
PIV = -.375; FSC = (3.523 + .375)/(4.45 + .375)
FA, TM, TS, TR, TW = 3.523, -2.6, 1.523, .66, .37; GZ = (2.511 - TW)/2; MB = 3.658
X0, X1, Z1, Y0, Y1, FT = -1.55, .3, .78, 1.5, 3.15, .22      # the cab (its front glass leans out at the bottom)
SX, CUSH = -.75, 2.0; HX, HY = SX - .1, CUSH + .1
fx = lambda x: (x - PIV)*FSC                                 # a drawn front-frame x -> the front node's
gx = lambda y: X1 + FT*(Y1 - y)/(Y1 - Y0)                    # the front glass at height y

# --- The two tandem axles (one node each, both sides' tyres), their chain housings, the frame
for nm, x in (('wheel_R1', TM + TS/2), ('wheel_R2', TM - TS/2)):
    with on(empty(nm, (x, TR, 0))):
        for s in both():
            with at(0, 0, GZ): ag_wheel(TR, TW, .335, 10, 16, "rim_yellow", bar=.032, dish=.30, plain=True, nuts=7)
        cyl((0, 0, -GZ+.1), (0, 0, GZ-.1), .075, S, seg=10)
for s in both():
    prism([(TM-1.04, .60), (TM-.94, .47), (TM+.94, .47), (TM+1.04, .60), (TM+1.04, .80), (TM+.90, .93), (TM+.30, .96), (TM-.30, .96), (TM-.90, .93), (TM-1.04, .80)], .62, .82, Y, b=.02)
    for x in (TM-TS/2, TM+TS/2):
        lathe([(.17, .81), (.17, .845), (.15, .855), (.0, .855)], D, x=x, y=TR, seg=11, cap=False)
        with at(x, TR, .845): ring(.155, 6, .011, S)
    lathe([(.24, .42), (.24, .63)], D, x=TM, y=.74, seg=16)
    with wall(TM, .72, .82): door(.46, .24, Y, hinge=0, latch=False); bolts([(-.19, .08), (.19, .08), (-.19, -.08), (.19, -.08)], .012, h=.020)
box(TM-.24, TM+.24, .60, .95, -.46, .46, D, .03)
for s in both(): box(-4.90, -.75, .92, 1.16, .30, .43, D, .012)
box(-4.6, -1.7, .84, 1.06, -.31, .31, D, .03)
for x in (-4.3, -3.4, -1.75, -.95): box(x-.05, x+.05, .95, 1.13, -.32, .32, D, 0)

# --- The engine module: hood falling to the back, two doors a side, coolers behind, stack, precleaner, tank
E0, E1, EW = -4.78, -1.64, .80
q = [(E0, .99), (E1, .99), (E1, 2.30), (E1-.12, 2.40), (-4.45, 2.33), (E0+.04, 2.18), (E0, 2.02)]
loft([[(x, y - (.09 if i and y > 2 else 0), z) for x, y in q] for z, i in ((-EW, 1), (-EW+.11, 0), (EW-.11, 0), (EW, 1))], Y)
for s in both():
    for x, w in ((-4.06, 1.12), (-2.74, 1.26)):
        with wall(x, 1.52, EW): door(w, .92, Y, hinge=-1 if x < -3 else 1)
        with wall(x, 1.72, EW+.012): louvre(w*.70, .34, 7, D)
    with wall(-2.74, 1.28, EW+.0145): text('KG140', .15)
    with wall(-1.86, 1.90, EW): sign(.10)
    with wall(-1.86, 1.70, EW): info(.13, .08)
    with wall(-1.86, 1.40, EW): box(-.10, .10, -.12, .12, -.004, .008, B, 0); lathe([(.05, .006), (.05, .02), (.04, .03), (0, .03)], S, seg=12, cap=False)      # the fuel filler's recess
    rail([(-4.5, 2.29, .56), (-4.5, 2.42, .56), (-1.95, 2.50, .56), (-1.95, 2.38, .56)], .014, B, .05); cyl((-3.2, 2.36, .56), (-3.2, 2.462, .56), .012, B)
with wall(E0, 1.52, 0, '-x'): door(1.34, .86, Y, hinge=-1)
with wall(E0-.012, 1.52, 0, '-x'): mesh_grille(1.16, .70, 11, 8, D)
for x, w in ((-3.75, .9), (-2.62, .7)):
    with at(x, 2.400 + (x+1.76)*.026, 0, rz=1.49), wall(0, 0, 0, 'y'): door(w, .92, YC, hinge=0, latch=False, t=.010); louvre(w*.6, .5, 6, D)
exhaust(-2.05, 2.38, .42, .68, .055, 'exhaust_steel', guard=False)
lathe([(.07, 0), (.07, .10), (.12, .115), (.125, .20), (.10, .24), (0, .25)], B, 'y', -2.10, 2.385, -.42, 14, cap=False)
# the counterweight with the ladder's step, lamps; the ripper: two parallel arms a side, its beam, shanks and points, the lift ram
prism([(-5.10, .80), (-5.02, .74), (-4.80, .74), (-4.72, .86), (-4.72, 1.22), (-5.06, 1.22), (-5.10, 1.16)], -.97, .97, Y, b=.025)
with wall(-5.10, .98, 0, '-x'): stripes(.60, .12, 7)
for s in both():
    with wall(-5.10, 1.10, .82, '-x'): box(-.075, .075, -.15, .11, -.004, .014, B, 0); box(-.06, .06, -.01, .09, .012, .026, 'lamp_red', 0); box(-.06, .06, -.13, -.03, .012, .026, 'lamp_amber', 0)
    for y in (.86, 1.14): prism([(-5.42, y-.035), (-5.02, y-.035), (-5.02, y+.035), (-5.42, y+.035)], .43, .47, D, b=0); cyl((-5.40, y, .39), (-5.40, y, .51), .026, S, seg=8)
ram((-5.06, 1.10, .0), (-5.40, .94, .0), .045, .6)
prism([(-5.50, .80), (-5.38, .80), (-5.36, .86), (-5.36, 1.16), (-5.50, 1.16)], -.76, .76, Y, b=.015)
box(-5.67, -5.49, .86, .90, -.72, .72, Y, 0); box(-5.67, -5.49, 1.06, 1.10, -.72, .72, Y, 0)
for z in (-.55, 0, .55):
    prism([(-5.655, 1.22), (-5.535, 1.22), (-5.535, .62), (-5.50, .42), (-5.45, .30), (-5.49, .28), (-5.60, .42), (-5.655, .62)], z-.035, z+.035, D, b=0); prism([(-5.55, .36), (-5.44, .22), (-5.42, .23), (-5.47, .42)], z-.045, z+.045, S, b=.004)
    box(-5.67, -5.52, .84, .92, z-.065, z+.065, D, 0); box(-5.67, -5.52, 1.04, 1.12, z-.065, z+.065, D, 0); cyl((-5.595, 1.08, z-.085), (-5.595, 1.08, z+.085), .018, S, seg=8)

# --- The articulation: the fork at the front end of the rear frame, its pin, the two rams; the tank under the cab's right side
for y in (.90, 1.34): prism([(-.95, -.40), (-.45, -.24), (-.28, -.16), (-.28, .16), (-.45, .24), (-.95, .40)], y-.028, y+.028, D, 'y', .006)
box(-.99, -.86, .87, 1.37, -.40, .40, D, .012); cyl((PIV, .85, 0), (PIV, 1.39, 0), .07, S, seg=14); cyl((PIV, 1.365, 0), (PIV, 1.40, 0), .11, D, seg=14)
for s in both(): ram((-.90, 1.02, .46), (.30, 1.02, .27), .042, .55); box(-.98, -.86, .96, 1.08, .38, .50, D, 0)
box(-.88, -.20, .62, 1.36, .56, .90, D, .05, 2); cyl((-.30, 1.34, .82), (-.30, 1.43, .82), .045, S); box(-.80, -.28, 1.35, 1.41, .60, .80, D, 0)
for x in (-.75, -.33): box(x-.022, x+.022, .60, 1.41, .552, .908, S, 0)
for k in (0, 2): hose([(-.92, 1.20, -.16+k*.05), (-.6, 1.26, -.22+k*.05), (-.36, 1.19+k*.03, -.27+k*.04), (-.05, 1.22, -.215)], .014, n=2)

LX, DE = -1.02, -.90      # the ladder's middle, under the door's free rear edge; that edge (hinged at the front, the pane behind it fixed)
# --- The cab over the joint: deck and steps, posts, the leaning front glass, back window over the hood, the roof
box(-1.62, .52, 1.405, 1.455, -.88, .95, D, 0); box(-1.62, .52, 1.405, 1.455, -1.08, -.88, D, 0); box(-1.55, .55, 1.45, Y0, -Z1-.02, Z1+.02, D, .01); box(-1.5, .46, Y0-.002, Y0+.006, -Z1+.06, Z1-.06, 'rubber', 0)
for i in range(3): step(LX, .5 + i*.32 + .015, -1.0, .34, .20)
for x in (LX-.176, LX+.176): box(x-.006, x+.006, .47, 1.42, -1.10, -1.02, D, 0)
for i in range(6): box(-1.55+i*.33, -1.33+i*.33, 1.455, 1.460, -1.05, -.84, S, 0)
rail([(-1.3, 1.45, -1.05), (-1.3, 2.4, -1.05), (-1.60, 2.4, -1.05), (-1.60, 1.45, -1.05)], .018, B, .08); cyl((-1.3, 1.95, -1.05), (-1.6, 1.95, -1.05), .012, B)
rail([(.25, 1.45, -1.05), (.25, 2.4, -1.05), (.47, 2.4, -1.05), (.47, 1.45, -1.05)], .018, B, .08)
P = .034
for s in both():
    prism([(gx(Y0)-P, Y0-.01), (gx(Y0)+P, Y0-.01), (gx(Y1)+P, Y1+.02), (gx(Y1)-P, Y1+.02)], Z1-.075, Z1, B, b=.010)
    box(X0-.03, X0+.045, Y0-.01, Y1+.02, Z1-.075, Z1, B, .010); box(.035, .095, Y0-.01, Y1+.02, Z1-.065, Z1-.005, B, 0)
    prism([(.09, Y0+.05), (gx(Y0+.05)-.03, Y0+.05), (gx(Y1-.05)-.03, Y1-.05), (.09, Y1-.05)], Z1-.038, Z1-.032, 'glass', b=0); box(.07, .50, Y0-.0, Y0+.055, Z1-.055, Z1-.012, B, 0)
    box(X0, X1+.02, Y1-.055, Y1+.01, Z1-.060, Z1-.008, B, 0)
    mirror([(gx(2.9)+.03, 2.90, Z1-.04), (.46, 2.90, Z1+.08), (.46, 2.72, Z1+.20)], .15, .27)
    with wall(X1+.17, Y1+.055, Z1-.20, 'x'): lamp(.15, .085, .05)
    with wall(X0-.11, Y1+.055, Z1-.16, '-x'): lamp(.15, .085, .05)
box(X0+.04, .04, Y0+.03, Y1-.05, Z1-.038, Z1-.032, 'glass', 0); box(X0+.03, .05, Y0-.0, Y0+.055, Z1-.055, Z1-.012, B, 0); box(-.78, -.73, Y0, Y1, Z1-.060, Z1-.010, B, 0)      # (the right side's two fixed panes; left is the door)
loft([[(gx(y)+k, y, z) for z in (-Z1+.07, Z1-.07)] + [(gx(y)+k, y+.0, z) for z in ()] for y, k in ((Y0+.04, 0), (Y1-.03, 0))], 'glass', closed=False)
for y in (Y0, Y1-.055): prism([(gx(y+.03)-.026, y), (gx(y+.03)+.026, y), (gx(y+.03)+.026, y+.06), (gx(y+.03)-.026, y+.06)], -Z1+.05, Z1-.05, B, b=0)
box(X0-.02, X0+.025, Y0, 2.42, -Z1+.05, Z1-.05, Y, .006); box(X0-.003, X0+.003, 2.41, Y1-.04, -Z1+.06, Z1-.06, 'glass', 0); box(X0-.022, X0+.03, 2.40, 2.45, -Z1+.05, Z1-.05, B, 0); box(X0-.022, X0+.03, Y1-.055, Y1, -Z1+.05, Z1-.05, B, 0)
box(X0+.026, X0+.04, Y0+.02, 2.40, -Z1+.08, Z1-.08, 'console_grey', 0)
RO = lambda k, y: [(X0-.11+k, y, -Z1-.09+k), (X1+.17-k, y, -Z1-.09+k), (X1+.17-k, y, Z1+.09-k), (X0-.11+k, y, Z1+.09-k)]
loft([RO(.03, Y1), RO(0, Y1+.02), RO(0, Y1+.085), RO(.05, Y1+.115)], Y); loft([RO(.10, Y1+.11), RO(.12, Y1+.14), RO(.20, Y1+.158)], YC); box(X0+.05, X1-.02, Y1-.014, Y1+.002, -Z1+.07, Z1-.07, 'console_grey', 0)
lathe([(.055, 0), (.055, .03), (.045, .04)], B, 'y', X0+.15, Y1+.13, Z1-.18, 12); lathe([(.045, .035), (.045, .10), (.032, .135), (0, .14)], 'lamp_amber', 'y', X0+.15, Y1+.13, Z1-.18, 12, cap=False)
for z, t in ((.12, -.30), (-.10, .30)): cyl((gx(2.98)+.0, 2.98, z), (gx(2.98)+.035, 2.98, z), .02, B); rail([(gx(2.98)+.028, 2.98, z), (gx(2.25)+.024, 2.25, z+t*.5)], .007, B); rail([(gx(2.62)+.012, 2.62, z+t*.45), (gx(1.95)+.012, 1.95, z+t*.55)], .008, 'rubber')

# --- Behind the door: its post and a fixed pane
box(DE-.055, DE-.005, Y0, Y1, -Z1+.010, -Z1+.060, B, 0); box(X0+.04, DE-.05, Y0+.03, Y1-.05, -Z1+.032, -Z1+.038, 'glass', 0); box(X0+.03, DE-.01, Y0, Y0+.055, -Z1+.012, -Z1+.055, B, 0)

# --- The door, hinged at the front
dr = empty('door', (.05, 0, -Z1-.01)); dl = .05 - DE
with on(dr):
    for x0, x1, y0, y1 in ((0, .05, Y0+.02, Y1-.02), (dl-.05, dl, Y0+.02, Y1-.02), (.04, dl-.04, Y1-.07, Y1-.02), (.04, dl-.04, Y0+.02, Y0+.08), (.04, dl-.04, 2.03, 2.075)): box(-x1, -x0, y0, y1, -.016, .016, B, 0)
    for y0, y1 in ((Y0+.07, 2.04), (2.07, Y1-.06)): box(.04-dl, -.04, y0, y1, -.003, .003, 'glass', 0)
    # (outside a pull by the free edge, inside a rail he draws it shut by)
    rail([(.03-dl, 2.02, -.012), (-.04-dl, 2.02, -.045), (-.04-dl, 2.30, -.045), (.03-dl, 2.30, -.012)], .011, S, .02)   # (past its edge: from behind the door his arm does not go through it)
    rail([(-.12, 2.2425, .012), (-.12, 2.2425, .085), (.06-dl, 2.2425, .085), (.06-dl, 2.2425, .012)], .011, S, .02); box(.04-dl, -.04, 2.225, 2.26, -.012, .012, B, 0)
    for y in (1.75, 2.90): cyl((0, y-.06, .012), (0, y+.06, .012), .016, S, seg=8)
empty('mark_door_L', (-.04-dl, 2.16, -.045), parent=dr)

# --- Inside: the seat, armrests, the steering pedestal, the two lever pods on their arm, pedals, the display
seat(SX, CUSH, 0, 'seat', base=Y0-CUSH, back=.62)
for s in both(): box(SX-.16, SX+.08, CUSH+.19, CUSH+.25, .265, .36, 'seat_passenger', .02); cyl((SX-.12, CUSH-.13, .312), (SX-.12, CUSH+.20, .312), .016, B, seg=6); box(SX-.15, SX-.09, CUSH-.14, CUSH-.11, .10, .33, B, 0)
PX = HX + .58; A = deg(50); R = .19; SWX, SWY = HX + .44, HY + .4
with tag('console'):
    prism([(PX-.09, Y0), (PX+.10, Y0), (PX+.10, Y0+.74), (PX+.04, Y0+.79), (PX-.05, Y0+.70)], -.06, .06, 'console_grey', b=.014); box(PX-.02, PX+.06, Y0+.62, Y0+.68, -.32, .32, 'console_grey', .012)
    for s in both(): prism([(PX-.05, Y0+.66), (PX+.09, Y0+.66), (PX+.09, Y0+.745), (PX+.06, Y0+.77), (PX-.03, Y0+.77), (PX-.05, Y0+.745)], .235, .50, 'console_grey', b=.012)
sw = empty('ctl_steering', (SWX, SWY, 0), rz=-A)
with on(sw): steering(R, .016, column=.22); cyl((.2, 0, 0), (.37, 0, 0), .030, B, seg=10)
for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_'+nm, (0, R*math.sin(deg(a)), R*math.cos(deg(a))), parent=sw)
for side, s in (('L', -1), ('R', 1)):
    for i in range(4):
        lv = empty('ctl_lever_%s%d' % (side, i+1), (PX+.02, Y0+.77, s*(.27 + i*.055)), rz=.35)
        with on(lv): lathe([(.020, -.008), (.016, .012), (.007, .034)], 'bit_black', 'y', seg=5, cap=False); cyl((0, 0, 0), (0, .22, 0), .007, 'bit_steel', seg=5); box(-.017, .017, .218, .262, -.017, .017, 'bit_black', 0)
        empty('mark_lever_%s%d_grip' % (side, i+1), (0, .24, 0), parent=lv)
for nm, z in (('inch', -.24), ('brake', .12), ('throttle', .24)):
    pd = empty('ctl_'+nm, (HX+.86, Y0+.02, z), rz=.5)
    with on(pd):
        box(-.10, .10, .030, .050, -.048, .048, 'rubber', 0); [box(-.075+k*.045, -.060+k*.045, .049, .055, -.042, .042, 'rubber', 0) for k in range(4)]; box(-.10, -.055, -.012, .034, -.03, .03, D, 0)
    empty('mark_pedal_'+nm, (0, .06, 0), parent=pd)
with at(X1+.02, Y0+1.12, Z1-.20, ry=22): box(-.016, .016, -.09, .09, -.12, .12, B, 0); box(-.0185, -.0165, -.075, .075, -.105, .105, 'screen', 0); box(.0, .10, -.02, .02, .06, .10, B, 0)
with at(PX+.055, Y0+.80, 0, rz=30): box(-.03, .05, -.03, .02, -.13, .13, B, 0); [lathe([(0, .0205), (.024, .0205)], 'screen', 'y', .01, 0, z, 10, cap=False) for z in (-.08, .08)]
box(X0+.05, X0+.30, Y0, Y0+.34, .42, .70, 'console_grey', .015); extinguisher(X0+.14, Y0, -.60); box(X0+.03, X0+.10, Y0+.2, Y0+.24, -.63, -.57, B, 0)

# --- The front frame (turns on the joint): the beam, nose and push plate, lamps, saddle, axle, drawbar, circle
front = empty('front', (PIV, 0, 0))
with on(front):
    V = [(.02, 1.12, .19), (.80, 1.14, .19), (1.02, 1.22, .19), (1.30, 1.66, .20), (1.52, 1.86, .21), (1.90, 1.955, .21), (2.95, 1.965, .21), (3.40, 1.86, .20), (3.72, 1.62, .19), (3.94, 1.28, .19), (4.02, 1.05, .20)]
    up, dn = [], []
    for i, (x, y, h) in enumerate(V):
        a, b = V[max(0, i-1)], V[min(len(V)-1, i+1)]; t = Vector((b[0]-a[0], b[1]-a[1])).normalized(); up.append((x-t.y*h, y+t.x*h)); dn.append((x+t.y*h, y-t.x*h))
    loft([[(u[0], u[1], -.16), (u[0], u[1], .16), (d[0], d[1], .16), (d[0], d[1], -.16)] for u, d in zip(up, dn)], Y); H_ = lambda L, k: [(p[0], p[1]) for p in L]
    for L, e in ((up, 1), (dn, -1)):      # the flanges stand out over the web
        loft([[(p[0], p[1], -.20), (p[0], p[1], .20), (q_[0], q_[1], .20), (q_[0], q_[1], -.20)] for p, q_ in ((p, (Vector(p) + (Vector(p)-Vector(o)).normalized()*.022)[:]) for p, o in zip(L, dn if e > 0 else up))], Y)
    lathe([(.15, .925), (.15, 1.315)], D, 'y', 0, 0, 0, 16); box(.0, .20, .98, 1.26, -.17, .17, Y, .01); box(.62, .75, .94, 1.08, -.31, .31, D, .01)
    for s in both():
        with at(2.45, 1.965, .16), wall(0, 0, 0): text('KELO 1', .17); 
        with wall(1.90, 1.95, .16): sign(.10)
        hose([(.30, 1.14, .175), (.85, 1.17, .175), (1.12, 1.36, .175), (1.34, 1.70, .175), (1.48, 1.84, .22)], .016, n=2); hose([(.30, 1.08, .175), (.85, 1.11, .175), (1.16, 1.36, .175), (1.40, 1.72, .175), (1.62, 1.86, .22)], .016, n=2)
        # headlamps on their posts
        rail([(3.30, 2.02, .12), (3.32, 2.17, .20), (3.32, 2.17, .38)], .016, B, .05)
        with wall(3.32, 2.17, .38, 'x'): lamp(.17, .11, .07)
        with wall(3.32, 2.17, .20, 'x'): lamp(.13, .09, .07)
    # the saddle the lift rams stand in (they hang at 1.555, 2.1, +-0.42), the side-shift ram
    prism([(fx(1.55)-.17, 2.03), (fx(1.55)+.17, 2.03), (fx(1.55)+.13, 2.15), (fx(1.55)-.13, 2.15)], -.34, .34, Y, b=.012); box(fx(1.55)-.19, fx(1.55)+.19, 1.70, 2.05, -.235, .235, Y, .015)
    for s in both(): lathe([(.115, .33), (.115, .40), (.09, .42)], D, x=fx(1.55), y=2.10, seg=14); box(fx(1.55)-.12, fx(1.55)+.12, 2.02, 2.18, .32, .36, D, .01); cyl((fx(1.55)-.13, 2.10, .42), (fx(1.55)+.13, 2.10, .42), .05, D, seg=10)
    # nose, push plate with its bolts, lamps, tow hook
    box(3.84, 4.50, .84, 1.20, -.20, .20, Y, .02); prism([(4.465, .74), (4.785, .78), (4.785, 1.22), (4.70, 1.26), (4.465, 1.26)], -.60, .60, Y, b=.03)
    for s in both():
        with wall(4.785, 1.00, .42, 'x'): bolts([(-.06, .12), (.06, .12), (-.06, -.12), (.06, -.12)], .017, h=.007)
        with wall(4.785, 1.15, .18, 'x'): box(-.09, .09, -.035, .035, -.004, .008, 'lamp_amber', 0)
    with wall(4.785, .97, 0, 'x'): stripes(.52, .11, 6)
    # the axle: a beam that rocks on its pin, the knuckles, the leaning bar with its ram, tie rod
    ax_ = fx(4.45); prism([(-.80, .60), (-.30, .72), (.30, .72), (.80, .60), (.80, .76), (.30, .94), (-.30, .94), (-.80, .76)], ax_-.13, ax_+.13, Y, 'x', .012)
    cyl((ax_-.20, .83, 0), (ax_+.20, .83, 0), .08, D, seg=12); box(ax_-.18, ax_-.135, .78, 1.10, -.16, .16, Y, .008); box(ax_+.135, ax_+.18, .78, 1.10, -.16, .16, Y, .008)
    for s in both(): box(ax_-.09, ax_+.09, .50, .86, .765, .885, D, .02); cyl((ax_, .43, .83), (ax_, .90, .83), .045, S, seg=10); ram((ax_-.17, .84, .12), (ax_-.17, .74, .80), .030, .55); prism([(.80, .50), (.90, .50), (.90, .62), (.80, .62)], ax_-.24, ax_-.06, D, 'x', .004)
    cyl((ax_-.22, .56, -.86), (ax_-.22, .56, .86), .022, S, seg=8)
    # the drawbar: a ball at the nose, two arms, the cross plate over the circle; the circle with its teeth, shoes and drive
    CX = fx(1.5); ball(3.53, 1.08, 0, .085, S, 12); box(3.45, 3.62, .96, 1.22, -.12, .12, D, .02); box(3.56, 3.90, .92, 1.12, -.12, .12, Y, 0)
    for s in both(): loft([[(x, y-h, z-.05), (x, y-h, z+.05), (x, y+h, z+.05), (x, y+h, z-.05)] for x, y, z, h in ((3.50, 1.08, .06, .075), (2.9, 1.02, .28, .085), (1.9, .88, .64, .075), (CX-.10, .85, .78, .06))], Y)
    box(CX-.22, CX+.25, .79, .87, -.83, .83, Y, .012); box(CX-.55, CX-.20, .80, .87, -.36, .36, Y, .012); box(2.55, 2.70, .93, 1.02, -.36, .36, Y, .01)
    lathe([(.935, -.045), (.935, .045), (.80, .045), (.80, .015), (.88, .015), (.88, -.045)], D, 'y', CX, .74, 0, 32, ring=True)
    for i in range(28):
        a = 2*math.pi*i/28
        with at(CX, .74, 0, ry=math.degrees(-a)): box(.775, .805, .016, .044, -.030, .030, D, 0)
    for a in (35, 145, 215, 325):
        with at(CX, .74, 0, ry=a): box(.70, .96, .046, .075, -.07, .07, D, 0); box(.94, .97, -.07, .07, -.07, .07, D, 0); box(.88, .97, -.075, -.048, -.07, .07, D, 0)
    for s in both(): box(CX-.10, CX+.55, .782, .82, .56, .66, Y, 0); box(CX-.62, CX-.10, .782, .82, .44, .54, Y, 0)
    cyl((CX-.42, .72, 0), (CX-.42, 1.02, 0), .11, D, seg=14); cyl((CX-.42, 1.0, 0), (CX-.42, 1.05, 0), .07, S, seg=10); box(CX-.75, CX-.32, .74, .80, -.10, .10, D, .01)
    # the arms from the circle to the board's hangers (turned as the board rests)
    with at(CX, .74, 0, ry=math.degrees(.45)):
        for s in both(): box(-.13, -.01, -.075, -.005, .47, .90, Y, .008)
    ram((fx(1.55)-.02, 1.72, .20), (CX+.05, .92, -.62), .045, .5); box(CX-.02, CX+.12, .85, .96, -.68, -.56, D, 0)
for s, nm in ((-1, 'wheel_FL'), (1, 'wheel_FR')):
    w = empty(nm, (fx(4.45), TR, s*GZ), parent=front)
    with on(w):
        ag_wheel(TR, TW, .335, 10, 16, "rim_yellow", side=s, bar=.032, dish=.30, plain=True, nuts=7); cyl((0, 0, -s*.18), (0, 0, s*.02), .10, D, seg=12)

# --- The moldboard (js/grading.js lifts it; it rests turned 0.45 rad): rolled plate with ribs, edges in two bolted lengths, end bits, slide rails
bd = empty('blade', (CX, .28, 0), parent=front, ry=.45)
with on(bd):
    arc_ = lambda r, a: (.56 + r*math.cos(deg(a)), .06 + r*math.sin(deg(a))); N = 8; AA = [143 + 74*i/N for i in range(N+1)]
    prism([arc_(.5, a) for a in AA] + [arc_(.525, a) for a in AA[::-1]], -MB/2+.02, MB/2-.02, Y, b=0)
    for z in (-1.35, -.78, .78, 1.35): prism([arc_(.523, a) for a in AA[1:-1]] + [(-.02, -.18), (-.045, .06), (-.02, .30)], z-.010, z+.010, Y, b=0)
    for z0, z1 in ((-MB/2+.10, -.003), (.003, MB/2-.10)):
        with at(.17, -.20, 0, rz=34): box(-.022, -.002, -.055, .10, z0, z1, D, 0)
    for i in range(12):
        z = -MB/2 + .22 + i*(MB-.44)/11
        with at(.17, -.20, z, rz=34), wall(-.002, .055, 0, 'x'): nut(0, 0, 0, .016, .008, S)
    for s in both():
        prism([(.02, .37), (.22, .36), (.22, -.10), (.215, -.24), (.13, -.24), (.05, -.10), (.03, .06)], MB/2-.035, MB/2-.0, Y, b=.004); prism([(.10, -.09), (.245, -.09), (.245, -.26), (.12, -.26)], MB/2-.06, MB/2, D, b=0)
    for y in (.2, -.05): cyl((-.035, y, -MB/2+.32), (-.035, y, MB/2-.32), .030, 'chrome', seg=8)
    for z in (-.55, .55):
        prism([(-.12, .46), (-.02, .46), (.0, .30), (.0, -.10), (-.08, -.10), (-.12, .05)], z-.05, z+.05, Y, b=.010); cyl((-.06, .42, z-.075), (-.06, .42, z+.075), .035, D, seg=10)
    box(-.11, -.05, .28, .40, -.52, .52, Y, .008); cyl((-.085, .08, -.50), (-.085, .08, .10), .038, 'black', seg=10); cyl((-.085, .08, .10), (-.085, .08, .50), .020, 'chrome', seg=8)

empty('seat', (SX, CUSH-.3/1.6, 0)); empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.5, Y0, 0))
for i in range(3): empty('mark_step_%d' % (i+1), (LX, .5+i*.32+.015, -1.0))
empty('mark_grab_L', (-1.3, 2.3, -1.05))
apart('steering wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console'); apart('wheel and console', 'wheel', 'console')
finish('grader')
