# The farm grain truck (js/farmmodels.js farmGrainTruckModel, sizes in GRAIN_DIM).
# blender -b --python tools/blender/vehicles/graintruck.py  ->  assets/models/vehicles/graintruck.glb
#
# Reference: Freightliner M2 106 day cab, 106 in (2.69 m) bumper to back of cab (freightliner.com, quoted by
# rentalyard.com; read through a web search, 2026-12-15), on a tandem chassis with a 20 ft (6.1 m) grain box and a
# roll tarp. Here: bumper face x 4.14, back of cab x 1.45; front wheels x 3.0 (+-1.0), the tandem at x -1.6 and -2.95
# (1.35 m spread, 5.28 m wheelbase to its middle: the drawn one, not checked against a sheet), duals at +-0.78 +-0.165,
# 11R22.5 class tyres 0.52 m in radius; 2.44 m over the box. The cab roof (its underside 2.85 m, not checked against a
# sheet) is set so adult Kelo (about 1.03 m seated) clears it from the 1.75 m cushion. The box tips about its back
# edge (bed pivot -4.8, 1.15: its front wall 0.15 m behind the cab); the grain heap stays the drawn one.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_white', 0xc9ccc6, metal=0.25, rough=0.35)
boxp = mat('paint_box', 0x1d6a86, metal=0.25, rough=0.4)
tarp = mat('tarp', 0x3d4a3a, rough=0.9)
steel = mat('steel', 0x6b7179, metal=0.7, rough=0.45)
iron = mat('iron', 0x2c2f33, metal=0.5, rough=0.65)
alu = mat('alu', 0xc4cad1, metal=0.85, rough=0.3)
black = mat('black', 0x141619, rough=0.7)
rubber = mat('tyre', 0x141518, rough=0.92)
chrome = mat('chrome', 0xdde3e8, metal=1.0, rough=0.15)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
seatm = mat('seat', 0x26292e, rough=0.85)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.5)

FX, FZ, R1, R2, RZ, WR = 3.0, 1.0, -1.6, -2.95, 0.78, 0.52
FB, X0, X1 = 4.14, 1.45, 2.95          # bumper face, back and front of the cab
FL, CUSH, ROOF, BELT = 1.25, 1.75, 2.85, 1.95
BX, BY, BL = -4.8, 1.15, 6.1
body = empty('body')

# --- Chassis
for z in (-0.42, 0.42):
    box('rail%.2f' % z, (8.3, 0.28, 0.09), (-0.2, 0.95, z), steel, body)
for x in (-3.8, -2.3, -0.4, 1.4, 3.4):
    box('xmember%.1f' % x, (0.1, 0.18, 0.84), (x, 0.95, 0), steel, body)
box('bumper', (0.2, 0.32, 2.4), (FB - 0.1, 0.8, 0), chrome, body)
cyl('fuel_tank', 0.3, 1.2, (0.5, 0.78, -0.78), alu, 'x', body, 20)
for x in (0.0, 1.0):
    cyl('tank_strap%.1f' % x, 0.315, 0.05, (x, 0.78, -0.78), black, 'x', body, 20)
box('battery_box', (0.6, 0.45, 0.5), (0.6, 0.8, 0.82), steel, body)
for s in (-1, 1):
    box('step%d' % s, (0.4, 0.04, 0.22), (X0 + 0.45, 0.6, s * 1.12), iron, body)
    box('step_hanger%d' % s, (0.04, 0.4, 0.18), (X0 + 0.3, 0.78, s * 1.12), iron, body)
    box('tail%d' % s, (0.04, 0.14, 0.22), (BX - 0.05, 0.95, s * 1.0), red, body)
    box('mudflap%d' % s, (0.03, 0.5, 0.45), (-3.7, 0.55, s * 0.82), black, body)
box('rear_cross', (0.12, 0.22, 2.2), (-4.6, 0.9, 0), steel, body)
# box hoist (scissor) under the box
box('hoist', (0.8, 0.22, 0.6), (-1.0, 1.0, 0), iron, body)

