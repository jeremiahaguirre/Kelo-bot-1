# The row-crop farm tractor (js/farmmodels.js farmTractorModel(false)).
# blender -b --python tools/blender/vehicles/tractor.py  ->  assets/models/vehicles/tractor.glb
#
# Sizes (metres; 1.6 units a metre). Reference: John Deere 6R 155 (MFWD): wheelbase 2.765 m, rear tyres
# 480/80R42 (about 1.84 m across), transport height 3.03 m (dealer listing). Pivots shared with the drawn
# model (js/farmmodels.js, FARM_U): rear wheels x -1.30, radius 0.93 (1.86 m), track +-0.95; front wheels
# on steering pivots at x +1.465 (2.765 m wheelbase), radius 0.66, +-0.82; roof 3.08 m; 2.54 m wide over the
# fender lamps (2.49 m listed). Overall length 4946 mm (deere.com 6R 155 MFWD; CEG 194.8 in): 4.93 m here, front
# weights to the PTO stub (it was 5.81 m: the hood, weights and 3-point hitch were 0.9 m too long); the hitch
# (drawbar pin) moved from x -2.65 to -2.30 with the drawn model. Cab floor 1.50 m (est.).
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
chrome = mat('exhaust_steel', 0xb0b5ba, metal=0.9, rough=0.25)
glassm = mat('glass', 0x9fc4d8, metal=0.1, rough=0.05, alpha=0.35)
lamp = mat('lamp_white', 0xfff4d6, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.4)
yellow = mat('pto_yellow', 0xe0a92a, rough=0.45)
seatm = mat('seat', 0x2b2f35, rough=0.85)

RX, RR, RZ = -1.30, 0.93, 0.95
FX, FR, FZ = 1.465, 0.66, 0.82
CY = 1.55
FLOOR = 1.50   # the cab floor's top (est.; the drawn floor box is centred at 1.55)
U = 1.6
body = empty('body')

def ag_tyre(name, r, w, parent, side, n):
    cyl(name + '_tyre', r * 0.97, w, (0, 0, 0), rubber, 'z', parent, 32)
    for s in (-1, 1):
        torus(name + '_wall%d' % s, r * 0.84, r * 0.12, (0, 0, s * (w / 2 - r * 0.06)), rubber, 'z', parent, major=28, minor=5)
    # chevron lugs: two staggered bars a lug, angled
    for i in range(n):
        a = 2 * math.pi * i / n
        for s in (-1, 1):
            box(name + '_lug%d_%d' % (i, s), (0.07, 0.06, w * 0.5), (math.cos(a + s * 0.06) * r * 0.985, math.sin(a + s * 0.06) * r * 0.985, s * w * 0.24), rubber, parent, rot=(0, s * 0.45, a + math.pi / 2))
    rr = r * 0.62
    cyl(name + '_rim', rr, w * 0.5, (0, 0, side * w * 0.28), cream, 'z', parent, 24)
    cyl(name + '_dish', rr * 0.7, 0.04, (0, 0, side * (w * 0.5 - 0.01)), cream, 'z', parent, 24)
    cyl(name + '_hub', rr * 0.3, 0.08, (0, 0, side * (w * 0.5 + 0.0)), dark, 'z', parent, 12)
    for i in range(6):
        a = 2 * math.pi * i / 6
        cyl(name + '_bolt%d' % i, 0.018, 0.04, (math.cos(a) * rr * 0.5, math.sin(a) * rr * 0.5, side * (w * 0.5 + 0.005)), dark, 'z', parent, 6)

# --- Wheels (pivots from farmTractorModel)
for name, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    ag_tyre(name, RR, 0.55, empty(name, (RX, RR, z)), 1 if z > 0 else -1, 22)
for name, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    ag_tyre(name, FR, 0.42, empty(name, (FX, FR, z)), 1 if z > 0 else -1, 18)

# --- Front axle, frame, engine and hood
box('front_axle', (0.22, 0.2, 1.3), (FX, FR, 0), dark, body)
for s in (-1, 1):
    box('kingpin%d' % s, (0.16, 0.3, 0.12), (FX, FR + 0.05, s * 0.62), dark, body)
