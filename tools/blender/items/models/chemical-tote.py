# 115 L crop-protection tote: 0.6 x 0.5 x 0.66 m (est. from its 115 L; no published size found), white HDPE with a hooped
# top, a cap, a valve and a green label, on its moulded feet.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
white = mat('hdpe', (0.9, 0.91, 0.88), rough=0.45)
green = mat('label', (0.12, 0.45, 0.2), rough=0.6)
black = mat('cap', (0.08, 0.08, 0.09), rough=0.5)
yellow = mat('warn', (0.95, 0.78, 0.1), rough=0.6)
box((0.6, 0.5, 0.5), loc=(0, 0, 0.31), m=white, bevel=0.045)
for x in (-0.2, 0.2): box((0.12, 0.48, 0.07), loc=(x, 0, 0.035), m=white, bevel=0.01)
for z in (0.17, 0.45): box((0.606, 0.506, 0.022), loc=(0, 0, z), m=white, bevel=0.01)
box((0.42, 0.36, 0.05), loc=(0, 0, 0.575), m=white, bevel=0.02)
cyl(0.075, 0.045, loc=(0, 0, 0.62), m=black, verts=20); cyl(0.02, 0.02, loc=(0, 0, 0.65), m=black, verts=12)
for s in (-1, 1): strut((s * 0.2, -0.15, 0.6), (s * 0.2, 0.15, 0.6), 0.016, white); [strut((s * 0.2, t * 0.15, 0.57), (s * 0.2, t * 0.15, 0.6), 0.016, white) for t in (-1, 1)]
box((0.36, 0.003, 0.2), loc=(0, -0.2515, 0.31), m=green); box((0.3, 0.003, 0.05), loc=(0, -0.2535, 0.35), m=white); box((0.055, 0.003, 0.055), loc=(0.11, -0.2535, 0.265), m=yellow, rot=(0, math.pi / 4, 0))
export('chemical-tote')