# --- Hood (sloped M2 hood), fenders, grille, headlamps
hood = [(X1 - 0.02, 1.0), (FB - 0.15, 1.0), (FB - 0.05, 1.12), (FB - 0.05, 1.62), (FB - 0.35, 1.82), (X1 - 0.02, 1.98)]
profile('hood', hood, 2.0, paint, body, bevel=0.03)
for s in (-1, 1):
    pts = [(FX + 0.64 * math.cos(math.radians(a)), WR + 0.64 * math.sin(math.radians(a))) for a in range(-5, 186, 15)]
    pts += [(FX + 0.58 * math.cos(math.radians(a)), WR + 0.58 * math.sin(math.radians(a))) for a in range(185, -6, -15)]
    profile('fender%d' % s, pts, 0.4, paint, body, zc=s * 1.02)
    box('headlamp%d' % s, (0.04, 0.16, 0.36), (FB - 0.08, 1.42, s * 0.78), lamp, body)
    box('turn%d' % s, (0.04, 0.08, 0.1), (FB - 0.08, 1.42, s * 1.0), amber, body)
box('grille', (0.03, 0.5, 0.95), (FB - 0.04, 1.38, 0), black, body)
for i in range(6):
    box('grille_bar%d' % i, (0.02, 0.025, 0.95), (FB - 0.03, 1.17 + i * 0.085, 0), chrome, body)

# --- Cab: walls with door outlines, glass all round, roof with marker lights
L, CX = X1 - X0, (X0 + X1) / 2
box('cab_floor', (L, 0.08, 2.3), (CX, FL - 0.04, 0), steel, body)
for s in (-1, 1):
    box('cab_side%d' % s, (L, BELT - FL, 0.06), (CX, (FL + BELT) / 2, s * 1.12), paint, body)
    box('side_glass%d' % s, (L - 0.2, ROOF - BELT - 0.06, 0.01), (CX + 0.05, (BELT + ROOF) / 2, s * 1.12), glassm, body)
    box('door_gap%d' % s, (0.01, BELT - FL - 0.1, 0.004), (X0 + 0.2, (FL + BELT) / 2, s * 1.152), black, body)
    box('door_handle%d' % s, (0.18, 0.03, 0.03), (X0 + 0.35, BELT - 0.1, s * 1.16), chrome, body)
    box('bpillar%d' % s, (0.08, ROOF - BELT, 0.08), (X0 + 0.04, (BELT + ROOF) / 2, s * 1.1), paint, body)
    rod('apillar%d' % s, (X1 - 0.02, BELT, s * 1.1), (X1 - 0.18, ROOF, s * 1.08), 0.04, paint, body)
    rod('grab%d' % s, (X0 + 0.05, 1.3, s * 1.17), (X0 + 0.05, 2.1, s * 1.17), 0.016, chrome, body)
    box('mirror%d' % s, (0.06, 0.34, 0.16), (X1 + 0.1, 2.15, s * 1.4), black, body)
    rod('mirror_arm%d' % s, (X1 + 0.08, 2.25, s * 1.36), (X1 - 0.05, 2.2, s * 1.12), 0.014, black, body)
box('firewall', (0.06, BELT - FL, 2.3), (X1, (FL + BELT) / 2, 0), paint, body)
box('backwall', (0.06, ROOF - FL, 2.3), (X0, (FL + ROOF) / 2, 0), paint, body)
box('back_glass', (0.01, 0.34, 1.0), (X0 + 0.04, 2.35, 0), glassm, body)
box('windscreen', (0.01, math.hypot(ROOF - BELT, 0.16), 2.2), (X1 - 0.09, (BELT + ROOF) / 2, 0), glassm, body, rot=(0, 0, math.atan2(0.16, ROOF - BELT)))
box('roof', (L + 0.08, 0.1, 2.34), (CX - 0.02, ROOF + 0.05, 0), paint, body)
for i in range(5):
    box('roof_lamp%d' % i, (0.05, 0.04, 0.09), (X1 - 0.1, ROOF + 0.12, -0.5 + i * 0.25), amber, body)
# inside: the driver's seat (cushion top 1.75 m) and the passenger's, dash, steering wheel
for z in (-0.5, 0.5):
    box('seat_base%.1f' % z, (0.5, 0.12, 0.5), (2.2, CUSH - 0.06, z), seatm, body)
    box('seat_back%.1f' % z, (0.1, 0.62, 0.5), (1.92, CUSH + 0.33, z), seatm, body, rot=(0, 0, 0.14))
    box('seat_riser%.1f' % z, (0.3, CUSH - 0.12 - FL, 0.3), (2.2, (FL + CUSH - 0.12) / 2, z), black, body)
