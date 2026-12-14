# Small picnic cooler: 0.45 x 0.3 x 0.32 m, blue body, white lid, swing handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
blue = mat('body', (0.1, 0.4, 0.8), rough=0.45)
white = mat('lid', (0.95, 0.95, 0.93), rough=0.4)
grey = mat('handle', (0.6, 0.62, 0.65), rough=0.5)
o = box((0.45, 0.3, 0.25), loc=(0, 0, 0.125), m=blue, bevel=0.02)
for v in o.data.vertices:
    v.co.x *= 1 - 0.05 * (1 - v.co.z / 0.25); v.co.y *= 1 - 0.06 * (1 - v.co.z / 0.25)
box((0.46, 0.31, 0.05), loc=(0, 0, 0.275), m=white, bevel=0.015)
# swing handle over the lid
strut((-0.2, 0, 0.2), (-0.2, 0, 0.3), 0.008, grey)
strut((0.2, 0, 0.2), (0.2, 0, 0.3), 0.008, grey)
strut((-0.2, 0, 0.31), (0.2, 0, 0.31), 0.011, grey, verts=10)
export('cooler')
