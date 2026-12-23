# The tandem vibratory asphalt roller (js/roadworks.js rwRollerModel(true), kind 'tandemroller'), a Cat CB2.7.
# blender -b --python tools/blender/vehicles/tandemroller.py  ->  assets/models/vehicles/tandemroller.glb
#
# Sizes (metres; 1.6 units a metre). Cat CB2.7 utility compactor (cat.com: drums 1200 mm wide; Hawthorne Cat: drums 720 mm across; Warren Cat CB2.7 GC:
# wheelbase 70.9 in = 1.80 m; Cat dealers: 2.52-2.60 m long, 1.31 m wide, GC ROPS 2.595 m). The canopy's underside is at 2.72 m (0.2 m over the real
# one) so seated adult Kelo fits (est.); the cushion is 0.40 m over the 1.23 m platform.
# What it is made of (looks: look.py, rollerkit.py; shapes est. from the maker's pictures): each drum in its fork under a frame with spray bar and
# scrapers, the water tank in front, the engine's hood behind, the joint between them, an open platform with rails, steps and a four-post canopy.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rollerkit import *

body = begin()
U = 1.6
DX, DR, DW, FL, RF = .9, .36, 1.2, 1.23, 2.72
SX, CUSH = .45/U, 2.61/U
colour('water_tank', 0xd9dcd6, 0, .5); SAME['seat_passenger'] = 'black'
for nm, k in (('drum_F', 1), ('drum_R', -1)):
    with on(empty(nm, (k*DX, DR, 0))): drum(DR, DW, 5, 40, .08, .022)

for k in (1, -1):      # (front and back alike, the back one turned round)
    with at(ry=0 if k > 0 else 180):
        for s in both():
            # the fork's leg down to the hub, its rubber mount and cover
            prism([(DX-.33, .86), (DX+.33, .86), (DX+.35, .72), (DX+.14, .27), (DX+.07, .22), (DX-.07, .22), (DX-.14, .27), (DX-.35, .72)], .612, .640, Y, b=.006)
            lathe([(.115, .638), (.115, .648), (.10, .654), (0, .654)], D, x=DX, y=DR, seg=16, cap=False); 
            with at(DX, DR, .6475): ring(.085, 6, .010, S, 0, .0065)
            with wall(DX-.18, .74, .640): bolts([(-.08, .05), (.08, .05), (.28, .05), (.44, .05)], .012)
        # scrapers on their arms, the spray bar with its nozzles
        for x, r0, e in ((1.252, 30, 1), (.548, -30, -1)):
            with at(x, .47, 0, rz=r0): box(-.008, .008, -.05, .04, -.58, .58, 'rubber', 0); box(-.012, .012, .02, .07, -.58, .58, D, 0)
            for z in (-.5, .5): plate([(x-.02, .50, z), (x+.02, .50, z), (DX+.33*e+.02, .80, z), (DX+.33*e-.03, .80, z)], .014, D)
        cyl((DX+.27, .765, -.615), (DX+.27, .765, .615), .014, 'rubber', seg=6)
        for i in range(6): cyl((DX+.27, .765, -.5+i*.2), (DX+.25, .735, -.5+i*.2), .010, S, r1=.006, seg=5)
# --- In front the water tank in its frame, lamps, the filler
q = [(.54, .79), (1.27, .79), (1.285, .84), (1.285, .92), (1.22, 1.07), (1.10, 1.15), (.54, 1.15)]
loft([[(x, y, z) for x, y in q] for z in (-.61, .61)], Y, b=.012)
with wall(1.285, .88, 0, 'x'): stripes(.5, .07, 6)
for s in both():
    with at(1.246, .996, .46, rz=24):
        with wall(0, 0, 0, 'x'): lamp(.15, .085, .03)
    with wall(.92, .97, .61): door(.44, .22, Y, hinge=0)
    with wall(.92, .97, .624): text('CB2.7', .075)
lathe([(.075, -.01), (.075, .03), (.06, .045), (0, .045)], B, 'y', 1.135, 1.13, -.36, 14, cap=False)
rail([(1.10, 1.14, .18), (1.10, 1.20, .18), (1.10, 1.20, .42), (1.10, 1.14, .42)], .010, B, .02)

# --- The middle: both half frames, the joint between them with its pin and rams, tanks under the platform
box(-.52, .02, .62, 1.12, -.46, .46, Y, .015); box(.20, .56, .62, 1.12, -.40, .40, D, .012); box(.18, .56, 1.08, 1.16, -.52, .52, D, .006)
for y in (.66, .98): box(.0, .22, y-.03, y+.03, -.16, .16, D, .010)
cyl((.11, .56, 0), (.11, 1.10, 0), .06, S, seg=14)
for s in both(): ram((-.06, .75, .30), (.27, .75, .33), .03, .6); hose([(.0, 1.02, .28), (.10, 1.08, .36), (.22, 1.02, .30)], .012)
for s in both():
    with wall(-.25, .87, .46): door(.40, .36, Y, hinge=0)
    with wall(-.33, .93, .4745): sign(.085)
    with wall(-.33, .80, .4745): info(.12, .06)

