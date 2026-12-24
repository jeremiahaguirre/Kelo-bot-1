# The electric counterbalance forklift (js/forklift.js forkliftModel).
# blender -b --python tools/blender/vehicles/forklift.py  ->  assets/models/vehicles/forklift.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is in its own units scaled by FORKLIFT_SCALE 1.5,
# so a drawn unit is 1.5 / 1.6 = 0.9375 m here (K below), and every pivot is the drawn one times K.
# Reference: Toyota 8FBH25 (2.5 t, 48 V electric) listing: overhead guard 2.105 m (82.9 in), length to
# fork face 2.29 m (90.2 in). This model: guard roof 2.11 m, counterweight to fork face 2.05 m, forks
# 1.05 m long and 40 mm thick (42 in class II: 1.07 m, 40 mm), their underside 5 cm off the floor lowered,
# 1.30 m wide over the tyres, mast 2.30 m tall (lowered), 3.0 m to the forks' top with both stages up.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
from vkit import _game_rot
import math

K = 1.5 / 1.6
reset()
yellow = mat('paint_yellow', 0xf2b705, metal=0.1, rough=0.4)
anth = mat('anthracite', 0x2f3337, metal=0.2, rough=0.6)
black = mat('black', 0x15171a, rough=0.7)
iron = mat('cast_iron', 0x3d4247, metal=0.6, rough=0.5)
steel = mat('steel', 0xa8b0b8, metal=0.85, rough=0.3)
chrome = mat('chrome', 0xdfe5ea, metal=1.0, rough=0.12)
rubber = mat('tyre', 0x131416, rough=0.9)
grey = mat('rim_grey', 0x8a9096, metal=0.6, rough=0.4)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
seatm = mat('seat', 0x24272b, rough=0.85)
stripe = mat('stripe', 0xf5c518, rough=0.5)

def bb(name, size, loc, material, parent=None, **kw):
    # like the drawn model's mmBox / mmRBox: y is the bottom of the box
    return box(name, size, (loc[0], loc[1] + size[1] / 2, loc[2]), material, parent, **kw)

def k(x, y, z):
    return (x * K, y * K, z * K)

body = empty('body')
# chassis with rounded corners, the counterweight with its tow pin, lamps
# (the chassis is a tub: low under the floor plate, up to the deck at the front, the back and along the side sills)
CH0, CHT, CHZ = 0.28 * K, 0.83 * K, 1.12 * K / 2      # the drawn chassis: 1.12 wide, x -0.8..0.9 (Toyota 8FBE20U width)
box('chassis', (1.7 * K, 0.553 - CH0, 2 * CHZ), (0.05 * K, (CH0 + 0.553) / 2, 0), yellow, body, bevel=0.05)
box('chassis_front', (0.9 * K - 0.29, CHT - 0.5, 2 * CHZ), ((0.29 + 0.9 * K) / 2, (0.5 + CHT) / 2, 0), yellow, body, bevel=0.05)
for s in (-1, 1):
    box('sill%d' % s, (0.74, CHT - 0.5, CHZ - 0.435), (-0.07, (0.5 + CHT) / 2, s * (CHZ + 0.435) / 2), yellow, body, bevel=0.02)
