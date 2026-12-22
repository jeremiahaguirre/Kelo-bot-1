# Vehicle keys: a TOY43 key (Silca: blade 45.5 x 8.2 mm, lsc.com.au), its moulded head, a remote fob (est. 58 x 34 x 13 mm)
# and a 32 mm split ring: 0.13 m laid out.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.78, 0.78, 0.8), metal=1.0, rough=0.28)
black = mat('plastic', (0.06, 0.06, 0.07), rough=0.45)
grey = mat('button', (0.35, 0.36, 0.38), rough=0.5)
red = mat('panic', (0.7, 0.08, 0.06), rough=0.5)
torus(0.0155, 0.0009, loc=(0, 0, 0.0022), m=steel, maj=28, mn=6); torus(0.0155, 0.0009, loc=(0, 0, 0.0036), m=steel, maj=28, mn=6)
# the key: head to blade, the cuts along one edge
box((0.034, 0.03, 0.008), loc=(0.0275, 0, 0.004), m=black, bevel=0.003)
pts = [(0.044, -0.0041), (0.0835, -0.0041), (0.0895, 0), (0.0855, 0.0041), (0.081, 0.0022), (0.076, 0.0036), (0.071, 0.0014), (0.066, 0.003), (0.061, 0.001), (0.056, 0.0041), (0.044, 0.0041)]
extrude_poly(pts, 0.0022, m=steel, loc=(0, 0, 0.004)); box((0.036, 0.0012, 0.0025), loc=(0.063, -0.001, 0.004), m=black)
# the fob, at an angle on the other side of the ring
o = box((0.052, 0.034, 0.013), loc=(-0.042, 0.006, 0.0065), m=black, rot=(0, 0, -0.15), bevel=0.005)
for i, (x, y) in enumerate(((-0.052, 0.0155), (-0.05, -0.002), (-0.035, 0.012), (-0.033, -0.004))):
    cyl(0.0052, 0.0014, loc=(x, y, 0.0134), m=red if i == 3 else grey, verts=14)
strut((-0.0155, 0.001, 0.0035), (-0.018, 0.002, 0.005), 0.0022, steel)
export('car-keys')
