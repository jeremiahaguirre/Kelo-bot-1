# The 4WD articulated farm tractor (js/farmmodels.js farmTractorModel(true), sizes in TRACTOR4WD_DIM).
# blender -b --python tools/blender/vehicles/tractor4wd.py  ->  assets/models/vehicles/tractor4wd.glb
#
# Reference: John Deere 9R 490 (a dealer sheet, read through a web search with tractordata.com, 2026-12-15): wheelbase
# 3.912 m, 7.945 m long with the front weights (8.427 m with the hitch), 710/70R42 tyres (2.06 m across). The 9R 540 on
# the same frame: 3.74 m to the cab top, 4.40 m minimum width over the tyres (here duals: inner +-1.07, outer +-1.845,
# 0.71 m wide). Cab floor 2.1 m, seat cushion 2.55 m, roof underside 3.63 m: adult Kelo (about 1.03 m seated) fits.
# Every tyre is its own wheel node on the drawn one's pivot; the hitch point is the drawbar's pin (-4.08, 0.6).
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
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.4)
yellow = mat('pto_yellow', 0xe0a92a, rough=0.45)
seatm = mat('seat', 0x2b2f35, rough=0.85)

AX, R, TW, DZ = 1.956, 1.03, 0.71, (1.07, 1.845)
FRONT, REAR, HX, HY = 4.345, -3.6, -4.08, 0.6
FLOOR, CUSH, ROOF, ROOFTOP = 2.1, 2.55, 3.63, 3.74
body = empty('body')

def ag_tyre(name, r, w, parent, side, n, rim=True):
    cyl(name + '_tyre', r * 0.97, w, (0, 0, 0), rubber, 'z', parent, 28, cap=False)   # open sides: the walls and rim close them
    cyl(name + '_web', r * 0.8, 0.02, (0, 0, 0), dark, 'z', parent, 24)
    for s in (-1, 1):
        torus(name + '_wall%d' % s, r * 0.84, r * 0.12, (0, 0, s * (w / 2 - r * 0.12)), rubber, 'z', parent, major=28, minor=5)
    for i in range(n):
        a = 2 * math.pi * i / n
        for s in (-1, 1):
            box(name + '_lug%d_%d' % (i, s), (0.08, 0.06, w * 0.5), (math.cos(a + s * 0.05) * (r - 0.03), math.sin(a + s * 0.05) * (r - 0.03), s * w * 0.24), rubber, parent, rot=(0, s * 0.45, a + math.pi / 2))
    if rim:
        rr = r * 0.62
        cyl(name + '_rim', rr, w * 0.5, (0, 0, side * (w * 0.25 - 0.02)), cream, 'z', parent, 24)
        cyl(name + '_dish', rr * 0.7, 0.04, (0, 0, side * (w * 0.5 - 0.03)), cream, 'z', parent, 24)
        cyl(name + '_hub', rr * 0.3, 0.08, (0, 0, side * (w * 0.5 - 0.05)), dark, 'z', parent, 12)

# --- Eight tyres, duals each side on both axles (inner ones show only their tread and inner wall)
for ax, an in ((AX, 'F'), (-AX, 'R')):
    for s, sn in ((-1, 'L'), (1, 'R')):
        for o, on in zip(DZ, ('1', '2')):
            name = 'wheel_%s%s%s' % (an, sn, on)
            ag_tyre(name, R, TW, empty(name, (ax, R, s * o)), s, 18, rim=(on == '2'))
    box('axle_%s' % an, (0.36, 0.36, 2.0), (ax, R, 0), dark, body)
    for s in (-1, 1):
        cyl('axle_end_%s%d' % (an, s), 0.2, 0.7, (ax, R, s * 1.45), dark, 'z', body, 14)

# --- Front frame: engine, hood with louvres, nose and grille, the front weights; rear frame; the articulation pivot
box('engine_frame', (3.4, 0.5, 1.0), (2.2, 1.15, 0), dark, body)
hood = [(0.5, 1.4), (3.9, 1.4), (4.15, 1.6), (4.15, 2.35), (3.9, 2.5), (0.5, 2.55)]
profile('hood', hood, 1.3, paint, body, bevel=0.05)
for s in (-1, 1):
    for i in range(6):
        box('louvre%d_%d' % (s, i), (0.04, 0.5, 0.02), (3.0 + i * 0.13, 2.0, s * 0.655), dark, body)
    box('hood_stripe%d' % s, (3.2, 0.05, 0.01), (2.2, 2.3, s * 0.655), cream, body)
    box('headlamp%d' % s, (0.03, 0.12, 0.26), (4.16, 2.15, s * 0.4), lamp, body)
    box('fender_F%d' % s, (2.3, 0.08, 0.8), (AX, 2.15, s * DZ[0]), paint, body)
    box('fender_R%d' % s, (2.3, 0.08, 0.8), (-AX, 2.15, s * DZ[0]), paint, body)
    box('tail%d' % s, (0.04, 0.14, 0.1), (REAR, 1.9, s * 0.5), red, body)
    box('warn%d' % s, (0.06, 0.06, 0.14), (-1.4, ROOFTOP - 0.03, s * 0.85), amber, body)
