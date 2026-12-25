# The quarry's tracked jaw crusher (js/quarryplant.js quarryCrusherModel, QP_CRUSHER).
# blender -b --python tools/blender/vehicles/crusher.py  ->  assets/models/vehicles/crusher.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Metso Lokotrack LT106 (Metso leaflet and dealer listings):
# 15.2 m long, 2.8 m wide, 3.4 m high in transport; a 6 m³ feed hopper; a Nordberg C106 jaw, 1,060 x 700 mm
# feed opening. Built along +x (feed hopper at -x, product conveyor at +x), centred, on y = 0. Pivots shared with
# the drawn model: the swing jaw at (0.15, 3.05) (js/quarry.js rocks it), the flywheels' shaft at (0.55, 2.55).
# What it is made of (looks: look.py; shapes est. from the maker's pictures): chains of steel shoes round sprocket and idler; the chassis beam; the
# hopper's sloping walls with their ribs and folding rams; the vibrating feeder on its springs with grizzly bars and the chute under them; the jaw
# crusher with its ribbed cheeks, the motor, V-belts and guard; the power unit with doors, radiator and exhaust; a service platform each side; the
# product conveyor with troughed belt, rollers and drums on its struts.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

body = begin()
colour('paint_yellow', 0xe7a417, .15, .42); colour('paint_grey', 0x4a5057, .25, .5)
Y, D, B, S, G = 'paint_yellow', 'frame_dark', 'black', 'steel', 'paint_grey'

# --- The tracks
for s in both():
    crawler(1.05, .5, [(-2.35, .42, .345), (1.55, .42, .345)], .325, None, t=.045, grouser=.028, m='frame_dark', gap=.05)
    drumwheel(-2.35, .42, 1.05, .335, .34, D, S, 1, 5, 12); drumwheel(1.55, .42, 1.05, .335, .34, D, S, 1, 5, 12)
    prism([(-2.1, .30), (-1.9, .24), (1.1, .24), (1.3, .30), (1.3, .52), (1.05, .60), (-1.85, .60), (-2.1, .52)], .86, 1.20, G, b=.02)
    for x in (-1.7, -1.1, -.5, .1, .7): cyl((x, .20, .90), (x, .20, 1.22), .115, D, seg=8)
    for x in (-1.0, .4): cyl((x, .68, .95), (x, .68, 1.17), .078, S, seg=10); box(x-.03, x+.03, .58, .69, .90, .95, G, 0)
    box(-1.0, -.3, .52, .92, .55, .95, G, .02); box(.1, .7, .52, .92, .55, .95, G, .02)
    with wall(-.4, .42, 1.20): bolts([(-1.2, .08), (-1.2, -.08), (.8, .08), (.8, -.08)], .016)
# --- The chassis: two beams with their cross pieces
for s in both():
    box(-7.0, 3.2, .85, 1.35, .72, .85, Y, .012); box(-7.0, 3.2, 1.33, 1.352, .60, .85, Y, 0); box(-7.0, 3.2, .85, .872, .60, .85, Y, 0)
    for x in (-6.4, -4.0, -1.4, 2.8): box(x-.012, x+.012, .872, 1.33, .62, .73, Y, 0)
    with wall(-4.6, 1.1, .8505): text('KELO', .24)
    with wall(-6.2, 1.1, .8505): stripes(.7, .2, 5)
    with wall(2.6, 1.1, .8505): sign(.16)
for x in (-6.92, -5.0, -3.2, .3, 1.8, 3.12): box(x-.06, x+.06, .87, 1.33, -.73, .73, Y, 0)
box(-7.0, -6.96, .86, 1.34, -.85, .85, Y, .006)
for z in (-.62, .62):
    with wall(-6.998, 1.12, z, '-x'): lamp(.16, .10, .012, 'lamp_red')