box('frame', (3.3, 0.32, 0.7), (0.45, 1.0, 0), dark, body, bevel=0.03)
box('engine_block', (1.7, 0.45, 0.62), (1.0, 1.32, 0), dark, body, bevel=0.04)
hood = [(-0.30, 1.30), (2.22, 1.30), (2.36, 1.42), (2.36, 1.86), (2.18, 2.00), (0.2, 2.06), (-0.30, 2.06)]
profile('hood', hood, 0.86, paint, body, bevel=0.06)
for s in (-1, 1):
    box('hood_stripe%d' % s, (2.1, 0.04, 0.01), (0.95, 1.76, s * 0.434), cream, body)
    for i in range(5):
        box('hood_louvre%d_%d' % (s, i), (0.16, 0.025, 0.01), (1.55 + i * 0.12, 1.55, s * 0.434), dark, body)
    box('headlamp%d' % s, (0.03, 0.10, 0.20), (2.37, 1.80, s * 0.28), lamp, body, bevel=0.01)
box('grille', (0.03, 0.42, 0.62), (2.375, 1.60, 0), dark, body)
for i in range(6):
    box('grille_bar%d' % i, (0.02, 0.40, 0.03), (2.39, 1.60, (i - 2.5) * 0.1), steel, body)
# front weights on their bracket (to x 2.62)
box('weight_bracket', (0.2, 0.22, 0.62), (2.34, 1.05, 0), dark, body)
for i in range(6):
    box('weight%d' % i, (0.22, 0.34, 0.12), (2.51, 0.95, (i - 2.5) * 0.15), dark, body, bevel=0.02, segs=1)
# transmission (under the cab floor), rear axle housings
box('transmission', (1.3, 0.9, 1.0), (-1.25, 1.0, 0), paint2, body, bevel=0.05)
for s in (-1, 1):
    cyl('axle_housing%d' % s, 0.16, 0.42, (RX, RR, s * 0.62), dark, 'z', body, 14)
    # two steps a side ahead of the rear tyre, on a hanger from the cab floor
    box('step%d' % s, (0.3, 0.05, 0.36), (-0.2, 0.75, s * 0.74), steel, body)
    box('step2%d' % s, (0.3, 0.05, 0.36), (-0.2, 1.13, s * 0.74), steel, body)
    box('step_hanger%d' % s, (0.04, 0.78, 0.04), (-0.06, 1.12, s * 0.9), dark, body)
    # rear fender: a curved band over the tyre (outside the cab), with a lamp on top
    band = []
    n = 14
    for i in range(n + 1):
        a = math.radians(15 + 150 * i / n)
        band.append((RX + (RR + 0.10) * math.cos(a), RR + (RR + 0.10) * math.sin(a)))
    for i in range(n, -1, -1):
        a = math.radians(15 + 150 * i / n)
        band.append((RX + (RR + 0.05) * math.cos(a), RR + (RR + 0.05) * math.sin(a)))
    profile('fender%d' % s, band, 0.54, paint, body, zc=s * 0.98)
    box('fender_lamp%d' % s, (0.10, 0.08, 0.14), (RX + 0.1, RR + 1.06, s * (RZ + 0.25)), amber, body)

# --- The cab: a floor on the transmission, four corner posts, glass panes (not a solid block), the roof
# (the rear tyres' tops, 1.86 m, stand above the 1.50 m floor: the cab's lower sides are wheel housings inside them)
RF, WH, HF = 2.89, 1.98, -0.55   # the roof's underside, the wheel housings' top, their front
box('cab_floor', (1.4, 0.1, 1.17), (-1.25, FLOOR - 0.05, 0), dark, body)
box('cab_floor_front', (0.2, 0.1, 1.4), (-0.45, FLOOR - 0.05, 0), dark, body)
for x, z in ((-0.37, -0.7), (-0.37, 0.7)):
    box('post%.1f_%.1f' % (x, z), (0.08, RF - FLOOR, 0.08), (x, (FLOOR + RF) / 2, z), dark, body)
for x, z in ((-1.93, -0.7), (-1.93, 0.7)):
    box('post%.1f_%.1f' % (x, z), (0.08, RF - WH, 0.08), (x, (WH + RF) / 2, z), dark, body)
