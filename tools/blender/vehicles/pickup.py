# Kelo-1's pickup truck (js/trips.js pickupTruckModel): a compact regular-cab pickup.
# blender -b --python tools/blender/vehicles/pickup.py  ->  assets/models/vehicles/pickup.glb
#
# Sizes (metres; the game draws 1.6 units a metre):
#   Reference: 1995 Toyota regular-cab short-bed pickup (Edmunds spec page): length 4.43 m (174.4 in),
#   width 1.69 m (66.5 in), height 1.54 m (60.8 in), wheelbase 2.62 m (103 in).
#   The game's pickup keeps its anchors: wheel pivots at x +1.219 / -1.094 m (a 2.31 m wheelbase, shorter
#   than the reference), z +-0.675, tyre radius 0.3625 m; the seat; the hitch ball at x -2.25 m. So the body
#   is 4.0 m long (bumper to bumper) instead of 4.43 m, 1.69 m wide like the reference (the wheels sit
#   inside it), and the roof is 1.76 m high (the drawn model's), not 1.54 m, so seated Kelo-1 fits under it.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_blue', 0x1d4ed8, metal=0.4, rough=0.35)
dark = mat('trim_black', 0x15171c, rough=0.7)
chrome = mat('chrome', 0xd5dbe3, metal=1.0, rough=0.18)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.35)
rubber = mat('tyre', 0x141518, rough=0.92)
rim = mat('rim', 0xb8c0ca, metal=0.85, rough=0.3)
hub = mat('hub', 0x3a4250, metal=0.7, rough=0.4)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.4)
bedliner = mat('bedliner', 0x2b2f36, rough=0.95)
seatm = mat('seat_cloth', 0x3b3f46, rough=0.9)

U = 1.6
FX, RX, WZ, WR = 1.95 / U, -1.75 / U, 1.08 / U, 0.58 / U   # wheel pivots and radius from pickupTruckModel
HW = 0.845                                               # half the body width (1.69 m)
body = empty('body')

# --- Lower body: one side profile with both wheel arches, front bumper to the back of the cab
def arch(cx, r, y0, n=10, rev=False):
    pts = []
    for i in range(n + 1):
        a = math.pi * i / n
        pts.append((cx + r * math.cos(a), y0 + r * math.sin(a) * 0.95))
    return pts
ay = 0.40      # sill / arch base height
lower = [(2.03, 0.42), (2.06, 0.78), (2.02, 0.97), (1.30, 1.02), (0.95, 1.06), (-0.27, 1.06), (-0.27, ay)]
lower += [p for p in reversed(arch(FX, 0.43, ay))][::-1][::-1] if False else []
lo_pts = [(2.03, 0.42), (2.06, 0.80), (2.01, 0.98), (1.30, 1.025), (0.95, 1.07), (-0.27, 1.07), (-0.27, ay)]
lo_pts += [(FX - 0.43, ay)] + list(reversed(arch(FX, 0.43, ay)))[1:-1][::-1][::-1] if False else []
# walk the bottom edge from the back of the cab forward, going over the front arch
bottom = [(-0.27, ay), (FX - 0.44, ay)] + [(FX - 0.44 * math.cos(math.pi * i / 10), ay + 0.44 * math.sin(math.pi * i / 10) * 0.95) for i in range(1, 10)] + [(FX + 0.44, ay), (2.03, 0.42)]
top = [(2.06, 0.80), (2.01, 0.98), (1.30, 1.025), (0.95, 1.07), (-0.27, 1.07)]
profile('lowerbody', bottom + top, HW * 2, paint, body, bevel=0.025)
# rocker panel and lower door line
box('rocker', (1.1, 0.06, HW * 2 + 0.01), (0.35, ay + 0.03, 0), dark, body)
for s in (-1, 1):
    box('doorgap_f%d' % s, (0.012, 0.62, 0.004), (0.92, 0.74, s * (HW + 0.002)), dark, body)
    box('doorgap_r%d' % s, (0.012, 0.62, 0.004), (-0.22, 0.74, s * (HW + 0.002)), dark, body)
    box('handle%d' % s, (0.14, 0.03, 0.02), (-0.06, 0.95, s * (HW + 0.01)), chrome, body)
    box('sidetrim%d' % s, (3.9, 0.035, 0.012), (0.05, 0.86, s * (HW + 0.004)), dark, body)

