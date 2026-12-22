# Landscape rake: 0.61 m (24 in) aluminium head with 24 straight teeth 0.09 m long, two braces, 1.68 m (66 in) handle; 1.70 m
# overall. Head and handle are common catalogue sizes, the tooth and brace sections est. Handle up +Z, teeth to +Y.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
alu = mat('alu', (0.74, 0.76, 0.78), metal=0.9, rough=0.4)
grip = mat('grip', (0.07, 0.08, 0.09), rough=0.85)
box((0.61, 0.012, 0.03), loc=(0, 0, 0.02), m=alu, bevel=0.002)
for k in range(24):
    x = -0.295 + 0.59 * k / 23
    box((0.007, 0.09, 0.004), loc=(x, 0.048, 0.012), m=alu)
cyl(0.0145, 1.5, loc=(0, 0, 0.77), m=alu, verts=14)
cyl(0.017, 0.2, loc=(0, 0, 1.6), m=grip, verts=14)
cyl(0.019, 0.1, loc=(0, 0, 0.09), m=alu, verts=14)
for s in (-1, 1): strut((s * 0.2, 0, 0.035), (0, 0, 0.3), 0.005, alu)
export('landscape-rake')
