# The single-drum vibratory soil roller (js/roadworks.js rwRollerModel(false), kind 'soilroller'), a Cat CS34.
# blender -b --python tools/blender/vehicles/roller.py  ->  assets/models/vehicles/roller.glb
#
# Sizes (metres; 1.6 units a metre). Cat CS34 (dealer spec pages): drum 1.016 m across and 1.27 m wide, 4.2 m long, 1.4 m wide, 2.5 m high with the
# ROPS cab. Kept from the drawn model: the drum's pivot at x 1.4375, radius 0.4875 m, the rear tyres' at x -0.8125, z +-0.625, radius 0.4375 m, and
# the seat. So this one is 1.63 m wide over the rear tyres (the drawn track). The cushion is 0.42 m over the 0.95 m floor; seated adult Kelo's head
# is at 2.40 m, the roof 2.42 m.
# What it is made of (looks: look.py, rollerkit.py; shapes est. from the maker's pictures): the open drum frame with its scrapers, rubber mounts and the
# vibration motor, the articulation with its two steering rams and hoses, the hood with doors, radiator and exhaust, the cab with two glass doors.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rollerkit import *

body = begin(); glass()
U = 1.6
DX, DR, DW = 2.3/U, .78/U, 1.30
WX, WR, WZ = -1.3/U, .7/U, 1.0/U
X0, X1, CZ, FL, RF = -.62, .55, .70, .95, 2.42      # the cab
SX, CUSH = -.2/U, 2.19/U

with on(empty('drum_F', (DX, DR, 0))): drum(DR, DW, 6, 48, .10, .045)
for nm, s in (('wheel_RL', -1), ('wheel_RR', 1)):
    with on(empty(nm, (WX, WR, s*WZ))): wheel(WR, .375, .225, Y, S, s, 8, 'bar', 28)

# --- The drum's frame: two side beams, the front and the back beam, scrapers, the mounts the drum hangs in
for s in both():
    prism([(.80, .41), (2.03, .41), (2.07, .46), (2.07, .60), (2.02, .66), (1.72, .66), (1.60, .74), (1.28, .74), (1.16, .66), (.80, .66)], .702, .770, Y, b=.010)
    lathe([(.215, .690), (.215, .782), (.20, .790), (.15, .790)], D, x=DX, y=DR, seg=20); lathe([(.105, .785), (.105, .80), (.09, .806), (0, .806)], S, x=DX, y=DR, seg=14, cap=False)
    with at(DX, DR, .790): ring(.175, 8, .013, S, 0, .012)
    lathe([(.155, .660), (.155, .70)], 'rubber', x=DX, y=DR, seg=16)
    with wall(1.86, .535, .770): bolts([(-.07, .06), (.07, .06), (-.07, -.06), (.07, -.06)], .013)
    with wall(.98, .535, .770): sign(.085)
    # the headlamps in their guards on the front beam
    with wall(2.075, .60, .50, 'x'): lamp(.13, .075, .045)
    # lifting eye
    prism([(1.95, .655), (2.03, .655), (2.02, .72), (1.96, .72)], .725, .745, Y, b=.006)
box(1.975, 2.075, .41, .66, -.705, .705, Y, .012); box(.795, .905, .41, .70, -.705, .705, Y, .012)
with wall(2.075, .50, 0, 'x'): stripes(.62, .10, 7)
for x, r0, k in ((1.952, -38, 1), (.925, 38, -1)):      # (the scrapers' blades stop a hair short of the drum: their holders carry them)
    with at(x, .46 if k > 0 else .46, 0, rz=r0*k): box(-.012, .012, -.045, .045, -.64, .64, 'rubber', 0)
    for z in (-.5, 0, .5): box(min(x-.004*k, x+.05*k), max(x-.004*k, x+.05*k), .43, .49, z-.03, z+.03, D, .004)
# the vibration motor on the right mount, its hoses back to the joint
lathe([(.07, .80), (.07, .87), (.055, .885), (0, .885)], D, x=DX, y=DR, seg=12, cap=False)
for k in (0, 1): hose([(DX-.05, DR+.02+k*.04, .855), (DX-.22, .62+k*.04, .83), (1.02, .69+k*.03, .74), (.86, .74+k*.02, .55), (.62, .80, .30+k*.04), (.40, .72, .22+k*.04)], .012)

# --- The joint: a tongue of the drum's frame between two plates of the rear frame, the pin, the steering rams
prism([(.66, -.22), (.80, -.34), (.80, .34), (.66, .22), (.56, .12), (.56, -.12)], .52, .60, D, 'y', .010)
for y in (.455, .625): prism([(.38, -.30), (.62, -.15), (.72, -.11), (.72, .11), (.62, .15), (.38, .30)], y-.022, y+.022, D, 'y', .006)
cyl((.635, .40, 0), (.635, .69, 0), .055, S, seg=14); cyl((.635, .685, 0), (.635, .705, 0), .085, D, seg=14)
for s in both():
    ram((.22, .55, .40), (.79, .55, .46), .036, .6); box(.12, .24, .50, .60, .33, .43, D, .006); box(.74, .81, .505, .595, .42, .50, D, .004)
    hose([(.30, .59, .41), (.34, .70, .33), (.36, .70, .22)], .010)

