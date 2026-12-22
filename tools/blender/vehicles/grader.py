# The motor grader, a Cat 140 (lever steer) (js/heavymodels.js hvGraderModel, CAT140_DIM; the game uses it as
# rwGraderModel). blender -b --python tools/blender/vehicles/grader.py  ->  assets/models/vehicles/grader.glb
#
# Sizes (metres; 1.6 units a metre), Cat 140 / 140 AWD technical specifications (quoted from Cat and dealer copies):
# front axle to mid tandem 6.123 m, tandem wheels 1.523 m apart, height to the top of the cab 3.308 m, 2.511 m over
# the front tyres, 10.1 m long push plate to ripper, moldboard 3.7 m (12 ft) x 610 mm, 14.0-24 tyres (1.32 m across).
# Estimates (from pictures): the engine module, the arch, the push plate (ahead of the front tyres), the ripper, the
# cab (floor 1.5 m, roof 3.15 m inside), the seat (cushion 2.0 m) and the controls.
# Every pivot is the drawn model's own: the front frame on the articulation joint (x -0.375) with the steered front
# wheels and the moldboard (resting turned 0.45 rad) on it, the two tandem axles (one node each, both sides), the cab
# door hinged at its back pillar. The lift rams stay the drawn ones.
# The operator's station (Cat 140 lever steer, est. from pictures): the seat on the centre line, a 15 in. wheel on
# the steering pedestal, four implement levers each side of it (ctl_lever_L1..4, R1..4), the inching, brake and
# throttle pedals (ctl_inch, ctl_brake, ctl_throttle).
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
rubber = mat('rubber', 0x1b1c1f, rough=0.9)
rim = mat('rim_yellow', 0xe8a000, metal=0.2, rough=0.4)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.32)
chrome = mat('chrome', 0xdde3e8, metal=1.0, rough=0.15)
seatm = mat('seat', 0x26292e, rough=0.85)
armpadm = mat('armpad', 0x26292e, rough=0.85)
interior = mat('interior', 0x3a3f46, rough=0.7)
screen = mat('screen', 0x0b1220, rough=0.2)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xff2a1a, emit_strength=0.5)
deg = math.radians

PIV = -0.375
FSC = (3.523 + 0.375) / (4.45 + 0.375)
FA, TM, TS = 3.523, -2.6, 1.523
TR, TW, OVER = 0.66, 0.37, 2.511
GZ = (OVER - TW) / 2                       # the tyres' centre lines
MB = 3.658
X0, X1, Z0, Z1, Y0, Y1, FT = -1.55, 0.3, -0.78, 0.78, 1.5, 3.15, 0.22   # the cab (front glass leans out at the bottom)
SX, CUSH = -0.75, 2.0
HX, HY = SX - 0.1, CUSH + 0.1
def fw(x):
    """A drawn front-frame x (before shortening) -> the world x."""
    return PIV + (x - PIV) * FSC
body = empty('body')

def beam(pts, hs):
    up, dn = [], []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty) or 1; tx /= L; ty /= L
        up.append((p[0] - ty * hs[i], p[1] + tx * hs[i])); dn.append((p[0] + ty * hs[i], p[1] - tx * hs[i]))
    return up + dn[::-1]

# --- Rear frame: the tandem housings, the frame, the engine module, the counterweight, lights, the ripper
for s in (-1, 1):
    box('tandem%d' % s, (2.1, 0.46, 0.22), (TM, 0.7, s * 0.72), paint, body, bevel=0.08)
box('rear_frame', (4.1, 0.34, 0.86), (-2.85, 0.98, 0), steel, body, bevel=0.05)
profile('engine', [(-4.78, 0.95), (-1.55, 0.95), (-1.55, 2.18), (-1.78, 2.38), (-4.5, 2.38), (-4.78, 2.16)], 1.6, paint, body, bevel=0.06)
box('engine_top', (2.6, 0.06, 1.3), (-3.15, 2.39, 0), paintc, body, bevel=0.02)
for s in (-1, 1):
    for x in (-3.85, -2.7):
        for i in range(6):
            box('louvre%d_%.2f_%d' % (s, x, i), (0.98, 0.025, 0.01), (x, 1.35 + i * 0.1, s * 0.805), black, body)
