# Casting notice board: an 8 x 4 ft cork board (2.44 x 1.22 m of cork, est., the common large size) in a 40 mm oak frame,
# 2.52 x 1.30 m over all, 40 mm deep, hung on the lobby wall. Front toward +y in Blender (-z in the game); its back on y = 0, bottom on z = 0.
# Twelve brass push pins (3 rows x 4) hold the notices, which the game lays on it (letter size, one per role).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
cork = mat('cork', (0.69, 0.53, 0.37), rough=0.95)
oak = mat('oak', (0.55, 0.38, 0.22), rough=0.6)
brass = mat('pin', (0.85, 0.66, 0.25), metal=1.0, rough=0.3)
W, H, D, F = 2.52, 1.30, 0.04, 0.04
box((W - 2 * F, 0.025, H - 2 * F), loc=(0, 0.0125, H / 2), m=cork)
for (sx, sz, cx, cz) in [(W, F, 0, F / 2), (W, F, 0, H - F / 2), (F, H, -W / 2 + F / 2, H / 2), (F, H, W / 2 - F / 2, H / 2)]:
    box((sx, D, sz), loc=(cx, D / 2, cz), m=oak, bevel=0.004)
# the pins: columns 0.6 m apart, rows 0.38 m apart (the notice tops)
for r in range(3):
    for c in range(4):
        x, z = (c - 1.5) * 0.6, H - 0.17 - r * 0.38
        cyl(0.005, 0.012, loc=(x, 0.031, z), m=brass, rot=(math.pi / 2, 0, 0), verts=10)
        sphere(0.007, loc=(x, 0.04, z), m=brass, seg=10, rings=6)
export('casting-board')
