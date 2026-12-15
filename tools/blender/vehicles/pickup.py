# Kelo-1's pickup truck (js/trips.js pickupTruckModel): a compact regular-cab pickup at real size.
# blender -b --python tools/blender/vehicles/pickup.py  ->  assets/models/vehicles/pickup.glb
#
# Sizes (metres; the game draws 1.6 units a metre). Reference: 1995 Toyota regular-cab short-bed pickup
# (Edmunds spec page): length 4.43 m (174.4 in), width 1.69 m (66.5 in), height 1.54 m (60.8 in),
# wheelbase 2.62 m (103 in). Here: wheelbase 2.62 m (wheel pivots x +1.431 / -1.1875, PICKUP_DIM in
# js/trips.js), track 1.425 m, tyres 0.725 m across, 4.43 m bumper to bumper, 1.69 m wide (2.10 m over
# the mirrors), the hitch ball at x -2.41 m. Roof 1.64 m (10 cm over the Toyota) and seat cushion 0.55 m up,
# so adult Kelo (head about 1.03 m over the cushion) fits under it.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

reset()
paint = mat('paint_blue', 0x1d4ed8, metal=0.4, rough=0.35)
dark = mat('trim_black', 0x15171c, rough=0.7)
chrome = mat('chrome', 0xd5dbe3, metal=1.0, rough=0.18)
glassm = mat('glass', 0x9fb8cc, metal=0.1, rough=0.05, alpha=0.35)
rubber = mat('tyre', 0x141518, rough=0.92)
rim = mat('rim', 0xb8c0ca, metal=0.85, rough=0.3)
hub = mat('hub', 0x3a4250, metal=0.7, rough=0.4)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.4)
bedliner = mat('bedliner', 0x2b2f36, rough=0.95)
seatm = mat('seat_cloth', 0x3b3f46, rough=0.9)

U = 1.6
FX, RX, WZ, WR = 2.29 / U, -1.9 / U, 1.14 / U, 0.58 / U   # wheel pivots and radius (PICKUP_DIM, js/trips.js)
HW = 0.845                                               # half the body width (1.69 m)
FB, RB = 2.20, -2.225                                    # bumper faces
XC0, XW = -0.30, 1.00                                    # back of the cab, foot of the windscreen
BX0, BX1 = -0.36, -2.15                                  # the bed
ROOF, BELT, AY = 1.64, 1.0, 0.40                         # roof, beltline, sill
body = empty('body')

def arc_up(cx, r, y0, n=10):
    return [(cx - r * math.cos(math.pi * i / n), y0 + r * math.sin(math.pi * i / n) * 0.95) for i in range(1, n)]

# --- Lower body: one side profile with the front wheel arch, from the back of the cab to the front bumper
# (solid only in front of the windscreen's foot; the cab behind it is hollow: door skins, back wall and the floor)
bottom = [(XW, AY), (FX - 0.44, AY)] + arc_up(FX, 0.44, AY) + [(FX + 0.44, AY), (FB - 0.03, 0.42)]
top = [(FB, 0.78), (FB - 0.05, 0.95), (1.40, 0.98), (XW, 1.02)]
profile('lowerbody', bottom + top, HW * 2, paint, body, bevel=0.025)
for s in (-1, 1):
    profile('door%d' % s, [(XC0, AY), (XW, AY), (XW, 1.02), (XC0, 1.02)], 0.05, paint, body, zc=s * (HW - 0.025), bevel=0.01)
    profile('doortrim%d' % s, [(XC0 + 0.04, AY + 0.1), (XW - 0.04, AY + 0.1), (XW - 0.04, 1.0), (XC0 + 0.04, 1.0)], 0.02, mat('door_trim', 0x30343a, rough=0.8), body, zc=s * (HW - 0.06))
    box('armrest%d' % s, (0.3, 0.05, 0.07), (0.2, 0.78, s * (HW - 0.1)), seatm, body, bevel=0.015)
box('backwall_low', (0.04, BELT - AY + 0.02, HW * 2 - 0.10), (XC0 + 0.02, (AY + BELT) / 2, 0), paint, body)
for s in (-1, 1):
    box('rocker%d' % s, (XW - XC0, 0.06, 0.06), ((XW + XC0) / 2, AY + 0.03, s * (HW - 0.025)), dark, body)