# --- Cab: glass house, pillars and roof
cab_glass = [(0.95, 1.07), (0.50, 1.70), (-0.17, 1.70), (-0.25, 1.07)]
profile('cabglass', cab_glass, HW * 2 - 0.10, glassm, body)
for s in (-1, 1):
    zz = s * (HW - 0.06)
    # A-pillar along the windscreen edge, B-pillar at the back
    profile('apillar%d' % s, [(0.97, 1.07), (0.90, 1.07), (0.46, 1.70), (0.53, 1.70)], 0.06, paint, body, zc=zz)
    profile('bpillar%d' % s, [(-0.13, 1.70), (-0.25, 1.70), (-0.27, 1.07), (-0.13, 1.07)], 0.06, paint, body, zc=zz)
    box('mirror_arm%d' % s, (0.06, 0.04, 0.14), (0.84, 1.14, s * (HW + 0.06)), dark, body)
    box('mirror%d' % s, (0.06, 0.17, 0.11), (0.82, 1.20, s * (HW + 0.15)), dark, body, bevel=0.015)
box('roof', (0.76, 0.06, HW * 2 - 0.06), (0.17, 1.73, 0), paint, body, bevel=0.03)
box('backwall', (0.04, 0.63, HW * 2 - 0.10), (-0.25, 1.385, 0), paint, body)
box('backglass', (0.01, 0.40, 1.1), (-0.272, 1.42, 0), glassm, body)
box('wiper1', (0.3, 0.012, 0.02), (0.9, 1.09, -0.25), dark, body, rot=(0, 0.3, 0))
box('wiper2', (0.3, 0.012, 0.02), (0.9, 1.09, 0.25), dark, body, rot=(0, 0.3, 0))
# inside: a bench seat, the dash and the steering wheel on the left
box('seat_base', (0.42, 0.14, 1.36), (0.22, 0.755, 0), seatm, body, bevel=0.04)
box('seat_back', (0.12, 0.55, 1.36), (-0.03, 1.08, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.12))
box('dash', (0.30, 0.22, 1.56), (0.80, 1.05, 0), dark, body, bevel=0.04)
torus('steer', 0.18, 0.016, (0.62, 1.07, -0.3125), dark, axis='x', major=24, minor=6)
bpy.data.objects['steer'].parent = body
bpy.data.objects['steer'].rotation_euler = (0, -0.55, 0)
cyl('steer_col', 0.025, 0.3, (0.72, 1.0, -0.3125), dark, 'x', body, 8, rot=(0, 0, -0.55))
box('floor', (1.1, 0.04, 1.6), (0.35, 0.45, 0), dark, body)

# --- Bed: floor, sides over the rear arch, front wall and tailgate
BX0, BX1 = -0.33, -1.92
box('bedfloor', (BX0 - BX1, 0.05, HW * 2 - 0.12), ((BX0 + BX1) / 2, 0.62, 0), bedliner, body)
bed_bottom = [(BX1, ay), (RX - 0.44, ay)] + [(RX - 0.44 * math.cos(math.pi * i / 10), ay + 0.44 * math.sin(math.pi * i / 10) * 0.95) for i in range(1, 10)] + [(RX + 0.44, ay), (BX0, ay)]
bed_top = [(BX0, 1.04), (BX1, 1.04)]
for s in (-1, 1):
    profile('bedside%d' % s, bed_bottom + bed_top, 0.06, paint, body, zc=s * (HW - 0.03), bevel=0.012)
    box('bedrail%d' % s, (BX0 - BX1, 0.03, 0.10), ((BX0 + BX1) / 2, 1.055, s * (HW - 0.04)), dark, body)
    box('taillamp%d' % s, (0.03, 0.26, 0.12), (BX1 - 0.01, 0.86, s * (HW - 0.08)), red, body)
    box('sidemarker%d' % s, (0.06, 0.04, 0.01), (BX1 + 0.08, 0.92, s * (HW + 0.001)), red, body)
    box('fmarker%d' % s, (0.06, 0.04, 0.01), (1.95, 0.88, s * (HW + 0.001)), amber, body)
