# The tandem-axle dump truck (js/heavymodels.js hvDumpTruckModel, which the game uses as dumpTruckModel).
# blender -b --python tools/blender/vehicles/dumptruck.py  ->  assets/models/vehicles/dumptruck.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is already in metres (HV_U) and every pivot here is its own:
# the steered front wheels at x 2.95, z +-1.02, the two driven rear axles (dual tyres) at x -1.32 and -2.68, all
# tyres 0.52 m in radius (11R22.5 class, 1.04 m across), so the wheelbase to the middle of the tandem is 4.95 m
# (Mack Granite GR64F with a 194 in wheelbase: 4.93 m); the tipping box hinged at the back (-3.42, 1.12, 0); the
# driver's door hinged at its front edge (2.03, 0, -1.15); the driver's seat cushion 1.83 m up.
# Reference for the body: Mack Granite day cab, 113.5 in (2.88 m) bumper to back of cab (macktrucks.com Granite page,
# read through a web search, 2026-12-15): the back of the cab stays at x 0.62 (the drawn one), so the bumper face is
# at x 3.53 here; the drawn model's hood is 0.6 m longer. One used GR64F listing gives 112 in (2.84 m) overall
# height and 96 in (2.44 m) width: the cab roof here is 3.02 m (raised 0.18 m over that listing so adult
# Kelo, about 1.03 m tall seated, clears it from the 1.83 m cushion), the box 2.48 m wide (2.57 m over its posts),
# the exhaust stack the highest point. The hoist ram and the load heap stay the drawn ones (the ram re-aims every
# frame between the frame and the box; the heap is shown and recoloured by the hauling code).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_red', 0xa3121a, metal=0.35, rough=0.38)
paintc = mat('paint_red_cap', 0xa8151d, metal=0.35, rough=0.34)
boxp = mat('paint_box', 0x34373c, metal=0.4, rough=0.55)
steel = mat('steel', 0x6b7179, metal=0.7, rough=0.45)
iron = mat('iron', 0x2c2f33, metal=0.5, rough=0.65)
alu = mat('alu', 0xc4cad1, metal=0.85, rough=0.3)
black = mat('black', 0x141619, rough=0.7)
rubber = mat('tyre', 0x141518, rough=0.92)
chrome = mat('chrome', 0xdde3e8, metal=1.0, rough=0.15)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
seatm = mat('seat', 0x26292e, rough=0.85)
seatp = mat('seat_passenger', 0x26292e, rough=0.85)   # the other seats: body_seat is the driver's alone (the seat that slides for Kelo-1)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.5)
reflect = mat('reflector', 0xe8e4d8, rough=0.3)

FX, R1, R2, FZ, WR = 2.95, -1.32, -2.68, 1.02, 0.52     # wheel pivots and tyre radius (hvDumpTruckModel)
X0, X1, ZW, FL, BELT, ROOF = 0.62, 2.08, 1.15, 1.32, 1.98, 2.90   # cab: back, front, half width, floor, beltline, roof underside
FB = X0 + 2.91                                           # bumper face: 113.5 in (2.88 m) BBC plus the bumper's rubber
BX, BY = -3.42, 1.12                                     # box hinge (userData.bed)
DX, DZ = X1 - 0.05, -ZW                                  # door hinge (userData.door)
body = empty('body')

# --- Chassis: frame rails, cross members, bumper, fuel tank, battery box, steps, rear lights and mud flaps
for z in (-0.46, 0.46):
    box('rail%.2f' % z, (7.0, 0.26, 0.1), (-0.05, 0.95, z), steel, body)
for x in (-3.0, -0.5, 1.6, 3.2):
    box('xmember%.1f' % x, (0.1, 0.18, 0.92), (x, 0.95, 0), steel, body)
box('bumper', (0.24, 0.34, 2.5), (FB - 0.12, 0.78, 0), steel, body, bevel=0.06)
box('bumper_rubber', (0.03, 0.1, 2.3), (FB + 0.005, 0.86, 0), black, body)
for z in (-0.7, 0.7):
    box('tow_hook%.1f' % z, (0.1, 0.08, 0.08), (FB + 0.03, 0.66, z), black, body)
cyl('fuel_tank', 0.3, 1.1, (0.1, 0.75, -0.82), alu, 'x', body, 24)
for x in (-0.3, 0.5):
    cyl('tank_strap%.1f' % x, 0.315, 0.05, (x, 0.75, -0.82), black, 'x', body, 24)
