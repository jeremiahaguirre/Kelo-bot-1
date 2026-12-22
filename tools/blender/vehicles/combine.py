# The combine harvester (js/farmmodels.js farmCombineModel, sizes in COMBINE_DIM), without its header.
# blender -b --python tools/blender/vehicles/combine.py  ->  assets/models/vehicles/combine.glb
#
# Sizes (metres; 1.6 units a metre). Reference: John Deere S780 class (koneviesti.fi konedata, S760-S790 2017-):
# 3.99 m wide without the header, 4.0 m high to the cab; length 9.0 m here with the unloading auger folded (the S770
# on the same chassis: 9.1 m, lectura-specs). Drive tyres 1.9 m across (620/70R42 class), 0.65 m wide, centred
# +-1.67 m, so 3.99 m over them; steering tyres 1.24 m across at x -3.1 (4.7 m wheelbase: the drawn one, not checked
# against a sheet). Cab floor 2.3 m, roof underside 3.85 m, seat cushion 2.75 m: adult Kelo (about 1.03 m seated) fits.
# Pivots (all COMBINE_DIM's): the unloading auger on the grain tank's back-left corner (-2.2, 3.55, -1.58), folded
# along the left side, its spout 6.0 m out; js/farm.js swings it out (about y) while it unloads. The grain heap in
# the tank and the header hitch point stay the drawn ones.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_teal', 0x1d6a86, metal=0.15, rough=0.32)
paint2 = mat('paint_teal_dark', 0x154d62, metal=0.15, rough=0.4)
dark = mat('chassis_dark', 0x262b30, rough=0.65)
cream = mat('rim_cream', 0xe7dcc0, metal=0.3, rough=0.4)
rubber = mat('tyre', 0x17181b, rough=0.95)
steel = mat('steel', 0x9aa4ab, metal=0.75, rough=0.35)
chrome = mat('exhaust_steel', 0x30343a, metal=0.6, rough=0.4)
glassm = mat('glass', 0x9fc4d8, metal=0.1, rough=0.05, alpha=0.35)
lamp = mat('lamp_white', 0xfff4d6, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.4)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.4)
yellow = mat('pto_yellow', 0xe0a92a, rough=0.45)
seatm = mat('seat', 0x2b2f35, rough=0.85)
seatp = mat('seat_passenger', 0x2b2f35, rough=0.85)   # the other seats: body_seat is the driver's alone (the seat that slides for Kelo-1)

FX, FR, FZ, FW = 1.6, 0.95, 1.67, 0.65          # drive wheels (COMBINE_DIM)
RX, RR, RZ, RW = -3.1, 0.62, 1.2, 0.45          # steering wheels
AX, AY, AZ, AL = -2.2, 3.55, -1.58, 6.0         # unloading auger pivot and length
FLOOR, CUSH, ROOF = 2.3, 2.75, 3.85             # cab floor, seat cushion top, roof underside
body = empty('body')

def ag_tyre(name, r, w, parent, side, n):
    cyl(name + '_tyre', r * 0.97, w, (0, 0, 0), rubber, 'z', parent, 28, cap=False)   # open sides: the walls and rim close them
    cyl(name + '_web', r * 0.8, 0.02, (0, 0, 0), dark, 'z', parent, 24)
    for s in (-1, 1):
        torus(name + '_wall%d' % s, r * 0.84, r * 0.12, (0, 0, s * (w / 2 - r * 0.12)), rubber, 'z', parent, major=28, minor=5)
    for i in range(n):
        a = 2 * math.pi * i / n
        for s in (-1, 1):
            box(name + '_lug%d_%d' % (i, s), (0.08, 0.06, w * 0.5), (math.cos(a + s * 0.05) * (r - 0.03), math.sin(a + s * 0.05) * (r - 0.03), s * w * 0.24), rubber, parent, rot=(0, s * 0.45, a + math.pi / 2))
    rr = r * 0.62
    cyl(name + '_rim', rr, w * 0.5, (0, 0, side * (w * 0.25 - 0.02)), cream, 'z', parent, 24)
    cyl(name + '_dish', rr * 0.7, 0.04, (0, 0, side * (w * 0.5 - 0.03)), cream, 'z', parent, 24)
    cyl(name + '_hub', rr * 0.3, 0.08, (0, 0, side * (w * 0.5 - 0.05)), dark, 'z', parent, 12)
    for i in range(8):
        a = 2 * math.pi * i / 8
        cyl(name + '_bolt%d' % i, 0.02, 0.04, (math.cos(a) * rr * 0.5, math.sin(a) * rr * 0.5, side * (w * 0.5 - 0.03)), dark, 'z', parent, 6)

