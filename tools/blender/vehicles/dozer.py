# The crawler dozer, a Cat D6 (2019 on) with the SU blade (js/heavymodels.js hvDozerModel, D6_DIM; the game uses it
# as rwDozerModel). blender -b --python tools/blender/vehicles/dozer.py  ->  assets/models/vehicles/dozer.glb
#
# Sizes (metres; 1.6 units a metre), Cat D6/D6 XE technical specifications (AEXQ2470, quoted from Cat dealer copies):
# track gauge 2.08 m, 2.69 m over the 610 mm shoes, 2.96 m of track on the ground, ground clearance 0.36 m, machine
# height 3.19 m (top of the cab), 5.44 m long with the SU blade and drawbar, SU blade 3.31 m wide. Estimates (from
# pictures): the blade's height (about 1.2 m), the elevated sprocket, the hood, the cab (floor 1.55 m, roof 2.99 m
# inside), the seat (cushion 1.88 m) and the controls.
# Every pivot is the drawn model's own (hvDozerModel scaled by D6_DIM.k 1.15): the blade on its push-arm trunnions
# (the game lifts it), the drive sprockets (they turn), the cab door hinged at its back pillar. The lift rams stay the
# drawn ones (they re-aim between the parts every frame).
# The operator's station (Cat D6, est. from pictures): the seat on the centre line between two armrest consoles,
# the steering/direction joystick on the left (ctl_steer), the blade joystick on the right (ctl_blade), the
# decelerator pedal and the brake pedal on the floor ahead (ctl_decel, ctl_brake), the display on the front post.
# His hands: mark_grip_L on the steering joystick's knob, mark_grip_R on the blade joystick's (they ride on them).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

K = 1.15
reset()
paint = mat('paint_yellow', 0xf2a900, metal=0.12, rough=0.38)
paintc = mat('paint_yellow_cap', 0xf5b20c, metal=0.12, rough=0.35)
iron = mat('iron', 0x2c2f33, metal=0.5, rough=0.65)
steel = mat('steel', 0x6b7179, metal=0.7, rough=0.45)
black = mat('black', 0x141619, rough=0.7)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
chrome = mat('chrome', 0xdde3e8, metal=1.0, rough=0.15)
seatm = mat('seat', 0x26292e, rough=0.85)
interior = mat('interior', 0x3a3f46, rough=0.7)
armpadm = mat('armpad', 0x26292e, rough=0.85)   # not 'seat': body_seat is the seat alone
screen = mat('screen', 0x0b1220, rough=0.2)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
deg = math.radians

TZ, SHOE = 2.08 / 2, 0.61
IDL_X, IDL_Y, IDL_R = 1.3 * K, 0.34 * K, 0.3 * K
SPR_X, SPR_Y, SPR_R = -0.82 * K, 1.08 * K, 0.4 * K
X0, X1, Z0, Z1, Y0, Y1 = -1.42 * K, -0.16 * K, -0.7 * K, 0.7 * K, 1.35 * K, 2.6 * K   # the cab
SX, CUSH = -0.8 * K, 1.88                                                             # the seat
BH = 3.312 / 2                                                                         # half the blade
body = empty('body')

# --- Undercarriage: the track (shoes round the front idler, the rear idler and the elevated sprocket), the roller
# frame, the rollers; the sprockets are their own nodes
def hull_path(circles, step):
    """Points (x, y, angle) evenly spaced round the convex outline of the circles (x, y, r), going round
    clockwise seen from the left (+x forward along the bottom run); angle is the run's direction there."""
    pts = [(x + r * math.cos(2 * math.pi * i / 180), y + r * math.sin(2 * math.pi * i / 180)) for x, y, r in circles for i in range(180)]
    pts = sorted(set(pts))
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    hull = lower[:-1] + upper[:-1]   # counter-clockwise in (x, y)
    segs, total = [], 0.0
    for i in range(len(hull)):
        a, b = hull[i], hull[(i + 1) % len(hull)]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        segs.append((a, b, L, total)); total += L
    n = int(total / step)
    out, j = [], 0
    for k in range(n):
        d = (k + 0.5) * total / n
        while segs[j][3] + segs[j][2] < d:
            j += 1
        a, b, L, t0 = segs[j]
        f = (d - t0) / L if L else 0
        out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, math.atan2(b[1] - a[1], b[0] - a[0])))
    return out