for s in (-1, 1):
    box('doorgap_f%d' % s, (0.012, 0.58, 0.004), (XW - 0.05, 0.72, s * (HW + 0.002)), dark, body)
    box('doorgap_r%d' % s, (0.012, 0.58, 0.004), (XC0 + 0.05, 0.72, s * (HW + 0.002)), dark, body)
    box('handle%d' % s, (0.14, 0.03, 0.02), (XC0 + 0.22, 0.92, s * (HW + 0.01)), chrome, body)
    box('sidetrim%d' % s, (FB - RB - 0.2, 0.035, 0.012), ((FB + RB) / 2, 0.84, s * (HW + 0.004)), dark, body)

# --- Cab: glass house, pillars and roof
# the glass: a windscreen pane and the door windows (not a solid block)
ws_len = math.hypot(XW - 0.50, ROOF - BELT - 0.06)
box('windscreen', (0.008, ws_len, HW * 2 - 0.16), ((XW + 0.50) / 2 - 0.02, (BELT + ROOF) / 2 - 0.01, 0), glassm, body, rot=(0, 0, math.atan2(XW - 0.50, ROOF - BELT - 0.06)))
for s in (-1, 1):
    profile('sideglass%d' % s, [(XW - 0.06, BELT + 0.02), (0.50, ROOF - 0.06), (XC0 + 0.12, ROOF - 0.06), (XC0 + 0.12, BELT + 0.02)], 0.008, glassm, body, zc=s * (HW - 0.05))
for s in (-1, 1):
    zz = s * (HW - 0.06)
    profile('apillar%d' % s, [(XW + 0.02, BELT + 0.02), (XW - 0.05, BELT + 0.02), (0.46, ROOF - 0.04), (0.53, ROOF - 0.04)], 0.06, paint, body, zc=zz)
    profile('bpillar%d' % s, [(XC0 + 0.14, ROOF - 0.04), (XC0 + 0.02, ROOF - 0.04), (XC0, BELT + 0.02), (XC0 + 0.14, BELT + 0.02)], 0.06, paint, body, zc=zz)
    box('mirror_arm%d' % s, (0.06, 0.04, 0.14), (XW - 0.14, BELT + 0.08, s * (HW + 0.06)), dark, body)
    box('mirror%d' % s, (0.06, 0.17, 0.11), (XW - 0.16, BELT + 0.14, s * (HW + 0.15)), dark, body, bevel=0.015)
box('roof', (0.74, 0.06, HW * 2 - 0.06), ((0.50 + XC0) / 2 + 0.03, ROOF - 0.03, 0), paint, body, bevel=0.03)
box('backwall', (0.04, ROOF - BELT - 0.06, HW * 2 - 0.10), (XC0 + 0.02, (ROOF + BELT) / 2 - 0.01, 0), paint, body)
box('backglass', (0.01, 0.34, 1.1), (XC0 - 0.005, BELT + 0.30, 0), glassm, body)
for z in (-0.25, 0.25):
    box('wiper%.2f' % z, (0.3, 0.012, 0.02), (XW - 0.1, BELT + 0.04, z), dark, body, rot=(0, 0.3, 0))
# --- The driver's place (left). 1995 Toyota regular-cab layout (est. from pictures; no dimensioned sheet): a bench seat
# (cushion top 0.55 m, kept: PICKUP_DIM.cushion), a 15 in wheel, clutch, brake and accelerator, a floor gear lever and
# the pull-out parking brake under the dash's left. The floor is now 0.41 m up on frame rails under it (it was 0.46 m
# inside a lower body that was one solid block to the beltline, and the cab's glass was a solid block too).
FLOOR, CUSH = 0.41, 0.55
HX, HY, HZ = 0.25 - 0.1, CUSH + 0.1, -0.5 / U
box('floor', (XW - XC0 - 0.02, 0.03, HW * 2 - 0.1), ((XW + XC0) / 2, FLOOR - 0.015, 0), dark, body)
box('tunnel', (0.5, 0.1, 0.24), (0.62, FLOOR + 0.05, 0.02), dark, body, bevel=0.04)
box('seat_base', (0.45, CUSH - FLOOR, 1.36), (0.27, (FLOOR + CUSH) / 2, 0), seatm, body, bevel=0.04)
box('seat_back', (0.12, 0.60, 1.36), (0.02, 0.84, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.14))
box('dash', (0.30, 0.22, 1.56), (XW - 0.18, 0.95, 0), dark, body, bevel=0.04)
box('cluster', (0.04, 0.08, 0.34), (XW - 0.31, 1.12, HZ), mat('gauges', 0x0f172a, rough=0.3, emit=0x93c5fd, emit_strength=0.15), body)
box('cluster_hood', (0.10, 0.03, 0.38), (XW - 0.245, 1.175, HZ), dark, body, bevel=0.01)
A = math.radians(30)
SWX, SWY, SWZ, WRIM = HX + 0.45, HY + 0.43, HZ, 0.19
sw = empty('ctl_steering', (SWX, SWY, SWZ), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), dark, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), 0.012, dark, sw)
cyl('hub', 0.06, 0.05, (0.01, 0, 0), dark, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.24, 0, 0), 0.03, dark, sw)   # into the dash
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), parent=sw)
for nm, z, w in (('clutch', HZ - 0.14, 0.07), ('brake', HZ, 0.08), ('throttle', HZ + 0.15, 0.05)):
    e = empty('ctl_pedal_' + nm, (0.92, 0.84, z))
    rod(nm + '_arm', (0, 0, 0), (-0.03, -0.31, 0), 0.01, steel if 'steel' in dir() else dark, e)
    box(nm + '_pad', (0.025, 0.08, w), (-0.04, -0.34, 0), dark, e, rot=(0, 0, 0.35))
    empty('mark_pedal_' + nm, (-0.04, -0.34, 0), parent=e)