# --- The rear frame, the hood over the engine with room for the tyres, its doors, radiator, exhaust, the counterweight
box(-2.12, .42, .44, .70, -.36, .36, D, .015); box(.36, .44, .44, .86, -.40, .40, D, .010)
box(-1.18, -.45, .30, .56, -.15, .15, D, .03); cyl((WX, WR, -.47), (WX, WR, .47), .075, D, seg=12)      # the axle with its middle housing
W = .66
q = [(-2.18, .66), (-1.36, .66), (-1.32, .82), (-1.20, .925), (-.66, .925), (-.66, 1.42), (-1.86, 1.42), (-2.02, 1.38), (-2.20, 1.16), (-2.20, .72)]
loft([[(x, y - (.035 if y > 1.3 and i else 0), z) for x, y in q] for z, i in ((-W, 1), (-W+.05, 0), (W-.05, 0), (W, 1))], Y, b=0)
for s in both():
    with wall(-1.02, 1.15, W): door(.62, .38, Y); 
    with wall(-1.02, 1.17, W+.0145): text('KELO', .105)
    with wall(-1.70, 1.07, W): door(.60, .54, Y, hinge=1); 
    with wall(-1.72, 1.10, W+.012): louvre(.34, .24, 6, D)
    with wall(-1.98, 1.32, W-.001): bolts([(-.03, 0), (.06, .0)], .010)
    # mudguard over the tyre: flat on top, turned down in front
    prism([(-1.30, .895), (-.36, .895), (-.31, .72), (-.29, .72), (-.335, .93), (-1.30, .93)], .40, .835, Y, b=0); box(-1.30, -.34, .885, .90, .815, .835, Y, 0)
    with wall(-2.200, .98, .55, '-x'): box(-.05, .05, -.09, .09, -.004, .012, B, .004); box(-.036, .036, .005, .075, .008, .024, 'lamp_red', .004); box(-.036, .036, -.075, -.005, .008, .024, 'lamp_amber', .004)
with wall(-2.2, .97, 0, '-x'): mesh_grille(.82, .36, 9, 7, B)
box(-2.27, -2.10, .46, .70, -.62, .62, D, .02)
with wall(-2.27, .58, 0, '-x'): stripes(.9, .12, 8)
for z in (-.55, .55): cyl((-2.29, .52, z), (-2.05, .52, z), .022, S)
for z0, z1 in ((-.50, -.04), (.04, .22)):
    with wall(-1.72, 1.42, (z0+z1)/2, 'y'): louvre(.30, z1-z0, 6, D)
with wall(-1.06, 1.42, 0, 'y'): door(.62, 1.02, Y, hinge=0, latch=False, t=.010)
rail([(-1.22, 1.42, .10), (-1.22, 1.47, .10), (-1.22, 1.47, -.10), (-1.22, 1.42, -.10)], .009, B, .02)
exhaust(-1.42, 1.41, .38, .74, .045, 'exhaust_steel'); lathe([(.055, 0), (.055, .035), (.045, .045), (0, .045)], B, 'y', -1.50, 1.415, -.38, 12, cap=False)

# --- The cab: floor on its beams, four posts, the doors, glass, roof with lamps
box(X0-.05, X1+.07, FL-.065, FL, -CZ-.05, CZ+.05, D, .010); box(X0+.05, X1+.0, FL-.26, FL-.06, -.38, .38, D, .015)
box(X0+.03, X1-.02, FL-.002, FL+.006, -CZ+.04, CZ-.04, 'rubber', 0)
for x in (X0, X1):
    for s in both(): box(x-.038, x+.038, FL-.01, RF+.01, CZ-.038, CZ+.038, B, .014)
