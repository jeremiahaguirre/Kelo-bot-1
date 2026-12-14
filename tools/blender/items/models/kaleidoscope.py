# Brass-capped kaleidoscope: tube 0.25 m long, 45 mm across, lying on its side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
tube = mat('tube', (0.45, 0.15, 0.55), rough=0.4)
brass = mat('brass', (0.86, 0.66, 0.3), metal=1.0, rough=0.3)
glass = mat('glass', (0.75, 0.85, 0.95), rough=0.05, alpha=0.6)
bits = [mat('b%d' % i, c, rough=0.3) for i, c in enumerate([(0.9, 0.2, 0.2), (0.2, 0.7, 0.3), (0.95, 0.8, 0.1), (0.2, 0.4, 0.95)])]
rot = (0, math.pi / 2, 0)
cyl(0.0225, 0.2, loc=(0, 0, 0.0225), m=tube, rot=rot, verts=16)
cyl(0.025, 0.03, loc=(0.11, 0, 0.0245), m=brass, rot=rot, verts=16)   # object chamber
cyl(0.021, 0.002, loc=(0.126, 0, 0.0245), m=glass, rot=rot, verts=16)
for i, b in enumerate(bits):
    sphere(0.004, loc=(0.124, 0.008 * math.cos(i * 1.6), 0.0245 + 0.008 * math.sin(i * 1.6)), m=b, seg=6, rings=3)
cyl(0.0235, 0.02, loc=(-0.11, 0, 0.0235), m=brass, rot=rot, verts=16)  # eyepiece
cyl(0.005, 0.002, loc=(-0.121, 0, 0.0235), m=mat('eye', (0.05, 0.05, 0.05)), rot=rot, verts=10)
for x in (-0.05, 0.05):
    torus(0.0228, 0.0015, loc=(x, 0, 0.0225), m=brass, rot=rot, maj=16, mn=4)
export('kaleidoscope')
