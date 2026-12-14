# The row-crop farm tractor (js/farmmodels.js farmTractorModel(false)).
# blender -b --python tools/blender/vehicles/tractor.py  ->  assets/models/vehicles/tractor.glb
#
# Sizes (metres; 1.6 units a metre): the drawn model is already built in metres (FARM_U), and every
# pivot here is taken from it: rear wheels x -1.30, radius 0.93 (1.86 m tyres), track +-0.95; front
# wheels on steering pivots at x +1.75, radius 0.66, +-0.82; the cab floor at 2.0 m; the hitch at x -2.65.
# Overall about 5.9 m long (front weights to the hitch arms), 2.5 m wide over the rear tyres and 3.6 m
# to the cab roof, the drawn model's envelope: a large row-crop tractor. (No published spec sheet was
# checked for this one; the sizes are the drawn model's.)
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
FX, FR, FZ = 1.75, 0.66, 0.82
CY = 2.0
body = empty('body')

def ag_tyre(name, r, w, parent, side, n):
    cyl(name + '_tyre', r * 0.97, w, (0, 0, 0), rubber, 'z', parent, 32)
    for s in (-1, 1):
        torus(name + '_wall%d' % s, r * 0.84, r * 0.12, (0, 0, s * (w / 2 - r * 0.06)), rubber, 'z', parent, major=32, minor=6)
    # chevron lugs: two staggered bars a lug, angled
    for i in range(n):
        a = 2 * math.pi * i / n
        for s in (-1, 1):
            box(name + '_lug%d_%d' % (i, s), (0.07, 0.06, w * 0.5), (math.cos(a + s * 0.06) * r * 0.985, math.sin(a + s * 0.06) * r * 0.985, s * w * 0.24), rubber, parent, rot=(0, s * 0.45, a + math.pi / 2))
    rr = r * 0.62
    cyl(name + '_rim', rr, w * 0.5, (0, 0, side * w * 0.28), cream, 'z', parent, 24)
    cyl(name + '_dish', rr * 0.7, 0.04, (0, 0, side * (w * 0.53 + 0.02)), cream, 'z', parent, 24)
    cyl(name + '_hub', rr * 0.3, 0.12, (0, 0, side * (w * 0.55 + 0.06)), dark, 'z', parent, 12)
    for i in range(8):
        a = 2 * math.pi * i / 8
        cyl(name + '_bolt%d' % i, 0.018, 0.04, (math.cos(a) * rr * 0.5, math.sin(a) * rr * 0.5, side * (w * 0.55 + 0.04)), dark, 'z', parent, 6)

# --- Wheels (pivots from farmTractorModel)
for name, z in (('wheel_RL', -RZ), ('wheel_RR', RZ)):
    ag_tyre(name, RR, 0.55, empty(name, (RX, RR, z)), 1 if z > 0 else -1, 22)
for name, z in (('wheel_FL', -FZ), ('wheel_FR', FZ)):
    ag_tyre(name, FR, 0.42, empty(name, (FX, FR, z)), 1 if z > 0 else -1, 18)

# --- Front axle, frame, engine and hood
box('front_axle', (0.22, 0.2, 1.3), (FX, FR, 0), dark, body)
for s in (-1, 1):
    box('kingpin%d' % s, (0.16, 0.3, 0.12), (FX, FR + 0.05, s * 0.62), dark, body)
box('frame', (3.6, 0.32, 0.7), (0.6, 1.0, 0), dark, body, bevel=0.03)
box('engine_block', (1.9, 0.45, 0.62), (1.2, 1.32, 0), dark, body, bevel=0.04)
hood = [(-0.30, 1.30), (2.70, 1.30), (2.86, 1.42), (2.86, 1.86), (2.66, 2.00), (0.2, 2.06), (-0.30, 2.06)]
profile('hood', hood, 0.86, paint, body, bevel=0.06)
for s in (-1, 1):
    box('hood_stripe%d' % s, (2.6, 0.04, 0.01), (1.2, 1.76, s * 0.434), cream, body)
    for i in range(5):
        box('hood_louvre%d_%d' % (s, i), (0.16, 0.025, 0.01), (2.0 + i * 0.12, 1.55, s * 0.434), dark, body)
    box('headlamp%d' % s, (0.03, 0.10, 0.20), (2.87, 1.80, s * 0.28), lamp, body, bevel=0.01)
box('grille', (0.03, 0.42, 0.62), (2.875, 1.60, 0), dark, body)
for i in range(6):
    box('grille_bar%d' % i, (0.02, 0.40, 0.03), (2.89, 1.60, (i - 2.5) * 0.1), steel, body)
# front weights on their bracket
box('weight_bracket', (0.35, 0.22, 0.62), (2.98, 1.05, 0), dark, body)
for i in range(6):
    box('weight%d' % i, (0.42, 0.34, 0.12), (3.20, 0.95, (i - 2.5) * 0.15), dark, body, bevel=0.02)
