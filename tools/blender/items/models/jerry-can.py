# 20 litre steel jerry can: 0.47 m tall, 0.35 m long, 0.165 m thick, three handles and a spout cap.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
paint = mat('paint', (0.2, 0.42, 0.2), metal=0.5, rough=0.5)
steel = mat('cap', (0.6, 0.6, 0.6), metal=1.0, rough=0.4)
o = box((0.35, 0.165, 0.42), loc=(0, 0, 0.21), m=paint, bevel=0.015)
# the X-pressings on the side faces
for s in (-1, 1):
    for r in (0.88, -0.88):
        b = box((0.42, 0.006, 0.03), loc=(0, s * 0.083, 0.2), m=paint, rot=(0, r, 0))
# three handles across the top
for x in (-0.09, 0.0, 0.09):
    strut((x - 0.02, 0, 0.42), (x - 0.02, 0, 0.465), 0.008, paint)
    strut((x + 0.02, 0, 0.42), (x + 0.02, 0, 0.465), 0.008, paint)
    strut((x - 0.02, 0, 0.465), (x + 0.02, 0, 0.465), 0.008, paint)
# spout at the front corner
o = cyl(0.025, 0.05, loc=(0.15, 0, 0.44), m=steel, verts=12, rot=(0, 0.6, 0))
export('jerry-can')