box('windscreen', (0.02, RF - FLOOR - 0.05, 1.32), (-0.36, (FLOOR + RF) / 2, 0), glassm, body)
box('rear_window', (0.02, RF - WH - 0.03, 1.32), (-1.94, (WH + RF) / 2, 0), glassm, body)
box('rear_wall', (0.04, WH - FLOOR, 1.17), (-1.94, (FLOOR + WH) / 2, 0), dark, body)
for s in (-1, 1):
    box('side_glass%d' % s, (1.48, RF - WH - 0.03, 0.02), (-1.15, (WH + RF) / 2, s * 0.70), glassm, body)
    box('side_glass_low%d' % s, (0.17, WH - FLOOR, 0.02), (-0.465, (FLOOR + WH) / 2, s * 0.70), glassm, body)
    box('wheel_housing%d' % s, (HF + 1.94, WH - FLOOR, 0.03), ((HF - 1.94) / 2, (FLOOR + WH) / 2, s * 0.6), dark, body)
    box('wheel_housing_top%d' % s, (HF + 1.94, 0.03, 0.12), ((HF - 1.94) / 2, WH, s * 0.655), dark, body)
    box('wheel_housing_front%d' % s, (0.03, WH - FLOOR, 0.1), (HF, (FLOOR + WH) / 2, s * 0.65), dark, body)
box('door_frame', (0.04, RF - FLOOR, 0.04), (-0.9, (FLOOR + RF) / 2, -0.71), dark, body)
box('door_handle', (0.03, 0.15, 0.03), (-0.85, FLOOR + 0.95, -0.73), steel, body)
box('roof', (1.95, 0.16, 1.72), (-1.15, RF + 0.08, 0), paint, body, bevel=0.05)
box('roof_cap', (1.6, 0.06, 1.4), (-1.15, RF + 0.16, 0), cream, body, bevel=0.03)
for z in (-0.55, -0.2, 0.2, 0.55):
    box('worklight%.2f' % z, (0.06, 0.07, 0.15), (-0.16, RF + 0.08, z), lamp, body)
cyl('beacon', 0.07, 0.12, (-1.7, RF + 0.24, 0.5), amber, 'y', body, 12)
for s in (-1, 1):
    box('mirror%d' % s, (0.04, 0.24, 0.16), (-0.35, RF - 0.12, s * 1.05), dark, body)
    cyl('mirror_arm%d' % s, 0.015, 0.3, (-0.36, RF + 0.03, s * 0.88), dark, 'z', body, 6)

# --- The driver's place. John Deere 6R layout (est. from 6R cab pictures; no dimensioned sheet): an air-suspended seat
# on the rear axle with the CommandARM console on its right (transmission lever, hand throttle, hitch dial), the left
# reverser stalk on the steering column, a tilting 15 in wheel on a narrow front console, clutch on the left, two
# split brake pedals and a floor-hinged foot throttle on the right. The cushion is 0.43 m over the 1.50 m floor;
# seated adult Kelo's eyes are 2.75 m up, under the 2.89 m roof.
SX, CUSH = -1.30, CY + 0.38
HX, HY = SX - 0.1, CUSH + 0.1
box('seat_cushion', (0.48, 0.12, 0.48), (SX, CUSH - 0.06, 0), seatm, body, bevel=0.04)
box('seat_back', (0.1, 0.6, 0.46), (SX - 0.29, CUSH + 0.33, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.1))
box('seat_base', (0.34, CUSH - 0.12 - FLOOR, 0.34), (SX, (FLOOR + CUSH - 0.12) / 2, 0), dark, body)
box('armrest_R', (0.5, 0.1, 0.16), (SX + 0.1, CUSH + 0.14, 0.33), dark, body, bevel=0.02)   # the CommandARM
box('armrest_R_stem', (0.08, CUSH + 0.09 - FLOOR, 0.08), (SX - 0.05, (FLOOR + CUSH + 0.09) / 2, 0.33), dark, body)
box('armrest_L', (0.3, 0.06, 0.09), (SX - 0.05, CUSH + 0.14, -0.29), seatm, body)
# the wheel: the drawn model's steeringWheel (js/farmmodels.js) is the pivot (turned there about its own z, the
# column's axis, tilted 0.6 rad back from upright: rotation (-pi/2, -0.6, 0)); 0.45 m ahead of and 0.40 m over the H-point
SWX, SWY, WRIM = HX + 0.45, HY + 0.40, 0.19
sw = empty('steeringWheel', (SWX, SWY, 0), rx=-math.pi / 2, ry=-0.6)
torus('rim', WRIM, 0.016, (0, 0, 0), dark, axis='z', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (WRIM * math.cos(math.radians(ang)), WRIM * math.sin(math.radians(ang)), 0), 0.012, dark, sw)
cyl('hub', 0.05, 0.05, (0, 0, -0.01), dark, 'z', sw, 14)
rod('column', (0, 0, -0.03), (0, 0, -0.36), 0.03, dark, sw)   # down-forward into the console
for nm, ang in (('grip_L', 60), ('grip_R', -60)):   # ten and two (the wheel's top points forward-up, its +y to the left)
    empty('mark_' + nm, (WRIM * math.cos(math.radians(ang)), WRIM * math.sin(math.radians(ang)), 0), parent=sw)