box('rear_grille', (0.02, 1.0, 1.25), (-4.79, 1.62, 0), black, body)
box('counterweight', (0.32, 0.48, 1.95), (-4.95, 0.98, 0), paint, body, bevel=0.08)
for z in (-0.82, 0.82):
    box('tail_red%.2f' % z, (0.05, 0.12, 0.16), (-5.12, 1.2, z), red, body)
    box('tail_amber%.2f' % z, (0.05, 0.08, 0.16), (-5.12, 1.36, z), amber, body)
cyl('exhaust', 0.07, 0.72, (-2.05, 2.38 + 0.36, 0.42), steel, 'y', body, 14)
cyl('precleaner', 0.13, 0.26, (-2.1, 2.52, -0.42), black, 'y', body, 16)
box('ripper_frame', (0.5, 0.22, 1.5), (-5.35, 0.95, 0), paint, body, bevel=0.05)
for z in (-0.55, 0, 0.55):
    profile('ripper_shank%.2f' % z, [(0, 0.25), (0.16, 0.25), (0.14, -0.35), (0.06, -0.62), (-0.03, -0.6), (0.02, -0.3)], 0.1, iron, body, zc=z, loc=(-5.55, 0.82, 0))
box('ripper_plate', (0.1, 0.5, 1.4), (-5.62, 1.0, 0), iron, body)
# the two tandem axles: both sides' tyres on one node each
for nm, x in (('wheel_R1', TM + TS / 2), ('wheel_R2', TM - TS / 2)):
    ax = empty(nm, (x, TR, 0))
    for s in (-1, 1):
        h = empty(nm + '_side%d' % s, (0, 0, s * GZ), parent=ax)
        tyre(nm + '_%d' % s, TR, TW, h, rubber, rim, iron, side=s, verts=28)
        flatten(h, ax)
    cyl(nm + '_shaft', 0.09, 2 * GZ, (0, 0, 0), steel, 'z', ax, 12)

# --- The cab over the articulation, its deck, steps and a rail up the left side, mirrors
L, W, H = X1 - X0, Z1 - Z0, Y1 - Y0
cx = (X0 + X1) / 2
box('cab_deck', (2.0, 0.08, 1.9), (-0.62, 1.44, 0), steel, body)
box('cab_floor', (L, 0.06, W), (cx, Y0 - 0.03, 0), black, body)
for z in (Z0 + 0.045, Z1 - 0.045):
    rod('pillar_f%.2f' % z, (X1 + FT, Y0, z), (X1, Y1, z), 0.045, black, body)
    rod('pillar_b%.2f' % z, (X0, Y0, z), (X0, Y1, z), 0.045, black, body)
    rod('pillar_m%.2f' % z, (X0 + L * 0.45, Y0, z), (X0 + L * 0.45, Y1, z), 0.045, black, body)
box('roof', (L + 0.22, 0.12, W + 0.18), (cx + 0.04, Y1 + 0.06, 0), paint, body, bevel=0.04)
box('roof_cap', (L - 0.1, 0.05, W - 0.12), (cx, Y1 + 0.135, 0), paintc, body, bevel=0.02)
for z in (Z0 + 0.12, Z1 - 0.12):
    box('cab_light_f%.2f' % z, (0.08, 0.1, 0.16), (X1 + 0.13, Y1 + 0.04, z), lamp, body)
    box('cab_light_r%.2f' % z, (0.08, 0.1, 0.16), (X0 - 0.09, Y1 + 0.04, z), lamp, body)
