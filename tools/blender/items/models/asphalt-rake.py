# Asphalt rake (lute): 0.61 m (24 in) magnesium head, teeth on one edge and a straight edge on the other, 1.83 m (72 in)
# handle; 1.86 m overall. Head and handle are common catalogue sizes, sections est. Handle up +Z, teeth to +Y.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
alu = mat('alu', (0.7, 0.71, 0.72), metal=0.85, rough=0.45)
tar = mat('tar', (0.05, 0.05, 0.055), rough=0.7)
wood = mat('ash', (0.78, 0.6, 0.38), rough=0.7)
box((0.61, 0.1, 0.008), loc=(0, 0, 0.012), m=alu, bevel=0.002)
box((0.61, 0.006, 0.02), loc=(0, -0.049, 0.012), m=alu)
for k in range(17):
    x = -0.29 + 0.58 * k / 16
    box((0.014, 0.035, 0.008), loc=(x, 0.066, 0.012), m=tar)
cyl(0.02, 0.16, loc=(0, 0, 0.1), m=alu, verts=14, r2=0.017)
cyl(0.0155, 1.68, loc=(0, 0, 1.02), m=wood, verts=14)
for s in (-1, 1): strut((s * 0.17, 0, 0.02), (0, 0, 0.24), 0.006, alu)
export('asphalt-rake')
