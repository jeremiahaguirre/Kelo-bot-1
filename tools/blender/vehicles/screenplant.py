# The quarry's tracked three-deck screen (js/quarryplant.js quarryScreenModel, QP_SCREEN).
# blender -b --python tools/blender/vehicles/screenplant.py  ->  assets/models/vehicles/screenplant.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Powerscreen Chieftain 2100X, three decks (Stevens Group dealer
# page): 18.7 m long, 3.0 m wide, 3.47 m high in transport. Here the main frame and screen box are that machine's
# (decks 6.1 x 1.5 m, the "2100" size), with short tail and side conveyors out that feed the quarry's three radial
# stackers (js/quarry.js); feed hopper at +x. Pivots shared with the drawn model: the screen box ('deck') at
# (0.8, 2.2), tilted 0.3 rad; the three conveyors on their hinges ('conv_tail' at (-3.0, 1.3, 0), 'conv_mid' at
# (-0.8, 1.2, 1.0), 'conv_fines' at (-0.8, 1.2, -1.0)), each turned about the vertical (its rest yaw) and pitched up
# inside. Folded for the road (js/quarryplant.js quarryScreenFold) the side conveyors swing back along the frame and the
# machine is the Chieftain's 3.0 m transport width.
# What it is made of (looks: look.py; shapes est. from the maker's pictures): chains of steel shoes; the chassis beams; the hopper with its sloping walls
# and the slanted reject grid over it; the belt feeder; the screen box with three meshes in their frames, ribbed sides, the exciter with its motor, on
# springs; the chutes under it to the side belts; two engine houses with the tail belt between them; a walkway each side; jacking legs, folded up.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

body = begin()
colour('paint_yellow', 0xe7a417, .15, .42); colour('paint_grey', 0x4a5057, .25, .5)
Y, D, B, S, G = 'paint_yellow', 'frame_dark', 'black', 'steel', 'paint_grey'

# --- The tracks
for s in both():
    crawler(1.2, .45, [(-3.25, .40, .325), (.25, .40, .325)], .325, None, t=.045, grouser=.028, m='frame_dark', gap=.05)
    for x in (-3.25, .25): drumwheel(x, .40, 1.2, .315, .30, D, S, 1, 5, 12)
    prism([(-3.0, .28), (-2.8, .23), (-.2, .23), (0, .28), (0, .50), (-.25, .56), (-2.75, .56), (-3.0, .50)], 1.03, 1.33, G, b=.02)
    for x in (-2.4, -1.5, -.6): cyl((x, .19, 1.06), (x, .19, 1.35), .11, D, seg=8)
    for x in (-2.1, -.9): cyl((x, .64, 1.10), (x, .64, 1.32), .078, S, seg=8); box(x-.03, x+.03, .54, .65, 1.05, 1.10, G, 0)
    for x in (-2.4, -.6): box(x-.3, x+.3, .50, .86, .72, 1.08, G, .015)
# --- The chassis
for s in both():
    box(-8.0, 7.0, .80, 1.30, .86, .985, Y, .012); box(-8.0, 7.0, 1.28, 1.30, .74, .87, Y, 0); box(-8.0, 7.0, .80, .82, .74, .87, Y, 0)
    with wall(4.44, 1.05, .9855): text('KELO', .24)
    with wall(6.4, 1.05, .9855): stripes(.8, .2, 4)
    with wall(-7.4, 1.05, .9855): stripes(.8, .2, 4)
    with wall(-4.6, 1.05, .9855): sign(.16)
    # a jacking leg folded up against the beam
    box(5.1, 5.24, .84, 1.26, .98, 1.02, D, 0); box(5.05, 5.29, .62, .80, .80, .98, D, .01); cyl((5.17, .56, .89), (5.17, .64, .89), .05, S, seg=8); box(5.03, 5.31, .53, .57, .77, .985, D, .006)
for x in (-7.93, -5.0, .6, 2.6, 4.6, 6.93): box(x-.06, x+.06, .83, 1.27, -.87, .87, Y, 0)
for z in (-.75, .75):
    with wall(-7.99, 1.05, z, '-x'): lamp(.16, .10, .012, 'lamp_red')
