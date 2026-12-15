# The quarry's tracked jaw crusher (js/quarryplant.js quarryCrusherModel, QP_CRUSHER).
# blender -b --python tools/blender/vehicles/crusher.py  ->  assets/models/vehicles/crusher.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Metso Lokotrack LT106 (Metso leaflet and dealer listings):
# 15.2 m long, 2.8 m wide, 3.4 m high in transport; a 6 m³ feed hopper; a Nordberg C106 jaw, 1,060 x 700 mm
# feed opening. Built along +x (feed hopper at -x, product conveyor at +x), centred, on y = 0. Pivots shared with
# the drawn model: the swing jaw at (0.15, 3.05) (js/quarry.js rocks it), the flywheels' shaft at (0.55, 2.55).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *

reset()
yellow = mat('paint_yellow', 0xe7a417, metal=0.15, rough=0.42)
dark = mat('dark', 0x2a2d31, rough=0.75)
steel = mat('steel', 0x6b7280, metal=0.65, rough=0.42)
wear = mat('wear_steel', 0x8b8f94, metal=0.7, rough=0.55)
belt = mat('belt', 0x18191b, rough=0.9)
rubber = mat('track', 0x151618, rough=0.9)
lamp = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
body = empty('body')

# --- Tracks: crawler frames, shoes round sprocket and idler, rollers
for s in (-1, 1):
    z = s * 1.05
    box('track_frame%d' % s, (4.2, 0.4, 0.4), (-0.4, 0.45, z), dark, body, bevel=0.05)
    for x in (-2.35, 1.55):
        cyl('track_wheel%d_%.1f' % (s, x), 0.36, 0.42, (x, 0.42, z), steel, 'z', body, 18)
    for i in range(14):
        box('shoe_top%d_%d' % (s, i), (0.28, 0.05, 0.5), (-2.3 + i * 0.3, 0.8, z), rubber, body)
        box('shoe_bot%d_%d' % (s, i), (0.28, 0.06, 0.5), (-2.3 + i * 0.3, 0.03, z), rubber, body)
    for x in (-1.6, -0.8, 0.0, 0.8):
        cyl('roller%d_%.1f' % (s, x), 0.12, 0.42, (x, 0.18, z), steel, 'z', body, 12)
# --- Main frame, walkways with handrails
box('main_frame', (10.2, 0.5, 1.7), (-1.9, 1.1, 0), yellow, body, bevel=0.04)
for s in (-1, 1):
    box('walkway%d' % s, (5.0, 0.04, 0.5), (-2.8, 1.38, s * 1.15), steel, body)
    rod('handrail%d' % s, (-5.2, 2.4, s * 1.38), (-0.4, 2.4, s * 1.38), 0.025, yellow, body, 8)
    for x in (-5.2, -2.8, -0.4):
        rod('post%d_%.1f' % (s, x), (x, 1.38, s * 1.38), (x, 2.4, s * 1.38), 0.025, yellow, body, 8)
# --- Feed hopper (6 m³) over the vibrating grizzly feeder
hop = [(-7.6, 3.4), (-3.4, 3.4), (-3.6, 1.6), (-7.0, 1.6)]
for s in (-1, 1):
    profile('hopper_side%d' % s, hop, 0.08, yellow, body, zc=s * 1.36)
    rod('hopper_rib%d' % s, (-5.5, 1.7, s * 1.4), (-5.5, 3.35, s * 1.4), 0.04, yellow, body, 6)
box('hopper_back', (0.08, 1.8, 2.8), (-7.3, 2.5, 0), yellow, body, rot=(0, 0, -0.3))
box('feeder_pan', (3.6, 0.25, 1.1), (-4.9, 1.75, 0), wear, body)
for i in range(8):
    box('grizzly_bar%d' % i, (1.2, 0.05, 0.05), (-3.6, 1.9, -0.45 + i * 0.13), steel, body)
# --- The jaw crusher frame (cheeks, fixed jaw), the drive guard
for s in (-1, 1):
    box('jaw_cheek%d' % s, (2.0, 2.1, 0.18), (0.1, 2.0, s * 0.95), yellow, body, bevel=0.03)
box('fixed_jaw', (0.25, 1.9, 1.1), (-0.75, 2.0, 0), wear, body, rot=(0, 0, -0.12))
box('jaw_top', (2.0, 0.15, 2.0), (0.1, 3.1, 0), yellow, body)
box('belt_guard', (1.6, 1.6, 0.12), (0.4, 2.4, 1.33), dark, body, bevel=0.05)
# --- Power unit, cooler, exhaust, control panel, beacon
box('power_unit', (2.6, 1.9, 2.4), (2.6, 2.3, 0), yellow, body, bevel=0.08)
for i in range(6):
    box('louvre%d' % i, (0.9, 0.03, 0.01), (2.0, 1.7 + i * 0.18, 1.205), dark, body)
box('cooler', (0.1, 1.3, 1.6), (3.95, 2.3, 0), dark, body)
cyl('exhaust', 0.08, 0.3, (2.4, 3.3, 0.6), steel, 'y', body, 10)
box('control_box', (0.5, 0.6, 0.25), (1.6, 1.8, -1.3), dark, body)
cyl('beacon', 0.08, 0.14, (3.5, 3.35, -0.9), lamp, 'y', body, 10)
# --- Main product conveyor from under the jaw to the discharge end (7.6, 3.2)
x0, y0, x1, y1 = 0.4, 0.7, 7.35, 3.2
L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0)
cv = empty('conveyor_frame', (x0, y0, 0), parent=body, rz=a)
box('belt_surface', (L, 0.08, 1.0), (L / 2, 0.1, 0), belt, cv)
for s in (-1, 1):
    box('conveyor_side%d' % s, (L, 0.3, 0.08), (L / 2, -0.05, s * 0.56), yellow, cv)
for i in range(9):
    cyl('idler%d' % i, 0.06, 1.0, (0.4 + i * L / 9, 0.02, 0), steel, 'z', cv, 8)
cyl('head_pulley', 0.25, 1.1, (L, 0.05, 0), dark, 'z', cv, 14)
flatten(cv, body)
rod('conveyor_leg', (5.0, 1.35, 0), (5.0, 0.55 + 2.1, 0), 0.06, yellow, body, 8)
# --- The swing jaw on its pivot
jaw = empty('jaw', (0.15, 3.05, 0))
box('swing_jaw', (0.4, 1.7, 1.06), (-0.25, -0.85, 0), wear, jaw)
box('jaw_plate', (0.08, 1.6, 1.0), (-0.48, -0.85, 0), steel, jaw)
# --- The two flywheels on the eccentric shaft (spokes so the spin shows)
fly = empty('flywheels', (0.55, 2.55, 0))
cyl('shaft', 0.12, 2.6, (0, 0, 0), steel, 'z', fly, 12)
for s in (-1, 1):
    torus('rim%d' % s, 0.78, 0.08, (0, 0, s * 1.2), dark, 'z', fly, major=28, minor=8)
    cyl('hub%d' % s, 0.18, 0.24, (0, 0, s * 1.2), steel, 'z', fly, 12)
    for k in range(6):
        aa = 2 * math.pi * k / 6
        box('spoke%d_%d' % (s, k), (0.7, 0.1, 0.08), (math.cos(aa) * 0.4, math.sin(aa) * 0.4, s * 1.2), dark, fly, rot=(0, 0, aa))

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/crusher.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/crusher.png', views=('front3q', 'side'))
