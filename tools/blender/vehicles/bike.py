# The bicycle (js/gearmodels.js bicycleModel): a hybrid bike.
# blender -b --python tools/blender/vehicles/bike.py  ->  assets/models/vehicles/bike.glb
#
# A Trek FX 2 Disc, size M (Trek's geometry chart; bikeinsights.com): 700x35c wheels 0.692 m across, 1.06 m
# wheelbase (1.0625 here), chainstays 450 mm, bottom bracket 281 mm up, stack 557 mm, reach 397 mm, head tube
# 130 mm at 71.5 degrees, seat tube 445 mm, 170 mm cranks; saddle top 0.94 m and bars 0.94 m up, 0.62 m wide, where
# the drawn model (js/gearmodels.js BIKE_GEO) has Kelo sit and hold them. The wheel pivots (x +-0.531, y 0.346)
# and the seat are the drawn model's. Controls: the handlebar turns on the head tube's top (ctl_handlebar, with the
# brake levers and the grips' anchors on it); the cranks and pedals turn on the bottom bracket (ctl_cranks).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
teal = mat('frame_teal', 0x0d9488, metal=0.4, rough=0.35)
dark = mat('black', 0x111827, rough=0.75)
rubber = mat('tyre', 0x15161a, rough=0.9)
alu = mat('alu', 0xcbd5e1, metal=0.85, rough=0.3)
chain = mat('chain', 0x50555a, metal=0.8, rough=0.45)
saddle_m = mat('saddle', 0x1b1d22, rough=0.6)
refl = mat('reflector_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.3)

def P(x, y):
    return (x / U, y / U)
R = 0.346
WX, WY = 0.85 / U, R
rear, front = (-WX, WY), (WX, WY)
bb = (rear[0] + math.sqrt(0.45 ** 2 - 0.065 ** 2), R - 0.065)
headTop = (bb[0] + 0.397, bb[1] + 0.557)
ha = math.radians(71.5)
headLow = (headTop[0] + math.cos(ha) * 0.13, headTop[1] - math.sin(ha) * 0.13)
sd = (-0.33 / U - bb[0], 1.42 / U - bb[1]); sl = math.hypot(*sd)
seatTop = (bb[0] + sd[0] / sl * 0.445, bb[1] + sd[1] / sl * 0.445)
CRANK = 0.17
body = empty('body')

def tube(n, a, c, r, m=teal, z=0.0):
    rod(n, (a[0], a[1], z), (c[0], c[1], z), r, m, body, 10)
tube('top_tube', seatTop, headTop, 0.017)
tube('down_tube', headLow, bb, 0.022)
tube('seat_tube', bb, seatTop, 0.017)
tube('head_tube', headLow, headTop, 0.022)
for z in (-0.05, 0.05):
    tube('chainstay%.2f' % z, bb, rear, 0.011, z=z)
    tube('seatstay%.2f' % z, seatTop, rear, 0.010, z=z)
    tube('fork%.2f' % z, headLow, front, 0.013, alu, z=z)
# stem, bar and grips; seatpost and saddle
tube('stem', headTop, P(0.6, 1.5), 0.016, alu)
hb = empty('ctl_handlebar', (headTop[0], headTop[1], 0))
BX, BY = 0.6 / U - headTop[0], 1.5 / U - headTop[1]   # the bar's centre from the head tube's top
rod('bar', (BX, BY, -0.31), (BX, BY, 0.31), 0.012, alu, hb, 10)
for s in (-1, 1):
    side = 'L' if s < 0 else 'R'
    rod('grip%d' % s, (BX, BY, s * 0.24), (BX, BY, s * 0.32), 0.017, dark, hb, 10)
    rod('brake_lever%d' % s, (BX + 0.006, BY, s * 0.2), (BX + 0.0625, BY - 0.025, s * 0.25), 0.006, alu, hb, 6)
    empty('mark_grip_' + side, (BX, BY, s * 0.28), parent=hb)
    empty('mark_brake_' + side, (BX + 0.05, BY - 0.02, s * 0.24), parent=hb)
tube('seatpost', seatTop, P(-0.33, 1.42), 0.013, alu)
sp = profile('saddle', [(-0.12, 0.0), (0.15, 0.006), (0.17, 0.03), (-0.11, 0.05), (-0.15, 0.03)], 0.14, saddle_m, body, loc=(-0.33 / U, 1.42 / U, 0), bevel=0.01)
# crankset: chainring, crank arms, pedals, the chain
cyl('chainring', 0.09, 0.01, (bb[0], bb[1], 0.07), chain, 'z', body, 24)
cyl('bb_shell', 0.022, 0.09, (bb[0], bb[1], 0), alu, 'z', body, 10)
cr = empty('ctl_cranks', (bb[0], bb[1], 0))
c1 = (0.6 * CRANK, -0.8 * CRANK); c2 = (-0.6 * CRANK, 0.8 * CRANK)
rod('crank_r', (0, 0, 0.08), (c1[0], c1[1], 0.08), 0.012, alu, cr, 8)
rod('crank_l', (0, 0, -0.08), (c2[0], c2[1], -0.08), 0.012, alu, cr, 8)
box('pedal_r', (0.1, 0.022, 0.09), (c1[0], c1[1], 0.13), dark, cr)
box('pedal_l', (0.1, 0.022, 0.09), (c2[0], c2[1], -0.13), dark, cr)
empty('mark_pedal_R', (c1[0], c1[1] + 0.011, 0.13), parent=cr)
empty('mark_pedal_L', (c2[0], c2[1] + 0.011, -0.13), parent=cr)
for dy in (0.085, -0.085):
    rod('chain%.2f' % dy, (bb[0], bb[1] + dy, 0.07), (rear[0], rear[1] + dy * 0.45, 0.07), 0.006, chain, body, 6)
cyl('cassette', 0.04, 0.03, (rear[0], rear[1], 0.05), chain, 'z', body, 16)
box('reflector', (0.01, 0.04, 0.06), (-0.33 / U - 0.05, 1.35 / U, 0), refl, body)

# --- Wheels: tyre, rim, 32 spokes, hub (axle along z)
for name, x in (('wheel_F', WX), ('wheel_R', -WX)):
    e = empty(name, (x, WY, 0))
    torus(name + '_tyre', R - 0.018, 0.018, (0, 0, 0), rubber, 'z', e, major=40, minor=8)
    torus(name + '_rim', R - 0.04, 0.009, (0, 0, 0), alu, 'z', e, major=40, minor=6)
    cyl(name + '_hub', 0.022, 0.1, (0, 0, 0), alu, 'z', e, 10)
    for i in range(32):
        a = 2 * math.pi * i / 32
        z = 0.035 if i % 2 else -0.035
        rod(name + '_spoke%d' % i, (0, 0, z), (math.cos(a) * (R - 0.045), math.sin(a) * (R - 0.045), z * 0.15), 0.0016, alu, e, 4)

empty('seat', (-0.35 / U, (1.5 - 0.3) / U, 0))
# anchors for his body: the H-point 0.1 m over the saddle's top (0.94 m), eyes leaning forward over the bars
SADDLE = 1.5 / U
empty('mark_hpoint', (-0.35 / U, SADDLE + 0.1, 0))
empty('mark_eye', (-0.35 / U + 0.3, SADDLE + 0.72, 0))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/bike.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/bike.png', views=('side', 'front3q'))