box('battery_box', (0.55, 0.5, 0.5), (0.2, 0.78, 0.86), steel, body, bevel=0.05)
box('battery_lid', (0.52, 0.012, 0.48), (0.2, 1.035, 0.86), iron, body)
for s in (-1, 1):
    for i, (y, x) in enumerate(((0.62, 1.38), (0.98, 1.32))):
        box('step%d_%d' % (s, i), (0.42, 0.04, 0.22), (x, y, s * 1.2), iron, body)
    box('step_hanger%d' % s, (0.04, 0.5, 0.18), (1.12, 0.8, s * 1.2), iron, body)
box('rear_cross', (0.12, 0.24, 2.3), (-3.58, 0.86, 0), steel, body)
for z in (-0.95, 0.95):
    box('tail%.2f' % z, (0.04, 0.14, 0.24), (-3.65, 0.92, z), red, body)
    box('indic_r%.2f' % z, (0.04, 0.1, 0.1), (-3.65, 0.92, z * 0.8), amber, body)
    box('mudflap%.2f' % z, (0.03, 0.55, 0.5), (-3.45, 0.55, z), black, body)
box('rear_tape', (0.01, 0.07, 1.4), (-3.645, 0.79, 0), reflect, body)
box('hoist_base', (0.3, 0.2, 0.5), (0.42, 0.95, 0), steel, body)

# --- Hood, fenders, grille, headlights (the hood runs from the firewall to the bumper)
hood = [(X1 - 0.03, 1.08), (FB - 0.12, 1.08), (FB - 0.03, 1.30), (FB - 0.06, 1.96), (FB - 0.3, 2.08), (X1 - 0.03, 2.20)]
profile('hood', hood, 1.86, paint, body, bevel=0.03)
box('hood_seam', (FB - X1 - 0.3, 0.012, 0.02), ((FB + X1) / 2 - 0.1, 2.15, 0), black, body)
for s in (-1, 1):
    # the fender: a 0.66 m arch round the tyre, a step plate behind it
    pts = [(FX + 0.66 * math.cos(math.radians(a)), 0.52 + 0.66 * math.sin(math.radians(a))) for a in range(-8, 189, 14)]
    pts += [(FX + 0.6 * math.cos(math.radians(a)), 0.52 + 0.6 * math.sin(math.radians(a))) for a in range(188, -9, -14)]
    profile('fender%d' % s, pts, 0.42, paint, body, zc=s * 1.0)
    box('fender_step%d' % s, (0.55, 0.06, 0.36), (FX - 0.55, 1.18, s * 1.0), paint, body)
    box('louvre%d' % s, (0.34, 0.15, 0.01), (FB - 0.55, 1.55, s * 0.935), black, body)
    box('headlamp_bezel%d' % s, (0.08, 0.17, 0.42), (FB - 0.06, 1.36, s * 0.68), black, body, bevel=0.03)
    box('headlamp%d' % s, (0.02, 0.13, 0.38), (FB - 0.015, 1.36, s * 0.68), lamp, body)
    box('turn%d' % s, (0.05, 0.08, 0.1), (FB - 0.03, 1.36, s * 0.92), amber, body)
    box('side_marker%d' % s, (0.08, 0.05, 0.03), (FX + 0.45, 1.18, s * 0.94), amber, body)
box('grille', (0.03, 0.62, 1.05), (FB - 0.04, 1.62, 0), black, body)
for i in range(7):
    box('grille_bar%d' % i, (0.02, 0.03, 1.08), (FB - 0.02, 1.36 + i * 0.087, 0), chrome, body)
for z in (-0.56, 0.56):
    box('grille_post%.2f' % z, (0.04, 0.68, 0.06), (FB - 0.02, 1.62, z), chrome, body)
box('emblem', (0.02, 0.08, 0.3), (FB - 0.005, 1.95, 0), chrome, body)

