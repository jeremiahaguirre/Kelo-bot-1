# Bow rake: 0.40 m steel head with 14 teeth 0.065 m long hung on two bows, 1.5 m ash handle; 1.60 m overall (est. from common
# catalogue sizes). Handle up +Z, teeth to +Y.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.16, 0.2, 0.19), metal=0.8, rough=0.5)
wood = mat('ash', (0.78, 0.6, 0.38), rough=0.7)
grip = mat('grip', (0.12, 0.4, 0.2), rough=0.8)
box((0.4, 0.012, 0.014), loc=(0, 0, 0.012), m=steel, bevel=0.002)
for k in range(14):
    x = -0.194 + 0.388 * k / 13
    cyl(0.0035, 0.065, loc=(x, 0.036, 0.012), m=steel, rot=(-math.pi / 2, 0, 0), verts=6, r2=0.0015)
for s in (-1, 1):
    pts = [(s * 0.195, 0, 0.014), (s * 0.19, 0, 0.07), (s * 0.13, 0, 0.12), (s * 0.05, 0, 0.14), (0, 0, 0.17)]
    for a, b in zip(pts, pts[1:]): strut(a, b, 0.004, steel)
cyl(0.018, 0.12, loc=(0, 0, 0.2), m=steel, verts=12, r2=0.016)
cyl(0.015, 1.36, loc=(0, 0, 0.9), m=wood, verts=14)
cyl(0.017, 0.16, loc=(0, 0, 1.52), m=grip, verts=14)
export('garden-rake')
