# The snowmobile (js/gearmodels.js snowmobileModel).
# blender -b --python tools/blender/vehicles/snowmobile.py  ->  assets/models/vehicles/snowmobile.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Ski-Doo MXZ (BRP model pages, 2023-2026): length
# 2.925 m (129 in track), width 1.211 m, height 1.267 m, ski stance 1.09 m. This model: 2.93 m long,
# 1.21 m wide over the skis, 1.27 m to the top of the windshield, skis 1.09 m apart (centres).
# The drawn model has no moving parts. Its seat (cushion 0.69 m up) moved forward from x -0.375 to -0.2 m with the
# drawn model so the grips are within an adult's reach (0.52 m ahead of the hips, est.; the MXZ's rider triangle
# was not found in what was checked).
# How Kelo-1 mounts it (astride: step_1 on the left board, hpoint on the saddle, foot_L/R on the boards, the grips on
# the handlebar): tools/blender/vehicles/README.md, 'The snowmobile'.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
red = mat('paint_red', 0xdc2626, metal=0.3, rough=0.3)
white = mat('paint_white', 0xf1f1ee, metal=0.2, rough=0.35)
dark = mat('black', 0x111827, rough=0.6)
rubber = mat('track_rubber', 0x0b0f17, rough=0.95)
alu = mat('alu', 0x94a3b8, metal=0.85, rough=0.3)
glassm = mat('windshield', 0xb8cfe0, metal=0.1, rough=0.05, alpha=0.35)
seatm = mat('seat', 0x16181c, rough=0.75)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
redl = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)
body = empty('body')

SZ = 1.09 / 2
# --- Skis: runner, upturned tip, spindle and the A-arm suspension
for s in (-1, 1):
    z = s * SZ
    profile('ski%d' % s, [(0.20, 0.0), (1.12, 0.0), (1.30, 0.04), (1.42, 0.14), (1.46, 0.24), (1.42, 0.25), (1.30, 0.10), (1.12, 0.04), (0.20, 0.04)], 0.13, dark, body, zc=z, bevel=0.01)
    box('ski_handle%d' % s, (0.06, 0.06, 0.12), (1.40, 0.26, z), dark, body, bevel=0.015)
    rod('spindle%d' % s, (0.78, 0.04, z), (0.70, 0.40, z * 0.92), 0.025, alu, body)
    rod('arm_upper%d' % s, (0.70, 0.38, z * 0.9), (0.55, 0.45, s * 0.22), 0.018, alu, body)
    rod('arm_lower%d' % s, (0.76, 0.20, z * 0.95), (0.50, 0.28, s * 0.20), 0.018, alu, body)
    rod('shock%d' % s, (0.74, 0.12, z * 0.9), (0.52, 0.55, s * 0.25), 0.03, mat('shock_yellow', 0xeab308, rough=0.4), body)
# --- Chassis, track and tunnel, running boards
box('belly_pan', (1.0, 0.18, 0.62), (0.55, 0.28, 0), dark, body, bevel=0.05)
box('tunnel', (1.85, 0.06, 0.56), (-0.52, 0.52, 0), dark, body, bevel=0.02)
for s in (-1, 1):
    box('tunnel_side%d' % s, (1.85, 0.36, 0.02), (-0.52, 0.36, s * 0.27), dark, body)
    box('running_board%d' % s, (1.1, 0.025, 0.22), (-0.25, 0.30, s * 0.40), alu, body)
    box('board_edge%d' % s, (1.1, 0.04, 0.02), (-0.25, 0.31, s * 0.51), dark, body)
# the track: a belt round front and rear wheels, with its lugs
for i in range(24):
    x = -1.40 + i * 0.075
    box('lug_bottom%d' % i, (0.04, 0.035, 0.38), (x, 0.03, 0), rubber, body)
box('track_bottom', (1.75, 0.03, 0.38), (-0.52, 0.06, 0), rubber, body)
box('track_top', (1.6, 0.03, 0.38), (-0.52, 0.42, 0), rubber, body)
for x, r in ((-1.38, 0.18), (0.30, 0.18)):
    cyl('track_end%.2f' % x, r, 0.38, (x, 0.24, 0), rubber, 'z', body, 16)
for x in (-1.0, -0.5, 0.0):
    cyl('bogie%.1f' % x, 0.07, 0.42, (x, 0.12, 0), alu, 'z', body, 12)
