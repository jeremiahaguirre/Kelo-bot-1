# The two-seat helicopter (js/gearmodels.js helicopterModel, HELI_DIM).
# blender -b --python tools/blender/vehicles/helicopter.py  ->  assets/models/vehicles/helicopter.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Robinson R22 Beta II: main rotor 7.67 m across, tail rotor
# 1.07 m (EASA type certificate data sheet; Robinson handbook 25 ft 2 in and 42 in), 8.76 m long with the
# rotors and 2.72 m high (AOPA). Pivots shared with the drawn model: the main rotor hub 2.62 m up over the
# mast (x 0), the tail rotor 4.39 m behind it at 1.55 m, 0.22 m right of the boom (axle along z); Kelo-1's
# seat on the right (R22 solo from the right seat), cushion 0.85 m up; dome top 2.10 m, so adult Kelo (about 1.03 m seated) fits.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
paint = mat('paint_blue', 0x2563eb, metal=0.35, rough=0.3)
white = mat('paint_white', 0xf1f5f9, metal=0.2, rough=0.35)
dark = mat('black', 0x1f2937, rough=0.6)
alu = mat('alu', 0xcbd5e1, metal=0.85, rough=0.3)
glassm = mat('glass', 0xa9c4d8, metal=0.1, rough=0.05, alpha=0.3)
seatm = mat('seat', 0x3b3f46, rough=0.85)
seatp = mat('seat_passenger', 0x3b3f46, rough=0.85)   # the other seats: body_seat is the driver's alone (the seat that slides for Kelo-1)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.6)
green = mat('lamp_green', 0x16a34a, rough=0.3, emit=0x22c55e, emit_strength=0.6)
HUB, RR, TX, TY, TR, TZ, SZ = 2.62, 3.835, -4.39, 1.55, 0.535, 0.22, 0.95
body = empty('body')

# skids and cross tubes
for s in (-1, 1):
    rod('skid%d' % s, (-1.3, 0.04, s * SZ), (1.1, 0.04, s * SZ), 0.035, alu, body, 10)
    rod('skid_tip%d' % s, (1.1, 0.04, s * SZ), (1.35, 0.18, s * SZ), 0.035, alu, body, 10)
for x in (-0.75, 0.55):
    rod('cross%.2f' % x, (x * 0.8, 0.62, -SZ * 0.55), (x * 0.8, 0.62, SZ * 0.55), 0.03, alu, body, 10)
    for s in (-1, 1):
        rod('strut%.2f_%d' % (x, s), (x, 0.04, s * SZ), (x * 0.8, 0.62, s * SZ * 0.55), 0.03, alu, body, 10)
# the cabin: a lower shell, the bubble, door frames; seats, the cyclic and the panel
# (a glass dome over the beltline and a white bowl under it, both cut at the centre height like the drawn half-sphere
# bubble; they were a 2 m wide glass ball with Kelo's head 16 cm through it and a closed white shell up to his chest)
import bmesh
CX, CY, RX_, RY_, RZ_ = 0.2, 1.05, 1.15, 1.05, 0.62
def dome(name, ry, keep_up, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0, location=g2b(CX, CY, 0))
    o = bpy.context.active_object; o.name = name; o.scale = (RX_, RZ_, ry); o.data.materials.append(material)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.z < -1e-4 if keep_up else v.co.z > 1e-4)], context='VERTS')
    bm.to_mesh(o.data); bm.free(); o.parent = body
    return o
