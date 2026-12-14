# Pea whistle on a lanyard ring: 55 mm long.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
orange = mat('plastic', (0.97, 0.45, 0.1), rough=0.35)
black = mat('slot', (0.05, 0.05, 0.05), rough=0.5)
steel = mat('ring', (0.7, 0.7, 0.72), metal=1.0, rough=0.3)
cyl(0.012, 0.022, loc=(0.0, 0, 0.012), m=orange, rot=(math.pi / 2, 0, 0), verts=18)    # barrel
box((0.03, 0.018, 0.012), loc=(0.022, 0, 0.018), m=orange, bevel=0.002)              # mouthpiece
box((0.004, 0.014, 0.004), loc=(0.006, 0, 0.0245), m=black)                          # air slot
torus(0.007, 0.0012, loc=(-0.016, 0, 0.014), m=steel, rot=(math.pi / 2, 0, 0), maj=12, mn=4)
export('whistle')
