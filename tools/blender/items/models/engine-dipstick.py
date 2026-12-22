# Heavy-duty engine dipstick: 0.6 m (est.), flat steel blade with the hash marks, looped yellow pull at the top.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('blade', (0.76, 0.77, 0.79), metal=1.0, rough=0.3)
yellow = mat('pull', (0.95, 0.72, 0.06), rough=0.45)
dark = mat('mark', (0.12, 0.12, 0.13), rough=0.6); oil = mat('oil', (0.16, 0.09, 0.03), rough=0.12)
box((0.006, 0.0014, 0.55), loc=(0, 0, 0.275), m=steel); box((0.0062, 0.0018, 0.045), loc=(0, 0, 0.0235), m=oil)
for z in (0.03, 0.055): box((0.0064, 0.002, 0.0015), loc=(0, 0, z), m=dark)
cyl(0.0085, 0.022, loc=(0, 0, 0.545), m=yellow, verts=14); torus(0.018, 0.0042, loc=(0, 0, 0.5775), m=yellow, rot=(math.pi / 2, 0, 0), maj=22, mn=8)
export('engine-dipstick')