box(6.98, 7.0, .72, .84, -.2, .2, D, 0)
# --- The feed hopper: walls, ribs, rim, the reject grid with its rams; its legs down to the chassis
for s in both():
    plate([(4.84, 3.22, 1.45), (8.12, 3.22, 1.45), (7.75, 1.95, .72), (5.25, 1.95, .72)], .03, Y); box(4.80, 8.17, 3.17, 3.235, 1.42, 1.485, Y, .012)
    for x in (5.2, 6.45, 7.75): prism([(1.47, 3.18), (1.47, 3.02), (.86, 1.95), (.73, 1.95)], x-.02 if x < 7.7 else 7.66, x+.02 if x < 7.7 else 7.70, Y, 'x', 0)
    for x in (5.35, 6.85): box(x-.05, x+.05, 1.28, 2.0, .74, .84, G, .008); prism([(.84, 1.30), (.98, 1.30), (.84, 1.55)], x-.012, x+.012, G, 'x', 0)
    with wall(6.5, 3.20, 1.4855): stripes(3.0, .05, 7)
    box(5.1, 7.8, 1.90, 1.98, .70, .80, G, 0)
    ram((5.0, 2.62, 1.20), (5.32, 3.18, 1.32), .035, .55)
plate([(8.14, 3.22, -1.44), (8.14, 3.22, 1.44), (7.76, 1.95, .72), (7.76, 1.95, -.72)], .03, Y); box(8.10, 8.19, 3.17, 3.235, -1.45, 1.45, Y, .012)
for z in (-.8, 0, .8): plate([(8.16, 3.18, z), (8.02, 2.9, z), (7.80, 1.98, z*.8), (7.90, 1.98, z*.8)], .03, Y)
plate([(4.84, 3.22, -1.44), (4.84, 3.22, 1.44), (5.02, 2.72, 1.16), (5.02, 2.72, -1.16)], .03, Y)
for i in range(10): z = -1.215 + i*.27; box(4.95, 8.02, 3.215, 3.26, z-.018, z+.018, S, 0)
for x in (5.0, 6.5, 7.97): cyl((x, 3.21, -1.43), (x, 3.21, 1.43), .035, S, seg=8)
# --- The belt feeder from under the hopper up to the screen box
X0, Y0, X1, Y1 = 6.5, 1.6, 3.6, 3.0; FL, FA = math.hypot(X1-X0, Y1-Y0), math.degrees(math.atan2(Y1-Y0, X0-X1))
with at(X0, Y0, 0, ry=180, rz=FA): conveyor(FL, 1.15, Y, .13, -.15, .67, 1.6, .15, idle=1.4)
for s in both(): rail([(4.75, 1.28, .80), (4.55, 2.45, .64)], .045, Y, .01, 6)
# --- The engine houses either side of the tail belt, joined low under it: engine right, hydraulics and tank left
low = [(-7.3, 1.28), (-7.3, 2.72), (-5.1, 1.80), (-5.1, 1.28)]
prism(low, -.58, .58, G, b=.01)
for s in both():
    loft([[(x, y, z) for y, z in ((1.28, .56), (1.28, 1.185), (2.70, 1.185), (2.80, 1.085), (2.80, .56))] for x in (-7.3, -5.1)], Y, b=.012)
    for x in (-6.88, -6.20, -5.52):
        with wall(x, 2.0, 1.185): door(.62, 1.20, Y)
    for x in (-6.88, -6.20):
        with wall(x, 2.28, 1.199): louvre(.42, .40, 4, D)
    with wall(-5.52, 2.30, 1.1995): sign(.15)
    with wall(-5.52, 2.05, 1.1995): info(.26, .15)
    with wall(-7.3, 2.0, .87, '-x'): mesh_grille(.44, 1.1, 3, 5) if s > 0 else door(.46, 1.2, Y, hinge=0)
    with wall(-6.3, 2.80, .83, 'y'): louvre(1.2, .34, 4, D)