RO = 0.045   # the shoes' half thickness outside the wheels
circ = [(IDL_X, IDL_Y, IDL_R + RO), (-IDL_X, IDL_Y, IDL_R + RO), (SPR_X, SPR_Y, SPR_R * 0.92 + RO)]
path = hull_path(circ, 0.2)
for s in (-1, 1):
    z = s * TZ
    for i, (x, y, t) in enumerate(path):
        box('shoe%d_%d' % (s, i), (0.19, 0.05, SHOE), (x, y, z), iron, body, rot=(0, 0, t))
        # the grouser: a bar standing out of each shoe
        box('grouser%d_%d' % (s, i), (0.03, 0.05, SHOE), (x + 0.045 * math.sin(t), y - 0.045 * math.cos(t), z), iron, body, rot=(0, 0, t))
    box('roller_frame%d' % s, (2.5 * K, 0.32 * K, 0.3 * K), (0.05 * K, 0.46 * K, z), paint, body, bevel=0.04)
    for e in (-1, 1):
        cyl('idler%d_%d' % (s, e), IDL_R, 0.34 * K, (e * IDL_X, IDL_Y, z), iron, 'z', body, 24)
        cyl('idler_hub%d_%d' % (s, e), 0.16 * K, 0.4 * K, (e * IDL_X, IDL_Y, z), steel, 'z', body, 12)
    for i in range(7):
        cyl('roller%d_%d' % (s, i), 0.1 * K, 0.36 * K, (-1.0 * K + i * 0.333 * K, 0.17 * K, z), steel, 'z', body, 12)
    profile('sprocket_support%d' % s, [(-0.95 * K, 0.5 * K), (-0.55 * K, 0.5 * K), (-0.75 * K, 1.0 * K)], 0.26 * K, paint, body, zc=z)
    cyl('final_drive%d' % s, 0.3 * K, 0.22 * K, (SPR_X, SPR_Y, z * 0.8), steel, 'z', body, 18)
    sp = empty('wheel_S%s' % ('L' if s < 0 else 'R'), (SPR_X, SPR_Y, z))
    teeth = 11
    for k in range(teeth):
        a = 2 * math.pi * k / teeth
        box('tooth%d' % k, (0.1, 0.12, 0.3 * K), (SPR_R * 0.93 * math.cos(a), SPR_R * 0.93 * math.sin(a), 0), iron, sp, rot=(0, 0, a))
    cyl('sprocket_disc', SPR_R * 0.86, 0.3 * K, (0, 0, 0), iron, 'z', sp, 24)
    cyl('sprocket_hub', SPR_R * 0.55, 0.36 * K, (0, 0, 0), paint, 'z', sp, 18)
    cyl('sprocket_cap', SPR_R * 0.28, 0.4 * K, (0, 0, 0), iron, 'z', sp, 10)

# --- Main frame, fenders, engine hood, grille and its guard, the exhaust and pre-cleaner
box('main_frame', (2.7 * K, 0.5 * K, 1.32 * K), (0.1 * K, 0.72 * K, 0), steel, body, bevel=0.05)
for s in (-1, 1):
    box('fender%d' % s, (1.6 * K, 0.07 * K, 0.62 * K), (-0.62 * K, 1.47 * K, s * TZ), paint, body, bevel=0.02)
    box('fender_tread%d' % s, (1.2 * K, 0.012, 0.5 * K), (-0.6 * K, 1.51 * K + 0.005, s * TZ), black, body)
    box('fender_back%d' % s, (0.05 * K, 0.42 * K, 0.62 * K), (-1.4 * K, 1.28 * K, s * TZ), paint, body)
hood = [(x * K, y * K) for x, y in [(-0.18, 0.92), (1.5, 0.92), (1.62, 1.18), (1.6, 1.7), (1.42, 1.9), (0.2, 1.96), (-0.18, 1.98)]]
profile('hood', hood, 1.08 * K, paint, body, bevel=0.03)
box('hood_top', (1.3 * K, 0.06 * K, 0.8 * K), (0.62 * K, 1.97 * K, 0), paintc, body, bevel=0.02)
for s in (-1, 1):
    for i in range(6):
        box('louvre%d_%d' % (s, i), (0.95 * K, 0.025, 0.01), (0.72 * K, (1.2 + i * 0.06) * K, s * 0.545 * K), black, body)
