# The single-drum vibratory soil roller (js/roadworks.js rwRollerModel(false), kind 'soilroller').
# blender -b --python tools/blender/vehicles/roller.py  ->  assets/models/vehicles/roller.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cat CS34 vibratory soil compactor (dealer spec pages):
# drum 1.016 m across and 1.27 m wide, 4.2 m long, 1.4 m wide, 2.5 m high with the ROPS cab.
# Kept from the drawn model: the drum's pivot at x 1.4375, radius 0.4875 m (0.975 m across) and the rear
# tyres' at x -0.8125, z +-0.625, radius 0.4375 m, and the seat. So this one is 4.15 m long, 1.30 m drum,
# 1.63 m wide over the rear tyres (the drawn track; the CS34 is 1.4 m), and the cab roof is 2.5 m high
# like the CS34 (the drawn cab, 1.96 m, is lower than seated Kelo-1's head).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
paint = mat('paint_yellow', 0xf2b705, metal=0.12, rough=0.38)
dark = mat('frame_dark', 0x1f2937, metal=0.3, rough=0.6)
drumm = mat('drum_steel', 0x9ca3af, metal=0.75, rough=0.35)
rubber = mat('tyre', 0x16171a, rough=0.92)
rim = mat('rim', 0xf2b705, metal=0.2, rough=0.45)
steel = mat('steel', 0x6b7280, metal=0.7, rough=0.4)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
black = mat('black', 0x15171a, rough=0.7)
seatm = mat('seat', 0x26292e, rough=0.85)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.6)
hub = mat('hub', 0x3a4250, metal=0.7, rough=0.4)

DX, DR, DW = 2.3 / U, 0.78 / U, 1.30
WX, WR, WZ = -1.3 / U, 0.7 / U, 1.0 / U
body = empty('body')

# --- The drum (spins; it also steers, as the drawn front 'wheel')
drum = empty('drum_F', (DX, DR, 0))
cyl('drum_shell', DR, DW, (0, 0, 0), drumm, 'z', drum, 36)
for s in (-1, 1):
    cyl('drum_cap%d' % s, DR * 0.55, 0.05, (0, 0, s * (DW / 2 + 0.02)), dark, 'z', drum, 18)
    cyl('drum_edge%d' % s, DR * 1.005, 0.04, (0, 0, s * (DW / 2 - 0.02)), steel, 'z', drum, 36)
    for i in range(6):
        a = 2 * math.pi * i / 6
        box('drum_web%d_%d' % (s, i), (0.04, DR * 0.4, 0.02), (math.cos(a) * DR * 0.72, math.sin(a) * DR * 0.72, s * (DW / 2 + 0.005)), dark, drum, rot=(0, 0, a))

# --- Drum frame: side plates, top beam, scrapers, the articulation joint
for s in (-1, 1):
    profile('yoke%d' % s, [(DX - 0.55, 0.35), (DX + 0.45, 0.35), (DX + 0.6, 0.75), (DX + 0.5, 1.15), (DX - 0.7, 1.15), (DX - 0.75, 0.75)], 0.08, paint, body, zc=s * (DW / 2 + 0.1), bevel=0.02)
    cyl('drum_mount%d' % s, 0.2, 0.06, (DX, DR, s * (DW / 2 + 0.16)), dark, 'z', body, 16)
box('yoke_top', (1.25, 0.18, DW + 0.28), (DX - 0.1, 1.07, 0), paint, body, bevel=0.04)
box('scraper_f', (0.06, 0.08, DW), (DX + 0.55, 0.42, 0), dark, body, rot=(0, 0, 0.6))
box('scraper_r', (0.06, 0.08, DW), (DX - 0.55, 0.42, 0), dark, body, rot=(0, 0, -0.6))
box('hitch_frame', (0.7, 0.3, 0.5), (0.62, 0.72, 0), dark, body, bevel=0.03)
cyl('articulation', 0.13, 0.5, (0.85, 0.72, 0), steel, 'y', body, 14)
for s in (-1, 1):
    cyl('steer_ram%d' % s, 0.045, 0.6, (0.8, 0.62, s * 0.3), steel, 'x', body, 10, rot=(0, s * 0.25, 0))
for s in (-1, 1):
    box('front_lamp%d' % s, (0.06, 0.1, 0.16), (DX + 0.48, 1.12, s * 0.5), lamp, body)

# --- Rear engine unit: frame, engine hood, fenders over the tyres, platform and the ROPS cab
box('rear_frame', (2.9, 0.35, 0.8), (-0.8, 0.62, 0), dark, body, bevel=0.04)
hood = [(-2.2, 0.75), (-0.66, 0.75), (-0.66, 1.42), (-2.05, 1.42), (-2.25, 1.2)]
profile('engine_hood', hood, 1.36, paint, body, bevel=0.05)
for i in range(7):
    box('hood_grille%d' % i, (0.012, 0.36, 1.0), (-2.23, 1.0 + 0 * i, -0.45 + i * 0.15), black, body) if False else None
