# The two-seat helicopter (js/gearmodels.js helicopterModel, HELI_DIM).
# blender -b --python tools/blender/vehicles/helicopter.py  ->  assets/models/vehicles/helicopter.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Robinson R22 Beta II: main rotor 7.67 m across, tail rotor
# 1.07 m (EASA type certificate data sheet; Robinson handbook 25 ft 2 in and 42 in), 8.76 m long with the
# rotors and 2.72 m high (AOPA). Pivots shared with the drawn model: the main rotor hub 2.62 m up over the
# mast (x 0), the tail rotor 4.39 m behind it at 1.55 m, 0.22 m right of the boom (axle along z); Kelo-1's
# seat on the left, cushion 0.85 m up; cabin top 2.15 m, so adult Kelo (about 1.03 m seated) fits.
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
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1.0, location=g2b(0.2, 1.15, 0))
bub = bpy.context.active_object; bub.name = 'bubble'; bub.scale = (1.15, 0.6, 1.0); bub.data.materials.append(glassm); bub.parent = body
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1.0, location=g2b(0.2, 0.95, 0))
shell = bpy.context.active_object; shell.name = 'shell'; shell.scale = (1.17, 0.62, 0.36); shell.data.materials.append(white); shell.parent = body
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
box('cabin_floor', (1.6, 0.06, 1.1), (0.2, 0.66, 0), dark, body)
for s in (-1, 1):
    profile('door_frame%d' % s, [(-0.35, 0.75), (-0.3, 1.75), (-0.22, 1.75), (-0.27, 0.75)], 0.04, dark, body, zc=s * 0.6)
    box('seat_cushion%d' % s, (0.5, 0.1, 0.45), (0.15, 0.80, s * 0.28), seatm, body, bevel=0.03)
    box('seat_back%d' % s, (0.1, 0.6, 0.45), (-0.15, 1.1, s * 0.28), seatm, body, bevel=0.03, rot=(0, 0, 0.12))
    rod('pedal%d' % s, (0.85, 0.72, s * 0.28), (0.95, 0.85, s * 0.28), 0.02, dark, body, 6)
rod('cyclic', (0.45, 0.68, 0), (0.55, 1.1, 0), 0.02, dark, body, 6)
rod('cyclic_bar', (0.55, 1.1, -0.28), (0.55, 1.1, 0.28), 0.018, dark, body, 6)
box('panel', (0.25, 0.3, 0.5), (0.75, 1.0, 0), dark, body, bevel=0.03, rot=(0, 0, -0.4))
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

empty('seat', (0.15, 0.85 - 0.3 / U, -0.28))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/helicopter.glb')))
render('/tmp/claude-0/s/656533887930/scratchpad/renders/helicopter.png', views=('front3q', 'side'))