# --- The feed hopper: sloping walls, ribs, a wear lip, the back wall, the rams that fold it for the road
for s in both():
    plate([(-7.56, 3.38, 1.375), (-3.42, 3.38, 1.375), (-3.56, 2.02, .70), (-6.98, 2.02, .70)], .03, Y)
    box(-7.58, -3.40, 3.33, 3.40, 1.345, 1.40, Y, .012)
    for x in (-7.0, -5.93, -4.86, -3.8):
        xb = -6.95 + (x+7.5)*.84; prism([(1.385, 3.34), (1.385, 3.18), (.93, 2.02), (.70, 2.02)], x-.02, x+.02, Y, 'x', 0)
    plate([(-7.35, 2.90, 1.155), (-3.45, 2.90, 1.155), (-3.45, 2.86, 1.21), (-7.35, 2.86, 1.21)], .02, Y)
    box(-7.0, -3.5, 1.90, 2.05, .68, .78, G, .01)
    for x in (-6.6, -4.2): ram((x, 1.36, .88), (x, 2.62, 1.12), .05, .5); box(x-.09, x+.09, 1.33, 1.42, .72, .95, Y, .008)
    for x in (-6.8, -5.4, -3.7): box(x-.05, x+.05, 1.34, 1.92, .70, .78, G, .008)
    with wall(-5.4, 3.36, 1.4005): stripes(3.6, .055, 11)
plate([(-7.58, 3.38, -1.36), (-7.58, 3.38, 1.36), (-7.02, 2.02, .70), (-7.02, 2.02, -.70)], .03, Y)
box(-7.62, -7.54, 3.33, 3.40, -1.38, 1.38, Y, .012)
for z in (-.8, 0, .8): plate([(-7.59, 3.33, z), (-7.44, 3.02, z), (-7.12, 2.06, z*.8), (-7.24, 2.06, z*.8)], .03, Y)
# --- The vibrating feeder: pan, sides, grizzly bars, its springs and exciter, the fines chute
box(-6.95, -3.9, 1.93, 1.96, -.62, .62, S, 0)
for s in both():
    box(-7.0, -1.25, 1.80, 2.30, .62, .65, S, .006)
    for x in (-6.4, -4.9, -3.4, -1.9): box(x-.03, x+.03, 1.82, 2.28, .649, .675, S, 0)
    for x in (-6.0, -2.4):
        box(x-.13, x+.13, 1.76, 1.80, .52, .80, D, .006); box(x-.13, x+.13, 1.33, 1.37, .56, .80, D, .006)
        for k in range(3): lathe([(.044, 0), (.09, .045), (.044, .09)], S, 'y', x, 1.375+k*.13, .68, 7, cap=False)
        cyl((x, 1.36, .68), (x, 1.78, .68), .045, B, seg=8)
for i in range(7): z = -.54 + i*.18; prism([(-3.95, 1.94), (-1.15, 1.86), (-1.15, 1.93), (-3.95, 2.02)], z-.022, z+.022, S, b=0)
for x in (-3.9, -2.5): box(x-.03, x+.03, 1.84, 1.90, -.62, .62, S, 0)
box(-5.7, -4.9, 1.50, 1.90, -.40, .40, G, .03); cyl((-5.3, 1.70, -.52), (-5.3, 1.70, .52), .13, D, seg=16)
loft([[(-3.7, 1.80, -.6), (-1.5, 1.80, -.6), (-1.5, 1.80, .6), (-3.7, 1.80, .6)], [(-2.9, 1.0, -.45), (-1.9, 1.0, -.45), (-1.9, 1.0, .45), (-2.9, 1.0, .45)]], G, cap=False)
# --- The jaw crusher: cheeks with ribs, the front and rear frames, the fixed jaw, the hood over the shaft, bolts
for s in both():
    prism([(-1.0, 1.05), (1.05, .96), (1.1, 1.6), (1.1, 2.75), (.85, 3.05), (-.05, 3.05), (-.35, 2.95), (-1.0, 2.35)], .74, .86, Y, b=.015)
    for x0, y0, x1, y1 in ((-.9, 1.4, 1.05, 1.4), (-.9, 1.95, 1.05, 1.95), ): box(x0, x1, y0-.035, y0+.035, .86, 1.0, Y, .006)
    for x in (-.62, -.1, .95): box(x-.03, x+.03, 1.08, 2.3 if x < 0 else 2.0, .86, .98, Y, .006)
    cyl((.55, 2.55, .85), (.55, 2.55, 1.04), .26, D, seg=20, b=.015); cyl((.15, 3.05-.14, .84), (.15, 3.05-.14, .92), .12, S, seg=14)
    with wall(.55, 2.55, 1.04): ring(.20, 8, .022, S, 0, .02)
    with wall(-.36, 1.68, .86): bolts([(-.18, .16), (.12, .16), (-.18, -.16), (.12, -.16)], .03, S, .03)
    # the chute walls from the grizzly up to the mouth
    plate([(-1.3, 2.25, .66), (-.35, 2.25, .72), (-.30, 2.98, .80), (-.9, 2.98, .80)], .025, G); box(-1.3, -.9, 1.34, 2.27, .70, .74, G, 0)
