# The 8 t excavator (js/heavymodels.js hvExcavatorModel, which the game uses as excavatorModel).
# blender -b --python tools/blender/vehicles/excavator.py  ->  assets/models/vehicles/excavator.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is already in metres (HV_U), an 8 t class
# excavator, and every pivot here is its own: the house on the slew ring at 0.73 m (cab roof 2.54 m, Kubota
# KX080-4; seat cushion 0.55 m over the house floor so adult Kelo fits under the 1.65 m cab top); the boom foot at
# (1.05, 0.62, 0.22) on the house (rest angle 0.75 rad), the stick on the boom tip at (3.12, -0.48)
# (-1.55 rad), the bucket on the stick at (1.74, -0.02) (0.35 rad); the drive sprockets at x -1.15,
# radius 0.31; the cab door hinged at (-0.43, 0, -1.13) on the house. Tracks 0.45 m wide on a 1.75 m
# gauge, 2.2 m over the tracks (Kubota KX080-4: width 2.2 m, track 450 mm), 2.3 m blade. The hydraulic rams stay the drawn ones (they re-aim
# every frame between the parts).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_yellow', 0xf2a900, metal=0.12, rough=0.38)
paintc = mat('paint_yellow_cap', 0xf5b20c, metal=0.12, rough=0.35)
iron = mat('iron', 0x2c2f33, metal=0.5, rough=0.65)
steel = mat('steel', 0x6b7179, metal=0.7, rough=0.45)
black = mat('black', 0x141619, rough=0.7)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
chrome = mat('chrome', 0xdde3e8, metal=1.0, rough=0.15)
seatm = mat('seat', 0x26292e, rough=0.85)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.5)
hazard = mat('hazard_black', 0x1b1b1b, rough=0.6)

deg = math.radians
def arc_plate(cx, cy, r, a0, a1, t, n=12):
    pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    pts += [(cx + (r + t) * math.cos(a0 + (a1 - a0) * i / n), cy + (r + t) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n, -1, -1)]
    return pts
def beam(pts, hs):
    up, dn = [], []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty) or 1; tx /= L; ty /= L
        h = hs[i]
        up.append((p[0] - ty * h, p[1] + tx * h)); dn.append((p[0] + ty * h, p[1] - tx * h))
    return up + dn[::-1]

body = empty('body')
# --- Undercarriage: track frames, the tracks (plates and grousers round sprocket and idler), rollers
C = [(-1.15, 0.33, 0.31), (1.15, 0.33, 0.29)]
def belt_points(n):
    (x0, y0, r0), (x1, y1, r1) = C
    segs = [('line', (x0, y0 + r0), (x1, y1 + r1)), ('arc', (x1, y1, r1), math.pi / 2, -math.pi / 2),
            ('line', (x1, y1 - r1), (x0, y0 - r0)), ('arc', (x0, y0, r0), -math.pi / 2, -3 * math.pi / 2)]
    lens = [math.dist(s[1], s[2]) if s[0] == 'line' else abs(s[3] - s[2]) * s[1][2] for s in segs]
    tot = sum(lens); out = []
    for i in range(n):
        d = tot * i / n
        for s, L in zip(segs, lens):
            if d <= L:
                f = d / L
                if s[0] == 'line':
                    x = s[1][0] + (s[2][0] - s[1][0]) * f; y = s[1][1] + (s[2][1] - s[1][1]) * f
                    ang = math.atan2(s[2][1] - s[1][1], s[2][0] - s[1][0])
                else:
                    a = s[2] + (s[3] - s[2]) * f; cx, cy, r = s[1]
                    x = cx + r * math.cos(a); y = cy + r * math.sin(a); ang = a - math.pi / 2
                out.append((x, y, ang)); break
            d -= L
    return out
