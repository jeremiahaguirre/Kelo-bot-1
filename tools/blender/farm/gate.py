# The farm gate: a 1.2 m tube gate hung on two big posts 5 m apart (js/farmland.js farmBuildFence; sizes from the
# FARM_FENCE_* / FARM_GATE_* constants there, 1.6 units a metre: posts +-4.0 u = +-2.5 m, 2.8 u long standing
# 1.625 m, five bars from 0.1875 m to the top wire at 1.1875 m, a 4.75 m leaf). A common 16 ft (4.9 m) steel
# tube field gate, 50 in (1.27 m) tall, hung on 6 in (0.15 m) posts, is the reference.
# The frame: x across the fence, y up, z along it (the hinge post at z -2.5, the latch post at z +2.5).
# blender -b --python tools/blender/farm/gate.py  ->  assets/models/farm/gate.glb
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fkit import *

reset()
wood = mat('post_wood', 0x5a4a38, rough=0.9)
steel = mat('gate_steel', 0x9aa3a8, metal=0.7, rough=0.35)
dark = mat('chain_dark', 0x2b2f33, metal=0.6, rough=0.5)
U = 1.6
HALF_W, POST_LEN, POST_MID = 4.0 / U, 2.8 / U, 1.2 / U
BAR_Y0, TOP, BARS = 0.3 / U, 1.9 / U, 5
STEP = (TOP - BAR_Y0) / (BARS - 1)
L = (2 * 4.0 - 0.4) / U
for side, z in (('hinge', -HALF_W), ('latch', HALF_W)):
    p = empty('post_%s_round' % side, (0, 0, z))
    cyl('post_%s' % side, 0.14 / U, POST_LEN, (0, POST_MID, 0), wood, 'y', p, 14, r2=0.16 / U)
    cyl('post_%s_cap' % side, 0.15 / U, 0.03, (0, POST_MID + POST_LEN / 2 + 0.015, 0), wood, 'y', p, 14)
hinge = empty('hinge', (0, 0, -HALF_W))
leaf = empty('leaf', (0, 0, 0), parent=hinge)
for k in range(BARS):
    cyl('bar%d' % k, 0.035 / U, L, (0, BAR_Y0 + k * STEP, L / 2), steel, 'z', leaf, 10)
up = TOP - BAR_Y0 + 0.1 / U
for zz in (0.05 / U, L - 0.05 / U):
    cyl('upright', 0.04 / U, up, (0, (BAR_Y0 + TOP) / 2, zz), steel, 'y', leaf, 10)
rod('brace', (0, BAR_Y0, 0.05 / U), (0, TOP, L * 0.45), 0.025 / U, steel, leaf, 8)
for y in (BAR_Y0 + 0.05, TOP - 0.05):  # the hinge straps round the post
    box('hinge_strap', (0.06, 0.05, 0.16), (0, y, -0.06), dark, leaf)
box('latch_chain', (0.03, 0.18, 0.03), (0, TOP - 0.15, L + 0.06), dark, leaf)
save('gate')