box(-1.02, -.88, 1.05, 1.95, -.80, .80, Y, .012); plate([(-.85, 1.92, -.58), (-.85, 1.92, .58), (-.56, 1.02, .58), (-.56, 1.02, -.58)], .10, 'wear_steel')
for i in range(7): z = -.5 + i*.166; plate([(-.80, 1.90, z-.025), (-.80, 1.90, z+.025), (-.51, 1.04, z+.025), (-.51, 1.04, z-.025)], .03, 'wear_steel')
box(.98, 1.10, 1.02, 2.72, -.80, .80, Y, .012)
loft([[(.12, 2.98, z), (.32, 3.14, z), (.80, 3.14, z), (1.08, 2.86, z), (1.08, 2.70, z), (.70, 2.98, z)] for z in (-.86, .86)], Y, b=.012)
box(-.95, -.88, 1.95, 2.10, -.72, .72, 'wear_steel', 0)
# --- The drive: motor, pulley, V-belts, the guard of mesh in its frame (right side)
cyl((1.02, 1.56, .84), (1.02, 1.56, 1.12), .17, G, seg=16, b=.012); cyl((1.02, 1.56, 1.10), (1.02, 1.56, 1.31), .13, D, seg=14)
for k in range(3):
    z = 1.17 + k*.045; a = math.atan2(2.55-1.56, .55-1.02)
    for d, r0, r1 in ((1, .13, .845), (-1, .13, .845)):
        n = (-math.sin(a)*d, math.cos(a)*d); plate([(1.02+n[0]*r0, 1.56+n[1]*r0, z-.014), (1.02+n[0]*r0, 1.56+n[1]*r0, z+.014), (.55+n[0]*r1, 2.55+n[1]*r1, z+.014), (.55+n[0]*r1, 2.55+n[1]*r1, z-.014)], .012, 'rubber')
