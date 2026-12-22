# Gooseneck wrecking bar: 0.762 m (30 in), 19 mm hexagon steel, a claw on the hook and a chisel end (est. from common catalogue sizes). Lies along X on its side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
blue = mat('painted steel', (0.10, 0.22, 0.42), metal=0.3, rough=0.45)
steel = mat('steel', (0.62, 0.63, 0.65), metal=0.9, rough=0.35)
R = 0.0105; y = R; path = [(-0.30, 0.0)] + [(0.28, 0.0)]
strut((-0.31, 0, y), (0.27, 0, y), R, blue, verts=6)
# the hook: a half turn of 45 mm radius
arc = [(0.27 + 0.052 * math.sin(a), 0.052 - 0.052 * math.cos(a)) for a in [math.pi * 0.92 * k / 22 for k in range(23)]]
for (a, b), (c, d) in zip(arc, arc[1:]): strut((a, b, y), (c, d, y), R, blue, verts=6); sphere(R * 0.9, loc=(c, d, y), m=blue, seg=8, rings=6)
ex, ey = arc[-1]
for s in (-1, 1):                                                                   # the claw's two prongs
    o = extrude_poly([(0.004, -0.010), (0.0, 0.010), (-0.052, 0.004), (-0.056, 0.0)], 0.0085, steel); o.location = (ex, ey, y + s * 0.0066); apply(o)
o = extrude_poly([(-0.31, -0.0105), (-0.31, 0.0105), (-0.43, 0.0125), (-0.43, -0.0125)], 0.021, steel, loc=(0, 0, y))
for v in o.data.vertices:
    if v.co.x < -0.42: v.co.z = y + (v.co.z - y) * 0.12 + 0.006
export('crowbar')
