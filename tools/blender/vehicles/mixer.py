# The concrete mixer truck: a Mack Granite GU813 (6x4) with a McNeilus 10 yd rear-discharge drum (js/plantmodels.js
# mixerTruckModel, MIXER_DIM). blender -b --python tools/blender/vehicles/mixer.py  ->  assets/models/vehicles/mixer.glb
#
# Sizes (metres; 1.6 units a metre). The cab, hood and front end are the dump truck's Mack Granite (dumptruck.py, the
# same cab: 113.5 in (2.883 m) bumper to back of cab, Mack Granite spec sheet): back of the cab x 0.62, bumper x 3.53,
# front axle x 2.95 on 11R22.5 tyres (0.52 m), seat cushion 1.83 m, roof 3.02 m. Wheelbase 236 in (5.99 m) to the
# middle of the tandem (a dealer listing of a 2017 GU813 10.5 yd mixer). Estimates (no McNeilus sheet reachable here):
# the tandem spread 1.32 m (52 in), the drum (4.6 m long, 2.36 m across, its axis 2.4 m up at x -1.85, the open
# end up 0.19 rad), the hopper top 3.9 m, the chute, the water tank on the right side. Every pivot is the drawn model's own: the steered front
# wheels, the four dual-tyre rear wheels (one node a side an axle), the drum (it turns), the chute, the driver's door
# hinged at its front edge. The cab's control by his right hand is the drum lever (ctl_drum).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_white', 0xeef2f6, metal=0.3, rough=0.38)
paintc = mat('paint_white_cap', 0xf1f5f9, metal=0.3, rough=0.34)
drumm = mat('drum_white', 0xf8fafc, metal=0.3, rough=0.38)
stripe = mat('drum_stripe', 0xea580c, rough=0.45)
chutem = mat('chute_grey', 0x64748b, metal=0.5, rough=0.45)
water = mat('water_tank', 0x2b6cb0, metal=0.3, rough=0.4)
dark = mat('frame_dark', 0x1f2937, metal=0.3, rough=0.6)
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

FX, FZ, WR = 2.95, 1.02, 0.52
TM = FX - 5.994                                          # the middle of the tandem: 236 in wheelbase
R1, R2 = TM + 0.66, TM - 0.66                            # 52 in spread (est.)
RZ = FZ - 0.13                                           # the dual pairs' centre lines (the drawn wheels)     # wheel pivots and tyre radius (hvDumpTruckModel)
X0, X1, ZW, FL, BELT, ROOF = 0.62, 2.08, 1.15, 1.32, 1.98, 2.90   # cab: back, front, half width, floor, beltline, roof underside
FB = X0 + 2.91                                           # bumper face: 113.5 in (2.88 m) BBC plus the bumper's rubber
DRX, DRY, DRT, DRL, DRR = -1.85, 2.4, -0.19, 4.6, 1.18  # the drum (MIXER_DIM.drum: the open end up at the back)
CHX, CHY = -4.6, 2.4                                     # the chute pivot
DX, DZ = X1 - 0.05, -ZW                                  # door hinge (userData.door)
body = empty('body')

# --- Chassis: frame rails, cross members, bumper, fuel tank, battery box, steps, rear lights and mud flaps
for z in (-0.46, 0.46):
    box('rail%.2f' % z, (8.0, 0.26, 0.1), (-0.45, 0.95, z), steel, body)
for x in (-4.3, -3.0, -0.5, 1.6, 3.2):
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
box('rear_cross', (0.12, 0.24, 2.3), (-4.38, 0.86, 0), steel, body)
for z in (-0.95, 0.95):
    box('tail%.2f' % z, (0.04, 0.14, 0.24), (-4.45, 0.92, z), red, body)
    box('indic_r%.2f' % z, (0.04, 0.1, 0.1), (-4.45, 0.92, z * 0.8), amber, body)
    box('mudflap%.2f' % z, (0.03, 0.55, 0.5), (-4.3, 0.55, z), black, body)
