# The hot-air balloon (js/gearmodels.js hotAirBalloonModel, BALLOON_DIM).
# blender -b --python tools/blender/vehicles/balloon.py  ->  assets/models/vehicles/balloon.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cameron O-77, about 2,195 m³ (Cameron flight manual);
# 55 ft (16.8 m) across and 80 ft (24.4 m) tall (all-aero.com, an older listing). Shared with the drawn
# model (BALLOON_DIM): Cameron's Aristocrat 77/84 basket, 1.37 m long, 0.97 m wide, 1.195 m high
# (cameronballoons.co.uk); the burner 2.6 m up (est.); the envelope's mouth at 4.5 m and its crown at 24.4 m,
# 16.8 m across. 16 gores. The burner's flame stays the drawn one (js/flight.js scales it).
# The pilot's controls (est. from pictures): the blast valve lever under the burner (ctl_blast_valve), the red
# parachute-vent line hanging from the crown to the burner frame (ctl_vent_line); three fuel tanks in the corners.
# Anchors: where he stands, his eyes, the lever's and the line's grips, a toe hole and the rope handle over it on
# the outside of the long wall (how he climbs in).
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
BL, BW, WALL, BURN, MOUTH = 1.37, 0.97, 1.195, 2.6, 4.5
PROF = [(1.6, 0), (2.6, 1.2), (5.5, 4.0), (7.6, 7.0), (8.4, 10.0), (8.1, 12.5), (6.6, 15.5), (3.6, 18.6), (0.01, 19.9)]
body = empty('body')
hx, hz = BL / 2, BW / 2

# --- The basket: woven walls (bands), a padded rim, the floor, corner uprights, fuel tanks inside
box('basket', (BL, WALL, BW), (0, WALL / 2, 0), wicker, body, bevel=0.06)
for i in range(7):
    box('band%d' % i, (BL + 0.02, 0.025, BW + 0.02), (0, 0.08 + i * 0.17, 0), wicker2, body)
for x in (-hx, hx):
    for z in (-hz, hz):
        rod('upright%.2f_%.2f' % (x, z), (x * 0.97, 0.05, z * 0.97), (x * 0.97, WALL + 0.02, z * 0.97), 0.035, leather, body, 8)
for s in (-1, 1):
    rod('rim_x%d' % s, (-hx, WALL + 0.03, s * hz), (hx, WALL + 0.03, s * hz), 0.05, leather, body, 8)
    rod('rim_z%d' % s, (s * hx, WALL + 0.03, -hz), (s * hx, WALL + 0.03, hz), 0.05, leather, body, 8)
TANKS = ((-0.47, -0.27), (0.47, -0.27), (-0.47, 0.27))
for x, z in TANKS:
    cyl('tank%.2f_%.2f' % (x, z), 0.17, 0.8, (x, 0.45, z), alu, 'y', body, 14)
# a toe hole in the long wall (outside, +z) and a rope handle on the rim over it
box('toe_hole', (0.16, 0.08, 0.02), (0.2, 0.35, hz + 0.005), mat('hole', 0x2a1a0c, rough=1), body)
rod('rope_handle', (0.05, WALL - 0.03, hz + 0.04), (0.35, WALL - 0.03, hz + 0.04), 0.012, leather, body, 6)
empty('mark_step_1', (0.2, 0.31, hz + 0.05))
empty('mark_grab_1', (0.2, WALL - 0.03, hz + 0.04))
# --- The burner frame on four flexi-poles, the double burner, the cables up to the mouth
mr = PROF[0][0] * 0.7 / math.sqrt(2)
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * hx, sz * hz
        rod('pole%d_%d' % (sx, sz), (x * 0.9, WALL, z * 0.9), (sx * 0.3, BURN - 0.1, sz * 0.3), 0.02, alu, body, 8)
        rod('cable%d_%d' % (sx, sz), (sx * 0.3, BURN - 0.1, sz * 0.3), (sx * mr, MOUTH, sz * mr), 0.012, cable, body, 6)
box('burner_frame', (0.7, 0.05, 0.7), (0, BURN - 0.12, 0), steel, body, bevel=0.01)
for s in (-1, 1):
    cyl('burner%d' % s, 0.17, 0.35, (s * 0.15, BURN, 0), alu, 'y', body, 14, r2=0.13)
    tx, tz = TANKS[0 if s < 0 else 1]
    rod('fuel_hose%d' % s, (tx, 0.86, tz), (s * 0.15, BURN - 0.15, 0), 0.015, cable, body, 6)
# the blast valve: a lever under the burner, hinged at the frame; pulled down it opens (its grip 2.15 m up)
bv = empty('ctl_blast_valve', (0.05, BURN - 0.15, 0.22))
rod('blast_lever', (0, 0, 0), (-0.02, -0.41, 0), 0.012, steel, bv, 8)
box('blast_grip', (0.05, 0.12, 0.05), (-0.02, -0.4, 0), mat('grip_black', 0x15171a, rough=0.8), bv, bevel=0.01)
empty('mark_blast_grip', (-0.02, -0.4, 0), parent=bv)
# the parachute vent's red line: from the crown down the envelope's middle, tied off at the burner frame, its
# loose end hanging to chest height beside the pilot
vl = empty('ctl_vent_line', (-0.3, BURN - 0.12, -0.3))
rod('vent_line_up', (0, 0, 0), (0.3, MOUTH + PROF[-1][1] - (BURN - 0.12), 0.3), 0.006, mat('red_line', 0xdc2626, rough=0.6), vl, 4)
rod('vent_line_tail', (0, 0, 0), (0.02, -1.05, 0.04), 0.008, mat('red_line', 0xdc2626, rough=0.6), vl, 4)
empty('mark_vent_grip', (0.02, -1.0, 0.04), parent=vl)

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
# where he stands: the floor in the middle (between the tanks), eyes 1.62 m over it (adult Kelo)
FLOOR = 0.05
empty('mark_stand', (0, FLOOR, 0))
empty('mark_eye', (0, FLOOR + 1.62, 0))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/balloon.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/balloon.png', views=('front3q',))
