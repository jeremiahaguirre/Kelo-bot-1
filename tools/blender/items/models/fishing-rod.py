# 2.1 m spinning rod with a reel, lying on the ground: cork handle, tapering blank, line guides.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
blank = mat('blank', (0.12, 0.14, 0.2), rough=0.3)
cork = mat('cork', (0.78, 0.6, 0.4), rough=0.9)
metal = mat('reel', (0.6, 0.6, 0.62), metal=1.0, rough=0.35)
black = mat('black', (0.06, 0.06, 0.07), rough=0.5)
z = 0.012
strut((-1.05, 0, z), (-0.62, 0, z), 0.012, cork, verts=12)
strut((-0.62, 0, z), (1.05, 0, z), 0.007, blank, r2=0.0015, verts=8)
box((0.06, 0.016, 0.02), loc=(-0.8, 0, z), m=black)  # reel seat
# spinning reel hanging below the rod (on its side here), spool along the rod
strut((-0.8, 0, z), (-0.8, -0.06, z), 0.004, metal)
cyl(0.025, 0.05, loc=(-0.8, -0.085, z + 0.012), m=metal, rot=(0, math.pi / 2, 0), verts=16)
cyl(0.02, 0.025, loc=(-0.76, -0.085, z + 0.012), m=black, rot=(0, math.pi / 2, 0), verts=14)
strut((-0.82, -0.085, z + 0.012), (-0.82, -0.12, z + 0.012), 0.003, metal)
# line guides, getting smaller toward the tip
for i, x in enumerate((-0.45, -0.15, 0.15, 0.42, 0.66, 0.86, 1.0)):
    r = 0.014 * (1 - i / 9)
    torus(r, 0.0015, loc=(x, -r - 0.006, z), m=metal, rot=(0, math.pi / 2, 0), maj=10, mn=4)
export('fishing-rod')
