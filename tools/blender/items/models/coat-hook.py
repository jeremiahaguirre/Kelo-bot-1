# A single brass coat hook as on a fitting room's wall: a plate 45 x 100 mm, 4 mm thick, two screws, a round 8 mm arm that comes 50 mm out and
# turns up to a 16 mm ball (est., after common single robe hooks). Origin: the top of the arm where a hanger rests, 50 mm out of the wall; the wall is behind it.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
m = mat('brass', (0.79, 0.63, 0.29), metal=0.9, rough=0.35); r = 0.004
box((0.045, 0.004, 0.10), loc=(0, 0.048, -0.01), m=m, bevel=0.0015)
for z in (-0.05, 0.03): cyl(0.005, 0.002, loc=(0, 0.0455, z), m=m, rot=(math.pi / 2, 0, 0), verts=10)
P = [(0.047, -0.022), (0.03, -0.018), (0.012, -0.006), (0.0, -r), (-0.012, -0.002), (-0.021, 0.008), (-0.024, 0.022)]
for (a, b), (c, d) in zip(P, P[1:]): strut((0, a, b), (0, c, d), r, m, verts=10)
for a, b in P[1:-1]: sphere(r, loc=(0, a, b), m=m, seg=10, rings=6)
sphere(0.008, loc=(0, -0.024, 0.028), m=m, seg=14, rings=8)
export('coat-hook')