# the cast counterweight (drawn x -1.025..-0.475): low under the seat's back edge, up to 1.13 behind the backrest
cw = [(-1.025, 0.28), (-0.475, 0.28), (-0.475, 0.94), (-0.62, 0.94), (-0.7, 1.13), (-0.88, 1.13), (-1.0, 1.02), (-1.035, 0.7)]
profile('counterweight', [(x * K, y * K) for x, y in cw], 1.12 * K, anth, body, bevel=0.04)
bb('tow_slot', (0.05 * K, 0.08 * K, 0.5 * K), k(-1.02, 0.45, 0), black, body)
cyl('tow_pin', 0.04 * K, 0.12 * K, k(-1.045, 0.5, 0), steel, 'y', body, 10)
for s in (-1, 1):
    box('rear_lamp_foot%d' % s, (0.04, 0.05, 0.10), (-1.01 * K, 0.99 * K, s * 0.42 * K), black, body)
    bb('rear_lamp%d' % s, (0.03 * K, 0.08 * K, 0.14 * K), k(-1.03, 0.95, s * 0.42), red, body)
    box('front_lamp_foot%d' % s, (0.084, 0.064, 0.084), (0.843, 0.744, s * 0.462 * K), black, body)   # (its housing, let into the chassis' rounded corner)
    bb('front_lamp%d' % s, (0.04 * K, 0.10 * K, 0.12 * K), k(0.96, 0.75, s * 0.462), amber, body)
    bb('step%d' % s, (0.4 * K, 0.04 * K, 0.1 * K), k(0.2, 0.3, s * 0.52), iron, body)
    bb('step_tread%d' % s, (0.3 * K, 0.02 * K, 0.09 * K), k(0.2, 0.34, s * 0.52), black, body)
    bb('fender%d' % s, (0.75 * K, 0.06 * K, 0.24 * K), k(0.55, 0.62, s * 0.46), anth, body, bevel=0.02)
box('deck', (0.73, 0.012, 0.86), (-0.075, 0.553 - 0.006, 0), black, body)
# --- The driver's place. Toyota 8FBE layout (est. from Toyota 8FBE pictures; seat and guard heights like a Linde E20
# sheet: seat about 1.0 m up, guard about 2.05-2.1 m): the seat on the battery hood (it sank 9 cm into the hood), a
# 13 in wheel with a spinner knob on a steep column out of the cowl, the direction lever and the park-brake lever left
# of it, three hydraulic levers (lift, tilt, side shift) on the cowl's right, two pedals (brake, accelerator) on the
# floor plate, a step and a grab handle on the left front post, two mirrors; open guard, no glass. Seated adult Kelo's
# head is at about 2.03 m, the guard's underside 2.05 m.
FLOOR, CUSH = 0.565, 1.0
SX = -0.3 * K
HX, HY, HZ = SX - 0.1, CUSH + 0.1, 0.0
box('floorplate', (0.34, 0.012, 0.84), (0.12, FLOOR - 0.006, 0), iron, body)
box('battery_hood', (0.41, 0.881 - 0.553, 0.95 * K), (-0.235, (0.553 + 0.881) / 2, 0), anth, body, bevel=0.035)
bb('plug', (0.12 * K, 0.1 * K, 0.18 * K), k(-0.75, 0.85, 0.6), mat('plug_red', 0xc62828, rough=0.5), body)
box('seat_cushion', (0.45, 0.11, 0.48), (SX, CUSH - 0.055, 0), seatm, body, bevel=0.035)
box('seat_back', (0.11, 0.48, 0.47), (SX - 0.22, CUSH + 0.25, 0), seatm, body, bevel=0.035, rot=(0, 0, 0.1))
for s in (-1, 1):
    box('hip%d' % s, (0.28, 0.12, 0.045), (SX - 0.04, CUSH + 0.06, s * 0.24), seatm, body, bevel=0.015)
bb('cowl', (0.18 * K, 0.4 * K, 0.5 * K), k(0.4, 0.83, 0), anth, body, bevel=0.03)
bb('dash', (0.2 * K, 0.12 * K, 0.35 * K), k(0.42, 1.08, 0), black, body, bevel=0.02)
bb('display', (0.08 * K, 0.03 * K, 0.12 * K), k(0.44, 1.15, 0), mat('screen', 0x1e3a5f, rough=0.2, emit=0x3b82f6, emit_strength=0.4), body, rot=(0, 0, 0.5))
box('lever_console', (0.075, 0.07, 0.175), (0.315, CUSH + 0.122, 0.222), black, body, bevel=0.012)   # the three levers' box on the cowl's right
for s in (-1, 1):   # the rails the seat slides on
    box('seat_rail%d' % s, (0.34, 0.022, 0.035), (SX - 0.01, 0.886, s * 0.15), steel, body)