box('rear_tape', (0.01, 0.07, 1.4), (-4.445, 0.79, 0), reflect, body)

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
# the yellow park-brake knob and red trailer knob on the dash, the drum control lever by his right hand
pb = empty('ctl_parkbrake', (1.84, 2.02, -0.22))
box('parkbrake_knob', (0.05, 0.05, 0.05), (-0.03, 0, 0), mat('knob_yellow', 0xf2c200, rough=0.4), pb, rot=(0.785, 0, 0))
hv = empty('ctl_drum', (1.05, 1.62, -0.18))
rod('drum_lever', (0, 0, 0), (0, 0.3, 0), 0.012, steel, hv)
cyl('drum_knob', 0.025, 0.05, (0, 0.32, 0), black, 'y', hv, 10)
empty('mark_drum_grip', (0, 0.32, 0), parent=hv)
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
    for s, sd in ((-1, 'L'), (1, 'R')):
        w = empty(name + sd, (x, WR, s * RZ))
        wheel(w, -s * 0.165, s, inner=True)
        wheel(w, s * 0.165, s)
    cyl(name + '_axle', 0.09, 2 * RZ - 0.3, (x, WR, 0), steel, 'z', body, 12)
    box(name + '_diff', (0.4, 0.36, 0.36), (x, WR, 0), iron, body)
for s in (-1, 1):
    box('tandem_fender%d' % s, (2.5, 0.06, 0.66), (TM, 1.2, s * 1.12), dark, body)

# --- Behind the cab: the water tank, the drum on its pedestal and rear rollers, the hopper, the chute, the ladder
cyl('water_tank', 0.25, 1.4, (-1.0, 1.2, 0.95), water, 'x', body, 20)
box('drum_pedestal', (0.4, 0.8, 0.9), (DRX + DRL / 2 - 0.25, 1.48, 0), dark, body, bevel=0.04)
for z in (-0.6, 0.6):
    rod('roller_post%.1f' % z, (DRX - DRL / 2 + 0.6, 1.05, z), (DRX - DRL / 2 + 0.55, 2.7, z * 1.05), 0.08, dark, body)
box('drum_subframe', (DRL + 0.6, 0.16, 1.1), (DRX, 1.16, 0), dark, body)
dr = empty('drum', (DRX, DRY, 0), rz=DRT)
hl = DRL / 2
prof = [(0.0, -hl), (0.45, -hl + 0.05), (0.58, -hl + 0.4), (DRR * 0.97, -0.9), (DRR, 0.2), (DRR * 0.84, 1.1), (0.55, hl - 0.15), (0.2, hl)]
for i in range(len(prof) - 1):
    (r0, y0), (r1, y1) = prof[i], prof[i + 1]
    # each band of the lathe: a cone frustum along the drum's axis (game x = the lathe's y; the opening at -x, as drawn)
    cyl('drum_band%d' % i, max(r0, 0.02), abs(y1 - y0), ((y0 + y1) / 2, 0, 0), drumm, 'x', dr, 32, r2=max(r1, 0.02), cap=(i in (0, len(prof) - 2)))
for k in range(6):   # the spiral stripes, as tilted bands round the belly
    a = 2 * math.pi * k / 6
    box('drum_stripe%d' % k, (2.2, 0.03, 0.22), (0.1, (DRR + 0.005) * math.cos(a), (DRR + 0.005) * math.sin(a)), stripe, dr, rot=(a, 0.5, 0))
torus('roller_ring', 0.74, 0.06, (-hl + 0.5, 0, 0), iron, axis='x', parent=dr, major=28, minor=8)
hx = DRX - hl - 0.2
for s in (-1, 1):
    box('hopper_side%d' % s, (0.85, 0.6, 0.04), (hx, 3.6, s * 0.4), chutem, body, rot=(s * 0.45, 0, 0))
for s in (-1, 1):
    box('hopper_end%d' % s, (0.04, 0.6, 0.85), (hx + s * 0.4, 3.6, 0), chutem, body, rot=(0, 0, -s * 0.45))
box('collector', (0.5, 0.4, 0.6), (hx + 0.05, 3.0, 0), chutem, body)
ch = empty('chute', (CHX, CHY, 0))
cyl('chute_trough', 0.22, 1.5, (-0.6, -0.4, 0), chutem, 'x', ch, 16, rot=(0, 0, -0.55))
cyl('chute_hinge', 0.08, 0.5, (0, 0, 0), iron, 'z', ch, 12)
for s in (-1, 1):
    rod('ladder_rail%d' % s, (hx - 0.25, 0.8, 0.8 + s * 0.25), (hx - 0.15, 3.3, 0.8 + s * 0.25), 0.025, chrome, body)
for i in range(8):
    y = 1.0 + i * 0.3
    rod('ladder_rung%d' % i, (hx - 0.22, y, 0.55), (hx - 0.22, y, 1.05), 0.02, chrome, body)

# where Kelo-1 sits (userData.seat: HV_SEAT(0.98, 1.83, -0.5), his origin 0.3 units under the cushion top)
empty('seat', (0.98, 1.83 - 0.3 / 1.6, -0.5))

join_parts()
share_meshes()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/mixer.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/mixer.png', views=('front3q', 'side', 'rear3q'))