arc = lambda R, a0, a1, n: [(.55+R*math.cos(math.radians(a0+(a1-a0)*i/n)), 2.55+R*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
# (its cover: a band round the lower half and the belts, open above so the wheel is seen turning)
prism(arc(.80, 200, 285, 6) + [(1.02, 1.37), (1.22, 1.42), (1.30, 1.60), (1.36, 2.30)], 1.345, 1.375, Y, b=0)
for p, q in (((-.18, 2.27), (-.18, 1.36)), ((1.24, 1.72), (1.24, 1.36))): box(p[0]-.03, p[0]+.03, 1.36, p[1], 1.30, 1.36, Y, .006)
with wall(.42, 1.92, 1.375): sign(.20)
with wall(.98, 1.80, 1.375): mesh_grille(.40, .34, 4, 4)
box(-.25, 1.40, 1.33, 1.38, .84, 1.36, D, .006)
# --- The power unit: frame, doors all round, radiator screen, vents, exhaust, intake, tank cap
x0, x1, y0, y1, W = 1.95, 3.88, 1.37, 3.22, 1.18
loft([[(x, y, z) for y, z in ((y0, -W), (y0, W), (y1-.10, W), (y1, W-.10), (y1, -W+.10), (y1-.10, -W))] for x in (x0, x1)], Y, b=.012); box(1.85, 3.94, 1.33, 1.39, -1.05, 1.05, D, .008)
for s in both():
    for x, w in ((2.30, .58), (2.93, .60), (3.55, .56)):
        with wall(x, 2.22, W): door(w, 1.50, Y)
    with wall(2.93, 2.62, W+.014): louvre(.42, .46, 6, D)
    with wall(3.55, 2.62, W+.014): louvre(.38, .46, 6, D)
    with wall(2.30, 2.62, W+.0145): sign(.15)
    with wall(2.30, 2.34, W+.0145): info(.26, .15)
with wall(x1, 2.33, 0, 'x'): mesh_grille(1.5, 1.35, 7, 7)
with wall(x0, 2.6, 0, '-x'): louvre(1.3, .5, 7, D)
for z in (-.55, .15):
    with wall(2.9, y1, z, 'y'): louvre(1.1, .42, 6, D)
exhaust(2.35, y1-.01, .60, .24, .055, 'exhaust_steel', guard=False); lathe([(.05, 0), (.05, .08), (.11, .09), (.11, .15), (.06, .18), (0, .18)], B, 'y', 2.35, y1-.01, .15, 14); lathe([(0, 0), (.06, 0), (.06, .04), (0, .05)], B, 'y', 3.6, y1-.005, -.75, 12)
lathe([(.055, 0), (.055, .03), (.045, .035), (.045, .12), (.02, .145), (0, .145)], 'lamp_amber', 'y', 3.5, y1-.01, -.9, 12)
rail([(3.86, 3.21, -.95), (3.86, 3.30, -.95), (3.86, 3.30, .95), (3.86, 3.21, .95)], .018, B, seg=5, arc=1)
# the control panel, left of the unit, over the platform
box(1.42, 1.80, 1.62, 2.22, -1.24, -1.02, G, .012); box(1.54, 1.68, 1.34, 1.64, -1.16, -1.06, D, .006); box(1.78, 1.97, 1.80, 2.0, -1.16, -1.06, D, .006)
with wall(1.61, 1.98, -1.24, '-z'): box(-.13, .13, -.08, .10, -.002, .006, 'screen', 0); [cyl((-.12+i*.06, -.16, 0), (-.12+i*.06, -.16, .014), .016, ('bit_green', 'lever_yellow', 'bit_black', 'bit_black', 'bit_black')[i], seg=8) for i in range(5)]; cyl((0, -.27, 0), (0, -.27, .035), .035, 'knob_red', seg=12)
LX = -1.62      # the middle of the ladder on the left
# --- A platform each side of the feeder, on its brackets, with rails, a ladder up to each, lamps on masts
for s in both():
    W = 1.40 if s > 0 else 1.48                       # (the left one, that he works from, a hand wider)
    grating(-5.3, -.3, 1.40, .84, W, S, 20)
    if s > 0: railing([(-5.27, 1.40, 1.375), (-.45, 1.40, 1.375)], 1.0, Y, 1.6)
    else: railing([(-5.27, 1.40, 1.455), (LX-.29, 1.40, 1.455)], 1.0, Y, 1.6); railing([(LX+.29, 1.40, 1.455), (-.32, 1.40, 1.455), (-.32, 1.40, .90)], 1.0, Y, 1.0)
    for x in (-5.2, -4.0, -2.8, -1.6 if s > 0 else -2.1, -.45): prism([(.84, 1.05), (.84, 1.355), (W-.02, 1.355)], x-.02, x+.02, Y, 'x', 0)
    railing([(-5.27, 1.40, .90), (-5.27, 1.40, W-.025)], 1.0, Y, 1.0, r=.018)
    if s > 0: ladder(-3.62, 1.44, 2.40, 1.372, .42, Y, n=3)      # (the way up, folded against the rail)
    cyl((-3.3, 1.38, 1.30), (-3.3, 3.16, 1.30), .022, D, seg=6); box(-3.38, -3.22, 1.385, 1.408, 1.20, 1.38, D, 0)      # (on a foot plate across the bars)
    with wall(-3.3, 3.12, 1.30, 'x'): lamp(.20, .12, .06)
    box(-1.0, -.86, 1.86, 2.00, W-.11, W-.03, 'lever_yellow', .01); cyl((-.93, 1.93, W-.04), (-.93, 1.93, W), .035, 'knob_red', seg=8)
hose([(1.45, 1.42, .9), (.9, 1.36, 1.2), (-.6, 1.32, .98), (-2.4, 1.32, .92), (-4.9, 1.45, .84), (-5.3, 1.65, .5)], .022, B, 6, 4)
access(LX, 1.40, 1.455, 3); console(-.52, 1.40, 1.17)
empty('mark_stand', (-.88, 1.40, -1.17)); empty('mark_eye', (-.88, 3.02, -1.17))
# --- The product conveyor from under the jaw to its head (7.6, 3.2), its struts, the crusher's discharge chute
X0, Y0, X1, Y1 = .4, .7, 7.35, 3.2; A = math.atan2(Y1-Y0, X1-X0); LL = math.hypot(X1-X0, Y1-Y0)
with at(X0, Y0, 0, rz=math.degrees(A)):
    conveyor(LL-.06, .96, Y, .14, -.20, .575, 2.4, .21, idle=1.5)
    with wall(LL-1.2, -.04,   .5755): stripes(1.0, .16, 7)
    with wall(LL-1.2, -.04, -.5755, '-z'): stripes(1.0, .16, 7)
    for z in (-.58, .58): cyl((2.6, .06, z), (5.8, .06, z), .012, 'knob_red', seg=5)          # the pull cord that stops the belt
for z in (-.56, .56):
    rail([(3.1, .95, z), (5.0, 2.16, z)], .045, Y, .01, 8); ram((3.15, 1.25, z), (4.3, 1.97, z), .05, .55)
box(3.02, 3.20, .88, 1.32, -.66, .66, Y, .01)
loft([[(-.45, 1.12, -.6), (.75, 1.12, -.6), (.75, 1.12, .6), (-.45, 1.12, .6)], [(.50, .98, -.42), (1.1, 1.05, -.42), (1.1, 1.05, .42), (.50, .98, .42)]], G, cap=False)

# --- The swing jaw on its pivot: the pitman with its ribs, the toothed plate
with on(empty('jaw', (.15, 3.05, 0))):
    prism([(-.16, .02), (.08, .02), (.14, -.55), (-.02, -1.72), (-.22, -1.72), (-.36, -.10)], -.53, .53, G, b=.02)
    box(-.44, -.30, -1.70, -.08, -.52, .52, 'wear_steel', .01)
    for i in range(7): z = -.45 + i*.15; prism([(-.50, z-.018), (-.43, z-.04), (-.43, z+.04), (-.50, z+.018)], -1.68, -.10, 'wear_steel', 'y', 0)
    for z in (-.35, 0, .35): prism([(.10, -.25), (.24, -.6), (.10, -1.3), (.0, -1.3)], z-.02, z+.02, G, b=0)
    cyl((0, -.14, -.86), (0, -.14, .86), .10, S, seg=14)
# --- The two flywheels on the eccentric shaft: rim, web with its holes between spokes, counterweight; the right one grooved for the belts
with on(empty('flywheels', (.55, 2.55, 0))):
    cyl((0, 0, -1.28), (0, 0, 1.28), .10, S, seg=14)
    for s in (-1, 1):
        with at(0, 0, s*1.2):
            g = [(.70, -.09), (.845, -.09), (.845, -.03), (.825, -.018), (.845, 0), (.825, .018), (.845, .03), (.845, .09), (.70, .09)] if s > 0 else [(.70, -.09), (.85, -.09), (.85, .09), (.70, .09)]
            lathe(g, D, 'z', seg=24, ring=True); lathe([(.10, -.13), (.20, -.13), (.22, -.06), (.22, .06), (.20, .13), (.10, .13)], D, 'z', seg=12); 
            for k in range(6): a = math.pi/3*k; c, q = math.cos(a), math.sin(a); loft([[(r*c - w*q, r*q + w*c, -t), (r*c + w*q, r*q - w*c, -t), (r*c + w*q, r*q - w*c, t), (r*c - w*q, r*q + w*c, t)] for r, w, t in ((.18, .075, .045), (.72, .05, .035))], D)
            prism([(.40*math.cos(math.radians(a)), .40*math.sin(math.radians(a))) for a in (40, 65, 90)][::1] + [(.71*math.cos(math.radians(a)), .71*math.sin(math.radians(a))) for a in (90, 65, 40)], -.05, .05, Y, b=0)
            with at(0, 0, s*.09, ry=0 if s > 0 else 180): ring(.15, 6, .018, S, .04, .012)
finish('crusher')