# --- Wheels
for name, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    ag_tyre(name, FR, FW, empty(name, (FX, FR, z)), 1 if z > 0 else -1, 20)
for name, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    ag_tyre(name, RR, RW, empty(name, (RX, RR, z)), 1 if z > 0 else -1, 16)

# --- Chassis: drive axle housing and final drives, rear steering axle
box('drive_axle', (0.4, 0.4, 2.7), (FX, FR, 0), dark, body)
for s in (-1, 1):
    cyl('final_drive%d' % s, 0.32, 0.25, (FX, FR, s * 1.22), dark, 'z', body, 16)
box('rear_axle', (0.24, 0.24, 2.2), (RX, RR + 0.05, 0), dark, body)
box('rear_axle_mount', (0.5, 0.6, 0.6), (RX, RR + 0.4, 0), dark, body)

# --- Body: the separator housing (rotor and sieves inside), side panels with louvres and doors, the cream band
# (it stops at the cab's back wall, x 1.4; under the cab only its nose runs on, below the cab floor)
box('separator', (5.8, 1.65, 2.6), (-1.5, 2.075, 0), paint, body, bevel=0.06)
box('separator_nose', (1.2, 0.9, 2.6), (2.0, 1.7, 0), paint, body, bevel=0.04)
box('band', (5.6, 0.1, 2.7), (-1.4, 2.95, 0), cream, body)
for s in (-1, 1):
    for i in range(3):
        box('side_door%d_%d' % (s, i), (1.2, 1.1, 0.02), (-3.4 + i * 1.5, 2.05, s * 1.305), paint2, body)
        box('door_latch%d_%d' % (s, i), (0.12, 0.04, 0.03), (-2.9 + i * 1.5, 2.3, s * 1.32), dark, body)
    for i in range(10):
        box('louvre%d_%d' % (s, i), (0.05, 0.9, 0.025), (-4.2 + i * 0.12, 2.1, s * 1.31), dark, body)
    box('sieve_hatch%d' % s, (1.0, 0.4, 0.02), (-0.2, 1.55, s * 1.305), dark, body)
    box('tail_lamp%d' % s, (0.04, 0.16, 0.12), (-5.02, 1.95, s * 0.95), red, body)
    box('rear_amber%d' % s, (0.04, 0.1, 0.1), (-5.02, 1.78, s * 0.95), amber, body)
# engine deck behind the tank: the rotary screen and the exhaust stack
cyl('rotary_screen', 0.42, 0.12, (-3.4, 3.03, 0.3), dark, 'y', body, 20)
cyl('screen_rim', 0.45, 0.06, (-3.4, 3.0, 0.3), cream, 'y', body, 20)
cyl('exhaust', 0.07, 1.05, (-2.7, 3.475, 1.0), chrome, 'y', body, 12, r2=0.08)
cyl('exhaust_cap', 0.09, 0.06, (-2.7, 3.98, 1.0), dark, 'y', body, 12)
# straw chopper and spreader at the back
box('chopper', (0.6, 1.2, 2.2), (-4.7, 1.6, 0), dark, body, bevel=0.05)
for s in (-1, 1):
    cyl('spreader_disc%d' % s, 0.32, 0.05, (-4.7, 1.0, s * 0.5), dark, 'y', body, 20)
box('spreader_deflector', (0.4, 0.05, 2.0), (-4.85, 1.28, 0), steel, body)

# --- Grain tank with its fold-down extensions and grilles
box('tank', (3.4, 0.9, 2.8), (-0.7, 3.45, 0), paint, body, bevel=0.04)
for s in (-1, 1):
    box('tank_ext%d' % s, (3.3, 0.06, 0.5), (-0.7, 3.88, s * 1.14), paint2, body, rot=(0.12 * s, 0, 0))
for i in range(4):
    box('tank_grille%d' % i, (3.2, 0.05, 0.05), (-0.7, 3.92, (i - 1.5) * 0.7), dark, body)