box('grille', (0.02, 0.6 * K, 0.86 * K), (1.625 * K, 1.42 * K, 0), black, body)
for z in (-0.48, -0.24, 0, 0.24, 0.48):
    rod('guard_bar%.2f' % z, (1.66 * K, 1.1 * K, z * K), (1.7 * K, 1.75 * K, z * K), 0.025, steel, body)
rod('guard_top', (1.7 * K, 1.75 * K, -0.48 * K), (1.7 * K, 1.75 * K, 0.48 * K), 0.035, steel, body)
for z in (-0.42, 0.42):
    box('front_light%.2f' % z, (0.08, 0.12, 0.16), (1.6 * K, 1.86 * K, z * K), lamp, body)
cyl('exhaust', 0.065 * K, 0.6 * K, (1.05 * K, (1.96 + 0.3) * K, 0.3 * K), steel, 'y', body, 12)
cyl('precleaner', 0.11 * K, 0.2 * K, (1.05 * K, 2.08 * K, -0.28 * K), black, 'y', body, 16)
cyl('precleaner_cap', 0.13 * K, 0.06 * K, (1.05 * K, 2.21 * K, -0.28 * K), black, 'y', body, 16, r2=0.1 * K)

# --- Rear: fuel tank, lights, the drawbar
box('fuel_tank', (0.42 * K, 0.7 * K, 1.7 * K), (-1.62 * K, 1.18 * K, 0), paint, body, bevel=0.06)
for z in (-0.62, 0.62):
    box('rear_light%.2f' % z, (0.06, 0.12, 0.16), (-1.86 * K, 1.42 * K, z * K), lamp, body)
box('drawbar_frame', (0.45 * K, 0.25 * K, 1.2 * K), (-1.98 * K, 0.72 * K, 0), iron, body, bevel=0.03)
box('drawbar', (0.3 * K, 0.08 * K, 0.36 * K), (-2.1 * K, 0.62 * K, 0), iron, body)

# --- The cab (ROPS): floor, four pillars, roof with lights and a beacon, glass; the door its own node
L, W, H = X1 - X0, Z1 - Z0, Y1 - Y0
cx = (X0 + X1) / 2
box('cab_floor', (L, 0.08, W), (cx, Y0 - 0.04, 0), steel, body)
box('cab_skirt', (L + 0.04, 0.14, W + 0.04), (cx, Y0 - 0.09, 0), paint, body)
for (x, z) in ((X0, Z0 + 0.05), (X0, Z1 - 0.05), (X1, Z0 + 0.05), (X1, Z1 - 0.05)):
    box('pillar%.2f_%.2f' % (x, z), (0.1, H, 0.1), (x, Y0 + H / 2, z), black, body)
box('roof', (L + 0.25, 0.14, W + 0.2), (cx + 0.05, Y1 + 0.07, 0), paint, body, bevel=0.04)
box('roof_cap', (L - 0.1, 0.05, W - 0.12), (cx, Y1 + 0.16, 0), paintc, body, bevel=0.02)
for z in (Z0 + 0.15, Z1 - 0.15):
    box('cab_light_f%.2f' % z, (0.08, 0.1, 0.16), (X1 + 0.15, Y1 + 0.04, z), lamp, body)
    box('cab_light_r%.2f' % z, (0.08, 0.1, 0.16), (X0 - 0.1, Y1 + 0.04, z), lamp, body)
cyl('beacon', 0.07, 0.15, (X0 + 0.17, Y1 + 0.26, Z1 - 0.2), amber, 'y', body, 12)
box('glass_front', (0.01, H - 0.04, W - 0.12), (X1, Y0 + H / 2, 0), glassm, body)
box('glass_back', (0.01, H * 0.6, W - 0.12), (X0, Y1 - H * 0.3, 0), glassm, body)
box('back_panel', (0.05, H * 0.4, W - 0.06), (X0, Y0 + H * 0.2, 0), paint, body)
box('glass_right', (L - 0.1, H - 0.04, 0.01), (cx, Y0 + H / 2, Z1), glassm, body)
box('wiper', (0.012, H * 0.5, 0.012), (X1 + 0.02, Y0 + H * 0.35, 0.15), black, body)
for s in (-1, 1):   # handholds up the front pillars, outside (he climbs the track and the fender beside them)
    rod('handhold%d' % s, (X1 - 0.02, Y0 + 0.25, s * (Z1 + 0.06)), (X1 - 0.02, Y1 - 0.1, s * (Z1 + 0.06)), 0.018, black, body)
    for y in (Y0 + 0.25, Y1 - 0.1):
        rod('handhold_foot%d_%.2f' % (s, y), (X1 - 0.02, y, s * (Z1 + 0.06)), (X1 - 0.02, y, s * (Z1 + 0.0)), 0.015, black, body)
