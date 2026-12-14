# Set of three juggling balls, 68 mm each, in a little pile.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
r = 0.034
cols = [(0.9, 0.15, 0.15), (0.15, 0.45, 0.9), (0.98, 0.8, 0.1)]
pos = [(-0.036, -0.02, r), (0.036, -0.02, r), (0.0, 0.042, r)]
for i, (p, c) in enumerate(zip(pos, cols)):
    sphere(r, loc=p, m=mat('ball%d' % i, c, rough=0.85), seg=16, rings=10)
    # panel seams
    pass  # torus(r * 1.0, 0.0025, loc=p, m=mat('seam', (0.95, 0.95, 0.95), rough=0.8), rot=(math.pi / 2, 0, i), maj=20, mn=4)
export('juggling-balls')