box('seat_hinge', (0.09, 0.12, 0.30), (SX - 0.19, CUSH + 0.01, 0), seatm, body, bevel=0.01)
A = math.radians(46)
SWX, SWY, SWZ, WRIM = HX + 0.45, HY + 0.36, HZ, 0.16
sw = empty('ctl_steering', (SWX, SWY, SWZ), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), black, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), 0.011, black, sw)
cyl('hub', 0.045, 0.05, (0.01, 0, 0), black, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.44, 0, 0), 0.028, black, sw)   # into the dash top
cyl('spinner', 0.018, 0.07, (-0.035, WRIM * math.sin(math.radians(300)), WRIM * math.cos(math.radians(300))), black, 'x', sw, 10)
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), parent=sw)
def lever(name, base, tip, knob_mat):
    e = empty('ctl_' + name, base)
    rod(name + '_stalk', (0, 0, 0), (tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]), 0.008, steel, e)
    box(name + '_knob', (0.035, 0.035, 0.035), (tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]), knob_mat, e, bevel=0.012)
    empty('mark_' + name + '_grip', (tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]), parent=e)
CT = 1.23 * K   # the cowl's top
for i, nm in enumerate(('lift', 'tilt', 'sideshift')):
    lever(nm, (0.31, CT, 0.17 + i * 0.05), (0.17, CT + 0.15, 0.19 + i * 0.05), black)
lever('direction', (0.31, CT, -0.15), (0.17, CT + 0.12, -0.19), black)
lever('parkbrake', (0.30, CT - 0.12, -0.22), (0.13, CT + 0.08, -0.24), mat('knob_red', 0xc62828, rough=0.5))
for nm, z in (('brake', -0.07), ('throttle', 0.13)):
    box('pedal_foot_' + nm, (0.045, 0.034, 0.05), (0.27, FLOOR + 0.008, z), iron, body)
    e = empty('ctl_pedal_' + nm, (0.27, FLOOR + 0.02, z))
    rod(nm + '_arm', (0, 0, 0), (-0.06, 0.06, 0), 0.012, steel, e)
    box(nm + '_pad', (0.03, 0.1, 0.08 if nm == 'brake' else 0.07), (-0.07, 0.07, 0), black, e, rot=(0, 0, 0.9))
    empty('mark_pedal_' + nm, (-0.07, 0.07, 0), parent=e)
# grab handle on the left front post, two mirrors on the guard's front corners
rod('grab_handle', (0.43, 0.95, -0.51), (0.43, 1.55, -0.51), 0.016, black, body)
for y in (0.95, 1.55):
    rod('grab_post%.2f' % y, (0.43, y, -0.51), (0.43, y, -0.48), 0.012, black, body)
for s in (-1, 1):
    rod('mirror_arm%d' % s, (0.44, 1.95, s * 0.48), (0.5, 1.95, s * 0.55), 0.01, black, body)
    box('mirror%d' % s, (0.025, 0.14, 0.11), (0.5, 1.88, s * 0.585), black, body)
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.42, FLOOR, HZ))
empty('mark_step_1', (0.2 * K, 0.36 * K, -0.52 * K))
empty('mark_grab_L', (0.43, 1.25, -0.51))
# overhead guard: four posts, the roof frame and its slats, work lights
for x, z in ((0.45, -0.5), (0.45, 0.5), (-0.75, -0.5), (-0.75, 0.5)):
    cyl('post%.2f_%.2f' % (x, z), 0.04 * K, 1.45 * K, k(x, 1.55, z), black, 'y', body, 10, rot=(0, 0, -0.08 if x > 0 else 0))
bb('guard_frame', (1.35 * K, 0.06 * K, 1.08 * K), k(-0.15, 2.19, 0), black, body, bevel=0.02)
for i in range(5):
    bb('slat%d' % i, (1.2 * K, 0.025 * K, 0.06 * K), k(-0.15, 2.23, -0.44 + i * 0.22), black, body)