box('grille', (0.03, 0.62, 0.9), (4.16, 1.92, 0), dark, body)
box('weight_bracket', (0.12, 0.5, 1.2), (4.12, 1.25, 0), dark, body)
for i in range(5):
    box('weight%d' % i, (0.2, 0.62, 0.28), (FRONT - 0.1, 1.25, -0.6 + i * 0.3), dark, body, bevel=0.02)
box('rear_frame', (3.1, 0.8, 1.2), (-1.85, 1.65, 0), paint, body, bevel=0.04)
box('rear_deck', (1.2, 0.08, 1.6), (-2.9, 2.08, 0), paint2, body)
box('pivot', (0.5, 0.5, 0.6), (0.05, 1.5, 0), dark, body)
for z in (-0.3, 0.3):
    rod('steer_ram%.1f' % z, (-0.6, 1.4, z * 1.6), (0.7, 1.4, z * 1.6), 0.05, steel, body)
cyl('exhaust', 0.08, 1.2, (1.0, 3.0, 0.55), chrome, 'y', body, 12)
cyl('air_intake', 0.12, 0.8, (1.0, 2.9, -0.55), dark, 'y', body, 12)

# --- Cab over the pivot: floor platform, glass and pillars, roof with lights; steps up the left side
box('cab_floor', (1.9, 0.3, 1.75), (-0.4, FLOOR - 0.15, 0), dark, body)
H = ROOF - FLOOR
box('cab_glass', (1.8, H, 1.7), (-0.4, (FLOOR + ROOF) / 2, 0), glassm, body)
for x in (-1.27, 0.47):
    for s in (-1, 1):
        box('pillar%.2f_%d' % (x, s), (0.07, H, 0.07), (x, (FLOOR + ROOF) / 2, s * 0.83), dark, body)
box('cab_roof', (2.0, ROOFTOP - ROOF, 1.9), (-0.4, (ROOF + ROOFTOP) / 2, 0), paint, body)
for z in (-0.6, -0.2, 0.2, 0.6):
    box('work_lamp%.1f' % z, (0.06, 0.06, 0.16), (0.61, ROOF + 0.04, z), lamp, body)
for i in range(5):
    box('step%d' % i, (0.4, 0.04, 0.3), (-0.6, 0.45 + i * 0.36, -0.98), steel, body)
rod('step_rail', (-0.85, 0.4, -1.1), (-0.85, FLOOR, -1.1), 0.02, steel, body)
rod('handrail', (-0.3, 1.0, -1.12), (-0.3, FLOOR + 0.9, -0.9), 0.02, yellow, body)
box('seat_cushion', (0.45, 0.12, 0.45), (-0.5, CUSH - 0.06, 0), seatm, body)
box('seat_back', (0.1, 0.6, 0.45), (-0.75, CUSH + 0.3, 0), seatm, body, rot=(0, 0, 0.12))
box('seat_post', (0.25, CUSH - 0.12 - FLOOR, 0.25), (-0.5, (FLOOR + CUSH - 0.12) / 2, 0), dark, body)
box('console', (0.6, 0.3, 0.2), (-0.5, CUSH + 0.05, 0.36), dark, body)
rod('steer_col', (0.2, FLOOR + 0.05, 0), (0.0, CUSH + 0.35, 0), 0.03, dark, body)

# --- Rear: 3-point hitch, top link, PTO with its shield, the drawbar and its pin (the hitch point)
for s in (-1, 1):
    rod('lower_link%d' % s, (-3.2, 0.95, s * 0.28), (-3.95, 0.7, s * 0.45), 0.055, dark, body)
rod('top_link', (-3.2, 1.45, 0), (-3.95, 1.3, 0), 0.045, dark, body)
box('drawbar', (HX + 3.3, 0.08, 0.2) if HX + 3.3 > 0 else (-(HX + 3.3), 0.08, 0.2), ((HX - 3.3) / 2, HY, 0), dark, body)
cyl('drawbar_pin', 0.025, 0.2, (HX + 0.06, HY + 0.05, 0), steel, 'y', body, 8)
cyl('pto_shaft', 0.05, 0.22, (-3.6, 0.92, 0), steel, 'x', body, 10)
cyl('pto_shield', 0.12, 0.16, (-3.51, 0.92, 0), yellow, 'x', body, 10, r2=0.14)
empty('hitch', (HX, HY, 0))

empty('seat', (-0.5, CUSH - 0.3 / 1.6, 0))

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/tractor4wd.glb')))