# --- Cab: floor, the right door and the walls, pillars, glass, roof with marker lights
L, CX = X1 - X0, (X0 + X1) / 2
box('cab_floor', (L, 0.08, ZW * 2), (CX, FL - 0.04, 0), steel, body)
box('cab_mat', (L - 0.1, 0.012, ZW * 2 - 0.1), (CX, FL + 0.006, 0), black, body)
box('door_R', (L - 0.1, BELT - FL + 0.12, 0.07), (CX, (FL + BELT) / 2 - 0.06, ZW), paint, body)
box('glass_R', (L - 0.12, ROOF - BELT - 0.04, 0.01), (CX - 0.03, (BELT + ROOF) / 2, ZW), glassm, body)
box('handle_R', (0.2, 0.03, 0.03), (X0 + 0.3, BELT - 0.12, ZW + 0.04), chrome, body)
for s in (-1, 1):
    box('bpillar%d' % s, (0.08, ROOF - BELT, 0.08), (X0 + 0.04, (BELT + ROOF) / 2, s * (ZW - 0.02)), paint, body)
    rod('apillar%d' % s, (X1 - 0.02, BELT, s * (ZW - 0.04)), (X1 - 0.2, ROOF, s * (ZW - 0.06)), 0.045, paint, body)
    rod('grab%d' % s, (X0 + 0.05, 1.45, s * (ZW + 0.06)), (X0 + 0.05, 2.5, s * (ZW + 0.06)), 0.018, chrome, body)
    # the West Coast mirror on two arms
    box('mirror%d' % s, (0.08, 0.38, 0.18), (X1 + 0.12, 2.25, s * 1.48), black, body)
    box('mirror_glass%d' % s, (0.01, 0.34, 0.15), (X1 + 0.075, 2.25, s * 1.48), chrome, body)
    rod('mirror_arm_t%d' % s, (X1 + 0.1, 2.38, s * 1.44), (X1 - 0.05, 2.3, s * ZW), 0.015, black, body)
    rod('mirror_arm_b%d' % s, (X1 + 0.1, 2.1, s * 1.44), (X1 - 0.05, 1.9, s * ZW), 0.015, black, body)
box('firewall', (0.07, BELT - FL + 0.12, ZW * 2), (X1, (FL + BELT) / 2 - 0.06, 0), paint, body)
box('backwall', (0.07, ROOF - FL, ZW * 2), (X0, (FL + ROOF) / 2, 0), paint, body)
box('back_glass', (0.01, 0.36, 1.0), (X0 + 0.04, 2.42, 0), glassm, body)
box('windscreen', (0.01, math.hypot(ROOF - BELT, 0.18), ZW * 2 - 0.1), (X1 - 0.1, (BELT + ROOF) / 2, 0), glassm, body, rot=(0, 0, math.atan2(0.18, ROOF - BELT)))
for z in (-0.35, 0.35):
    box('wiper%.2f' % z, (0.012, 0.5, 0.02), (X1 - 0.04, BELT + 0.25, z), black, body, rot=(0.3, 0, 0.2))
box('roof', (L + 0.1, 0.12, ZW * 2 + 0.06), (CX - 0.04, ROOF + 0.06, 0), paintc, body, bevel=0.05)
box('visor', (0.3, 0.04, ZW * 2 - 0.1), (X1 - 0.12, ROOF + 0.02, 0), black, body)
for i in range(5):
    box('roof_lamp%d' % i, (0.05, 0.04, 0.09), (X1 - 0.12, ROOF + 0.14, -0.5 + i * 0.25), amber, body)
# inside: two seats (the driver's on the left, cushion top 1.83 m), the dash and the steering wheel
for z in (-0.5, 0.5):
    box('seat_base%.1f' % z, (0.5, 0.13, 0.5), (0.98, 1.765, z), seatm if z < 0 else seatp, body)
    box('seat_back%.1f' % z, (0.12, 0.66, 0.5), (0.72, 2.12, z), seatm if z < 0 else seatp, body, rot=(0, 0, 0.14))
    box('seat_riser%.1f' % z, (0.32, 0.36, 0.32), (0.98, 1.52, z), black, body)
box('dash', (0.42, 0.14, ZW * 2 - 0.15), (X1 - 0.25, BELT + 0.02, 0), black, body, bevel=0.04, rot=(0, 0, 0.18))
# --- The driver's place (SAE J1100 style layout for a Class 8 day cab; est. from the seat and the cab: no Mack sheet):
# H-point 0.10 m over the cushion and 0.13 m ahead of the backrest, 0.61 m over the floor; a 20 in (0.51 m) wheel
# 0.48 m ahead of and 0.40 m above the H-point, its plane 40 degrees from flat; suspended brake and floor-hinged
# throttle under the wheel, 0.85-0.9 m ahead of the H-point; Allison push-button shift pad and the gauges on the dash
HX, HY, HZ = 0.91, 1.93, -0.5
seat_l = -0.5
box('headrest', (0.1, 0.22, 0.32), (0.66, 2.55, seat_l), seatm, body)
for dz in (-0.27, 0.27):
    box('armrest%.2f' % dz, (0.32, 0.05, 0.06), (1.0, 2.07, seat_l + dz), seatm, body)
