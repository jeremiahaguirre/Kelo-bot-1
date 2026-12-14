# Round-point digging shovel: 1.22 m overall, D-less long wooden handle, steel blade 0.23 x 0.29 m.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('ash', (0.78, 0.6, 0.38), rough=0.7)
steel = mat('blade', (0.2, 0.22, 0.25), metal=0.8, rough=0.45)
grip = mat('grip', (0.85, 0.2, 0.12), rough=0.8)
# blade: rounded point, slightly dished — a flat outline, then bent
pts = []
for k in range(13):
    a = math.pi * k / 12
    pts.append((0.115 * math.cos(a), -0.17 - 0.12 * math.sin(a) ** 1.4))
pts = [(0.115, 0.0), *pts[0:1][0:0]] + pts + [(-0.115, 0.0)]
o = extrude_poly(pts, 0.003, steel, loc=(0, 0, 0.29), rot=(math.pi / 2, 0, 0))
# dish the blade: push the middle back
for v in o.data.vertices:
    v.co.y += 0.03 * (1 - (v.co.x / 0.115) ** 2)
# socket (frog) up the handle
cyl(0.02, 0.18, loc=(0, 0.012, 0.36), m=steel, verts=12, r2=0.016)
cyl(0.017, 0.95, loc=(0, 0.012, 0.36 + 0.475), m=wood, verts=12)
cyl(0.02, 0.1, loc=(0, 0.012, 1.17), m=grip, verts=12)
sphere(0.02, loc=(0, 0.012, 1.22), m=grip, seg=12, rings=6, scale=(1, 1, 0.6))
export('shovel')