# --- Behind him the engine's hood: doors, louvres, radiator, exhaust, the tail lamps
h = [(-1.275, .79), (-.50, .79), (-.30, 1.10), (-.30, 1.62), (-.88, 1.62), (-1.08, 1.56), (-1.26, 1.24), (-1.285, 1.10), (-1.285, .84)]; W = .50
loft([[(x, y - (.03 if y > 1.5 and i else 0), z) for x, y in h] for z, i in ((-W, 1), (-W+.04, 0), (W-.04, 0), (W, 1))], Y)
for s in both():
    box(-1.27, -.52, .79, .90, W-.01, .61, Y, .012)
    with wall(-.72, 1.27, W): door(.62, .52, Y); 
    with wall(-.72, 1.30, W+.012): louvre(.40, .22, 6, D)
    with wall(-1.276, .97, .40, '-x'): box(-.04, .04, -.075, .075, -.004, .010, B, .004); box(-.03, .03, .004, .062, .006, .020, 'lamp_red', .004); box(-.03, .03, -.062, -.004, .006, .020, 'lamp_amber', .004)
with wall(-1.284, .99, 0, '-x'): mesh_grille(.58, .22, 8, 5, B)
with wall(-.62, 1.62, -.05, 'y'): louvre(.36, .56, 6, D)
exhaust(-.86, 1.60, .36, .46, .034, 'exhaust_steel'); lathe([(.05, 0), (.05, .03), (.04, .04), (0, .04)], B, 'y', -.86, 1.615, -.36, 12, cap=False)

# --- The platform: chequer plate, its rails, steps up both sides, the canopy
box(-.29, 1.0, FL-.075, FL-.006, -.60, .60, D, .010); box(-.28, .99, FL-.008, FL, -.59, .59, S, 0); box(-.27, .0, FL-.12, FL-.07, -.45, .45, D, 0); box(.55, .98, FL-.11, FL-.07, -.5, .5, D, 0)
for i in range(6):
    for j in range(10): x, z = -.18+i*.2, -.52+j*.115; a = .025 if (i+j) % 2 else -.025; flat([(x-.022, FL+.0014, z-a-.005), (x-.022, FL+.0014, z-a+.005), (x+.022, FL+.0014, z+a+.005), (x+.022, FL+.0014, z+a-.005)], 'bit_tread')
for s in both():
    rail([(.02, FL-.01, .58), (.02, FL+.418, .58), (.70, FL+.418, .58), (.70, FL-.01, .58)], .017, S, .06); rail([(.02, FL+.21, .58), (.70, FL+.21, .58)], .012, S)
    for y in (.57, .91): step(.2, y, .575, .31, .14)
    for x in (.039, .361): box(x-.006, x+.006, .53, FL-.02, .585, .625, D, 0)
    for x in (-.25, .85):
        box(x-.033, x+.033, 1.06 if x < 0 else FL-.04, RF+.01, .517, .583, B, .012); box(x-.045, x+.045, FL-.002, FL+.012, .505, .60, B, 0)
        if x < 0: box(x-.03, x+.03, 1.0, 1.10, .44, .56, D, .004)
    box(-.27, .87, RF-.045, RF+.004, .53, .57, B, .006)
    with wall(.93, RF-.05, .42, 'x'): lamp(.13, .075, .04)
    with wall(-.33, RF-.05, .42, '-x'): lamp(.13, .075, .04)
    box(.90, .96, RF-.045, RF+.01, .395, .445, B, 0); box(-.36, -.30, RF-.045, RF+.01, .395, .445, B, 0)
    rail([(.87, 1.40, .57), (.85, 1.40, .62), (.85, 2.0, .62), (.87, 2.0, .57)], .013, S, .03)
    mirror([(.875, 2.62, .56), (.94, 2.62, .59), (.94, 2.52, .59)], .11, .20)
box(.83, .87, RF-.045, RF+.004, -.53, .53, B, .006); box(-.27, -.23, RF-.045, RF+.004, -.53, .53, B, .006)
loft([[(-.35+i, RF+h, -.655+i), (.95-i, RF+h, -.655+i), (.95-i, RF+h, .655-i), (-.35+i, RF+h, .655-i)] for i, h in ((.015, .0), (.0, .012), (.0, .045), (.025, .065), (.13, .082))], Y)
lathe([(.055, 0), (.055, .02), (.042, .03)], B, 'y', .3, RF+.078, 0, 12); lathe([(.042, .025), (.042, .065), (.03, .09), (0, .094)], 'lamp_amber', 'y', .3, RF+.078, 0, 12, cap=False)

PX, PT = station(SX, CUSH, FL, .33, 'face')
extinguisher(-.13, FL, .46); box(-.29, -.17, FL+.19, FL+.23, .43, .49, B, 0)
empty('mark_step_1', (.2, .57, -.58)); empty('mark_step_2', (.2, .91, -.58)); empty('mark_grab_L', (.85, 1.7, -.62))
for nm, s in (('L', -1), ('R', 1)): empty('mark_rail_' + nm, (.35, FL+.435, s*.58))
finish('tandemroller', share=True)
