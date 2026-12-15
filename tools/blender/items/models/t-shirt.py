# Folded cotton T-shirt: 0.3 x 0.23 m, 30 mm thick, with a printed logo.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
cot = mat('cotton', (0.2, 0.55, 0.75), rough=1.0)
prt = mat('print', (0.98, 0.9, 0.35), rough=0.9)
o = box((0.23, 0.3, 0.03), loc=(0, 0, 0.015), m=cot, bevel=0.008)
box((0.12, 0.045, 0.008), loc=(0, 0.13, 0.032), m=cot, bevel=0.003)  # folded collar
cyl(0.035, 0.002, loc=(0, 0.02, 0.0305), m=prt, verts=16)
box((0.1, 0.015, 0.001), loc=(0, -0.04, 0.0305), m=prt)
export('t-shirt')
