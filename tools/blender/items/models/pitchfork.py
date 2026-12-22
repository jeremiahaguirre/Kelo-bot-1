# Manure / hay fork: four sprung steel tines 0.32 m long over 0.21 m, 1.05 m ash shaft; 1.40 m overall (est. from common
# catalogue sizes). Tines down, shaft up +Z, the hollow of the tines to -Y (the game's +Z).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.18, 0.2, 0.22), metal=0.8, rough=0.4)
wood = mat('ash', (0.78, 0.6, 0.38), rough=0.7)
for x in (-0.1, -0.034, 0.034, 0.1):
    pts = [(x * 0.95, 0.0, 0.0), (x, 0.022, 0.09), (x, 0.03, 0.19), (x, 0.022, 0.28), (x * 0.8, 0.008, 0.325), (0, 0, 0.35)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])): strut(a, b, 0.002 if i == 0 else 0.0045, steel, r2=0.0045)
cyl(0.018, 0.14, loc=(0, 0, 0.41), m=steel, verts=12, r2=0.016)
cyl(0.0155, 0.95, loc=(0, 0, 0.925), m=wood, verts=14)
export('pitchfork')