door = empty('door', (X0 + 0.05 * K, 0, Z0 - 0.01 * K))
dl = L * 0.82
box('door_glass', (dl, H - 0.06, 0.01), (dl / 2, Y0 + H / 2, 0), glassm, door)
for (a, b, c, d) in ((0, Y0 + 0.03, 0, Y1 - 0.03), (0, Y1 - 0.03, dl, Y1 - 0.03), (dl, Y1 - 0.03, dl, Y0 + 0.05), (dl, Y0 + 0.05, 0, Y0 + 0.03)):
    Lf = math.hypot(c - a, d - b)
    box('door_frame%.2f_%.2f' % (a, b), (Lf + 0.03, 0.036, 0.036), ((a + c) / 2, (b + d) / 2, 0), black, door, rot=(0, 0, math.atan2(d - b, c - a)))
for s in (-1, 1):
    box('door_handle%d' % s, (0.12, 0.035, 0.05), (0.2, Y0 + H * 0.45, s * 0.035), chrome, door)
empty('mark_door_L', (0.2, Y0 + H * 0.45, -0.06), parent=door)

# --- Inside: the suspension seat, two armrest consoles with their joysticks, the pedals, the display
box('seat_cushion', (0.5, 0.13, 0.5), (SX, CUSH - 0.065, 0), seatm, body, bevel=0.05)
box('seat_back', (0.12, 0.62, 0.5), (SX - 0.29, CUSH + 0.32, 0), seatm, body, bevel=0.05, rot=(0, 0, 0.12))
box('headrest', (0.1, 0.18, 0.3), (SX - 0.36, CUSH + 0.74, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.12))
box('seat_spring', (0.3, CUSH - 0.13 - Y0 - 0.01, 0.3), (SX - 0.02, (CUSH - 0.13 + Y0) / 2, 0), black, body)
for s in (-1, 1):
    box('console%d' % s, (0.5, 0.34, 0.15), (SX + 0.1, CUSH + 0.02, s * 0.38), interior, body, bevel=0.03)
    box('armpad%d' % s, (0.34, 0.06, 0.13), (SX + 0.02, CUSH + 0.22, s * 0.38), armpadm, body, bevel=0.02)
    box('console_stand%d' % s, (0.2, CUSH - 0.15 - Y0, 0.12), (SX + 0.1, (CUSH - 0.15 + Y0) / 2, s * 0.38), black, body)
HX, HY = SX - 0.1, CUSH + 0.1
for nm, s in (('steer', -1), ('blade', 1)):
    j = empty('ctl_' + nm, (SX + 0.24, CUSH + 0.19, s * 0.38))
    cyl(nm + '_boot', 0.04, 0.04, (0, 0.02, 0), black, 'y', j, 12)
    cyl(nm + '_stick', 0.014, 0.1, (0, 0.09, 0), steel, 'y', j, 8)
    box(nm + '_grip', (0.06, 0.1, 0.05), (0, 0.17, 0), black, j, bevel=0.015)
    empty('mark_%s_grip' % nm, (0, 0.17, 0), parent=j)
    # his hands on them while he drives (js/kelo-cab.js reads grip_L/R): the left on the steering joystick, the right
    # on the blade joystick (driver's left is -z)
    empty('mark_grip_' + ('L' if s < 0 else 'R'), (0, 0.17, 0), parent=j)
for nm, z in (('decel', -0.18), ('brake', 0.12)):
    pd = empty('ctl_' + nm, (HX + 0.8, Y0 + 0.02, z), rz=0.5)
    box(nm + '_pad', (0.2, 0.025, 0.1 if nm == 'brake' else 0.16), (0, 0.04, 0), black, pd)
    box(nm + '_pivot', (0.04, 0.04, 0.06), (-0.08, 0.015, 0), steel, pd)
    empty('mark_pedal_' + nm, (0, 0.06, 0), parent=pd)