sh = empty('ctl_shift', (0.55, FLOOR + 0.1, 0.0))
rod('shift_stick', (0, 0, 0), (-0.06, 0.32, 0), 0.01, dark, sh)
cyl('shift_knob', 0.025, 0.05, (-0.06, 0.34, 0), dark, 'y', sh, 12)
box('shift_boot', (0.1, 0.04, 0.1), (0, -0.01, 0), mat('boot', 0x1f2226, rough=0.9), sh)
empty('mark_shift_grip', (-0.06, 0.34, 0), parent=sh)
pb = empty('ctl_parkbrake', (0.77, 0.82, HZ - 0.25))
box('parkbrake_handle', (0.05, 0.03, 0.12), (-0.03, 0, 0), dark, pb, bevel=0.01)
empty('mark_parkbrake_grip', (-0.03, 0, 0), parent=pb)
box('rearview', (0.02, 0.06, 0.2), (0.48, ROOF - 0.13, 0), dark, body, bevel=0.01)
rod('rearview_arm', (0.48, ROOF - 0.1, 0), (0.50, ROOF - 0.07, 0), 0.008, dark, body)
# a grab handle on the left A-pillar inside, the outside door handle; anchors for his body
rod('grab_handle', (0.80, 1.17, -(HW - 0.13)), (0.64, 1.38, -(HW - 0.13)), 0.014, dark, body)
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.55, FLOOR, HZ))
empty('mark_grab_L', (0.72, 1.275, -(HW - 0.13)))
empty('mark_door_L', (XC0 + 0.22, 0.92, -(HW + 0.03)))

# --- Bed: floor, sides over the rear arch, wheel tubs, front wall and tailgate
box('bedfloor', (BX0 - BX1, 0.05, HW * 2 - 0.12), ((BX0 + BX1) / 2, 0.62, 0), bedliner, body)
bed_bottom = [(BX1, AY), (RX - 0.44, AY)] + arc_up(RX, 0.44, AY) + [(RX + 0.44, AY), (BX0, AY)]
for s in (-1, 1):
    profile('bedside%d' % s, bed_bottom + [(BX0, 1.02), (BX1, 1.02)], 0.06, paint, body, zc=s * (HW - 0.03), bevel=0.012)
    box('bedrail%d' % s, (BX0 - BX1, 0.03, 0.10), ((BX0 + BX1) / 2, 1.035, s * (HW - 0.04)), dark, body)
    box('wheeltub%d' % s, (0.95, 0.26, 0.26), (RX, 0.75, s * (HW - 0.18)), bedliner, body, bevel=0.05)
    box('taillamp%d' % s, (0.03, 0.26, 0.12), (BX1 - 0.01, 0.84, s * (HW - 0.08)), red, body)
    box('sidemarker%d' % s, (0.06, 0.04, 0.01), (BX1 + 0.08, 0.90, s * (HW + 0.001)), red, body)
    box('fmarker%d' % s, (0.06, 0.04, 0.01), (FB - 0.1, 0.86, s * (HW + 0.001)), amber, body)
box('bedfront', (0.05, 0.42, HW * 2 - 0.06), (BX0 - 0.02, 0.81, 0), paint, body)
box('tailgate', (0.05, 0.42, HW * 2 - 0.12), (BX1 + 0.02, 0.81, 0), paint, body, bevel=0.01)
box('tailgate_handle', (0.02, 0.05, 0.22), (BX1 - 0.01, 0.96, 0), dark, body)
box('rearbumper', (0.14, 0.14, HW * 2 + 0.02), (RB + 0.07, 0.50, 0), chrome, body, bevel=0.03)
for s in (-1, 1):   # the frame rails, under the cab floor
    box('frame_rail%d' % s, (4.0, 0.12, 0.08), (0.0, 0.32, s * 0.42), dark, body)