box('rear_grille', (0.02, 0.4, 1.0), (-2.255, 1.05, 0), black, body)
for i in range(6):
    box('hood_louvre%d' % i, (0.5, 0.012, 0.06), (-1.5, 1.425, -0.4 + i * 0.16), black, body)
for s in (-1, 1):
    profile('fender%d' % s, [(WX - 0.55, 0.9), (WX + 0.55, 0.9), (WX + 0.45, 0.95), (WX - 0.45, 0.95)], 0.42, paint, body, zc=s * WZ)   # flush with the cab floor, 2.5 cm over the tyres
    box('tail_lamp%d' % s, (0.03, 0.1, 0.14), (-2.24, 1.3, s * 0.55), mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5), body)
box('rear_bumper', (0.12, 0.2, 1.3), (-2.25, 0.62, 0), dark, body, bevel=0.03)
cyl('exhaust', 0.06, 0.7, (-1.3, 1.75, 0.35), steel, 'y', body, 10)
cyl('exhaust_cap', 0.075, 0.07, (-1.3, 2.12, 0.35), black, 'y', body, 10)
# the operator platform and cab: floor at 0.95 m, roof at 2.5 m (Cat CS34 height with ROPS)
CX0, CX1, CZ, CY0, CY1 = -0.62, 0.55, 0.70, 0.95, 2.42
box('platform', (CX1 - CX0 + 0.1, 0.1, 2 * CZ + 0.1), ((CX0 + CX1) / 2, CY0 - 0.05, 0), dark, body)
box('cab_glass', (CX1 - CX0 - 0.04, CY1 - CY0, 2 * CZ - 0.04), ((CX0 + CX1) / 2, (CY0 + CY1) / 2, 0), glassm, body)
for x in (CX0, CX1):
    for z in (-CZ, CZ):
        box('rops_post%.2f_%.2f' % (x, z), (0.09, CY1 - CY0, 0.09), (x, (CY0 + CY1) / 2, z), black, body)
box('cab_roof', (CX1 - CX0 + 0.2, 0.1, 2 * CZ + 0.2), ((CX0 + CX1) / 2, CY1 + 0.05, 0), paint, body, bevel=0.04)
box('cab_roof_cap', (CX1 - CX0 - 0.1, 0.04, 2 * CZ - 0.1), ((CX0 + CX1) / 2, CY1 + 0.12, 0), paint, body, bevel=0.015)
cyl('beacon', 0.07, 0.12, ((CX0 + CX1) / 2, CY1 + 0.2, 0.0), amber, 'y', body, 12)
for z in (-0.4, 0.4):
    box('cab_light%.1f' % z, (0.06, 0.08, 0.14), (CX1 + 0.08, CY1 - 0.02, z), lamp, body)
    box('cab_light_r%.1f' % z, (0.06, 0.08, 0.14), (CX0 - 0.08, CY1 - 0.02, z), lamp, body)
for s in (-1, 1):
    box('step%d' % s, (0.32, 0.04, 0.2), (0.0, 0.55, s * 0.82), steel, body)
    box('step2%d' % s, (0.32, 0.04, 0.2), (0.0, 0.25, s * 0.82), steel, body)
    box('step_hanger%d' % s, (0.04, 0.45, 0.04), (0.14, 0.5, s * 0.9), black, body)
    box('mirror%d' % s, (0.04, 0.2, 0.14), (CX1 + 0.05, CY1 - 0.4, s * (CZ + 0.18)), black, body)