# instrument cluster: a hood over the gauges, facing him through the wheel
box('cluster', (0.12, 0.3, 0.62), (1.86, 2.16, -0.5), black, body, rot=(0, 0, -0.35))
for i, (dz, dy, r) in enumerate(((-0.17, 2.18, 0.085), (0.17, 2.18, 0.085), (0, 2.12, 0.05), (-0.27, 2.08, 0.04), (0.27, 2.08, 0.04))):
    cyl('gauge%d' % i, r, 0.01, (1.80, dy, -0.5 + dz), mat('gauge_face', 0xe8ecef, rough=0.4), 'x', body, 20, rot=(0, 0, -0.35))
box('shift_pad', (0.08, 0.14, 0.12), (1.86, 2.0, -0.12), black, body)
for i in range(4):
    box('shift_btn%d' % i, (0.012, 0.025, 0.08), (1.82, 1.95 + i * 0.03, -0.12), mat('button', 0x9aa4ab, rough=0.4), body)
# the steering wheel: rim, three spokes, the hub; the column runs down-forward into the dash
A = math.radians(50)   # the column axis: 50 degrees down from level, forward
WX, WY, WZ, WRIM = HX + 0.515, HY + 0.40, HZ, 0.255
sw = empty('ctl_steering', (WX, WY, WZ), rz=-A)
torus('rim', WRIM, 0.018, (0, 0, 0), black, axis='x', parent=sw, major=28, minor=6)
for a in (90, 210, 330):
    rod('spoke%d' % a, (0, 0, 0), (0, WRIM * math.sin(math.radians(a)), WRIM * math.cos(math.radians(a))), 0.014, black, sw)
cyl('hub', 0.06, 0.06, (0.01, 0, 0), black, 'x', sw, 16)
rod('column', (0.04, 0, 0), (0.5, 0, 0), 0.035, black, sw)
# hand grips at ten and two on the rim (the plane of the rim is the node's y-z plane)
for nm, a in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(a)), WRIM * math.cos(math.radians(a))), parent=sw)
# pedals: the suspended brake (hinged under the dash) and the floor-hinged throttle to its right
br = empty('ctl_brake', (1.86, 1.86, -0.55))
rod('brake_arm', (0, 0, 0), (-0.08, -0.34, 0), 0.015, steel, br)
box('brake_pad', (0.03, 0.09, 0.12), (-0.09, -0.36, 0), black, br, rot=(0, 0, 0.35))
empty('mark_pedal_brake', (-0.11, -0.36, 0), parent=br)
th = empty('ctl_throttle', (1.70, FL + 0.02, -0.33), rz=0.6)   # hinged at the heel, the pad rising forward
box('throttle_pad', (0.26, 0.025, 0.09), (0.13, 0.03, 0), black, th)
empty('mark_pedal_throttle', (0.15, 0.05, 0), parent=th)
# the yellow park-brake knob and red trailer knob on the dash, the dump-box control lever by his right hand
pb = empty('ctl_parkbrake', (1.84, 2.02, -0.22))
box('parkbrake_knob', (0.05, 0.05, 0.05), (-0.03, 0, 0), mat('knob_yellow', 0xf2c200, rough=0.4), pb, rot=(0.785, 0, 0))
hv = empty('ctl_hoist', (1.05, 1.62, -0.18))
rod('hoist_lever', (0, 0, 0), (0, 0.3, 0), 0.012, steel, hv)
cyl('hoist_knob', 0.025, 0.05, (0, 0.32, 0), black, 'y', hv, 10)
empty('mark_hoist_grip', (0, 0.32, 0), parent=hv)
# anchors for his body: H-point, eyes, climbing in (the left grab handle and the two steps)
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_grab_L', (X0 + 0.05, 2.3, -(ZW + 0.06)))
empty('mark_step_1', (1.38, 0.64, -1.2))
empty('mark_step_2', (1.32, 1.0, -1.2))
empty('mark_floor_heel', (HX + 0.62, FL, HZ))
# the exhaust stack (chrome, heat shield) and the air cleaner behind the cab
cyl('stack', 0.075, 1.95, (X0 - 0.02, 1.2 + 0.975, 1.36), chrome, 'y', body, 16, r2=0.075 * 1.08)
cyl('stack_cap', 0.08, 0.08, (X0 - 0.02, 3.18, 1.36), black, 'y', body, 16)
box('heat_shield', (0.2, 0.7, 0.05), (X0 - 0.02, 2.0, 1.44), alu, body)
cyl('air_cleaner', 0.18, 0.55, (X0 - 0.04, 1.75, -1.38), black, 'y', body, 20)