box('dash', (0.36, 0.14, 2.1), (X1 - 0.22, BELT + 0.02, 0), black, body, rot=(0, 0, 0.18))
st = torus('steering', 0.21, 0.017, (2.62, 2.0, -0.5), black, axis='x', major=22, minor=5)
st.parent = body
st.rotation_euler = (0, -0.6, 0)
# the exhaust stack behind the cab (right side)
cyl('stack', 0.07, 1.8, (X0 - 0.1, 2.6, 1.05), chrome, 'y', body, 14)
cyl('stack_cap', 0.075, 0.06, (X0 - 0.1, 3.52, 1.05), black, 'y', body, 14)

# --- Wheels: steered fronts, the tandem with duals
def wheel(e, z, side, inner=False):
    h = empty(e.name + '_t%.2f' % z, (0, 0, z), parent=e)
    if inner:
        cyl(e.name + '%.2f_tyre' % z, WR - 0.012, 0.28, (0, 0, 0), rubber, 'z', h, 24)
    else:
        tyre(e.name + '%.2f' % z, WR, 0.3, h, rubber, alu, iron, side=side, verts=24)
    flatten(h, e)
for name, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    wheel(empty(name, (FX, WR, z)), 0, 1 if z > 0 else -1)
for name, x, z in (('wheel_R1L', R1, -RZ), ('wheel_R1R', R1, RZ), ('wheel_R2L', R2, -RZ), ('wheel_R2R', R2, RZ)):
    w = empty(name, (x, WR, z))
    s = 1 if z > 0 else -1
    wheel(w, -s * 0.165, s, inner=True)
    wheel(w, s * 0.165, s)
for x in (R1, R2):
    cyl('axle%.2f' % x, 0.08, 1.4, (x, WR, 0), steel, 'z', body, 12)
    box('diff%.2f' % x, (0.38, 0.34, 0.34), (x, WR, 0), iron, body)
box('front_axle', (0.14, 0.14, 1.8), (FX, WR, 0), iron, body)

# --- The grain box, hinged at its back edge (floor 1.21 m up), roll tarp along its right top rail
bed = empty('bed', (BX, BY, 0))
box('box_floor', (BL, 0.12, 2.4), (BL / 2, 0.06, 0), boxp, bed)
for s in (-1, 1):
    box('box_side%d' % s, (BL, 1.4, 0.08), (BL / 2, 0.75, s * 1.18), boxp, bed)
    box('box_rail%d' % s, (BL + 0.04, 0.08, 0.12), (BL / 2, 1.47, s * 1.18), boxp, bed)
    for i in range(7):
        box('box_post%d_%d' % (s, i), (0.07, 1.3, 0.05), (0.3 + i * 0.92, 0.72, s * 1.2), boxp, bed)
    box('box_sill%d' % s, (BL, 0.14, 0.1), (BL / 2, 0.07, s * 1.2), boxp, bed)
    box('subframe%d' % s, (BL - 0.2, 0.14, 0.1), (BL / 2, -0.03, s * 0.42), steel, bed)
box('box_front', (0.08, 1.4, 2.4), (BL, 0.75, 0), boxp, bed)
box('endgate', (0.08, 1.4, 2.4), (0.02, 0.75, 0), boxp, bed)
box('grain_door', (0.02, 0.4, 0.5), (-0.03, 0.35, 0), steel, bed)
for z in (-1.05, 1.05):
    cyl('endgate_pin%.2f' % z, 0.04, 0.12, (-0.03, 1.42, z), iron, 'z', bed, 10)
cyl('tarp_roll', 0.12, 6.0, (BL / 2, 1.5, 1.1), tarp, 'x', bed, 12)
for i in range(4):
    rod('tarp_bow%d' % i, (0.6 + i * 1.6, 1.47, -1.15), (0.6 + i * 1.6, 1.62, 0), 0.015, steel, bed, 6)
    rod('tarp_bow%db' % i, (0.6 + i * 1.6, 1.62, 0), (0.6 + i * 1.6, 1.47, 1.15), 0.015, steel, bed, 6)

empty('seat', (2.2, CUSH - 0.3 / 1.6, -0.5))

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/graintruck.glb')))