cyl('beacon', 0.07, 0.15, (X0 + 0.15, Y1 + 0.24, Z1 - 0.18), amber, 'y', body, 12)
box('glass_front', (0.01, math.hypot(H, FT) - 0.04, W - 0.1), (X1 + FT / 2, Y0 + H / 2, 0), glassm, body, rot=(0, 0, math.atan2(FT, H)))
box('glass_back', (0.01, H * 0.7, W - 0.1), (X0, Y1 - H * 0.35, 0), glassm, body)
box('back_panel', (0.05, H * 0.3, W - 0.04), (X0, Y0 + H * 0.15, 0), paint, body)
box('glass_right', (L, H - 0.04, 0.01), (cx + FT / 4, Y0 + H / 2, Z1), glassm, body)
box('wiper', (0.012, H * 0.55, 0.012), (X1 + FT * 0.6 + 0.02, Y0 + H * 0.3, 0.2), black, body, rot=(0, 0, math.atan2(FT, H)))
for i in range(3):
    box('step%d' % i, (0.4, 0.03, 0.2), (-1.0, 0.5 + i * 0.32, -1.0), steel, body)
for s in (-1, 1):
    box('step_side%d' % s, (0.025, 0.32 * 2.5 + 0.06, 0.2), (-1.0 + s * 0.2, 0.5 + 0.32, -1.0), steel, body)
for a, b in (((-1.3, 1.5, -1.05), (-1.3, 2.4, -1.05)), ((-1.3, 2.4, -1.05), (0.15, 2.4, -1.05)), ((0.15, 2.4, -1.05), (0.15, 1.5, -1.05))):
    rod('rail%.2f_%.2f' % (a[0], a[1]), a, b, 0.02, black, body)
for s in (-1, 1):
    rod('mirror_arm%d' % s, (0.3, 2.85, s * 0.78), (0.45, 2.65, s * 0.98), 0.015, black, body)
    box('mirror%d' % s, (0.03, 0.22, 0.14), (0.45, 2.65, s * 0.98), black, body)
door = empty('door', (X0 + 0.05, 0, Z0 - 0.01))
dl = L * 0.82
box('door_glass', (dl, H - 0.06, 0.01), (dl / 2, Y0 + H / 2, 0), glassm, door)
for (a, b, c, d) in ((0, Y0 + 0.03, 0, Y1 - 0.03), (0, Y1 - 0.03, dl, Y1 - 0.03), (dl, Y1 - 0.03, dl + FT * 0.3, Y0 + 0.05), (dl + FT * 0.3, Y0 + 0.05, 0, Y0 + 0.03)):
    Lf = math.hypot(c - a, d - b)
    box('door_frame%.2f_%.2f' % (a, b), (Lf + 0.03, 0.036, 0.036), ((a + c) / 2, (b + d) / 2, 0), black, door, rot=(0, 0, math.atan2(d - b, c - a)))
for s in (-1, 1):
    box('door_handle%d' % s, (0.12, 0.035, 0.05), (0.18, Y0 + H * 0.45, s * 0.035), chrome, door)
empty('mark_door_L', (0.18, Y0 + H * 0.45, -0.06), parent=door)
cyl('joint_pin', 0.12, 0.7, (PIV, 1.05, 0), iron, 'y', body, 14)
box('joint_block', (0.5, 0.22, 0.6), (PIV - 0.1, 0.92, 0), steel, body)

# --- Inside: the seat, armrests, the steering pedestal with its wheel and the two lever banks, the pedals
box('seat_cushion', (0.5, 0.13, 0.5), (SX, CUSH - 0.065, 0), seatm, body, bevel=0.05)
box('seat_back', (0.12, 0.62, 0.5), (SX - 0.29, CUSH + 0.32, 0), seatm, body, bevel=0.05, rot=(0, 0, 0.12))
box('headrest', (0.1, 0.18, 0.3), (SX - 0.36, CUSH + 0.74, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.12))
box('seat_spring', (0.3, CUSH - 0.13 - Y0 - 0.01, 0.3), (SX - 0.02, (CUSH - 0.13 + Y0) / 2, 0), black, body)
for s in (-1, 1):
    box('armrest%d' % s, (0.36, 0.06, 0.1), (SX + 0.02, CUSH + 0.22, s * 0.31), armpadm, body, bevel=0.02)
    rod('armrest_post%d' % s, (SX - 0.14, CUSH + 0.0, s * 0.31), (SX - 0.14, CUSH + 0.19, s * 0.31), 0.015, black, body)