for s in (-1, 1):
    box('wheeltub%d' % s, (0.95, 0.26, 0.26), (RX, 0.75, s * (HW - 0.18)), bedliner, body, bevel=0.05)
box('bedfront', (0.05, 0.44, HW * 2 - 0.06), (BX0 - 0.02, 0.83, 0), paint, body)
box('tailgate', (0.05, 0.44, HW * 2 - 0.12), (BX1 + 0.02, 0.83, 0), paint, body, bevel=0.01)
box('tailgate_handle', (0.02, 0.05, 0.22), (BX1 - 0.01, 0.98, 0), dark, body)
box('rearbumper', (0.14, 0.14, HW * 2 + 0.02), (-1.97, 0.50, 0), chrome, body, bevel=0.03)
box('frame', (3.6, 0.14, 0.9), (0.0, 0.40, 0), dark, body)
# the tow hitch: receiver, drawbar and the ball (pickupTruckModel hitchX -3.6 units)
box('receiver', (0.22, 0.07, 0.07), (-2.08, 0.39, 0), dark, body)
box('drawbar', (0.14, 0.05, 0.05), (-2.20, 0.39, 0), dark, body)
cyl('ball_neck', 0.015, 0.06, (-2.25, 0.42, 0), chrome, 'y', body, 8)
torus('ball', 0.0, 0.0, (0, 0, 0), chrome) if False else None
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.028, location=g2b(-2.25, 0.4625, 0))
ball = bpy.context.active_object; ball.name = 'ball'; ball.data.materials.append(chrome); ball.parent = body
empty('hitch', (-2.25, 0.4625, 0))

# --- Front: grille, headlights, bumper
box('grille', (0.03, 0.30, 1.10), (2.05, 0.78, 0), dark, body)
for i in range(4):
    box('grillebar%d' % i, (0.02, 0.025, 1.08), (2.065, 0.68 + i * 0.07, 0), chrome, body)
for s in (-1, 1):
    box('headlamp%d' % s, (0.03, 0.15, 0.24), (2.055, 0.82, s * 0.66), lamp, body, bevel=0.01)
    box('indicator%d' % s, (0.03, 0.06, 0.18), (2.05, 0.65, s * 0.66), amber, body)
box('frontbumper', (0.16, 0.16, HW * 2 + 0.04), (2.08, 0.50, 0), chrome, body, bevel=0.04)
box('plate_f', (0.01, 0.11, 0.30), (2.165, 0.50, 0), mat('plate', 0xf3f4f6, rough=0.5), body)
box('plate_r', (0.01, 0.11, 0.30), (-2.045, 0.50, 0), mat('plate', 0xf3f4f6), body)

# --- Wheels (pivots exactly where pickupTruckModel puts them)
for name, x, z in (('wheel_FL', FX, -WZ), ('wheel_FR', FX, WZ), ('wheel_RL', RX, -WZ), ('wheel_RR', RX, WZ)):
    w = empty(name, (x, WR, z))
    tyre(name, WR, 0.205, w, rubber, rim, hub, side=1 if z > 0 else -1)

# where Kelo-1 sits (userData.seat, his origin when seated)
empty('seat', (0.45 / U, 1.02 / U, -0.5 / U))

join_parts()
out = os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/pickup.glb')
export(os.path.abspath(out))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/pickup.png', views=('front3q', 'rear3q', 'side'))