box('display', (0.03, 0.2, 0.26), (X1 - 0.08, Y0 + 0.95, Z1 - 0.2), screen, body, rot=(0, deg(-20), 0))
box('display_arm', (0.04, 0.3, 0.04), (X1 - 0.07, Y0 + 0.72, Z1 - 0.14), black, body)

# --- Steps up the left side: the track's top, then the fender; a handhold on the cab's left pillar
bpy.context.view_layer.update()
hit = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), g2b(1.0, 3.0, -TZ), Vector((0, 0, -1)))
assert hit[0] and 0.6 < hit[1].z < 1.3, 'track top under the step'
empty('mark_step_1', (1.0, hit[1].z, -TZ))
empty('mark_step_2', (-0.62 * K, 1.51 * K + 0.01, -TZ))
empty('mark_grab_L', (X1 - 0.02, 2.75, -(Z1 + 0.06)))
print('VKIT step on the track at %.3f m' % hit[1].z)

# --- The blade on its push arms (the drawn blade's pivot on the trunnions; its frame scaled by K)
bl = empty('blade', (0.15 * K, 0.4 * K, 0))
BX = 0.36
def arc(cx, cy, r, a0, a1, t, n=14):
    pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    pts += [(cx + (r + t) * math.cos(a0 + (a1 - a0) * i / n), cy + (r + t) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n, -1, -1)]
    return pts
profile('moldboard', [(x * K, y * K) for x, y in arc(2.55 + BX, 0.08, 0.86, deg(143), deg(217), 0.07)], 2 * BH - 0.03, paint, bl)
box('cutting_edge', (0.07 * K, 0.13 * K, 2 * BH - 0.03), ((1.9 + BX) * K, -0.37 * K, 0), iron, bl, rot=(0, 0, 0.6))
for s in (-1, 1):
    box('end_plate%d' % s, (0.3 * K, 1.02 * K, 0.04), ((1.73 + BX) * K, 0.08 * K, s * (BH - 0.04)), paint, bl)
    box('end_bit%d' % s, (0.18 * K, 0.2 * K, 0.08), ((1.88 + BX) * K, -0.36 * K, s * (BH - 0.06)), iron, bl)
    a, b = (0, 0, s * 1.2 * K), ((1.62 + BX) * K, 0.02 * K, s * 1.0 * K)
    rod('push_arm%d' % s, a, b, 0.11, paint, bl)
    cyl('trunnion%d' % s, 0.13 * K, 0.16 * K, a, iron, 'z', bl, 16)
    rod('tilt_brace%d' % s, (0.75 * K, 0.22 * K, s * 1.12 * K), ((1.58 + BX) * K, 0.42 * K, s * 1.05 * K), 0.05, steel if s > 0 else chrome, bl)
for y in (-0.22, 0.2):
    box('blade_rib%.2f' % y, (0.1 * K, 0.12 * K, 2 * BH - 0.25), ((1.62 + BX) * K, y * K, 0), paint, bl)
for z in (-1.1, -0.4, 0.4, 1.1):
    box('blade_web%.1f' % z, (0.16 * K, 0.85 * K, 0.06), ((1.6 + BX) * K, 0.05 * K, z * K), paint, bl)

empty('seat', (SX, CUSH - 0.3 / 1.6, 0))
empty('mark_hpoint', (HX, HY, 0))
empty('mark_eye', (HX + 0.07, HY + 0.72, 0))
empty('mark_floor_heel', (HX + 0.5, Y0, 0))

# nothing in the driver's place cuts anything else (each control on its own mounting)
bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'headrest', 'seat_spring', 'console-1', 'console1', 'armpad-1', 'armpad1', 'console_stand-1', 'console_stand1', 'display']
for c in [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]:
    mount = {'ctl_steer': ['console-1'], 'ctl_blade': ['console1']}.get(c, [])
    assert_apart(c, c, [x for x in cab if x not in mount])
assert_apart('seat', ['seat_cushion', 'seat_back', 'headrest'], ['console-1', 'console1', 'door_glass', 'glass_back', 'back_panel'])
join_parts()
share_meshes()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/dozer.glb')))
print('VKIT bbox', bbox())
render(os.environ.get('RENDER_DIR', '/tmp') + '/dozer.png', views=('front3q', 'side', 'rear3q'))