dome('bubble', RY_, True, glassm)
dome('shell', 0.75, False, white)
box('cabin_floor', (1.2, 0.04, 0.8), (0.15, 0.67, 0), dark, body)
# --- The cockpit. Robinson R22 layout (est. from R22 pictures and the POH: solo flight from the right seat only): the
# pilot on the right (Kelo was on the left), the teetering T-bar cyclic on its centre post with a grip over each seat,
# the collective with its twist-grip throttle at the pilot's left hand (between the seats), two anti-torque pedals per
# seat, the instrument console on a pedestal between the pedals; no mirrors; the door frame with a grab handle.
FLOOR, CUSH, SZP = 0.69, 0.85, 0.28
HX, HY, HZ = 0.15 - 0.1, CUSH + 0.1, SZP
for s in (-1, 1):
    profile('door_frame%d' % s, [(-0.36, 1.05), (-0.3, 1.5), (-0.24, 1.5), (-0.3, 1.05)], 0.04, dark, body, zc=s * 0.57)
    box('seat_cushion%d' % s, (0.5, 0.1, 0.42), (0.15, CUSH - 0.05, s * SZP), seatm if s > 0 else seatp, body, bevel=0.03)
    box('seat_base%d' % s, (0.42, CUSH - 0.1 - FLOOR, 0.4), (0.12, (FLOOR + CUSH - 0.1) / 2, s * SZP), dark, body)
    box('seat_back%d' % s, (0.1, 0.6, 0.42), (-0.15, CUSH + 0.25, s * SZP), seatm if s > 0 else seatp, body, bevel=0.03, rot=(0, 0, 0.12))
    for nm, dz in (('L', -0.08), ('R', 0.08)):
        # (the pilot's pedals are controls; the left seat's dual pedals are plain parts of the body)
        e = empty('ctl_pedal_' + nm, (0.88, FLOOR, s * (SZP - 0.03) + dz)) if s > 0 else empty('dualpedal%s' % nm, (0.88, FLOOR, -(SZP - 0.03) + dz), parent=body)
        rod('pedal_arm%d%s' % (s, nm), (0, 0, 0), (-0.03, 0.08, 0), 0.012, dark, e, 6)
        box('pedal_pad%d%s' % (s, nm), (0.02, 0.1, 0.07), (-0.05, 0.12, 0), dark, e, rot=(0, 0, 0.3))
        if s > 0:
            empty('mark_pedal_' + nm, (-0.05, 0.12, 0), parent=e)
# the cyclic: a centre post out of the floor and the teetering bar with a grip over each seat
cy = empty('ctl_cyclic', (0.45, FLOOR, 0))
rod('cyclic_post', (0, 0, 0), (0.03, 0.4, 0), 0.02, dark, cy, 8)
rod('cyclic_bar', (0.03, 0.4, 0), (0.06, 0.42, SZP), 0.016, dark, cy, 8)
rod('cyclic_bar_l', (0.03, 0.4, 0), (0.06, 0.42, -SZP), 0.016, dark, cy, 8)
for s, nm in ((1, 'cyclic_grip'), (-1, 'cyclic_grip_left')):
    rod(nm + '_handle', (0.06, 0.42, s * SZP), (0.06, 0.5, s * SZP), 0.018, black if 'black' in dir() else dark, cy, 10)
empty('mark_cyclic_grip', (0.06, 0.47, SZP), parent=cy)
# the collective: from the seat box forward and up, the throttle twist grip at its end
co = empty('ctl_collective', (-0.08, CUSH - 0.12, 0.0))
rod('collective_stick', (0, 0, 0), (0.36, 0.16, 0), 0.016, dark, co, 8)
cyl('throttle_grip', 0.022, 0.12, (0.32, 0.142, 0), dark, 'x', co, 12, rot=(0, 0, 0.42))
empty('mark_collective_grip', (0.32, 0.142, 0), parent=co)
box('console', (0.18, 0.32, 0.22), (0.82, 0.92, 0), dark, body, bevel=0.03)
box('console_post', (0.1, 0.2, 0.12), (0.8, FLOOR + 0.06, 0), dark, body)
box('panel', (0.04, 0.24, 0.42), (0.75, 1.15, 0), mat('gauges', 0x0f172a, rough=0.3, emit=0x93c5fd, emit_strength=0.15), body, rot=(0, 0, -0.35))
rod('grab_handle', (-0.29, 1.1, 0.53), (-0.27, 1.42, 0.53), 0.014, dark, body, 8)
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.55, FLOOR, HZ))
empty('mark_grab_R', (-0.28, 1.26, 0.53))
empty('mark_step_1', (0.0, 0.075, SZ))
# the engine bay and the tail: boom, fin, stabiliser, lights
box('engine_deck', (0.9, 0.75, 0.9), (-0.85, 1.35, 0), paint, body, bevel=0.12)
cyl('engine', 0.28, 0.6, (-0.85, 1.05, 0), alu, 'x', body, 16)
box('fairing', (0.7, 0.35, 0.5), (-0.6, 1.9, 0), paint, body, bevel=0.1)
rod('tail_boom', (-1.2, 1.4, 0), (TX, TY - 0.05, 0), 0.09, paint, body, 14)
rod('tail_driveshaft_cover', (-1.25, 1.55, 0), (TX + 0.4, TY + 0.05, 0), 0.03, alu, body, 8)
profile('fin', [(TX - 0.2, TY - 0.6), (TX + 0.25, TY - 0.1), (TX + 0.05, TY + 0.55), (TX - 0.25, TY + 0.55)], 0.04, paint, body)
box('stabiliser', (0.45, 0.03, 0.75), (TX + 0.35, TY - 0.05, 0), paint, body, bevel=0.01)
box('tail_guard', (0.6, 0.02, 0.02), (TX - 0.05, TY - 0.65, 0), alu, body)
box('nav_red', (0.04, 0.04, 0.04), (0.2, 0.95, -0.62), red, body)
box('nav_green', (0.04, 0.04, 0.04), (0.2, 0.95, 0.62), green, body)
# the mast
cyl('mast', 0.07, 0.6, (0, HUB - 0.3, 0), alu, 'y', body, 12, r2=0.06)
cyl('swashplate', 0.16, 0.05, (0, HUB - 0.35, 0), alu, 'y', body, 16)

