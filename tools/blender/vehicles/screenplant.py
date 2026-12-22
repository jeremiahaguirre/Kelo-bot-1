# The quarry's tracked three-deck screen (js/quarryplant.js quarryScreenModel, QP_SCREEN).
# blender -b --python tools/blender/vehicles/screenplant.py  ->  assets/models/vehicles/screenplant.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Powerscreen Chieftain 2100X, three decks (Stevens Group dealer
# page): 18.7 m long, 3.0 m wide, 3.47 m high in transport. Here the main frame and screen box are that machine's
# (decks 6.1 x 1.5 m, the "2100" size), with short tail and side conveyors out that feed the quarry's three radial
# stackers (js/quarry.js); feed hopper at +x. Pivots shared with the drawn model: the screen box ('deck') at
# (0.8, 2.2), tilted 0.3 rad; the three conveyors on their hinges ('conv_tail' at (-3.0, 1.3, 0), 'conv_mid' at
# (-0.8, 1.2, 1.0), 'conv_fines' at (-0.8, 1.2, -1.0)), each turned about the vertical (its rest yaw) and pitched up
# inside. Folded for the road (js/quarryplant.js quarryScreenFold) the side conveyors swing back along the frame and the
# machine is the Chieftain's 3.0 m transport width.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *

reset()
yellow = mat('paint_yellow', 0xe7a417, metal=0.15, rough=0.42)
dark = mat('dark', 0x2a2d31, rough=0.75)
steel = mat('steel', 0x6b7280, metal=0.65, rough=0.42)
mesh_m = mat('screen_mesh', 0x9aa0a6, metal=0.7, rough=0.5)
belt = mat('belt', 0x18191b, rough=0.9)
rubber = mat('track', 0x151618, rough=0.9)
lamp = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.5)
body = empty('body')

for s in (-1, 1):
    z = s * 1.2
    box('track_frame%d' % s, (3.8, 0.4, 0.4), (-1.5, 0.42, z), dark, body, bevel=0.05)
    for x in (-3.25, 0.25):
        cyl('track_wheel%d_%.1f' % (s, x), 0.35, 0.4, (x, 0.4, z), steel, 'z', body, 18)
    for i in range(12):
        box('shoe_top%d_%d' % (s, i), (0.28, 0.05, 0.45), (-3.2 + i * 0.3, 0.76, z), rubber, body)
        box('shoe_bot%d_%d' % (s, i), (0.28, 0.06, 0.45), (-3.2 + i * 0.3, 0.03, z), rubber, body)
box('main_frame', (15.0, 0.5, 2.0), (-0.5, 1.05, 0), yellow, body, bevel=0.04)
# feed hopper and belt feeder up to the screen box
hop = [(4.8, 3.3), (8.2, 3.3), (7.8, 1.9), (5.2, 1.9)]
for s in (-1, 1):
    profile('hopper_side%d' % s, hop, 0.08, yellow, body, zc=s * 1.45)
box('hopper_front', (0.08, 1.4, 2.9), (8.0, 2.6, 0), yellow, body, rot=(0, 0, 0.3))
x0, y0, x1, y1 = 6.5, 1.6, 3.6, 3.0
L = math.hypot(x1 - x0, y1 - y0)
fd = empty('feeder', (x0, y0, 0), parent=body, rz=math.atan2(y1 - y0, x1 - x0))
box('feeder_belt', (L, 0.06, 1.2), (L / 2, 0.1, 0), belt, fd)
for s in (-1, 1):
    box('feeder_side%d' % s, (L, 0.3, 0.06), (L / 2, 0.0, s * 0.65), yellow, fd)
flatten(fd, body)
# power unit, walkway, beacon
box('power_unit', (2.2, 1.6, 2.4), (-6.2, 2.0, 0), yellow, body, bevel=0.08)
for i in range(5):
    box('louvre%d' % i, (0.8, 0.03, 0.01), (-6.5, 1.6 + i * 0.18, 1.205), dark, body)
cyl('beacon', 0.08, 0.14, (-5.5, 2.9, -0.9), lamp, 'y', body, 10)
for s in (-1, 1):
    box('walkway%d' % s, (6.0, 0.04, 0.5), (0.8, 1.6, s * 1.35), steel, body)
    rod('rail%d' % s, (-2.2, 2.6, s * 1.58), (3.8, 2.6, s * 1.58), 0.025, yellow, body, 8)
# springs under the screen box
for x in (-1.6, 3.0):
    for s in (-1, 1):
        cyl('spring%.1f_%d' % (x, s), 0.12, 0.5, (x, 1.55, s * 0.85), steel, 'y', body, 10)
# the short tail conveyor and the side conveyors (to the radial stackers)
def conveyor(name, a, b, w=0.8):
    L = math.dist(a, b)
    yaw = math.atan2(-(b[2] - a[2]), b[0] - a[0]); pitch = math.atan2(b[1] - a[1], math.hypot(b[0] - a[0], b[2] - a[2]))
    # (a moving part: its node on the hinge, turned about the vertical; the belt pitched up inside it)
    e = empty(name, a, ry=yaw)
    e2 = empty(name + '_pitch', (0, 0, 0), parent=e, rz=pitch)
    box(name + '_belt', (L, 0.06, w), (L / 2, 0.08, 0), belt, e2)
    for s in (-1, 1):
        box(name + '_side%d' % s, (L, 0.22, 0.06), (L / 2, -0.04, s * (w / 2 + 0.05)), yellow, e2)
    cyl(name + '_head', 0.2, w + 0.1, (L, 0.05, 0), dark, 'z', e2, 12)
    flatten(e2, e)
conveyor('conv_tail', (-3.0, 1.3, 0), (-7.5, 3.2, 0))
conveyor('conv_mid', (-0.8, 1.2, 1.0), (-0.8, 3.0, 5.0))
conveyor('conv_fines', (-0.8, 1.2, -1.0), (-0.8, 3.0, -5.0))
# --- The screen box on its pivot: three decks of mesh, sides, the vibrator
deck = empty('deck', (0.8, 2.2, 0), rz=0.3)
for i in range(3):
    box('deck%d' % i, (6.1, 0.06, 1.5), (0, 0.45 * (2 - i), 0), mesh_m if i else yellow, deck)
    for k in range(9):
        box('deck_bar%d_%d' % (i, k), (0.04, 0.08, 1.5), (-2.8 + k * 0.7, 0.45 * (2 - i) - 0.05, 0), steel, deck)
for s in (-1, 1):
    box('side%d' % s, (6.3, 1.4, 0.1), (0, 0.45, s * 0.85), yellow, deck, bevel=0.02)
cyl('vibrator', 0.3, 2.0, (0.6, 0.45, 0), dark, 'z', deck, 16)   # the exciter shaft through the box, bearings outside the sides

join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/screenplant.glb')))
render(os.environ.get('RENDER_DIR', '/tmp') + '/screenplant.png', views=('front3q', 'rear3q'))
