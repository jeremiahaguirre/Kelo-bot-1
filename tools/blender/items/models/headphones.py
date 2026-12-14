# Over-ear noise-cancelling headphones standing on their ear cups: 0.19 m tall, 0.17 m wide.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
black = mat('shell', (0.1, 0.1, 0.11), rough=0.45)
pad = mat('pads', (0.18, 0.18, 0.2), rough=0.9)
steel = mat('slider', (0.7, 0.7, 0.72), metal=1.0, rough=0.3)
for s in (-1, 1):
    o = cyl(0.042, 0.035, loc=(s * 0.07, 0, 0.05), m=black, rot=(0, math.pi / 2, 0), verts=20)
    o.scale = (1, 0.8, 1.15); apply(o)
    o = cyl(0.04, 0.02, loc=(s * 0.045, 0, 0.05), m=pad, rot=(0, math.pi / 2, 0), verts=20)
    o.scale = (1, 0.8, 1.15); apply(o)
    strut((s * 0.075, 0, 0.1), (s * 0.08, 0, 0.13), 0.004, steel)
arc = [(0.085 * math.cos(math.pi * k / 14), 0, 0.12 + 0.065 * math.sin(math.pi * k / 14)) for k in range(15)]
for p, q in zip(arc, arc[1:]):
    strut(p, q, 0.009, black, verts=8)
export('headphones')
