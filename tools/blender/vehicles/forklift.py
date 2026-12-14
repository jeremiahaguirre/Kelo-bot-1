# The electric counterbalance forklift (js/forklift.js forkliftModel).
# blender -b --python tools/blender/vehicles/forklift.py  ->  assets/models/vehicles/forklift.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is in its own units scaled by FORKLIFT_SCALE 1.5,
# so a drawn unit is 1.5 / 1.6 = 0.9375 m here (K below), and every pivot is the drawn one times K.
# Reference: Toyota 8FBH25 (2.5 t, 48 V electric) listing: overhead guard 2.105 m (82.9 in), length to
# fork face 2.29 m (90.2 in). This model: guard roof 2.11 m, counterweight to fork face 2.23 m, forks
# 1.03 m long, 1.30 m wide over the tyres, mast 2.25 m tall (lowered).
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
bb('chassis', (1.9 * K, 0.55 * K, 1.25 * K), k(0, 0.28, 0), yellow, body, bevel=0.07)
cw = [(-1.22, 0.28), (-0.68, 0.28), (-0.68, 1.13), (-0.88, 1.13), (-1.2, 1.02), (-1.25, 0.7)]
profile('counterweight', [(x * K, y * K) for x, y in cw], 1.25 * K, anth, body, bevel=0.05)
bb('tow_slot', (0.05 * K, 0.08 * K, 0.5 * K), k(-1.22, 0.45, 0), black, body)
cyl('tow_pin', 0.04 * K, 0.12 * K, k(-1.25, 0.5, 0), steel, 'y', body, 10)
for s in (-1, 1):
    bb('rear_lamp%d' % s, (0.03 * K, 0.08 * K, 0.14 * K), k(-1.225, 0.62, s * 0.45), red, body)
    bb('front_lamp%d' % s, (0.04 * K, 0.10 * K, 0.12 * K), k(0.96, 0.75, s * 0.52), amber, body)
    bb('step%d' % s, (0.4 * K, 0.04 * K, 0.12 * K), k(0.2, 0.3, s * 0.66), iron, body)
    bb('fender%d' % s, (0.75 * K, 0.06 * K, 0.26 * K), k(0.55, 0.62, s * 0.6), anth, body, bevel=0.02)
bb('deck', (1.7 * K, 0.03 * K, 1.27 * K), k(0, 0.56, 0), black, body)
bb('floorplate', (0.5 * K, 0.02 * K, 0.9 * K), k(0.3, 0.57, 0), iron, body)
# battery hood, seat with hip restraints, steering column, wheel and knob, levers
bb('battery_hood', (0.9 * K, 0.35 * K, 0.95 * K), k(-0.2, 0.75, 0), anth, body, bevel=0.04)
bb('plug', (0.12 * K, 0.1 * K, 0.18 * K), k(-0.75, 0.85, 0.6), mat('plug_red', 0xc62828, rough=0.5), body)
bb('seat_cushion', (0.45 * K, 0.12 * K, 0.5 * K), k(-0.3, 1.0, 0), seatm, body, bevel=0.04)
bb('seat_back', (0.12 * K, 0.5 * K, 0.5 * K), k(-0.52, 1.25, 0), seatm, body, bevel=0.04)
for s in (-1, 1):
    bb('hip%d' % s, (0.3 * K, 0.12 * K, 0.05 * K), k(-0.35, 1.13, s * 0.24), seatm, body, bevel=0.02)
bb('cowl', (0.18 * K, 0.4 * K, 0.5 * K), k(0.4, 0.83, 0), anth, body, bevel=0.03)
bb('dash', (0.2 * K, 0.12 * K, 0.35 * K), k(0.42, 1.08, 0), black, body, bevel=0.02)
bb('display', (0.08 * K, 0.03 * K, 0.12 * K), k(0.44, 1.15, 0), mat('screen', 0x1e3a5f, rough=0.2, emit=0x3b82f6, emit_strength=0.4), body, rot=(0, 0, 0.5))
cyl('steer_col', 0.03 * K, 0.55 * K, k(0.25, 1.30, 0), black, 'y', body, 10, rot=(0, 0, -0.5))
torus('steer_wheel', 0.16 * K, 0.025 * K, k(0.2, 1.57, 0), black, 'y', major=20, minor=6)
bpy.data.objects['steer_wheel'].parent = body
bpy.data.objects['steer_wheel'].rotation_euler = _game_rot((0, 0, -0.5)) if '_game_rot' in dir() else bpy.data.objects['steer_wheel'].rotation_euler
for i in range(3):
    cyl('lever%d' % i, 0.008 * K, 0.15 * K, k(0.5, 1.18, 0.3 + i * 0.05), steel, 'y', body, 6, rot=(0, 0, -0.3))