for s in (-1, 1):
    bb('worklight%d' % s, (0.05 * K, 0.08 * K, 0.12 * K), k(0.53, 2.12, s * 0.4), mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6), body)
# the beacon's foot on the roof (js/forklift.js draws the beacon itself, its lower edge 2.32 K up: it stood 6 cm over the slats)
cyl('beacon_foot', 0.062, 0.08, (-0.6 * K, 2.32 * K - 0.038, 0), black, 'y', body, 16)
# mast mounting brackets on the front of the chassis
for s in (-1, 1):
    box('mast_bracket%d' % s, (0.16 * K, 0.22 * K, 0.1 * K), k(0.98, 0.42, s * 0.38), iron, body)

# --- Wheels: solid tyres (drive at the front, steer at the back); each drawn wheel is a cylinder
# turned 90 degrees about x, so its pivot here has that rest rotation and the axle is its own y
def solid(name, x, r, z):
    w = empty(name, k(x, r, z), rx=math.pi / 2)
    side = 1 if z > 0 else -1
    # in the wheel's own frame the axle is y; the outside face is at +y on the right... -y? (rotated +90
    # about x: local +y points to game +z)
    cyl(name + '_tyre', r * K, 0.22 * K, (0, 0, 0), rubber, 'y', w, 28)
    for s in (-1, 1):
        torus(name + '_edge%d' % s, r * K * 0.9, r * K * 0.1, (0, s * 0.105 * K, 0), rubber, 'y', w, major=28, minor=6)
    cyl(name + '_rim', r * K * 0.62, 0.23 * K, (0, 0, 0), grey, 'y', w, 20)
    cyl(name + '_hub', r * K * 0.25, 0.24 * K, (0, 0, 0), steel, 'y', w, 12)
    for i in range(6):
        a = 2 * math.pi * i / 6
        cyl(name + '_nut%d' % i, 0.012, 0.25 * K, (math.cos(a) * r * K * 0.4, 0, math.sin(a) * r * K * 0.4), iron, 'y', w, 6)
for name, x, r, z in (('wheel_FL', 0.55, 0.32, -0.47), ('wheel_FR', 0.55, 0.32, 0.47), ('wheel_RL', -0.7, 0.26, -0.47), ('wheel_RR', -0.7, 0.26, 0.47)):
    solid(name, x, r, z)

# --- The mast (tilts at its foot): channels, cross members, lift cylinder, chains
# (its foot 5 cm off the floor: at 0.35 up, the forks could go no lower than 33 cm, through the goods, BUG-169)
# Two stages with full free lift: the outer channels stay, the inner stage (mastInner) stands in them until the carriage
# has come to its top, then rises with it (js/forklift.js FL_STAGE). The outer cross members are behind the inner rails.
mast = empty('mast', k(1.05, 0.05, 0))
for s in (-1, 1):
    box('outer_rail%d' % s, (0.08 * K, 2.4 * K, 0.1 * K), k(0, 1.2, s * 0.38), iron, mast)
for y in (0.05, 1.2, 2.38):
    bb('cross%.2f' % y, (0.05 * K, 0.06 * K, 0.86 * K), k(-0.045, y - 0.03, 0), iron, mast)
for s in (-1, 1):   # (the inner stage's own cylinders, one behind each rail)
    cyl('lift_barrel%d' % s, 0.035 * K, 1.5 * K, k(-0.075, 0.8, s * 0.27), iron, 'y', mast, 12)
    cyl('tilt_ram%d' % s, 0.035 * K, 0.5 * K, k(-0.25, 0.85, s * 0.42), chrome, 'x', mast, 10, rot=(0, 0, 0.25))
inner = empty('mastInner', (0, 0, 0), parent=mast)
for s in (-1, 1):
    bb('inner_rail%d' % s, (0.06 * K, 2.3 * K, 0.04 * K), k(0.02, 0.05, s * 0.31), iron, inner)
    bb('chain%d' % s, (0.015 * K, 1.4 * K, 0.03 * K), k(-0.02, 0.4, s * 0.12), mat('chain', 0x50555a, metal=0.8, rough=0.5), inner)
    cyl('lift_rod%d' % s, 0.022 * K, 1.75 * K, k(-0.075, 1.425, s * 0.27), chrome, 'y', inner, 12)
