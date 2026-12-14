# Child's sand bucket with a spade: bucket 0.17 m tall, 0.17 m across; spade 0.25 m long leaning in.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
red = mat('bucket', (0.95, 0.3, 0.15), rough=0.4)
blue = mat('spade', (0.15, 0.5, 0.9), rough=0.4)
yellow = mat('handle', (0.98, 0.85, 0.15), rough=0.4)
sand = mat('sand', (0.9, 0.8, 0.55), rough=1.0)
lathe([(0.0, 0.0), (0.065, 0.0), (0.085, 0.16), (0.088, 0.17), (0.08, 0.17), (0.077, 0.16), (0.06, 0.008), (0.0, 0.008)], red, steps=24)
cyl(0.073, 0.004, loc=(0, 0, 0.12), m=sand, verts=24)
# handle: a half hoop over the top, from rim to rim
arc = [(0.086 * math.cos(math.pi * k / 10), 0, 0.165 + 0.086 * math.sin(math.pi * k / 10)) for k in range(11)]
for p, q in zip(arc, arc[1:]):
    strut(p, q, 0.004, yellow, verts=6)
# spade leaning against the rim
a = math.radians(25)
base = Vector((-0.005, 0.02, 0.1))
d = Vector((math.sin(a), 0, math.cos(a)))
strut(tuple(base), tuple(base + d * 0.17), 0.008, blue, verts=8)
o = box((0.06, 0.004, 0.07), loc=tuple(base - d * 0.03), m=blue)
o.rotation_euler = (0, a, 0); apply(o)
export('sand-bucket')