# overhead guard: four posts, the roof frame and its slats, work lights
for x, z in ((0.45, -0.55), (0.45, 0.55), (-0.75, -0.55), (-0.75, 0.55)):
    cyl('post%.2f_%.2f' % (x, z), 0.04 * K, 1.45 * K, k(x, 1.55, z), black, 'y', body, 10, rot=(0, 0, -0.08 if x > 0 else 0))
bb('guard_frame', (1.35 * K, 0.06 * K, 1.2 * K), k(-0.15, 2.19, 0), black, body, bevel=0.02)
for i in range(5):
    bb('slat%d' % i, (1.2 * K, 0.025 * K, 0.06 * K), k(-0.15, 2.23, -0.5 + i * 0.25), black, body)
for s in (-1, 1):
    bb('worklight%d' % s, (0.05 * K, 0.08 * K, 0.12 * K), k(0.53, 2.12, s * 0.4), mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6), body)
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
for name, x, r, z in (('wheel_FL', 0.55, 0.32, -0.6), ('wheel_FR', 0.55, 0.32, 0.6), ('wheel_RL', -0.75, 0.26, -0.6), ('wheel_RR', -0.75, 0.26, 0.6)):
    solid(name, x, r, z)

# --- The mast (tilts at its foot): channels, cross members, lift cylinder, chains
mast = empty('mast', k(1.05, 0.35, 0))
for s in (-1, 1):
    box('outer_rail%d' % s, (0.08 * K, 2.4 * K, 0.1 * K), k(0, 1.2, s * 0.38), iron, mast)
    bb('inner_rail%d' % s, (0.06 * K, 2.3 * K, 0.04 * K), k(0.02, 0.05, s * 0.31), iron, mast)
    bb('chain%d' % s, (0.015 * K, 1.4 * K, 0.03 * K), k(-0.02, 0.4, s * 0.12), mat('chain', 0x50555a, metal=0.8, rough=0.5), mast)
for y in (0.05, 1.2, 2.38):
    bb('cross%.2f' % y, (0.06 * K, 0.06 * K, 0.86 * K), k(0, y, 0), iron, mast)
cyl('lift_barrel', 0.07 * K, 0.9 * K, k(-0.06, 0.45, 0), iron, 'y', mast, 14)
cyl('lift_rod', 0.05 * K, 1.6 * K, k(-0.06, 1.3, 0), chrome, 'y', mast, 14)
cyl('sheave', 0.07 * K, 0.1 * K, k(-0.04, 2.1, 0), steel, 'z', mast, 14)
for s in (-1, 1):
    cyl('tilt_ram%d' % s, 0.035 * K, 0.5 * K, k(-0.25, 0.55, s * 0.42), chrome, 'x', mast, 10, rot=(0, 0, 0.25))

# --- The carriage rides up the mast: plate, backrest grille, the forks
car = empty('carriage', (0, 0, 0), parent=mast)
bb('carriage_plate', (0.06 * K, 0.55 * K, 0.9 * K), k(0.07, 0.03, 0), anth, car)
for i in range(6):
    bb('backrest_bar%d' % i, (0.03 * K, 0.5 * K, 0.03 * K), k(0.08, 0.58, -0.36 + i * 0.144), black, car)
bb('backrest_top', (0.03 * K, 0.03 * K, 0.9 * K), k(0.08, 1.08, 0), black, car)
for z in (-0.25, 0.25):
    bb('fork_blade%.2f' % z, (1.1 * K, 0.05 * K, 0.12 * K), k(0.6, 0.005, z), iron, car)
    bb('fork_shank%.2f' % z, (0.05 * K, 0.4 * K, 0.12 * K), k(0.1, 0.03, z), iron, car)
    bb('fork_tip%.2f' % z, (0.05 * K, 0.02 * K, 0.13 * K), k(1.12, 0.02, z), stripe, car)

empty('seat', (-0.3 * 1.5 / 1.6, (1.31 * 1.5 - 0.3) / 1.6, 0))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/forklift.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/forklift.png', views=('front3q', 'rear3q'))
