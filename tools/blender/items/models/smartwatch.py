# Smartwatch lying flat with its strap open: 0.24 m end to end, 44 mm case, 11 mm thick.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
case = mat('case', (0.2, 0.2, 0.22), metal=0.8, rough=0.3)
glass = mat('screen', (0.05, 0.08, 0.15), metal=0.3, rough=0.05)
strap = mat('strap', (0.15, 0.3, 0.4), rough=0.7)
box((0.038, 0.044, 0.011), loc=(0, 0, 0.0055), m=case, bevel=0.006)
box((0.032, 0.038, 0.001), loc=(0, 0, 0.0112), m=glass, bevel=0.0004)
cyl(0.003, 0.004, loc=(0.021, 0.008, 0.0065), m=case, rot=(0, math.pi / 2, 0), verts=10)
for s in (-1, 1):
    box((0.022, 0.1, 0.003), loc=(0, s * 0.072, 0.0015), m=strap, bevel=0.001)
for k in range(5):
    cyl(0.0012, 0.004, loc=(0, -0.08 - k * 0.008, 0.002), m=mat('hole', (0.05, 0.05, 0.05)), verts=6)
export('smartwatch')
