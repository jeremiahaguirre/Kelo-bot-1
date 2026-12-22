# Round-bale net wrap: one roll 1.23 m wide (48 in), 0.28 m across (est. for about 3000 m of net), on a cardboard core, with
# the coloured edge stripes the brands carry.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
net = mat('net', (0.86, 0.89, 0.86), rough=0.85)
stripe = mat('stripe', (0.12, 0.45, 0.22), rough=0.8)
core = mat('core', (0.62, 0.48, 0.32), rough=0.95)
film = mat('film', (0.2, 0.42, 0.68), rough=0.4)
R = (0, math.pi / 2, 0)
cyl(0.14, 1.06, loc=(0, 0, 0.14), m=net, rot=R, verts=32)
for s in (-1, 1):
    cyl(0.1402, 0.05, loc=(s * 0.555, 0, 0.14), m=stripe, rot=R, verts=32)
    cyl(0.14, 0.035, loc=(s * 0.5975, 0, 0.14), m=net, rot=R, verts=32)
    torus(0.044, 0.006, loc=(s * 0.615, 0, 0.14), m=core, rot=R)
    cyl(0.038, 0.004, loc=(s * 0.614, 0, 0.14), m=mat('hole', (0.05, 0.045, 0.04), rough=1), rot=R, verts=20)
cyl(0.1406, 0.34, loc=(0, 0, 0.14), m=film, rot=R, verts=32)
export('net-wrap')
