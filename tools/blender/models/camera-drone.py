# Pocket camera drone, arms out: 0.2 x 0.17 m, 0.06 m tall, with a gimbal camera under the nose.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
grey = mat('shell', (0.35, 0.36, 0.38), rough=0.45)
dark = mat('dark', (0.08, 0.08, 0.09), rough=0.5)
glass = mat('lens', (0.1, 0.15, 0.25), metal=0.5, rough=0.05)
prop = mat('props', (0.55, 0.56, 0.6), rough=0.5, alpha=0.55)
o = box((0.1, 0.06, 0.035), loc=(0, 0, 0.035), m=grey, bevel=0.01)
for (sx, sy) in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
    end = (sx * 0.07, sy * 0.06, 0.04)
    strut((sx * 0.03, sy * 0.02, 0.035), end, 0.006, grey, verts=8)
    cyl(0.009, 0.015, loc=(end[0], end[1], 0.048), m=dark, verts=10)
    cyl(0.036, 0.0015, loc=(end[0], end[1], 0.056), m=prop, verts=16)
    strut((end[0], end[1], 0.033), (end[0], end[1], 0.0), 0.003, dark, verts=6)  # landing legs
box((0.025, 0.025, 0.02), loc=(0.055, 0, 0.018), m=dark, bevel=0.004)
cyl(0.007, 0.004, loc=(0.068, 0, 0.018), m=glass, rot=(0, math.pi / 2, 0), verts=12)
export('camera-drone')