PX = HX + 0.58            # the steering pedestal
# (12 cm wide, the wheel's column and no more: 30 cm of it stood in his right shin on the way to the throttle)
box('pedestal', (0.18, 0.62, 0.12), (PX, Y0 + 0.31, 0), interior, body, bevel=0.03)
A = deg(50)
SWX, SWY, WRIM = HX + 0.44, HY + 0.4, 0.19
sw = empty('ctl_steering', (SWX, SWY, 0), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), black, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(deg(ang)), WRIM * math.cos(deg(ang))), 0.011, black, sw)
cyl('hub', 0.045, 0.05, (0.01, 0, 0), black, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.3, 0, 0), 0.03, black, sw)
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(deg(ang)), WRIM * math.cos(deg(ang))), parent=sw)
# (the arm the two lever pods stand on, across the top of the pedestal)
box('pod_arm', (0.08, 0.05, 0.64), (PX + 0.02, Y0 + 0.645, 0), interior, body, bevel=0.015)
levers = []
for side, s in (('L', -1), ('R', 1)):
    box('lever_pod_' + side, (0.12, 0.1, 0.24), (PX + 0.02, Y0 + 0.72, s * 0.38), interior, body, bevel=0.02)
    for i in range(4):
        z = s * (0.27 + i * 0.055)
        lv = empty('ctl_lever_%s%d' % (side, i + 1), (PX + 0.02, Y0 + 0.77, z), rz=0.35)
        rod('lever_stalk', (0, 0, 0), (0, 0.22, 0), 0.008, steel, lv)
        box('lever_knob', (0.035, 0.045, 0.035), (0, 0.24, 0), black, lv, bevel=0.01)
        empty('mark_lever_%s%d_grip' % (side, i + 1), (0, 0.24, 0), parent=lv)
        levers.append('ctl_lever_%s%d' % (side, i + 1))
for nm, z in (('inch', -0.24), ('brake', 0.12), ('throttle', 0.25)):
    pd = empty('ctl_' + nm, (HX + 0.86, Y0 + 0.02, z), rz=0.5)
    box(nm + '_pad', (0.2, 0.025, 0.1), (0, 0.04, 0), black, pd)
    box(nm + '_pivot', (0.04, 0.04, 0.06), (-0.08, 0.015, 0), steel, pd)
    empty('mark_pedal_' + nm, (0, 0.06, 0), parent=pd)
box('display', (0.03, 0.16, 0.22), (X1 - 0.02, Y0 + 1.15, Z1 - 0.18), screen, body, rot=(0, deg(-20), 0))

# --- The front frame (articulates): arch, the nose and push plate, the front axle and steered wheels, the drawbar,
# the circle and the moldboard (all in the front node's frame: x from the joint)
front = empty('front', (PIV, 0, 0))
fx = lambda x: (x - PIV) * FSC
arch = beam([(fx(-0.35), 1.18), (fx(0.4), 1.72), (fx(1.4), 1.96), (fx(3.2), 1.98), (fx(4.2), 1.62), (fx(4.62), 1.05)], [0.2, 0.22, 0.24, 0.24, 0.22, 0.2])
profile('arch', arch, 0.44, paint, front, bevel=0.03)
box('front_axle', (0.32, 0.26, 2.0), (fx(4.45), 0.7, 0), paint, front, bevel=0.05)
box('push_plate', (0.32, 0.5, 1.2), (4.25 - PIV, 1.0, 0), paint, front, bevel=0.06)
box('nose', (0.75, 0.3, 0.42), (3.85 - PIV, 1.02, 0), paint, front, bevel=0.05)
for z in (-0.52, 0.52):
    box('front_amber%.2f' % z, (0.05, 0.08, 0.18), (4.42 - PIV - 0.025, 1.2, z), amber, front)