for s in (-1, 1):
    z = s * 0.875
    for i, (x, y, ang) in enumerate(belt_points(36)):
        nx, ny = -math.sin(ang), math.cos(ang)  # outward normal for the top run (the belt goes clockwise)
        box('plate%d_%d' % (s, i), (0.18, 0.035, 0.45), (x + nx * 0.02, y + ny * 0.02, z), iron, body, rot=(0, 0, ang))
        box('grouser%d_%d' % (s, i), (0.035, 0.05, 0.45), (x + nx * 0.055, y + ny * 0.055, z), iron, body, rot=(0, 0, ang))
    box('track_frame%d' % s, (2.2, 0.34, 0.3), (0, 0.38, z), steel, body, bevel=0.06)
    box('track_guard%d' % s, (1.6, 0.05, 0.36), (0.05, 0.57, z), steel, body)
    cyl('idler%d' % s, 0.29, 0.3, (1.15, 0.33, z), iron, 'z', body, 22)
    cyl('idler_hub%d' % s, 0.16, 0.34, (1.15, 0.33, z), steel, 'z', body, 14)
    for i in range(4):
        cyl('roller%d_%d' % (s, i), 0.09, 0.3, (-0.68 + i * 0.45, 0.13, z), steel, 'z', body, 12)
    cyl('carrier%d' % s, 0.07, 0.2, (0, 0.62, z), steel, 'z', body, 10)
    cyl('motor%d' % s, 0.22, 0.22, (-1.15, 0.33, z * 0.8), steel, 'z', body, 16)
box('centre_frame', (1.4, 0.42, 1.5), (0, 0.40, 0), steel, body, bevel=0.08)
cyl('slew_ring', 0.79, 0.14, (0, 0.66, 0), steel, 'y', body, 32, r2=0.78)
# the backfill blade and its arms
profile('blade', arc_plate(2.25, 0.12, 0.42, deg(140), deg(222), 0.04, 8), 2.3, paint, body)
box('blade_edge', (0.05, 0.08, 2.3), (1.97, -0.15 + 0.1, 0), iron, body)
for zz in (-0.6, 0.6):
    box('blade_arm%.1f' % zz, (1.32, 0.12, 0.12), (1.22, 0.31, zz), paint, body, rot=(0, 0, math.atan2(0.2 - 0.42, 1.85 - 0.6)))
for i in range(8):
    box('hazard%d' % i, (0.012, 0.12, 0.12), (1.86, 0.3, -0.84 + i * 0.24), hazard if i % 2 else paintc, body, rot=(0, 0, -0.5))
# drive sprockets: toothed, spinning (they carry userData.wheelRadius in the drawn model)
def sprocket(name, z):
    e = empty(name, (-1.15, 0.33, z))
    n = 20; pts = []
    for i in range(n * 2):
        a = math.pi * i / n; rr = 0.31 if i % 2 else 0.31 * 0.86
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    for s in (-1, 1):
        profile(name + '_teeth%d' % s, pts, 0.04, iron, e, zc=s * 0.09)
    cyl(name + '_hub', 0.17, 0.27, (0, 0, 0), steel, 'z', e, 16)
    cyl(name + '_cap', 0.08, 0.3, (0, 0, 0), iron, 'z', e, 10, r2=0.09)
    for i in range(6):
        a = 2 * math.pi * i / 6
        cyl(name + '_bolt%d' % i, 0.018, 0.31, (math.cos(a) * 0.12, math.sin(a) * 0.12, 0), iron, 'z', e, 6)
sprocket('wheel_SL', -0.875)
sprocket('wheel_SR', 0.875)

# --- The house, on the slew ring
house = empty('house', (0, 0.73, 0))
box('deck', (2.55, 0.16, 2.24), (-0.12, 0.08, 0), steel, house, bevel=0.05)
cw = [(1.45 * math.cos(deg(132 + i * 96 / 14)), 1.45 * math.sin(deg(132 + i * 96 / 14))) for i in range(15)] + [(-0.7, -1.08), (-0.7, 1.08)]
# the curved counterweight round the back: its outline is in plan (x, z), so it is drawn lying down
cwo = profile('counterweight', [(x, -z) for x, z in cw], 0.72, paint, house, bevel=0.05)
cwo.location = g2b(0, 0.52 - 0.36 + 0.36, 0)
cwo.rotation_euler = (math.pi / 2, 0, 0)
cwo.location = g2b(0, 0.16 + 0.36, 0) if False else cwo.location
for s in (-1, 1):
    box('tail_lamp%d' % s, (0.05, 0.08, 0.14), (-1.25 + 0.8 * 0.14, 0.72, s * 0.8 * 1.04), red, house)
box('logo_plate', (0.01, 0.17, 0.7), (-1.455, 0.6, 0), black, house)
# engine hood (right rear) with its grille, exhaust; tank and tool box ahead of it
box('engine_hood', (0.95, 0.7, 1.0), (-0.62, 0.52, 0.6), paint, house, bevel=0.09)
box('hood_cap', (0.8, 0.06, 0.85), (-0.62, 0.88, 0.6), paintc, house, bevel=0.03)
for i in range(6):
    box('vent%d' % i, (0.5, 0.012, 0.04), (-0.6, 0.915, 0.36 + i * 0.09), black, house)
    box('louvre%d' % i, (0.6, 0.03, 0.01), (-0.62, 0.32 + i * 0.07, 1.102), black, house)