# the front console under the column's lower end (x -0.75, y 2.14), the instrument cluster on top
CT = SWY - 0.36 * math.cos(0.6) + 0.02
box('console', (0.26, CT - FLOOR, 0.16), (-0.70, (FLOOR + CT) / 2, 0), dark, body, bevel=0.02)
box('cluster', (0.12, 0.1, 0.24), (-0.66, CT + 0.03, 0), mat('screen', 0x0b1220, rough=0.2), body, rot=(0, 0, 0.5))
# the reverser stalk left of the column (forward/neutral/reverse), under the rim
rv = empty('ctl_reverser', (-0.72, CT - 0.04, -0.09))
rod('reverser_stalk', (0, 0, 0), (-0.2, 0.02, -0.17), 0.01, black := mat('black', 0x15171a, rough=0.7), rv)
box('reverser_knob', (0.05, 0.03, 0.03), (-0.21, 0.02, -0.18), black, rv)
empty('mark_reverser_grip', (-0.21, 0.02, -0.18), parent=rv)
# CommandARM: the transmission lever at its front, the hand throttle beside it, the hitch dial behind
AT = CUSH + 0.19
tr = empty('ctl_transmission', (SX + 0.28, AT, 0.33))
rod('transmission_stalk', (0, 0, 0), (0, 0.09, 0), 0.012, steel, tr)
box('transmission_grip', (0.07, 0.06, 0.05), (0.01, 0.12, 0), black, tr, bevel=0.012)
empty('mark_transmission_grip', (0.01, 0.12, 0), parent=tr)
ht = empty('ctl_handthrottle', (SX + 0.16, AT, 0.38))
box('handthrottle_lever', (0.04, 0.04, 0.02), (0, 0.02, 0), mat('lever_yellow', 0xe0a92a, rough=0.45), ht)
empty('mark_handthrottle_grip', (0, 0.03, 0), parent=ht)
hd = empty('ctl_hitch', (SX + 0.04, AT, 0.31))
cyl('hitch_dial', 0.025, 0.025, (0, 0.0125, 0), black, 'y', hd, 14)
empty('mark_hitch_grip', (0, 0.025, 0), parent=hd)
# pedals: clutch on the left, the split brake pedals and the floor-hinged throttle on the right
def pedal(nm, x, z, top, pad_y):
    pv = empty('ctl_' + nm, (x, top, z))   # hung from the console's side, turning about z
    rod(nm + '_arm', (0, 0, 0), (-0.05, pad_y - top, 0), 0.012, steel, pv)
    box(nm + '_pad', (0.03, 0.09, 0.07), (-0.05, pad_y - top, 0), black, pv)
    empty('mark_pedal_' + nm, (-0.05, pad_y - top, 0), parent=pv)