# --- The driver's place. Cat CS34 layout (est. from Cat CS34 pictures; no dimensioned sheet): a 15 in wheel on a
# narrow steering pedestal (his knees go either side of it), the propel lever (forward, neutral, back; the vibration
# switch on its handle) and the throttle switch on the right armrest console, the park-brake knob on the pedestal; no
# foot pedals (hydrostatic drive). The cushion is 0.42 m over the 0.95 m floor (it was 0.2 m: his knees were at the
# wheel), its top 2.19 units (1.369 m) up like the drawn seat; seated adult Kelo's head is at 2.40 m, the roof 2.42 m.
SX, CUSH = -0.2 / U, 2.19 / U
HX, HY, HZ = SX - 0.1, CUSH + 0.1, 0.0
box('seat_cushion', (0.5, 0.12, 0.5), (SX, CUSH - 0.06, 0), seatm, body, bevel=0.05)
box('seat_back', (0.12, 0.55, 0.5), (SX - 0.28, CUSH + 0.31, 0), seatm, body, bevel=0.05, rot=(0, 0, 0.12))
box('seat_base', (0.36, CUSH - 0.12 - CY0, 0.36), (SX, (CY0 + CUSH - 0.12) / 2, 0), dark, body)
box('console', (0.3, 0.66, 0.2), (0.38, CY0 + 0.33, 0), dark, body, bevel=0.03)
box('armrest_R', (0.46, 0.14, 0.14), (SX + 0.02, CUSH + 0.08, 0.36), dark, body, bevel=0.02)
box('armrest_pad', (0.26, 0.03, 0.1), (SX - 0.07, CUSH + 0.165, 0.36), seatm, body)
A = math.radians(55)
SWX, SWY, SWZ, WRIM = HX + 0.45, HY + 0.38, HZ, 0.19
sw = empty('ctl_steering', (SWX, SWY, SWZ), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), black, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), 0.012, black, sw)
cyl('hub', 0.05, 0.05, (0.01, 0, 0), black, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.33, 0, 0), 0.03, black, sw)   # into the pedestal top
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), parent=sw)
pl = empty('ctl_propel', (SX + 0.2, CUSH + 0.15, 0.36))
rod('propel_stalk', (0, 0, 0), (0, 0.08, 0), 0.012, mat('steel', 0x9aa4ab, metal=0.7, rough=0.35), pl)
box('propel_grip', (0.09, 0.06, 0.05), (0.01, 0.11, 0), black, pl, bevel=0.012)
box('vibe_switch', (0.025, 0.012, 0.025), (0.035, 0.145, 0), mat('switch_yellow', 0xf2c200, rough=0.4), pl)
empty('mark_propel_grip', (0.01, 0.11, 0), parent=pl)
tq = empty('ctl_throttle', (SX + 0.12, CUSH + 0.15, 0.41))
box('throttle_rocker', (0.04, 0.02, 0.025), (0, 0.01, 0), mat('button', 0x9aa4ab, rough=0.4), tq)
pb = empty('ctl_parkbrake', (0.30, CY0 + 0.66, 0.09))
box('parkbrake_knob', (0.04, 0.04, 0.04), (0, 0.02, 0), mat('knob_yellow', 0xf2c200, rough=0.4), pb)
# a grab handle on the front-left post, outside
rod('grab_handle', (CX1 + 0.06, 1.15, -CZ - 0.05), (CX1 + 0.06, 1.75, -CZ - 0.05), 0.016, black, body)
for y in (1.15, 1.75):
    rod('grab_post%.2f' % y, (CX1 + 0.06, y, -CZ - 0.05), (CX1, y, -CZ - 0.05), 0.012, black, body)
# anchors for his body: H-point, eyes, the steps, the grab handle, the door handle
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.5, CY0, HZ))
# (his feet on the floor either side of the pedestal: straight ahead of his hips they and his shins stood in it)
for nm, z in (('L', -0.21), ('R', 0.21)):
    empty('mark_foot_' + nm, (HX + 0.56, CY0, z))
empty('mark_step_1', (0.0, 0.27, -0.82))
empty('mark_step_2', (0.0, 0.57, -0.82))
empty('mark_grab_L', (CX1 + 0.06, 1.45, -CZ - 0.05))
box('door_handle', (0.12, 0.03, 0.03), (0.2, 1.5, -CZ - 0.04), black, body)
empty('mark_door_L', (0.2, 1.5, -CZ - 0.06))

# --- Rear tyres
for name, z in (('wheel_RL', -WZ), ('wheel_RR', WZ)):
    e = empty(name, (WX, WR, z))
    tyre(name, WR, 0.375, e, rubber, rim, hub, side=1 if z > 0 else -1, verts=28)

empty('seat', (-0.2 / U, 2.19 / U - 0.3 / U, 0))
# nothing in the driver's place cuts anything else (the column into the pedestal, the levers on the console are
# their mountings), and nothing but the cab's own fittings is inside the cab
bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'seat_base', 'console', 'armrest_R', 'armrest_pad', 'platform']
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], cab + [c for c in ctls if c != 'ctl_steering'])
assert_apart('steering column', 'column', [c for c in cab if c != 'console'] + [c for c in ctls if c != 'ctl_steering'])
assert_apart('propel', ['ctl_propel', 'ctl_throttle'], ['seat_cushion', 'seat_back', 'armrest_pad', 'console'])
assert_apart('seat', ['seat_cushion', 'seat_back'], ['console', 'armrest_R'])
inside = set(cab + ['ctl_parkbrake'])
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl and o.name != 'cab_glass']
space = box('cab_space', (CX1 - CX0 - 0.1, CY1 - CY0 - 0.02, 2 * CZ - 0.1), ((CX0 + CX1) / 2, (CY0 + CY1) / 2, 0), dark)
assert_apart('cab space', space, others)
bpy.data.objects.remove(space)
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/roller.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/roller.png', views=('front3q', 'rear3q'))