cyl('exhaust', 0.045, 0.32, (-0.45, 1.06, 0.85), chrome, 'y', house, 10)
box('tank', (0.92, 0.66, 0.56), (0.52, 0.50, 0.82), paint, house, bevel=0.08)
box('step_tread', (0.8, 0.012, 0.5), (0.52, 0.84, 0.82), steel, house)
for x in (0.1, 0.95):
    cyl('rail_post%.2f' % x, 0.018, 0.34, (x, 1.01, 1.08), black, 'y', house, 8)
box('rail_top', (0.87, 0.036, 0.036), (0.525, 1.18, 1.08), black, house)
# the boom foot brackets
for s in (-1, 1):
    profile('boom_foot%d' % s, [(0.55, 0.15), (1.18, 0.15), (1.2, 0.82), (0.85, 0.82)], 0.07, paint, house, zc=0.22 + s * 0.2)
# the cab on the left: floor, skirt, pillars, roof, glass (front, back, right side), seat and consoles
x0, x1, z0, z1, y0, y1, ft = -0.48, 0.98, -1.12, -0.14, 0.2, 1.65, 0.06
L, W, H = x1 - x0, z1 - z0, y1 - y0
cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
box('cab_floor', (L, 0.08, W), (cx, y0 - 0.04, cz), steel, house)
box('cab_skirt', (L + 0.04, 0.12, W + 0.04), (cx, y0 - 0.08, cz), paint, house, bevel=0.03)
for (xa, xb, z) in ((x1 + ft, x1, z0 + 0.045), (x1 + ft, x1, z1 - 0.045), (x0, x0, z0 + 0.045), (x0, x0, z1 - 0.045)):
    box('pillar%.2f_%.2f' % (xa, z), (0.08, H, 0.08), ((xa + xb) / 2, y0 + H / 2, z), black, house, rot=(0, 0, math.atan2(xa - xb, H)))
box('cab_roof', (L + 0.22, 0.12, W + 0.18), (cx + 0.04, y1 + 0.06, cz), paintc, house, bevel=0.05)
box('cab_roof_top', (L - 0.1, 0.05, W - 0.12), (cx, y1 + 0.135, cz), paintc, house, bevel=0.03)
box('glass_front', (0.01, H, W - 0.09), (x1 + ft / 2, y0 + H / 2, cz), glassm, house, rot=(0, 0, math.atan2(ft, H)))
box('glass_back', (0.01, H * 0.5, W - 0.09), (x0, y1 - H * 0.25, cz), glassm, house)
box('back_panel', (0.05, H * 0.5, W - 0.04), (x0, y0 + H * 0.25, cz), paint, house)
box('glass_right', (L, H, 0.01), (cx + ft / 4, y0 + H / 2, z1), glassm, house)
sx, sy, sz = 0.04, 0.55, -0.63
box('seat_cushion', (0.5, 0.13, 0.5), (sx, sy - 0.065, sz), seatm, house, bevel=0.05)
box('seat_back', (0.12, 0.62, 0.5), (sx - 0.27, sy + 0.3, sz), seatm, house, bevel=0.05, rot=(0, 0, 0.12))
box('headrest', (0.1, 0.18, 0.3), (sx - 0.3, sy + 0.72, sz), seatm, house, bevel=0.04, rot=(0, 0, 0.12))
box('seat_spring', (0.3, 0.2, 0.3), (sx - 0.02, sy - 0.24, sz), black, house)
for s in (-1, 1):
    box('console%d' % s, (0.5, 0.34, 0.16), (sx + 0.1, sy + 0.02, sz + s * 0.37), black, house, bevel=0.04)
    cyl('joystick%d' % s, 0.02, 0.16, (sx + 0.25, sy + 0.27, sz + s * 0.37), black, 'y', house, 8)
box('wiper', (0.012, H * 0.55, 0.012), (x1 + ft * 0.6 + 0.02, y0 + H * 0.3, cz + W * 0.12), black, house)
for z in (-0.25, -1.0):
    box('worklight%.2f' % z, (0.06, 0.1, 0.16), (1.08, 1.71, z), lamp, house)