# --- The driver's door, hinged at its front edge (the game swings it open when he climbs in)
door = empty('door', (DX, 0, DZ))
box('door_panel', (L - 0.1, BELT - FL + 0.12, 0.07), (CX - DX, (FL + BELT) / 2 - 0.06, 0), paint, door)
box('door_glass', (L - 0.12, ROOF - BELT - 0.04, 0.01), (CX - 0.03 - DX, (BELT + ROOF) / 2, 0), glassm, door)
box('door_handle', (0.2, 0.03, 0.03), (X0 + 0.3 - DX, BELT - 0.12, -0.04), chrome, door)
box('door_handle_in', (0.16, 0.03, 0.03), (X0 + 0.3 - DX, BELT - 0.12, 0.07), chrome, door)
box('door_trim', (L - 0.14, 0.03, 0.02), (CX - DX, BELT + 0.01, -0.04), black, door)

# --- Wheels: steered fronts (single), two driven rear axles with duals each side
def wheel(e, z, side, inner=False):
    h = empty(e.name + '_t%.2f' % z, (0, 0, z), parent=e)
    if inner:   # the inner tyre of a dual pair: only its tread shows, between the outer tyre and the frame
        cyl(e.name + '%.2f_tyre' % z, WR - 0.012, 0.3, (0, 0, 0), rubber, 'z', h, 24)
        for i in range(12):
            a = 2 * math.pi * i / 12
            box(e.name + '%.2f_lug%d' % (z, i), (0.035, 0.024, 0.26), (math.cos(a) * (WR - 0.012), math.sin(a) * (WR - 0.012), 0), rubber, h, rot=(0, 0, a + math.pi / 2))
    else:
        tyre(e.name + '%.2f' % z, WR, 0.3, h, rubber, alu, iron, side=side, verts=24)
    flatten(h, e)
for name, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    w = empty(name, (FX, WR, z))
    wheel(w, 0, 1 if z > 0 else -1)
for name, x in (('wheel_R1', R1), ('wheel_R2', R2)):
    w = empty(name, (x, WR, 0))
    for s in (-1, 1):
        wheel(w, s * (0.78 - 0.165), s, inner=True)
        wheel(w, s * (0.78 + 0.165), s)
    cyl(name + '_axle', 0.09, 1.56, (0, 0, 0), steel, 'z', w, 12)
    box(name + '_diff', (0.4, 0.36, 0.36), (0, 0, 0), iron, w)

# --- The tipping box, hinged at the back (its floor 1.19 m up at rest)
bed = empty('bed', (BX, BY, 0))
box('box_floor', (3.95, 0.1, 2.36), (1.98, 0.07, 0), boxp, bed)
for s in (-1, 1):
    box('box_side%d' % s, (3.95, 1.06, 0.06), (1.98, 0.62, s * 1.2), boxp, bed)
    box('box_rail%d' % s, (4.0, 0.12, 0.14), (1.98, 1.15, s * 1.22), boxp, bed)
    box('box_sill%d' % s, (3.95, 0.16, 0.1), (1.98, 0.08, s * 1.22), boxp, bed)
    for i in range(5):
        box('box_post%d_%d' % (s, i), (0.08, 0.98, 0.07), (0.35 + i * 0.83, 0.6, s * 1.25), boxp, bed)
    box('box_tape%d' % s, (3.4, 0.07, 0.01), (1.98, 0.08, s * 1.275), reflect, bed)
    box('subframe%d' % s, (3.9, 0.14, 0.12), (1.95, -0.04, s * 0.46), steel, bed)
box('headboard', (0.08, 1.95, 2.48), (3.95, 0.98, 0), boxp, bed)
box('cab_shield', (0.7, 0.06, 2.48), (4.28, 1.92, 0), boxp, bed, rot=(0, 0, -0.05))
for i in range(4):
    box('headboard_rib%d' % i, (0.08, 1.8, 0.08), (3.99, 0.98, -0.9 + i * 0.6), boxp, bed)
box('tailgate', (0.08, 1.06, 2.36), (-0.04, 0.62, 0), boxp, bed)
for z in (-1.05, 1.05):
    cyl('tailgate_pin%.2f' % z, 0.05, 0.14, (-0.06, 1.18, z), iron, 'z', bed, 10)
box('tailgate_latch', (0.03, 0.08, 0.8), (-0.09, 0.95, 0), iron, bed)

# where Kelo-1 sits (userData.seat: HV_SEAT(0.98, 1.83, -0.5), his origin 0.3 units under the cushion top)
empty('seat', (0.98, 1.83 - 0.3 / 1.6, -0.5))

join_parts()
share_meshes()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/dumptruck.glb')))
render(os.environ.get('KELO_SHOTS', '/tmp/claude-0/s/713199308474/scratchpad/renders') + '/dumptruck.png', views=('front3q', 'side', 'rear3q'))