for x in (-1.8, -0.9, 0.3, 1.6):
    box('frame_cross%.1f' % x, (0.08, 0.08, 0.84), (x, 0.32, 0), dark, body)
# the tow hitch: receiver, drawbar and the ball (PICKUP_DIM.hitchX -3.86 units)
HX = -3.86 / U
box('receiver', (0.22, 0.07, 0.07), (RB - 0.02, 0.39, 0), dark, body)
box('drawbar', (0.18, 0.05, 0.05), (HX + 0.09, 0.39, 0), dark, body)
cyl('ball_neck', 0.015, 0.06, (HX, 0.42, 0), chrome, 'y', body, 8)
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.028, location=g2b(HX, 0.4625, 0))
ball = bpy.context.active_object; ball.name = 'ball'; ball.data.materials.append(chrome); ball.parent = body
empty('hitch', (HX, 0.4625, 0))

# --- Front: grille, headlights, bumper
box('grille', (0.03, 0.30, 1.10), (FB - 0.01, 0.76, 0), dark, body)
for i in range(4):
    box('grillebar%d' % i, (0.02, 0.025, 1.08), (FB + 0.005, 0.66 + i * 0.07, 0), chrome, body)
for s in (-1, 1):
    box('headlamp%d' % s, (0.03, 0.15, 0.24), (FB - 0.005, 0.80, s * 0.66), lamp, body, bevel=0.01)
    box('indicator%d' % s, (0.03, 0.06, 0.18), (FB - 0.01, 0.63, s * 0.66), amber, body)
box('frontbumper', (0.14, 0.16, HW * 2 + 0.04), (FB - 0.07, 0.48, 0), chrome, body, bevel=0.04)
box('plate_f', (0.01, 0.11, 0.30), (FB + 0.005, 0.48, 0), mat('plate', 0xf3f4f6, rough=0.5), body)
box('plate_r', (0.01, 0.11, 0.30), (RB - 0.005, 0.50, 0), mat('plate', 0xf3f4f6), body)

# --- Wheels (pivots exactly where pickupTruckModel puts them)
for name, x, z in (('wheel_FL', FX, -WZ), ('wheel_FR', FX, WZ), ('wheel_RL', RX, -WZ), ('wheel_RR', RX, WZ)):
    w = empty(name, (x, WR, z))
    tyre(name, WR, 0.205, w, rubber, rim, hub, side=1 if z > 0 else -1)

# where Kelo-1 sits (userData.seat, his origin when seated)
empty('seat', (0.4 / U, (0.88 - 0.3) / U, -0.5 / U))

bpy.context.view_layer.update()
cab = ['floor', 'tunnel', 'seat_base', 'seat_back', 'dash', 'cluster', 'cluster_hood', 'rearview', 'rearview_arm', 'armrest-1', 'armrest1', 'doortrim-1', 'doortrim1', 'grab_handle']
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], cab + [c for c in ctls if c != 'ctl_steering'])
assert_apart('steering column', 'column', [c for c in cab if c != 'dash'] + [c for c in ctls if c != 'ctl_steering'])
assert_apart('pedals', [c for c in ctls if 'pedal' in c], ['floor', 'tunnel', 'seat_base', 'cluster'] + [c for c in ctls if 'pedal' not in c])
assert_apart('shift', 'ctl_shift', ['seat_base', 'seat_back', 'dash'])
assert_apart('seat', ['seat_base', 'seat_back'], ['backwall', 'backwall_low', 'door-1', 'door1', 'frame_rail-1', 'frame_rail1'])
inside = set(cab)
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl]
# (below the beltline from the back wall to the dash's front; above it back to where the windscreen leans in)
for nm, x0, x1, y0, y1 in (('low', XC0 + 0.06, XW - 0.06, FLOOR, BELT), ('high', XC0 + 0.06, 0.46, BELT, ROOF - 0.07)):
    space = box('cab_space', (x1 - x0, y1 - y0, HW * 2 - 0.2), ((x0 + x1) / 2, (y0 + y1) / 2, 0), dark)
    assert_apart('cab space ' + nm, space, others)
    bpy.data.objects.remove(space)
join_parts()
share_meshes()
out = os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/pickup.glb')
export(os.path.abspath(out))
render('/tmp/claude-0/s/612207644843/scratchpad/renders/pickup.png', views=('front3q', 'rear3q', 'side'))