box('tank_window', (0.02, 0.4, 0.9), (1.0, 3.45, 0), glassm, body)

# --- Feeder house (the header hangs on its face), lift cylinders, the PTO coupler
fh = [(1.95, 0.85), (3.05, 0.75), (3.05, 2.15), (1.95, 2.15)]
profile('feeder', fh, 1.4, paint, body, bevel=0.04)
box('feeder_face', (0.06, 1.3, 1.5), (3.08, 1.45, 0), dark, body)
for s in (-1, 1):
    rod('lift_barrel%d' % s, (1.75, 0.8, s * 0.76), (2.4, 1.2, s * 0.76), 0.055, dark, body, 10)
    rod('lift_rod%d' % s, (2.35, 1.17, s * 0.76), (2.75, 1.42, s * 0.76), 0.032, steel, body, 8)
cyl('pto_shaft', 0.055, 0.28, (3.12, 1.0, -0.68), steel, 'x', body, 10)
cyl('pto_guard', 0.1, 0.18, (3.04, 1.0, -0.68), yellow, 'x', body, 10, r2=0.12)

# --- Cab on the front: floor platform, glass, pillars, roof with work lights; ladder up the left side
box('cab_floor', (1.7, 0.15, 1.8), (2.25, FLOOR - 0.075, 0), dark, body)
H = ROOF - FLOOR
box('cab_glass', (1.6, H, 1.7), (2.3, (FLOOR + ROOF) / 2, 0), glassm, body)
for x in (1.5, 3.1):
    for s in (-1, 1):
        box('pillar%.1f_%d' % (x, s), (0.07, H, 0.07), (x, (FLOOR + ROOF) / 2, s * 0.85), dark, body)
box('cab_roof', (1.9, 0.15, 1.95), (2.3, ROOF + 0.075, 0), paint, body, bevel=0.04)
for z in (-0.75, -0.25, 0.25, 0.75):
    box('work_lamp%.2f' % z, (0.06, 0.06, 0.18), (3.24, ROOF + 0.06, z), lamp, body)
box('beacon', (0.1, 0.05, 0.1), (1.5, ROOF + 0.12, 0.7), amber, body)   # folded down for transport (4.0 m)
for s in (-1, 1):
    box('mirror%d' % s, (0.04, 0.32, 0.16), (2.9, 3.3, s * 1.12), dark, body)
    rod('mirror_arm%d' % s, (2.9, 3.4, s * 1.1), (2.9, 3.5, s * 0.86), 0.015, dark, body)
# inside: seat (cushion top 2.75 m) centred in the cab
box('seat_cushion', (0.45, 0.15, 0.45), (2.1, CUSH - 0.075, 0), seatm, body)
box('seat_back', (0.1, 0.6, 0.45), (1.84, CUSH + 0.3, 0), seatm, body, rot=(0, 0, 0.12))
box('seat_base', (0.3, CUSH - 0.15 - FLOOR, 0.3), (2.1, (FLOOR + CUSH - 0.15) / 2, 0), dark, body)

# --- The driver's place. John Deere S700 CommandView III layout (est. from JD S700 cab photos and the operator's
# manual pictures; no dimensioned sheet): the seat on the centre line, a tilting wheel on a pedestal in front of it,
# two brake pedals right of the column and the column-tilt pedal left of it; the CommandPro lever at the front of the
# right armrest console, the CommandCenter display on the right front corner post, the trainer seat on the left.
# H-point 0.10 m over the cushion and about 0.13 m ahead of the backrest (0.55 m over the floor); a 15 in (0.38 m)
# wheel 0.46 m ahead of and 0.38 m over the H-point, its plane 30 degrees from flat (column 60 degrees down, forward)
HX, HY, HZ = 2.02, CUSH + 0.1, 0.0
gauge = mat('gauge_face', 0xe8ecef, rough=0.4)
screen = mat('screen', 0x10161c, rough=0.15, emit=0x2a4a5a, emit_strength=0.3)
box('headrest', (0.1, 0.2, 0.3), (1.74, CUSH + 0.69, 0), seatm, body)
box('armrest_L', (0.42, 0.06, 0.09), (2.06, CUSH + 0.2, -0.33), seatm, body)
# the right armrest console (CommandARM): the lever at its front, switches along its top
box('console', (0.62, 0.22, 0.17), (2.08, CUSH + 0.06, 0.38), dark, body)
box('console_pad', (0.36, 0.03, 0.12), (1.96, CUSH + 0.185, 0.38), seatp, body)
for i in range(3):
    box('console_sw%d' % i, (0.05, 0.012, 0.035), (2.2 + i * 0.06, CUSH + 0.176, 0.42), mat('button', 0x9aa4ab, rough=0.4), body)