for y in (0.12, 2.26):
    bb('inner_cross%.2f' % y, (0.05 * K, 0.06 * K, 0.6 * K), k(0.0, y, 0), iron, inner)
cyl('free_barrel', 0.05 * K, 1.5 * K, k(-0.03, 0.93, 0), iron, 'y', inner, 14)   # (the free-lift cylinder: the carriage inside the inner stage)
cyl('free_rod', 0.03 * K, 0.4 * K, k(-0.03, 1.85, 0), chrome, 'y', inner, 12)
cyl('sheave', 0.07 * K, 0.1 * K, k(-0.04, 2.1, 0), steel, 'z', inner, 14)

# --- The carriage rides up the mast: plate, backrest grille, the forks
car = empty('carriage', (0, 0, 0), parent=mast)
bb('carriage_plate', (0.06 * K, 0.55 * K, 0.9 * K), k(0.07, 0.03, 0), anth, car)
for i in range(6):
    bb('backrest_bar%d' % i, (0.03 * K, 0.5 * K, 0.03 * K), k(0.08, 0.58, -0.36 + i * 0.144), black, car)
bb('backrest_top', (0.03 * K, 0.03 * K, 0.9 * K), k(0.08, 1.08, 0), black, car)
# (each fork its own part: they slide along the carriage's bar for a wider or closer load, js/projects.js projectSetForks.
# One forged piece, tapered over its last 0.36 m so it goes into a pallet's opening, FL_TINE in js/forklift.js)
for nm, z in (('forkL', -0.25), ('forkR', 0.25)):
    f = empty(nm, k(0, 0, z), parent=car)
    profile(nm + '_l', [(x * K, y * K) for x, y in ((0.07, 0.005), (1.23, 0.005), (1.23, 0.018), (0.85, 0.048), (0.113, 0.048), (0.113, 0.43), (0.07, 0.43))], 0.12 * K, iron, f)
    bb(nm + '_mark', (0.04 * K, 0.002, 0.10 * K), k(0.80, 0.0475, 0), stripe, f)

empty('seat', (-0.3 * 1.5 / 1.6, (CUSH * 1.6 - 0.3) / 1.6, 0))
bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'hip-1', 'hip1', 'battery_hood', 'cowl', 'dash', 'display', 'floorplate', 'deck', 'seat_hinge', 'seat_rail-1', 'seat_rail1', 'lever_console', 'pedal_foot_brake', 'pedal_foot_throttle']
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub', 'spinner'], cab + [c for c in ctls if c != 'ctl_steering'])
assert_apart('steering column', 'column', [c for c in cab if c not in ('dash', 'cowl')] + [c for c in ctls if c != 'ctl_steering'])
assert_apart('levers', [c for c in ctls if 'pedal' not in c and c != 'ctl_steering'], ['seat_cushion', 'seat_back', 'hip-1', 'hip1', 'display'])
assert_apart('pedals', ['ctl_pedal_brake', 'ctl_pedal_throttle'], ['cowl', 'battery_hood'])
assert_apart('seat', ['seat_cushion', 'seat_back', 'hip-1', 'hip1'], ['battery_hood', 'cowl', 'plug', 'counterweight'])
inside = set(cab)
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl]
# (from the counterweight's front to the cowl; the drive-wheel arches come into the foot well's sides, as on the truck)
space = box('cab_space', (0.71, 2.05 - FLOOR - 0.03, 0.62), (-0.075, (FLOOR + 2.05) / 2, 0), black)
assert_apart('driver space', space, others)
bpy.data.objects.remove(space)
join_parts()
share_meshes()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/forklift.glb')))
if os.environ.get('RENDER'):
    render(os.environ['RENDER'], views=('front3q', 'side'))