for z in (-0.38, 0.38):
    rod('light_post%.2f' % z, (fx(4.0), 1.7, z), (fx(4.02), 1.9, z), 0.02, black, front)
    box('front_light%.2f' % z, (0.08, 0.1, 0.16), (fx(4.05), 1.96, z), lamp, front)
box('saddle', (0.42, 0.22, 0.95), (fx(1.55), 2.05, 0), paint, front, bevel=0.04)
for s in (-1, 1):
    rod('drawbar%d' % s, (fx(4.0), 1.08, 0), (fx(1.35), 0.82, s * 0.78), 0.09, paint, front)
box('drawbar_cross', (0.5, 0.12, 1.66), (fx(1.5), 0.82, 0), paint, front, bevel=0.03)
torus('circle', 0.88, 0.055, (fx(1.5), 0.74, 0), iron, axis='y', parent=front, major=44, minor=8)
for s in (-1, 1):
    w = empty('wheel_F%s' % ('L' if s < 0 else 'R'), (fx(4.45), TR, s * GZ), parent=front)
    tyre('front%d' % s, TR, TW, w, rubber, rim, iron, side=s, verts=28)
    cyl('kingpin%d' % s, 0.06, 0.5, (0, 0.2, -s * 0.22), steel, 'y', w, 10)
# the moldboard (the drawn board: 0.28 m up, turned 0.45 rad; the cutting edge 0.2 m under its origin)
bd = empty('blade', (fx(1.5), 0.28, 0), parent=front, ry=0.45)
def arc(cx, cy, r, a0, a1, t, n=12):
    pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    pts += [(cx + (r + t) * math.cos(a0 + (a1 - a0) * i / n), cy + (r + t) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n, -1, -1)]
    return pts
profile('moldboard', arc(0.56, 0.06, 0.5, deg(143), deg(217), 0.045), MB - 0.01, paint, bd)
box('mb_edge', (0.05, 0.11, MB), (0.17, -0.2, 0), iron, bd, rot=(0, 0, 0.6))
for s in (-1, 1):
    box('mb_end%d' % s, (0.2, 0.64, 0.04), (0.12, 0.06, s * (MB / 2 - 0.02)), paint, bd)
    box('mb_bit%d' % s, (0.16, 0.16, 0.06), (0.17, -0.18, s * (MB / 2 - 0.03)), iron, bd)
for y in (0.2, -0.05):
    cyl('mb_rail%.2f' % y, 0.035, MB - 0.6, (-0.02, y, 0), chrome, 'z', bd, 10)
for z in (-0.55, 0.55):
    box('mb_hanger%.2f' % z, (0.12, 0.42, 0.1), (-0.06, 0.25, z), paint, bd)

empty('seat', (SX, CUSH - 0.3 / 1.6, 0))
empty('mark_hpoint', (HX, HY, 0))
empty('mark_eye', (HX + 0.07, HY + 0.72, 0))
empty('mark_floor_heel', (HX + 0.5, Y0, 0))
for i in range(3):
    empty('mark_step_%d' % (i + 1), (-1.0, 0.5 + i * 0.32 + 0.015, -1.0))
empty('mark_grab_L', (-1.3, 2.3, -1.05))

bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'headrest', 'seat_spring', 'armrest-1', 'armrest1', 'pedestal', 'lever_pod_L', 'lever_pod_R', 'display']
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], cab + levers)
for c in levers:
    assert_apart(c, c, [x for x in cab if x not in ('lever_pod_L', 'lever_pod_R')] + [d for d in levers if d > c])
for c in ('ctl_inch', 'ctl_brake', 'ctl_throttle'):
    assert_apart(c, c, cab)
assert_apart('seat', ['seat_cushion', 'seat_back', 'headrest'], ['armrest-1', 'armrest1', 'pedestal', 'door_glass', 'glass_back', 'back_panel'])
join_parts()
share_meshes()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/grader.glb')))
print('VKIT bbox', bbox())
render(os.environ.get('RENDER_DIR', '/tmp') + '/grader.png', views=('front3q', 'side', 'rear3q'))
