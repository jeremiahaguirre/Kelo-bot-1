# The tracked asphalt paver (js/roadworks.js rwPaverModel, PAVER_DIM), a Cat AP555.
# blender -b --python tools/blender/vehicles/paver.py  ->  assets/models/vehicles/paver.glb
#
# Sizes (metres; 1.6 units a metre). Cat AP555 (dealer spec sheets: Peterson Cat, Hawthorne Cat, Foley): 5.9 m long
# paving, 3.2 m high, 2.59 m wide for transport, truck entry 0.567 m, 2.55 m basic screed. Shared with the drawn
# model (PAVER_DIM): the hopper (1.0-2.65 m, floor at the truck entry height), the tracks (2.6 m, est.), the tractor,
# the operator deck 1.55 m up (est.) with two seats (cushions 2.0 m) under the canopy (3.2 m), the auger (x -1.95)
# and the screed (x -2.45), its walkway at the back. The auger and the screed are their drawn parts' own nodes
# (the game turns the auger and floats the screed).
# The operator's station (est. from pictures): the left seat's console with a 14 in. steering wheel (ctl_steering),
# the propel lever (ctl_propel), the throttle dial (ctl_throttle) and the screed lift lever (ctl_screed); two steps
# behind the left track up to the deck, a grab handle on the canopy's rear post.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
paint = mat('paint_yellow', 0xf2b705, metal=0.12, rough=0.38)
dark = mat('frame_dark', 0x1f2937, metal=0.3, rough=0.6)
black = mat('black', 0x15171a, rough=0.75)
steel = mat('steel', 0x6b7280, metal=0.7, rough=0.4)
augerm = mat('auger_steel', 0x9ca3af, metal=0.8, rough=0.35)
trackm = mat('track_rubber', 0x26282c, rough=0.95)
seatm = mat('seat', 0x26292e, rough=0.85)
seatp = mat('seat_passenger', 0x26292e, rough=0.85)   # the other seats: body_seat is the driver's alone (the seat that slides for Kelo-1)
screen = mat('screen', 0x0b1220, rough=0.2)
FRONT, REAR, HW, ROOF = 2.75, -3.15, 1.275, 3.2
HX0, HX1, HY = 1.0, 2.65, 0.567
TX, TL, TH, TW, TZ = 0.05, 2.6, 0.62, 0.4, 0.95
DX0, DX1, DECK, CUSH, SX, SZ = -0.75, -1.95, 1.55, 2.0, -1.35, -0.75
AX, SCX = -1.95, -2.45
body = empty('body')

# --- Tracks: the belt round two idlers, rollers, grousers
for s in (-1, 1):
    z = s * TZ
    box('track%d' % s, (TL - TH, TH, TW), (TX, TH / 2, z), trackm, body)
    for e in (-1, 1):
        cyl('idler%d_%d' % (s, e), TH / 2, TW + 0.02, (TX + e * (TL - TH) / 2, TH / 2, z), trackm, 'z', body, 24)
        cyl('idler_hub%d_%d' % (s, e), TH / 2 - 0.08, TW + 0.04, (TX + e * (TL - TH) / 2, TH / 2, z), dark, 'z', body, 20)
    for i in range(5):
        cyl('roller%d_%d' % (s, i), 0.08, TW * 0.6, (TX - TL * 0.33 + i * TL * 0.165, 0.2, z + s * 0.04), steel, 'z', body, 12)
    for i in range(int(TL / 0.2)):
        box('grouser%d_%d' % (s, i), (0.05, 0.03, TW + 0.02), (TX - TL / 2 + 0.1 + i * 0.2, 0.015, z), black, body)
# --- The hopper: floor at the truck entry height, the front apron, the wings opened out, push rollers
hx, hl = (HX0 + HX1) / 2, HX1 - HX0
box('hopper_floor', (hl, 0.15, 2.5), (hx, HY, 0), dark, body)
box('hopper_apron', (0.06, 0.45, 2.5), (HX1, HY + 0.2, 0), paint, body, bevel=0.01)
for s in (-1, 1):
    box('hopper_wing%d' % s, (hl, 0.7, 0.06), (hx, HY + 0.3, s * (HW + 0.1)), paint, body, rot=(s * 0.45, 0, 0), bevel=0.01)
    cyl('push_roller%d' % s, 0.11, 0.3, (FRONT - 0.11, 0.55, s * 0.75), dark, 'z', body, 16)
# --- The tractor: engine and the tunnel the conveyors run through, a grille, the exhaust
box('tractor', (1.75, 1.45, 2.3), (0.12, 1.33, 0), paint, body, bevel=0.06)
box('grille', (0.02, 0.5, 1.4), (-0.74, 1.4, 0), black, body)
cyl('exhaust', 0.07, 0.9, (0.5, 2.05 + 0.45, 0.75), steel, 'y', body, 12, r2=0.08)
# --- The operator deck, rails, the canopy on four posts, two seats
dx, dl = (DX0 + DX1) / 2, DX0 - DX1
box('deck', (dl, 0.1, 2 * HW), (dx, DECK - 0.05, 0), dark, body)
for s in (-1, 1):
    for x in (DX0 - 0.05, DX1 + 0.05):
        box('post%d_%.2f' % (s, x), (0.08, ROOF - 0.1 - DECK, 0.08), (x, (ROOF - 0.1 + DECK) / 2, s * (HW - 0.1)), dark, body)
    rod('rail%d' % s, (DX0 - 0.05, DECK + 0.95, s * (HW - 0.1)), (DX1 + 0.4, DECK + 0.95, s * (HW - 0.1)), 0.02, paint, body)
    box('seat_cushion%d' % s, (0.5, 0.12, 0.5), (SX, CUSH - 0.06, s * abs(SZ)), seatm if s * abs(SZ) == SZ else seatp, body, bevel=0.05)
    box('seat_back%d' % s, (0.1, 0.55, 0.5), (SX - 0.27, CUSH + 0.3, s * abs(SZ)), seatm if s * abs(SZ) == SZ else seatp, body, bevel=0.04, rot=(0, 0, 0.12))
    box('seat_base%d' % s, (0.34, CUSH - 0.12 - DECK, 0.34), (SX, (DECK + CUSH - 0.12) / 2, s * abs(SZ)), dark, body)