pedal('clutch', HX + 0.88, -0.2, FLOOR + 0.42, FLOOR + 0.14)
pedal('brake_L', HX + 0.85, 0.125, FLOOR + 0.42, FLOOR + 0.14)
pedal('brake_R', HX + 0.85, 0.21, FLOOR + 0.42, FLOOR + 0.14)
tp = empty('ctl_throttle', (HX + 1.02, FLOOR + 0.02, 0.24), rz=-0.4)   # hinged at the floor, its heel end up
box('throttle_pad', (0.2, 0.02, 0.06), (-0.1, 0.01, 0), black, tp)
empty('mark_pedal_throttle', (-0.1, 0.03, 0), parent=tp)
# anchors for his body: H-point, eyes, heels, the steps, the door handle and grab handle
empty('mark_hpoint', (HX, HY, 0))
empty('mark_eye', (HX + 0.07, HY + 0.72, 0))
empty('mark_floor_heel', (HX + 0.55, FLOOR, 0))
empty('mark_step_1', (-0.2, 0.775, -0.74))
empty('mark_step_2', (-0.2, 1.155, -0.74))
rod('grab_handle', (-0.33, FLOOR + 0.3, -0.75), (-0.33, FLOOR + 1.0, -0.75), 0.016, black, body)
for y in (0.3, 1.0):
    rod('grab_post%.1f' % y, (-0.33, FLOOR + y, -0.75), (-0.36, FLOOR + y, -0.71), 0.012, black, body)
empty('mark_grab_L', (-0.33, FLOOR + 0.65, -0.75))
empty('mark_door', (-0.85, FLOOR + 0.95, -0.75))

# exhaust stack and air intake beside the windscreen
cyl('exhaust', 0.06, 1.1, (0.4, 2.45, 0.33), chrome, 'y', body, 12)
cyl('exhaust_cap', 0.07, 0.08, (0.4, 3.0, 0.33), dark, 'y', body, 12)
cyl('intake', 0.09, 0.8, (0.4, 2.4, -0.33), paint2, 'y', body, 12)
# 3-point hitch arms, top link, PTO with its shield, the drawbar (pin at x -2.30)
for s in (-1, 1):
    box('lower_link%d' % s, (0.46, 0.07, 0.07), (-2.05, 0.73, s * 0.34), dark, body, rot=(0, s * 0.2, 0.32))
box('top_link', (0.44, 0.07, 0.07), (-2.06, 1.30, 0), dark, body, rot=(0, 0, 0.13))
cyl('pto', 0.045, 0.16, (-2.22, 0.85, 0), steel, 'x', body, 10)
cyl('pto_shield', 0.12, 0.14, (-2.16, 0.85, 0), yellow, 'x', body, 12, r2=0.14)
box('drawbar', (0.5, 0.06, 0.18), (-2.05, 0.55, 0), dark, body)
empty('hitch', (-2.30, 0.6, 0))
empty('seat', (-1.3, CY + 0.38 - 0.3 / 1.6, 0))

# nothing in the driver's place cuts anything else, and nothing but the cab's own fittings is in the operator's space
bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'seat_base', 'armrest_R', 'armrest_R_stem', 'armrest_L', 'console', 'cluster', 'cab_floor']
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], cab + ctls)
assert_apart('steering column', 'column', [c for c in cab if c != 'console'] + ctls)
assert_apart('pedals', ['ctl_clutch', 'ctl_brake_L'], ['ctl_brake_R', 'ctl_throttle', 'seat_cushion', 'seat_base', 'console'])
assert_apart('right pedals', ['ctl_brake_R'], ['ctl_throttle', 'console'])
assert_apart('armrest levers', ['ctl_transmission', 'ctl_handthrottle', 'ctl_hitch'], ['seat_cushion', 'seat_back'])
assert_apart('reverser', 'ctl_reverser', ['rim', 'seat_cushion', 'armrest_L'])
assert_apart('seat', ['seat_cushion', 'seat_back', 'seat_base'], ['console', 'armrest_L', 'transmission', 'rear_wall', 'rear_window'])
inside = set(cab + ['steeringWheel'] + [m.name for m in meshes_of('steeringWheel')])
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl]
space = box('cab_space', (1.46, RF - FLOOR - 0.03, 1.15), (-1.15, (FLOOR + RF) / 2 + 0.005, 0), dark)
assert_apart('operator space', space, others)
bpy.data.objects.remove(space)

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/tractor.glb')))
render('/tmp/claude-0/s/295402358821/scratchpad/renders/tractor.png', views=('front3q', 'rear3q'))
