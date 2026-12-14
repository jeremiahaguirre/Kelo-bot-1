# The hot-air balloon (js/gearmodels.js hotAirBalloonModel, BALLOON_DIM).
# blender -b --python tools/blender/vehicles/balloon.py  ->  assets/models/vehicles/balloon.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cameron O-77, about 2,195 m³ (Cameron flight manual);
# 55 ft (16.8 m) across and 80 ft (24.4 m) tall (all-aero.com, an older listing). Shared with the drawn
# model: the basket 1.4 m square, walls 1.1 m; the burner 3.0 m up; the envelope's mouth at 4.5 m and its
# crown at 24.4 m, 16.8 m across. 16 gores. The burner's flame stays the drawn one (js/flight.js scales it).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
wicker = mat('wicker', 0x9a6b3f, rough=0.95)
wicker2 = mat('wicker_band', 0x7c5230, rough=0.9)
leather = mat('leather_rim', 0x5b3a1e, rough=0.7)
alu = mat('alu', 0x94a3b8, metal=0.85, rough=0.3)
steel = mat('steel', 0x3a4250, metal=0.7, rough=0.4)
cable = mat('cable', 0x334155, metal=0.6, rough=0.5)
red = mat('fabric_red', 0xdc2626, rough=0.6)
yellow = mat('fabric_yellow', 0xfacc15, rough=0.6)
tape = mat('load_tape', 0xe5e7eb, rough=0.7)
BASKET, WALL, BURN, MOUTH = 1.4, 1.1, 3.0, 4.5
PROF = [(1.6, 0), (2.6, 1.2), (5.5, 4.0), (7.6, 7.0), (8.4, 10.0), (8.1, 12.5), (6.6, 15.5), (3.6, 18.6), (0.01, 19.9)]
body = empty('body')
h = BASKET / 2

# --- The basket: woven walls (bands), a padded rim, the floor, corner uprights, fuel tanks inside
box('basket', (BASKET, WALL, BASKET), (0, WALL / 2, 0), wicker, body, bevel=0.06)
for i in range(7):
    box('band%d' % i, (BASKET + 0.02, 0.025, BASKET + 0.02), (0, 0.08 + i * 0.16, 0), wicker2, body)
for x in (-h, h):
    for z in (-h, h):
        rod('upright%.1f_%.1f' % (x, z), (x * 0.97, 0.05, z * 0.97), (x * 0.97, WALL + 0.02, z * 0.97), 0.035, leather, body, 8)
for s in (-1, 1):
    rod('rim_x%d' % s, (-h, WALL + 0.03, s * h), (h, WALL + 0.03, s * h), 0.05, leather, body, 8)
    rod('rim_z%d' % s, (s * h, WALL + 0.03, -h), (s * h, WALL + 0.03, h), 0.05, leather, body, 8)
for x, z in ((-0.4, -0.4), (0.4, -0.4), (-0.4, 0.4)):
    cyl('tank%.1f_%.1f' % (x, z), 0.17, 0.8, (x, 0.5, z), alu, 'y', body, 14)
# --- The burner frame on four poles, the double burner, the cables up to the mouth
for x in (-h, h):
    for z in (-h, h):
        rod('pole%.1f_%.1f' % (x, z), (x * 0.9, WALL, z * 0.9), (x * 0.45, BURN - 0.1, z * 0.45), 0.02, alu, body, 8)
        rod('cable%.1f_%.1f' % (x, z), (x * 0.45, BURN - 0.1, z * 0.45), (x / h * PROF[0][0] * 0.7, MOUTH, z / h * PROF[0][0] * 0.7), 0.012, cable, body, 6)
box('burner_frame', (0.7, 0.05, 0.7), (0, BURN - 0.12, 0), steel, body, bevel=0.01)
for s in (-1, 1):
    cyl('burner%d' % s, 0.17, 0.35, (s * 0.15, BURN, 0), alu, 'y', body, 14, r2=0.13)
    rod('fuel_hose%d' % s, (s * 0.4, 0.9, -0.4), (s * 0.15, BURN - 0.15, 0), 0.015, cable, body, 6)

# --- The envelope: 16 gores alternating red and yellow, load tapes on the seams, a skirt at the mouth
N = 16
def gore(name, a0, a1, material, steps=4):
    bm = bmesh.new()
    rows = []
    for (r, y) in PROF:
        row = []
        for k in range(steps + 1):
            a = a0 + (a1 - a0) * k / steps
            row.append(bm.verts.new(g2b(r * math.cos(a), MOUTH + y, r * math.sin(a))))
        rows.append(row)
    for i in range(len(rows) - 1):
        for k in range(steps):
            bm.faces.new((rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _obj(name, bm, material, body, (0, 0, 0), None)
    for p in o.data.polygons:
        p.use_smooth = True
    return o
from vkit import _obj
for i in range(N):
    a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N
    gore('gore%d' % i, a0, a1, red if i % 2 else yellow)
# the skirt below the mouth (a short cone of fabric) and the load tapes
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, segments=N, radius1=1.25, radius2=1.6, depth=0.9)
sk = _obj('skirt', bm, red, body, (0, MOUTH - 0.45, 0), None)
for i in range(N):
    a = 2 * math.pi * i / N
    pts = [(r * 1.003 * math.cos(a), MOUTH + y, r * 1.003 * math.sin(a)) for (r, y) in PROF]
    for j in range(len(pts) - 1):
        rod('tape%d_%d' % (i, j), pts[j], pts[j + 1], 0.02, tape, body, 4)

empty('seat', (0, (0.75 - 0.3) / 1.6, 0))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/balloon.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/balloon.png', views=('front3q',))