exhaust(-5.45, 2.795, .82, .28, .05, 'exhaust_steel', guard=False); lathe([(0, 0), (.06, 0), (.06, .04), (0, .05)], B, 'y', -7.05, 2.795, -.85, 10)
lathe([(.055, 0), (.055, .03), (.045, .035), (.045, .12), (.02, .145), (0, .145)], 'lamp_amber', 'y', -5.4, 2.795, -.9, 10)
# the control panel on the left house
with wall(-5.1, 2.1, -.88, 'x'): box(-.17, .17, -.28, .28, -.01, .12, G, .012); box(-.12, .12, .02, .2, .119, .125, 'screen', 0); [box(-.12+i*.06, -.09+i*.06, -.07, -.04, .118, .13, ('bit_green', 'lever_yellow', 'bit_black', 'bit_black')[i], 0) for i in range(4)]; cyl((0, -.17, .118), (0, -.17, .15), .032, 'knob_red', seg=8)
LX = 2.05       # the middle of the ladder on the left
# --- A walkway each side of the screen, on brackets, with rails; lamps on masts
for s in both():
    grating(-2.2, 3.8, 1.62, 1.10, 1.60, S, 18)
    if s > 0: railing([(-2.17, 1.62, 1.10), (-2.17, 1.62, 1.575), (3.77, 1.62, 1.575), (3.77, 1.62, 1.10)], 1.0, Y, 2.0)
    else: railing([(-2.17, 1.62, 1.10), (-2.17, 1.62, 1.575), (LX-.29, 1.62, 1.575)], 1.0, Y, 2.0); railing([(LX+.29, 1.62, 1.575), (3.77, 1.62, 1.575), (3.77, 1.62, 1.10)], 1.0, Y, 2.0)
    for x in (-2.1, .8, 3.7): prism([(.98, 1.05), (.98, 1.585), (1.58, 1.585)], x-.02, x+.02, Y, 'x', 0)
    cyl((3.6, 1.6, 1.50), (3.6, 3.30, 1.50), .022, D, seg=6)
    with wall(3.6, 3.26, 1.50, '-x'): lamp(.20, .12, .05)
    cyl((-1.95, 1.6, 1.52), (-1.95, 2.0, 1.52), .015, D, seg=5); box(-2.01, -1.89, 1.98, 2.12, 1.49, 1.57, 'lever_yellow', .01); cyl((-1.95, 2.05, 1.56), (-1.95, 2.05, 1.60), .035, 'knob_red', seg=8)
access(LX, 1.62, 1.575, 4); console(3.50, 1.62, 1.20)
empty('mark_stand', (3.14, 1.62, -1.20)); empty('mark_eye', (3.14, 3.24, -1.20))
# --- The springs the screen box sits on, their posts; the chutes under it down to the belts
for x, yb in ((-1.6, 1.52), (3.0, 2.68)):
    for s in both():
        box(x-.14, x+.14, 1.28, yb-.20, .74, .92, G, .012); box(x-.17, x+.17, yb-.21, yb-.18, .71, .95, D, 0); cyl((x, yb-.19, .84), (x, yb+.16, .84), .05, B, seg=8)
        for k in range(3): lathe([(.049, 0), (.10, .05), (.049, .10)], S, 'y', x, yb-.17+k*.10, .84, 7, cap=False)
loft([[(-1.9, 1.62, -.72), (3.0, 2.0, -.72), (3.0, 2.0, .72), (-1.9, 1.62, .72)], [(-1.5, 1.24, -.55), (.4, 1.24, -.55), (.4, 1.24, .55), (-1.5, 1.24, .55)]], G, cap=False)
for s in both(): box(-1.25, -.35, 1.30, 1.55, .60, 1.05, G, .01)
hose([(-5.12, 1.5, .8), (-4.2, 1.36, .84), (-2.4, 1.34, .84), (-.2, 1.34, .82), (.9, 1.9, .98), (1.2, 2.5, .97)], .022, B, 6, 3)
loft([[(-2.98, 1.74, -.70), (-2.15, 1.86, -.70), (-2.15, 1.86, .70), (-2.98, 1.74, .70)], [(-3.35, 1.50, -.36), (-2.75, 1.45, -.36), (-2.75, 1.45, .36), (-3.35, 1.50, .36)]], G, cap=False)
# --- The three belts out: the tail (oversize) and the sides (mid size, fines), each on its own hinge
def out(name, a, b, legs):
    L = math.dist(a, b); e = empty(name, a, ry=math.atan2(-(b[2]-a[2]), b[0]-a[0])); p = math.degrees(math.atan2(b[1]-a[1], math.hypot(b[0]-a[0], b[2]-a[2])))
    with on(e), same(steel='frame_dark'):
        cyl((0, -.28, 0), (0, .02, 0), .06, S, seg=10); box(-.10, .10, -.12, -.02, -.44, .44, D, .008)
        with at(rz=p):
            conveyor(L-.02, .74, Y, .11, -.15, .445, .9, .15, idle=1.9)
            for s in both():
                with wall(L-.9, -.02, .4455): stripes(.7, .13, 5)
        if legs:
            with at(rz=p):
                for z in (-.40, .40): rail([(.16, -.17, z), (L*.55, -.30, z), (L*.62, -.14, z)], .028, Y, .05, 5)