cyl('beacon', 0.07, 0.13, (-0.35, 1.85, -0.3), amber, 'y', house, 12)
box('mirror', (0.04, 0.22, 0.14), (1.02, 1.25, -1.24), black, house)
# the cab door, hinged at the back pillar (the game swings it open when he climbs in)
door = empty('door', (x0 + 0.05, 0, z0 - 0.01), parent=house)
dl = L * 0.82
box('door_glass', (dl, H - 0.06, 0.01), (dl / 2, y0 + H / 2, 0), glassm, door)
for (a, b, c, d) in ((0, y0 + 0.03, 0, y1 - 0.03), (0, y1 - 0.03, dl, y1 - 0.03), (dl, y1 - 0.03, dl + ft * 0.3, y0 + 0.05), (dl + ft * 0.3, y0 + 0.05, 0, y0 + 0.03)):
    Lf = math.hypot(c - a, d - b)
    box('door_frame%.2f_%.2f' % (a, b), (Lf + 0.03, 0.036, 0.036), ((a + c) / 2, (b + d) / 2, 0), black, door, rot=(0, 0, math.atan2(d - b, c - a)))
for s in (-1, 1):
    box('door_handle%d' % s, (0.12, 0.035, 0.05), (0.18, y0 + H * 0.45, s * 0.035), chrome, door)

# --- Boom, stick and bucket, each on its own pin (hvExcavatorModel's pivots and rest angles)
boom = empty('boom', (1.05, 0.62, 0.22), parent=house, rz=0.75)
bp = [(-0.1, 0), (0.9, 0.2), (1.7, 0.34), (2.25, 0.18), (2.85, -0.25), (3.15, -0.5)]
profile('boom_beam', beam(bp, [0.18, 0.2, 0.22, 0.2, 0.16, 0.14]), 0.3, paint, boom, bevel=0.03)
for (x, y, w, r) in ((0, 0, 0.36, 0.14), (3.12, -0.48, 0.36, 0.11), (1.7, 0.5, 0.2, 0.08)):
    cyl('boom_pin%.1f' % x, r, w, (x, y, 0), iron, 'z', boom, 16)
for s in (-1, 1):
    box('boom_stripe%d' % s, (0.75, 0.09, 0.005), (1.1, 0.18, s * 0.152), black, boom, rot=(0, 0, 0.18))
box('boom_light', (0.06, 0.1, 0.14), (1.0, 0.42, 0), lamp, boom)
stick = empty('stick', (3.12, -0.48, 0), parent=boom, rz=-1.55)
profile('stick_beam', [(-0.38, 0.14), (0, 0.17), (1.72, 0.08), (1.78, -0.03), (1.72, -0.09), (0, -0.14), (-0.38, -0.04)], 0.24, paint, stick, bevel=0.025)
for (x, y, w, r) in ((1.74, -0.02, 0.3, 0.07), (-0.34, 0.08, 0.2, 0.06)):
    cyl('stick_pin%.2f' % x, r, w, (x, y, 0), iron, 'z', stick, 14)
bucket = empty('bucket', (1.74, -0.02, 0), parent=stick, rz=0.35)
profile('bucket_shell', arc_plate(0.22, -0.32, 0.4, deg(105), deg(330), 0.03, 16), 0.6, iron, bucket)
side = [(0.22 + 0.43 * math.cos(deg(105 + i * 225 / 12)), -0.32 + 0.43 * math.sin(deg(105 + i * 225 / 12))) for i in range(13)]
for s in (-1, 1):
    profile('bucket_side%d' % s, side, 0.03, paint, bucket, zc=s * 0.31)
box('bucket_link', (0.16, 0.12, 0.66), (0.06, 0.06, 0), paint, bucket, bevel=0.03)
lip = (0.22 + 0.4 * math.cos(deg(330)), -0.32 + 0.4 * math.sin(deg(330)))
for i in range(5):
    cyl('tooth%d' % i, 0.035, 0.15, (lip[0] + 0.06, lip[1] + 0.1, -0.24 + i * 0.12), iron, 'y', bucket, 4, r2=0.005, rot=(0, 0, -deg(30)))
box('cutting_edge', (0.08, 0.04, 0.62), (lip[0] + 0.01, lip[1] + 0.02, 0), iron, bucket, rot=(0, 0, deg(60)))

empty('seat', (0.04, 0.73 + 0.55 - 0.3 / 1.6, -0.63))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/excavator.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/excavator.png', views=('front3q', 'side', 'rear3q'))