# the steering pedestal (the column tilts on it), the gauge pod on its top
box('pedestal', (0.22, 0.48, 0.24), (2.78, FLOOR + 0.24, 0), dark, body)
WX, WY, WZ, WRIM = HX + 0.495, HY + 0.38, HZ, 0.19
A = math.radians(60)
sw = empty('ctl_steering', (WX, WY, WZ), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), dark, axis='x', parent=sw, major=24, minor=6)
for a in (90, 210, 330):
    rod('spoke%d' % a, (0, 0, 0), (0, WRIM * math.sin(math.radians(a)), WRIM * math.cos(math.radians(a))), 0.012, dark, sw)
cyl('hub', 0.05, 0.05, (0.01, 0, 0), dark, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.6, 0, 0), 0.032, dark, sw)   # into the pedestal top (2.78 m)
for nm, a in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(a)), WRIM * math.cos(math.radians(a))), parent=sw)
# the brake pedals, hung on a cross shaft from the pedestal's right side (left and right wheel brakes, latched
# together on the road), and the column-tilt pedal on its left
cyl('brake_shaft', 0.015, 0.17, (2.80, FLOOR + 0.32, 0.2), steel, 'z', body, 8)
for nm, z in (('brake_L', 0.162), ('brake_R', 0.24)):
    bp = empty('ctl_' + nm, (2.80, FLOOR + 0.32, z))
    rod(nm + '_arm', (0, 0, 0), (0.05, -0.16, 0), 0.011, steel, bp)
    box(nm + '_pad', (0.025, 0.09, 0.062), (0.07, -0.17, 0), dark, bp, rot=(0, 0, 0.3))
    empty('mark_pedal_' + nm, (0.055, -0.17, 0), parent=bp)
tp = empty('ctl_tilt', (2.78, FLOOR + 0.03, -0.17), rz=0.35)
box('tilt_pad', (0.12, 0.02, 0.07), (-0.06, 0.012, 0), dark, tp)
empty('mark_pedal_tilt', (-0.06, 0.03, 0), parent=tp)
# the CommandPro lever (ground speed forward and back, header and reel buttons under the thumb)
hv = empty('ctl_hydro', (2.33, CUSH + 0.15, 0.38))
rod('hydro_stalk', (0, 0, 0), (0, 0.07, 0), 0.012, steel, hv)
box('hydro_grip', (0.1, 0.06, 0.055), (0.01, 0.1, 0), dark, hv, bevel=0.012)
box('hydro_btns', (0.04, 0.012, 0.035), (0.03, 0.135, 0), mat('lever_yellow', 0xf2c200, rough=0.4), hv)
empty('mark_hydro_grip', (0.01, 0.1, 0), parent=hv)
# the throttle: a three-position engine speed rocker on the console
th = empty('ctl_throttle', (2.32, CUSH + 0.16, 0.44))
box('throttle_rocker', (0.04, 0.02, 0.025), (0, 0.01, 0), gauge, th)
# the CommandCenter display on the right front corner post, the gauge pod on the pedestal
box('display_arm', (0.04, 0.04, 0.18), (2.95, 3.12, 0.7), dark, body)
box('display', (0.03, 0.2, 0.26), (2.9, 3.2, 0.56), dark, body, rot=(0, -0.6, 0))
box('display_glass', (0.005, 0.17, 0.23), (2.882, 3.2, 0.548), screen, body, rot=(0, -0.6, 0))
box('cornerpost_pod', (0.07, 0.24, 0.12), (3.03, 3.0, 0.76), dark, body)
# the fold-down trainer seat against the left wall
box('trainer_seat', (0.36, 0.08, 0.3), (2.45, CUSH - 0.05, -0.64), seatp, body)
box('trainer_back', (0.3, 0.4, 0.05), (2.45, CUSH + 0.2, -0.82), seatp, body)
# anchors for his body: H-point, eyes, the ladder (rungs, the handrail), the door handle
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.62, FLOOR, HZ))
# ladder: stringers and rungs from the ground to the platform, a handrail
for z in (-1.1, -1.42):
    rod('ladder_rail%.2f' % z, (2.8, 0.45, z), (2.45, FLOOR, z), 0.022, steel, body)
