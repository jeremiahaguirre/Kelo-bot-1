# The low-loader's trailer with its telescopic well (js/lowloader.js lowloaderModel; the tractor stays the drawn one).
# blender -b --python tools/blender/vehicles/lowloader.py  ->  assets/models/vehicles/lowloader.glb
#
# Sizes (metres; 1.6 units a metre), the drawn model's own: the kingpin 0.6 m behind the tractor's origin ('trailer'
# turns there), the gooseneck over the fifth wheel, the well 0.85 m up and 2.6 m wide from x -2.6 to -11.6 (9.0 m).
# The well is telescopic, as on the lowbeds that carry tracked crushers and screens (Faymonville MegaMAX, double
# extendable, faymonville.com: a 6.85 m well out to 17.45 m on two stages of 5.5 and 5.1 m). Here two stages of 5.0 m
# (est.: the most that nests under the 5.0 m fixed well) slide back from the split line at x -7.6: 'deck_ext1' on
# the trailer and 'deck_ext2' on it, each with a filler deck that lies under the one before it when closed. The rear
# section rides on deck_ext2: the rear deck, the three-axle bogie's fenders (the axles stay the drawn ones), the
# lamps and the ramps ('ramps', hinged at the back of the deck, folded up 1.35 rad at rest). Opened right out the
# well is 19.0 m: the 18.7 m screen plant (Chieftain 2100X) fits.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *

KP, FRONT, SPLIT, REAR, DY, STAGE, RAMP_LEN, RAMP_UP = -0.6, -2.6, -7.6, -11.6, 0.85, 5.0, 2.6, -1.35

reset()
paint = mat('paint_trailer', 0x30343b, metal=0.35, rough=0.5)
steel = mat('steel', 0x6b7179, metal=0.7, rough=0.45)
iron = mat('iron', 0x2c2f33, metal=0.5, rough=0.65)
tread = mat('deck_tread', 0x4a4e55, metal=0.6, rough=0.7)
black = mat('black', 0x141619, rough=0.7)
red = mat('lamp_red', 0xff2414, rough=0.3, emit=0xff2414, emit_strength=0.4)
reflect = mat('reflector', 0xffb020, rough=0.3)

trailer = empty('trailer', (KP, 0, 0))
k = lambda x: x - KP

def well(name, parent, x0, x1, kx, y0=0.0):
    L, c = x0 - x1, kx((x0 + x1) / 2)
    box(name + '_plate', (L, 0.2, 2.6), (c, DY - 0.1 + y0, 0), paint, parent, bevel=0.02)
    box(name + '_tread', (L - 0.1, 0.02, 2.4), (c, DY + 0.01 + y0, 0), tread, parent)
    for s in (-1, 1):
        box(name + '_edge%d' % s, (L, 0.32, 0.1), (c, DY - 0.12 + y0, s * 1.25), paint, parent, bevel=0.015)
        box(name + '_reflect%d' % s, (L - 0.4, 0.06, 0.01), (c, DY - 0.12 + y0, s * 1.305), reflect, parent)

# the gooseneck over the fifth wheel, down to the deck
box('neck_top', (2.2, 0.5, 2.5), (k(-1.4), 1.55, 0), paint, trailer, bevel=0.03)
profile('neck_drop', [(k(-0.3), 1.3), (k(-2.4), 1.3), (k(-2.7), 0.75), (k(-2.7), 0.55), (k(-2.3), 1.05), (k(-0.3), 1.05)], 2.5, paint, trailer)
cyl('kingpin', 0.045, 0.1, (0, 1.25, 0), steel, 'y', trailer, 12)
well('fixed', trailer, FRONT, SPLIT, k)
for s in (-1, 1):
    for i in range(2):
        box('anchor%d_%d' % (s, i), (0.12, 0.06, 0.12), (k(FRONT - 0.6 - i * 2.6), DY + 0.03, s * 1.18), iron, trailer)
    box('telescope_pin%d' % s, (0.08, 0.08, 0.14), (k(SPLIT + 0.3), DY - 0.12, s * 1.33), steel, trailer)
cyl('winch_drum', 0.18, 0.7, (k(FRONT - 0.3), DY + 0.3, 0), steel, 'z', trailer, 16)
box('winch_frame', (0.3, 0.4, 0.9), (k(FRONT - 0.3), DY + 0.2, 0), black, trailer)

# the telescope's two stages, on the split line
e1 = empty('deck_ext1', (k(SPLIT), 0, 0), parent=trailer)
e2 = empty('deck_ext2', (0, 0, 0), parent=e1)
r = lambda x: x - SPLIT
def filler(name, parent, y0, w):
    box(name + '_plate', (STAGE, 0.16, w), (STAGE / 2, DY - 0.09 + y0, 0), paint, parent)
    box(name + '_tread', (STAGE - 0.1, 0.02, w - 0.2), (STAGE / 2, DY - 0.005 + y0, 0), tread, parent)
    for s in (-1, 1):
        box(name + '_beam%d' % s, (STAGE, 0.2, 0.12), (STAGE / 2, DY - 0.24 + y0, s * (w / 2 - 0.3)), steel, parent)
filler('stage1', e1, -0.02, 2.5)
filler('stage2', e2, -0.04, 2.4)
well('rear', e2, SPLIT, REAR, r)
for s in (-1, 1):
    for i in range(2, 4):
        box('anchor%d_%d' % (s, i), (0.12, 0.06, 0.12), (r(FRONT - 0.6 - i * 2.6), DY + 0.03, s * 1.18), iron, e2)
    box('fender%d' % s, (3.4, 0.08, 0.5), (r(-9.65), 1.12, s * 1.1), steel, e2, bevel=0.02)
    box('lamp%d' % s, (0.04, 0.16, 0.28), (r(REAR) - 0.02, DY - 0.1, s * 1.0), red, e2)
box('rear_bar', (0.06, 0.12, 2.2), (r(REAR) - 0.03, DY - 0.22, 0), reflect, e2)

# the ramps on their hinge at the back of the deck
ramps = empty('ramps', (r(REAR), DY, 0), parent=e2, rz=RAMP_UP)
for s in (-1, 1):
    box('ramp%d' % s, (RAMP_LEN, 0.08, 0.6), (-RAMP_LEN / 2, 0, s * 0.75), steel, ramps)
    for i in range(1, 8):
        box('ramp%d_cleat%d' % (s, i), (0.04, 0.05, 0.6), (-i * RAMP_LEN / 8, 0.05, s * 0.75), iron, ramps)

export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/lowloader.glb')))
