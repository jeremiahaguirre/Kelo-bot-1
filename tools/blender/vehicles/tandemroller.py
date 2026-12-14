# The tandem vibratory asphalt roller (js/roadworks.js rwRollerModel(true), kind 'tandemroller').
# blender -b --python tools/blender/vehicles/tandemroller.py  ->  assets/models/vehicles/tandemroller.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cat CB2.7 utility compactor (cat.com / dealer pages):
# drums 1.2 m wide and 0.72 m across. Kept from the drawn model: the drums' pivots at x +-1.25 m with a
# radius of 0.3875 m (0.775 m across) and the seat. Drums here are 1.2 m wide (the drawn ones 1.125 m).
# The CB2.7's overall length and ROPS height were not found in what was checked; the frame here is the
# drawn model's 3.4 m and the ROPS canopy is 2.55 m high so seated Kelo-1 fits under it (the drawn
# cab's roof is at 2.2 m).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
paint = mat('paint_yellow', 0xf2b705, metal=0.12, rough=0.38)
dark = mat('frame_dark', 0x1f2937, metal=0.3, rough=0.6)
drumm = mat('drum_steel', 0x9ca3af, metal=0.75, rough=0.35)
water = mat('water_tank', 0x3b82f6, metal=0.1, rough=0.4)
steel = mat('steel', 0x6b7280, metal=0.7, rough=0.4)
black = mat('black', 0x15171a, rough=0.7)
seatm = mat('seat', 0x26292e, rough=0.85)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.6)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)

DX, DR, DW = 2.0 / U, 0.62 / U, 1.2
body = empty('body')

for name, x in (('drum_F', DX), ('drum_R', -DX)):
    e = empty(name, (x, DR, 0))
    cyl(name + '_shell', DR, DW, (0, 0, 0), drumm, 'z', e, 36)
    for s in (-1, 1):
        cyl(name + '_cap%d' % s, DR * 0.5, 0.05, (0, 0, s * (DW / 2 + 0.02)), dark, 'z', e, 16)
        cyl(name + '_edge%d' % s, DR * 1.004, 0.03, (0, 0, s * (DW / 2 - 0.015)), steel, 'z', e, 36)
        for i in range(5):
            a = 2 * math.pi * i / 5
            box(name + '_web%d_%d' % (s, i), (0.03, DR * 0.35, 0.02), (math.cos(a) * DR * 0.7, math.sin(a) * DR * 0.7, s * (DW / 2 + 0.005)), dark, e, rot=(0, 0, a))
    # the drum's frame: side plates, top, scrapers, the water spray bar
    sgn = 1 if x > 0 else -1
    for s in (-1, 1):
        profile(name + '_yoke%d' % s, [(x - 0.42, 0.25), (x + 0.42, 0.25), (x + 0.5, 0.55), (x + 0.4, 0.95), (x - 0.4, 0.95), (x - 0.5, 0.55)], 0.06, paint, body, zc=s * (DW / 2 + 0.08), bevel=0.015)
        cyl(name + '_mount%d' % s, 0.14, 0.05, (x, DR, s * (DW / 2 + 0.12)), dark, 'z', body, 14)
    box(name + '_top', (0.95, 0.14, DW + 0.22), (x, 0.92, 0), paint, body, bevel=0.03)
    box(name + '_scraper', (0.05, 0.06, DW), (x + sgn * 0.44, 0.3, 0), dark, body, rot=(0, 0, sgn * 0.6))
    cyl(name + '_spraybar', 0.02, DW, (x + sgn * 0.43, 0.75, 0), water, 'z', body, 8)
    for s in (-1, 1):
        box(name + '_lamp%d' % s, (0.04, 0.08, 0.12), (x + sgn * 0.5, 0.88, s * 0.5), lamp if sgn > 0 else red, body)

# the main frame between the drums, the engine bay (rear) and the water tank, the articulation joint
box('mainframe', (1.45, 0.5, 1.05), (0, 0.82, 0), paint, body, bevel=0.05)
box('engine_cover', (0.9, 0.45, 1.05), (-0.55, 1.3, 0), paint, body, bevel=0.06)
for i in range(5):
    box('louvre%d' % i, (0.5, 0.01, 0.05), (-0.55, 1.527, -0.3 + i * 0.15), black, body)
box('water_tank', (0.62, 0.32, 1.0), (-0.3, 1.69, 0), water, body, bevel=0.06)
cyl('tank_cap', 0.08, 0.05, (-0.3, 1.87, 0.3), black, 'y', body, 12)
cyl('articulation', 0.1, 0.4, (0.72, 0.7, 0), steel, 'y', body, 12)
cyl('exhaust', 0.045, 0.55, (-0.9, 1.75, 0.38), steel, 'y', body, 10)
# the operator platform, seat, steering wheel and the ROPS canopy (posts and a roof)
box('platform', (0.95, 0.06, 1.1), (0.25, 1.2, 0), dark, body)
for s in (-1, 1):
    box('step%d' % s, (0.3, 0.04, 0.18), (0.4, 0.55, s * 0.68), steel, body)
    box('handrail%d' % s, (0.7, 0.03, 0.03), (0.35, 1.55, s * 0.58), black, body)
box('seat_cushion', (0.45, 0.12, 0.45), (0.1875, 1.36, 0), seatm, body, bevel=0.05)
box('seat_back', (0.1, 0.5, 0.45), (-0.06, 1.62, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.12))
box('console', (0.22, 0.45, 0.6), (0.62, 1.45, 0), dark, body, bevel=0.03)
torus('steer', 0.16, 0.016, (0.55, 1.78, 0), black, 'x', major=20, minor=6)
bpy.data.objects['steer'].parent = body
for x in (-0.25, 0.7):
    for z in (-0.55, 0.55):
        box('rops%.2f_%.2f' % (x, z), (0.07, 1.27, 0.07), (x, 1.865, z), black, body)
box('canopy', (1.15, 0.08, 1.3), (0.22, 2.53, 0), paint, body, bevel=0.03)
cyl('beacon', 0.06, 0.1, (0.22, 2.62, 0), amber, 'y', body, 12)

empty('seat', (0.3 / U, 1.95 / U, 0))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/tandemroller.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/tandemroller.png', views=('front3q', 'rear3q'))
