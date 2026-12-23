# Outside feed hopper on the wall of a hen house (galvanised, about 25 kg of mash: 0.50 m wide, 0.36 m deep, est.): filled from outside through the open slot under its rain hood, the
# feed slides through the wall to the trough inside. Its back is at y 0, against the wall; the lip of the slot is 1.00 m over its foot.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
galv = mat('galv', (0.62, 0.64, 0.65), metal=0.7, rough=0.42)
dark = mat('seam', (0.36, 0.38, 0.40), metal=0.6, rough=0.5)
mash = mat('mash', (0.66, 0.50, 0.27), rough=0.95)
W, D, T = 0.50, 0.36, 0.008
# side cheeks: slanted floor from the lip down to the wall
side = [(0, 0.35), (-0.10, 0.35), (-D, 0.72), (-D, 1.00), (0, 1.22)]
for s in (-1, 1):
    o = extrude_poly(side, T, m=galv, loc=(s * (W / 2) - (T / 2), 0, 0), rot=(math.pi / 2, 0, math.pi / 2))
L = math.hypot(D - 0.10, 0.37)
box((W, L, T), loc=(0, -(D + 0.10) / 2, 0.535), m=galv, rot=(-math.atan2(0.37, D - 0.10), 0, 0))
box((W, 0.10, T), loc=(0, -0.05, 0.35), m=galv)
box((W, T, 0.28), loc=(0, -D, 0.86), m=galv)
cyl(0.009, W + 0.02, loc=(0, -D, 1.00), m=dark, rot=(0, math.pi / 2, 0), verts=8)
box((W, T, 0.87), loc=(0, -T / 2, 0.785), m=galv)
box((W - 0.02, D - 0.03, 0.02), loc=(0, -D / 2, 0.88), m=mash)
# the hood, on the wall above the slot
box((W + 0.10, 0.26, T), loc=(0, -0.12, 1.50), m=galv, rot=(0.30, 0, 0), bevel=0.002)
for s in (-1, 1):
    strut((s * W / 2, -0.004, 1.32), (s * W / 2, -0.20, 1.475), 0.006, m=dark)
    box((0.03, 0.012, 0.95), loc=(s * (W / 2 + 0.012), -0.006, 0.80), m=dark)
export('hen-hopper')
