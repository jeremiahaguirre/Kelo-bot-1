# Garden hoe: 0.16 x 0.11 m steel blade on a swan neck, 1.4 m ash handle; 1.50 m overall (est. from common catalogue sizes).
# Handle up +Z, blade to +Y.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.22, 0.25, 0.27), metal=0.8, rough=0.45)
edge = mat('edge', (0.75, 0.76, 0.78), metal=1.0, rough=0.25)
wood = mat('ash', (0.78, 0.6, 0.38), rough=0.7)
box((0.16, 0.1, 0.003), loc=(0, 0.065, 0.012), m=steel)
box((0.16, 0.01, 0.002), loc=(0, 0.12, 0.012), m=edge)
pts = [(0, 0.03, 0.013), (0, 0.005, 0.03), (0, -0.004, 0.06), (0, 0, 0.12)]
for a, b in zip(pts, pts[1:]): strut(a, b, 0.006, steel)
cyl(0.017, 0.1, loc=(0, 0, 0.16), m=steel, verts=12, r2=0.015)
cyl(0.0145, 1.3, loc=(0, 0, 0.85), m=wood, verts=14)
export('garden-hoe')