out('conv_tail', (-3.0, 1.3, 0), (-7.5, 3.2, 0), False)
out('conv_mid', (-.8, 1.2, 1.0), (-.8, 3.0, 5.0), True)
out('conv_fines', (-.8, 1.2, -1.0), (-.8, 3.0, -5.0), True)
# --- The screen box: side plates with their ribs, three meshes on their cross tubes, the feed plate, the exciter and its motor
with on(empty('deck', (.8, 2.2, 0), rz=.3)), same(paint_grey='frame_dark', rubber='frame_dark'):
    for s in both():
        prism([(-3.12, -.22), (3.12, -.22), (3.15, .10), (3.15, 1.0), (3.0, 1.14), (-2.6, 1.14), (-3.15, .75), (-3.15, -.1)], .80, .84, Y, b=.004)
        box(-2.6, 3.0, 1.10, 1.15, .80, .895, Y, 0); box(-3.1, 3.1, -.24, -.19, .80, .895, Y, 0)
        for x in (-2.7, -1.6, 2.2): box(x-.02, x+.02, -.20, 1.12 if x > -2.6 else .95, .84, .895, Y, 0)
        for y in (.0, .45, .9):
            with wall(0, y-.06, .84): bolts([(x, 0) for x in (-2.3, -1.5, 2.1, 2.8)], .022, S, .02)
        for x in (-2.18, 2.40): cb(x, -.28 if x < 0 else -.30, .84, .30, .10, .20, D, .01)
        cyl((.6, .45, .82), (.6, .45, .96), .34, D, seg=16, b=.02)
        with wall(.6, .45, .96): ring(.26, 6, .022, S, 0, .02)
    for i, y in enumerate((0, .45, .9)):
        m = S; X0, X1 = -3.05, 3.05
        for z in (-.79, .75): box(X0, X1, y-.02, y+.035, z, z+.04, Y, 0)
        for x in (-3.0, -1.5, .0, 1.5, 3.0): box(x-.03, x+.03, y-.09, y-.02, -.80, .80, Y, 0)
        n = 26 if i == 2 else 10
        for k in range(n): x = X0 + (k+.5)*(X1-X0)/n; flat([(x-.018, y+.012, -.76), (x-.018, y+.012, .76), (x+.018, y+.012, .76), (x+.018, y+.012, -.76)], m)
        for k in range(9 if i == 2 else 3): z = -.72 + k*(.18 if i == 2 else .72); flat([(X0, y+.010, z-.014), (X0, y+.010, z+.014), (X1, y+.010, z+.014), (X1, y+.010, z-.014)], m)
    cyl((.6, .45, -.82), (.6, .45, .82), .20, G, seg=12)
    box(3.0, 3.16, .82, 1.12, -.80, .80, Y, 0); plate([(3.14, 1.10, -.78), (3.14, 1.10, .78), (2.5, .96, .78), (2.5, .96, -.78)], .012, 'rubber')
    # (motor and belt guard on the right side)
    box(.45, 1.15, .28, .62, .955, 1.0, Y, .012); cyl((1.0, .45, .60 + .24), (1.0, .45, .97), .12, G, seg=12)
    with wall(-.35, .45, .8405): text('KELO', .20)
finish('screenplant')