for i in range(6):
    f = (i + 0.5) / 6
    box('rung%d' % i, (0.06, 0.025, 0.32), (2.8 - 0.35 * f, 0.45 + (FLOOR - 0.45) * f, -1.26), steel, body)
box('platform', (0.8, 0.05, 0.55), (2.25, FLOOR - 0.03, -1.15), steel, body)
rod('handrail', (2.65, FLOOR + 0.95, -1.4), (1.85, FLOOR + 0.95, -1.4), 0.02, yellow, body)
for i in range(6):
    f = (i + 0.5) / 6
    empty('mark_step_%d' % (i + 1), (2.8 - 0.35 * f, 0.45 + (FLOOR - 0.45) * f + 0.0125, -1.26))
empty('mark_grab_L', (2.25, FLOOR + 0.95, -1.4))
box('door_handle', (0.14, 0.03, 0.03), (2.4, FLOOR + 0.9, -0.87), dark, body)
empty('mark_door_L', (2.4, FLOOR + 0.9, -0.9))

# --- The unloading auger: tube folded along the left side, its spout 6.0 m out (a part of its own: 'spout')
auger = empty('auger', (AX, AY, AZ))
cyl('auger_tube', 0.17, AL, (AL / 2, 0, 0), cream, 'x', auger, 16)
for i in range(4):
    cyl('auger_band%d' % i, 0.185, 0.06, (0.6 + i * 1.6, 0, 0), dark, 'x', auger, 16)
box('auger_rest', (0.12, 0.25, 0.12), (4.3, -0.25, 0), dark, auger)
cyl('auger_turret', 0.24, 0.5, (0, -0.2, 0), dark, 'y', auger, 16)
spout = empty('spout', (AL, -0.3, 0), parent=auger)
cyl('spout_cone', 0.12, 0.6, (0, 0, 0), dark, 'y', spout, 12, r2=0.2)   # wide at the top like the drawn one

# where Kelo-1 sits (userData.seat, his origin 0.3 units under the cushion top)
empty('seat', (2.1, CUSH - 0.3 / 1.6, 0))

# nothing in the driver's place cuts anything else (the column into the pedestal and the pedals on their shaft are
# their mountings, so those two pairs are not checked)
cab = ['seat_cushion', 'seat_back', 'seat_base', 'headrest', 'armrest_L', 'console', 'console_pad', 'display', 'trainer_seat', 'trainer_back', 'cab_floor']
# nothing but the driver's place is inside the cab's free space (glass to glass, floor to roof)
bpy.context.view_layer.update()
inside = set(cab + ['pedestal', 'brake_shaft', 'console_sw0', 'console_sw1', 'console_sw2', 'display_glass', 'display_arm', 'cornerpost_pod'])
ctl = set(m.name for e in bpy.data.objects if e.name.startswith('ctl_') for m in meshes_of(e))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl and o.name != 'cab_glass']   # (the glass is the cab's skin)
space = box('cab_space', (1.48, 1.52, 1.6), (2.3, (FLOOR + ROOF) / 2, 0), dark)
assert_apart('cab space', space, others)
bpy.data.objects.remove(space)
assert_apart('steering', 'ctl_steering', cab + ['ctl_hydro', 'ctl_brake_L', 'ctl_brake_R', 'ctl_tilt', 'display_arm'])
assert_apart('brakes', ['ctl_brake_L'], ['ctl_brake_R', 'pedestal', 'cab_floor', 'ctl_tilt'])
assert_apart('brake_R', ['ctl_brake_R'], ['pedestal', 'cab_floor'])
assert_apart('tilt', 'ctl_tilt', ['pedestal', 'seat_base'])
assert_apart('lever', ['ctl_hydro', 'ctl_throttle'], ['seat_cushion', 'seat_back', 'armrest_L', 'console_pad', 'display'])
assert_apart('seat', ['seat_cushion', 'seat_back', 'headrest'], ['console', 'armrest_L', 'pedestal', 'trainer_seat', 'trainer_back'])
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/combine.glb')))