# --- The main rotor: hub and two blades (spins about y)
rot = empty('rotor', (0, HUB, 0))
cyl('rotor_hub', 0.12, 0.08, (0, 0, 0), dark, 'y', rot, 14)
for a in (0, math.pi):
    L = RR - 0.15
    box('blade%.0f' % a, (L, 0.03, 0.18), (math.cos(a) * (RR + 0.15) / 2, 0, -math.sin(a) * (RR + 0.15) / 2), dark, rot, rot=(0, a, 0))
    box('blade_tip%.0f' % a, (0.12, 0.031, 0.181), (math.cos(a) * (RR - 0.06), 0, -math.sin(a) * (RR - 0.06)), white, rot, rot=(0, a, 0))
# --- The tail rotor: two blades round its axle along z (spins about z)
tr = empty('tailRotor', (TX, TY, TZ))
cyl('tail_hub', 0.05, 0.08, (0, 0, 0), alu, 'z', tr, 10)
for a in (0, math.pi / 2):
    box('tail_blade%.1f' % a, (2 * TR, 0.08, 0.02), (0, 0, 0), dark, tr, rot=(0, 0, a))

empty('seat', (0.15, 0.85 - 0.3 / U, SZP))
bpy.context.view_layer.update()
cab = ['cabin_floor', 'console', 'console_post', 'panel'] + [o.name for o in bpy.data.objects if o.name.startswith(('seat_', 'door_frame'))]
for d in [o for o in bpy.data.objects if o.name.startswith('dualpedal')]:
    flatten(d, body)
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('cyclic', 'ctl_cyclic', [c for c in cab if c != 'cabin_floor'] + [c for c in ctls if c != 'ctl_cyclic'])
assert_apart('collective', 'ctl_collective', [c for c in cab if not c.startswith('seat_base')] + [c for c in ctls if c != 'ctl_collective'])
assert_apart('pedals', [c for c in ctls if 'pedal' in c] + [o.name for o in bpy.data.objects if o.name.startswith('pedal_')], ['console', 'console_post', 'panel'] + [c for c in cab if c.startswith('seat')])
assert_apart('seats', [c for c in cab if c.startswith('seat')], ['engine_deck', 'engine', 'console', 'mast'])
# (the bowl and the dome are open meshes, so the inside test cannot use them; their faces cross none of the cockpit's: 0 pairs when built)
inside = set(cab + ['grab_handle'])
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl and o.name not in ('shell', 'bubble')]
space = box('cab_space', (0.9, 1.0, 0.9), (0.25, FLOOR + 0.52, 0), dark)   # the cockpit inside the bowl and the dome
assert_apart('cockpit', space, others)
bpy.data.objects.remove(space)
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/helicopter.glb')))
render('/tmp/claude-0/s/612207644843/scratchpad/renders/helicopter.png', views=('front3q', 'side'))