# transmission, rear axle housings, drawbar
box('transmission', (1.3, 0.9, 1.15), (-1.25, 1.35, 0), paint2, body, bevel=0.05)
for s in (-1, 1):
    cyl('axle_housing%d' % s, 0.16, 0.42, (RX, RR, s * 0.62), dark, 'z', body, 14)
    box('step%d' % s, (0.3, 0.05, 0.4), (-0.2, 0.75, s * 0.7), steel, body)
    box('step_hanger%d' % s, (0.04, 0.5, 0.04), (-0.2, 1.0, s * 0.88), dark, body)
    # rear fender: a curved band over the tyre, with a lamp on top
    band = []
    n = 14
    for i in range(n + 1):
        a = math.radians(15 + 150 * i / n)
        band.append((RX + (RR + 0.10) * math.cos(a), RR + (RR + 0.10) * math.sin(a)))
    for i in range(n, -1, -1):
        a = math.radians(15 + 150 * i / n)
        band.append((RX + (RR + 0.05) * math.cos(a), RR + (RR + 0.05) * math.sin(a)))
    profile('fender%d' % s, band, 0.64, paint, body, zc=s * RZ)
    box('fender_lamp%d' % s, (0.10, 0.08, 0.14), (RX + 0.1, RR + 1.06, s * (RZ + 0.25)), amber, body)

# --- Cab: floor, glass, corner posts, roof with work lights; the seat and dash inside
box('cab_floor', (1.7, 0.25, 1.5), (-1.15, CY, 0), dark, body, bevel=0.03)
box('cab_glass', (1.56, 1.32, 1.38), (-1.15, CY + 0.80, 0), glassm, body)
for x, z in ((-0.37, -0.7), (-0.37, 0.7), (-1.93, -0.7), (-1.93, 0.7)):
    box('post%.1f_%.1f' % (x, z), (0.08, 1.38, 0.08), (x, CY + 0.80, z), dark, body)
box('door_frame', (0.04, 1.3, 0.04), (-0.9, CY + 0.80, -0.71), dark, body)
box('door_handle', (0.03, 0.15, 0.03), (-0.85, CY + 0.7, -0.73), steel, body)
box('roof', (1.95, 0.16, 1.72), (-1.15, CY + 1.55, 0), paint, body, bevel=0.05)
box('roof_cap', (1.6, 0.08, 1.4), (-1.15, CY + 1.66, 0), cream, body, bevel=0.03)
for z in (-0.55, -0.2, 0.2, 0.55):
    box('worklight%.2f' % z, (0.06, 0.07, 0.15), (-0.16, CY + 1.52, z), lamp, body)
cyl('beacon', 0.07, 0.12, (-1.7, CY + 1.76, 0.5), amber, 'y', body, 12)
box('seat_cushion', (0.48, 0.14, 0.48), (-1.30, CY + 0.30, 0), seatm, body, bevel=0.04)
box('seat_back', (0.12, 0.55, 0.46), (-1.55, CY + 0.6, 0), seatm, body, bevel=0.04)
box('dash', (0.25, 0.5, 0.7), (-0.5, CY + 0.35, 0), dark, body, bevel=0.03)
for s in (-1, 1):
    box('mirror%d' % s, (0.04, 0.24, 0.16), (-0.35, CY + 1.25, s * 1.05), dark, body)
    cyl('mirror_arm%d' % s, 0.015, 0.3, (-0.36, CY + 1.4, s * 0.88), dark, 'z', body, 6)
# exhaust stack and air intake beside the windscreen
cyl('exhaust', 0.06, 1.35, (0.5, 2.65, 0.33), chrome, 'y', body, 12)
cyl('exhaust_cap', 0.07, 0.08, (0.5, 3.33, 0.33), dark, 'y', body, 12)
cyl('intake', 0.09, 0.9, (0.5, 2.45, -0.33), paint2, 'y', body, 12)
# 3-point hitch arms, top link, PTO with its shield
for s in (-1, 1):
    box('lower_link%d' % s, (0.8, 0.07, 0.07), (-2.22, 0.73, s * 0.34), dark, body, rot=(0, s * 0.2, 0.32))
box('top_link', (0.76, 0.07, 0.07), (-2.22, 1.30, 0), dark, body, rot=(0, 0, 0.13))
cyl('pto', 0.045, 0.2, (-2.6, 0.85, 0), steel, 'x', body, 10)
cyl('pto_shield', 0.12, 0.14, (-2.52, 0.85, 0), yellow, 'x', body, 12, r2=0.14)
box('drawbar', (0.6, 0.06, 0.18), (-2.2, 0.55, 0), dark, body)
empty('hitch', (-2.65, 0.6, 0))
empty('seat', (-1.3, CY + 0.38 - 0.3 / 1.6, 0))

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/tractor.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/tractor.png', views=('front3q', 'rear3q'))