for x in (X0, X1): box(x-.026, x+.026, FL, FL+.07, -CZ+.03, CZ-.03, B, .006); box(x-.026, x+.026, RF-.07, RF, -CZ+.03, CZ-.03, B, .006)
box(X0-.02, X0+.02, FL+.06, 1.42, -CZ+.03, CZ-.03, B, .004)      # behind him sheet metal up to the hood
box(X1-.003, X1+.003, FL+.06, RF-.06, -CZ+.03, CZ-.03, 'glass', 0); box(X0-.003, X0+.003, 1.41, RF-.06, -CZ+.03, CZ-.03, 'glass', 0)
for s in both():
    # the door: a bent frame all round, a rail across at the handle, glass over and under it. The left one, where he gets in, swings on its hinges
    # at the back post (node door, js/boarding.js opens it); the right one stays shut
    a, b = X0+.045, X1-.045; z = CZ+.012
    leaf = empty('door', (a, 0, -z)) if s < 0 else None; doorL = leaf or globals().get('doorL')
    with on(leaf) if leaf else at():
        if leaf: a, b, z = 0, b-a, 0
        for x0, x1, y0, y1 in ((a, a+.045, FL+.02, RF-.02), (b-.045, b, FL+.02, RF-.02), (a+.04, b-.04, RF-.065, RF-.02), (a+.04, b-.04, FL+.02, FL+.075), (a+.04, b-.04, 1.43, 1.485)): box(x0, x1, y0, y1, z-.016, z+.016, B, .005)
        box(a+.04, b-.04, FL+.07, 1.435, z-.003, z+.003, 'glass', 0); box(a+.04, b-.04, 1.48, RF-.06, z-.003, z+.003, 'glass', 0)
        k = -1 if leaf else 1; h = (lambda *q: tuple(sorted(q)))   # (its outside)
        box(b-.365, b-.245, 1.465, 1.515, *h(z+k*.012, z+k*.022), B, .004); rail([(b-.355, 1.50, z+k*.02), (b-.355, 1.50, z+k*.045), (b-.255, 1.50, z+k*.045), (b-.255, 1.50, z+k*.02)], .009, S, .012)
        if leaf:      # the low pull at its free edge, worked from the ground, and the rail inside his hand slides along as he draws it shut (js/cabdoors.js)
            rail([(b-.075, 1.05, .0), (b-.075, 1.05, -.05), (b-.075, 1.34, -.05), (b-.075, 1.34, .0)], .010, S, .02); rail([(.12, 1.76, .0), (.12, 1.76, .087), (b-.14, 1.76, .087), (b-.14, 1.76, .0)], .012, S, .03)
            for x in (.12, b-.14): box(x-.022, x+.022, 1.73, 1.79, -.006, .010, B, .004)      # its feet, through the glass
    for y in (1.16, 2.18): cyl((X0+.036, y-.05, CZ+.03), (X0+.036, y+.05, CZ+.03), .013, S)
    mirror([(X1+.03, 2.26, CZ+.02), (X1+.11, 2.26, CZ+.09), (X1+.11, 2.10, CZ+.13)], .13, .24)
    # two open steps under the door
    for y in (.27, .57): step(.0, y, .82, .33, .19)
    for x in (-.171, .171): box(x-.006, x+.006, .235, FL-.03, .76, .80, D, 0); box(x-.006, x+.006, FL-.06, FL-.02, .70, .79, D, 0)
    with wall(X1+.02, RF-.02, .46, 'x'): lamp(.15, .085, .07)
    with wall(X0-.02, RF-.02, .46, '-x'): lamp(.15, .085, .07)
    box(X1+.01, X1+.06, RF-.03, RF+.02, .43, .49, B, 0); box(X0-.06, X0-.01, RF-.03, RF+.02, .43, .49, B, 0)
    rail([(X1+.03, 1.15, CZ+.02), (X1+.06, 1.15, CZ+.05), (X1+.06, 1.75, CZ+.05), (X1+.03, 1.75, CZ+.02)], .015, S, .03)
# wiper, roof
cyl((X1+.003, FL+.10, -.04), (X1+.03, FL+.10, -.04), .022, B); rail([(X1+.022, FL+.10, -.04), (X1+.022, 1.62, -.26)], .007, B); rail([(X1+.010, 1.40, -.36), (X1+.010, 1.96, -.16)], .008, 'rubber')
cx = (X0+X1)/2; hx = (X1-X0)/2 + .11
loft([[(cx-hx+i, RF+h, -CZ-.10+i), (cx+hx-i, RF+h, -CZ-.10+i), (cx+hx-i, RF+h, CZ+.10-i), (cx-hx+i, RF+h, CZ+.10-i)] for i, h in ((.02, .0), (.0, .015), (.0, .06), (.03, .085), (.16, .105))], Y)
box(X0+.03, X1-.03, RF-.012, RF+.004, -CZ+.05, CZ-.05, B, 0)
with wall(cx-.30, RF+.104, 0, 'y'): louvre(.22, .5, 4, D)
lathe([(.055, 0), (.055, .02), (.042, .03)], B, 'y', cx+.1, RF+.10, 0, 12); lathe([(.042, .025), (.042, .08), (.03, .11), (0, .115)], 'lamp_amber', 'y', cx+.1, RF+.10, 0, 12, cap=False)
cyl((X0+.06, RF+.09, -.5), (X0+.0, RF+.16, -.5), .005, B)

PX, PT = station(SX, CUSH, FL, .36, 'top')
extinguisher(X0+.10, FL, -.52); box(X0+.01, X0+.06, FL+.2, FL+.24, -.55, -.49, B, 0)
empty('mark_step_1', (0, .27, -.82)); empty('mark_step_2', (0, .57, -.82)); empty('mark_grab_L', (X1+.06, 1.45, -CZ-.05)); empty('mark_door_L', (.775, 1.5, -.048), parent=doorL)
finish('roller')
