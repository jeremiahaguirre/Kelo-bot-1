# Big striped beach towel, rolled up: 0.75 m long, 0.16 m across the roll.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
cols = [mat('t1', (0.95, 0.45, 0.15), rough=1.0), mat('t2', (0.97, 0.95, 0.88), rough=1.0), mat('t3', (0.15, 0.55, 0.75), rough=1.0)]
rot = (0, math.pi / 2, 0)   # (across: he carries it by its ends)
n = 9
for i in range(n):
    x = -0.375 + 0.75 * (i + 0.5) / n
    cyl(0.08, 0.75 / n * 1.001, loc=(x, 0, 0.08), m=cols[i % 3], rot=rot, verts=20)
# the spiral end: a lip where the outer layer finishes
for s in (-1, 1):
    torus(0.05, 0.012, loc=(s * 0.376, 0, 0.08), m=cols[1], rot=rot, maj=16, mn=5)
    torus(0.022, 0.01, loc=(s * 0.376, 0, 0.08), m=cols[0], rot=rot, maj=12, mn=5)
export('beach-towel')