box('snowflap', (0.02, 0.22, 0.5), (-1.47, 0.32, 0), dark, body)
box('rear_bumper', (0.06, 0.04, 0.62), (-1.46, 0.56, 0), alu, body)
box('tail_lamp', (0.03, 0.06, 0.24), (-1.44, 0.58, 0), redl, body)
# --- Hood and side panels, headlight, windshield, handlebar
hood = [(0.10, 0.45), (1.00, 0.42), (1.22, 0.55), (1.08, 0.80), (0.70, 0.95), (0.30, 0.98), (0.10, 0.85)]
profile('hood', hood, 0.86, red, body, bevel=0.05)
for s in (-1, 1):
    profile('side_panel%d' % s, [(0.05, 0.36), (0.85, 0.36), (0.95, 0.55), (0.05, 0.70)], 0.03, white, body, zc=s * 0.44, bevel=0.01)
box('headlight', (0.04, 0.08, 0.36), (1.14, 0.68, 0), lamp, body, bevel=0.02, rot=(0, 0, -0.9))
box('windshield', (0.02, 0.36, 0.62), (0.48, 1.10, 0), glassm, body, rot=(0, 0, 0.75))
rod('steer_post', (0.28, 0.85, 0), (0.22, 1.02, 0), 0.025, alu, body)
# the handlebar turns on the steering post's top (ctl_handlebar); the thumb throttle (right) and the brake lever
# (left) ride on it
hb = empty('ctl_handlebar', (0.22, 1.02, 0))
rod('handlebar', (0, 0, -0.38), (0, 0, 0.38), 0.016, alu, hb)
for s in (-1, 1):
    rod('grip%d' % s, (0, 0, s * 0.28), (0, 0, s * 0.38), 0.022, dark, hb)
    box('handguard%d' % s, (0.14, 0.06, 0.08), (0.08, 0.02, s * 0.40), dark, hb, bevel=0.02)
    box('mirror%d' % s, (0.03, 0.06, 0.1), (0.42, 1.18, s * 0.34), dark, body)
box('thumb_throttle', (0.02, 0.05, 0.03), (0.04, -0.01, 0.255), dark, hb)
box('brake_perch', (0.04, 0.04, 0.04), (0, 0.02, -0.25), alu, hb)
rod('brake_lever', (0.03, 0.02, -0.26), (0.06, 0.0, -0.37), 0.008, alu, hb)
empty('mark_grip_L', (0, 0, -0.33), parent=hb)
empty('mark_grip_R', (0, 0, 0.33), parent=hb)
empty('mark_throttle', (0.04, -0.01, 0.255), parent=hb)
empty('mark_brake', (0.06, 0.0, -0.34), parent=hb)
box('gauge', (0.08, 0.05, 0.14), (0.32, 1.05, 0), dark, body, rot=(0, 0, 0.6))
# --- Seat: a long padded saddle over the tunnel (top at the drawn seat, 0.69 m), with a rear rack
box('seat_pad', (1.05, 0.15, 0.46), (-0.48, 0.615, 0), seatm, body, bevel=0.06)
box('seat_side', (1.0, 0.04, 0.48), (-0.48, 0.555, 0), red, body)
rod('rack_l', (-1.0, 0.72, -0.22), (-1.4, 0.72, -0.22), 0.015, alu, body)
rod('rack_r', (-1.0, 0.72, 0.22), (-1.4, 0.72, 0.22), 0.015, alu, body)
rod('rack_b', (-1.4, 0.72, -0.22), (-1.4, 0.72, 0.22), 0.015, alu, body)
for x in (-1.0, -1.4):
    for s in (-1, 1):
        rod('rack_leg%.1f_%d' % (x, s), (x, 0.55, s * 0.22), (x, 0.72, s * 0.22), 0.012, alu, body)

SX, CUSH, BOARD = -0.2, 0.69, 0.3125
empty('seat', (SX, CUSH - 0.3 / U, 0))
# anchors for his body: H-point, eyes, feet on the running boards' foot wells, the step-on point
empty('mark_hpoint', (SX - 0.1, CUSH + 0.1, 0))
empty('mark_eye', (SX - 0.03, CUSH + 0.82, 0))
for s, nm in ((-1, 'L'), (1, 'R')):
    empty('mark_foot_' + nm, (0.05, BOARD, s * 0.40))
empty('mark_step_1', (-0.35, BOARD, -0.40))
bpy.context.view_layer.update()
assert_apart('handlebar', [m.name for m in meshes_of('ctl_handlebar')], ['hood', 'windshield', 'gauge', 'mirror-1', 'mirror1'])   # (it sits on the steering post)
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/snowmobile.glb')))
render('/tmp/claude-0/s/295402358821/scratchpad/renders/snowmobile.png', views=('front3q', 'side'))
