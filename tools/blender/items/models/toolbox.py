# Steel cantilever toolbox: 0.5 x 0.22 x 0.24 m (to the top of the handle), red with a latch.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
red = mat('paint', (0.78, 0.1, 0.08), metal=0.6, rough=0.4)
steel = mat('steel', (0.7, 0.7, 0.72), metal=1.0, rough=0.3)
black = mat('grip', (0.08, 0.08, 0.09), rough=0.7)
box((0.5, 0.22, 0.16), loc=(0, 0, 0.08), m=red, bevel=0.006)
o = box((0.5, 0.22, 0.04), loc=(0, 0, 0.18), m=red, bevel=0.006)
for v in o.data.vertices:  # a slightly peaked lid
    if v.co.z > 0.19: v.co.y *= 0.7
box((0.505, 0.225, 0.008), loc=(0, 0, 0.16), m=steel)  # lid seam
for s in (-1, 1):
    box((0.03, 0.012, 0.04), loc=(s * 0.18, -0.112, 0.155), m=steel, bevel=0.002)  # latches
    strut((s * 0.12, 0, 0.2), (s * 0.12, 0, 0.225), 0.006, steel)
strut((-0.12, 0, 0.228), (0.12, 0, 0.228), 0.012, black, verts=10)
export('toolbox')