box('canopy', (dl + 0.4, 0.1, 2 * HW), (dx, ROOF - 0.05, 0), paint, body, bevel=0.02)
# --- The console in front of the left seat: the steering wheel on its column, a display, the levers
CX = SX + 0.55
# (its top overhangs a recess for his knees and feet: a plain box had his shins 10 cm in it)
box('console', (0.4, 0.17, 0.7), (CX, DECK + 0.665, SZ), mat('console_grey', 0x334155, rough=0.6), body, bevel=0.03)
box('console_base', (0.12, 0.6, 0.7), (CX + 0.14, DECK + 0.3, SZ), mat('console_grey', 0x334155, rough=0.6), body, bevel=0.02)
box('display', (0.02, 0.12, 0.18), (CX - 0.21, DECK + 0.62, SZ - 0.18), screen, body)
HXp, HYp = SX - 0.1, CUSH + 0.1
A = math.radians(50)
SWX, SWY, WRIM = HXp + 0.45, HYp + 0.38, 0.178
sw = empty('ctl_steering', (SWX, SWY, SZ), rz=-A)
torus('rim', WRIM, 0.015, (0, 0, 0), black, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), 0.011, black, sw)
cyl('hub', 0.045, 0.05, (0.01, 0, 0), black, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.2, 0, 0), 0.028, black, sw)
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), parent=sw)
for nm, z, col in (('propel', SZ + 0.27, black), ('screed', SZ - 0.27, mat('lever_yellow', 0xf2c200, rough=0.4))):
    lv = empty('ctl_' + nm, (CX - 0.05, DECK + 0.75, z))
    rod(nm + '_stalk', (0, 0, 0), (-0.03, 0.12, 0), 0.012, steel, lv)
    box(nm + '_knob', (0.05, 0.05, 0.05), (-0.03, 0.14, 0), col, lv, bevel=0.01)
    empty('mark_%s_grip' % nm, (-0.03, 0.14, 0), parent=lv)
tq = empty('ctl_throttle', (CX - 0.12, DECK + 0.75, SZ + 0.15))
cyl('throttle_dial', 0.03, 0.025, (0, 0.012, 0), black, 'y', tq, 16)
# --- Steps behind the left track up to the deck, a grab handle on the canopy's rear post
for i, y in enumerate((0.55, 1.05)):
    box('step%d' % i, (0.4, 0.04, 0.22), (-1.4, y, -(HW - 0.08)), steel, body)
box('step_hanger', (0.04, 1.0, 0.18), (-1.62, 1.05, -(HW - 0.08)), steel, body)
rod('grab_handle', (DX1 + 0.12, DECK + 0.25, -(HW + 0.02)), (DX1 + 0.12, DECK + 1.15, -(HW + 0.02)), 0.018, black, body)
# --- The auger (its own node, turned like the drawn one: axis along z) and the screed with its walkway
au = empty('auger', (AX, 0.3, 0), rx=math.pi / 2)
cyl('auger_shaft', 0.06, 2 * HW, (0, 0, 0), steel, 'y', au, 12)
for i in range(18):
    a = i * 1.2
    y = -HW + 0.07 + i * (2 * HW - 0.14) / 17
    box('flight%d' % i, (0.32, 0.03, 0.1), (0, y, 0), augerm, au, rot=(0, a, 0))
sc = empty('screed', (SCX, 0.28, 0))
box('screed_body', (0.6, 0.45, 2 * HW), (0, 0, 0), paint, sc, bevel=0.03)
box('screed_plate', (0.65, 0.06, 2 * HW), (0, -0.25, 0), steel, sc)
box('screed_end%d' % 0, (0.7, 0.55, 0.04), (0, 0.02, -HW - 0.02), paint, sc)
box('screed_end%d' % 1, (0.7, 0.55, 0.04), (0, 0.02, HW + 0.02), paint, sc)
box('walkway', (0.4, 0.08, 2 * HW), (REAR + 0.2, 0.55, 0), dark, body)
for s in (-1, 1):
    rod('tow_arm%d' % s, (-0.4, 0.85, s * 1.2), (SCX + 0.25, 0.45, s * 1.2), 0.05, dark, body)

empty('seat', (SX, CUSH - 0.3 / U, SZ))
# anchors for his body: H-point, eyes, heels on the deck, the steps and the grab handle (left side)
empty('mark_hpoint', (HXp, HYp, SZ))
empty('mark_eye', (HXp + 0.07, HYp + 0.72, SZ))
empty('mark_floor_heel', (HXp + 0.5, DECK, SZ))
empty('mark_step_1', (-1.4, 0.57, -(HW - 0.08)))
empty('mark_step_2', (-1.4, 1.07, -(HW - 0.08)))
empty('mark_grab_L', (DX1 + 0.12, DECK + 0.9, -(HW + 0.02)))
bpy.context.view_layer.update()
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], ['console', 'seat_cushion-1', 'seat_back-1'])
assert_apart('seat', ['seat_cushion-1', 'seat_back-1'], ['console', 'tractor', 'post-1_-1.90', 'post-1_-0.80'])
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/paver.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/paver.png', views=('front3q', 'side', 'rear3q'))
