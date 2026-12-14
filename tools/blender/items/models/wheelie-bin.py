# Two-wheeled wheelie bin (240 l): 0.58 m wide, 0.74 m deep, 1.07 m tall, hinged lid and handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
body = mat('body', (0.15, 0.35, 0.2), rough=0.6)
black = mat('wheels', (0.06, 0.06, 0.07), rough=0.7)
o = box((0.56, 0.68, 0.98), loc=(0, 0.0, 0.5), m=body, bevel=0.02)
for v in o.data.vertices:
    t = v.co.z / 1.0
    v.co.x *= 0.88 + 0.12 * t; v.co.y *= 0.9 + 0.1 * t
box((0.58, 0.74, 0.04), loc=(0, 0.0, 1.03), m=body, bevel=0.01)       # lid
strut((-0.25, -0.37, 0.98), (0.25, -0.37, 0.98), 0.015, body)        # handle at the back
for sx in (-1, 1):
    cyl(0.1, 0.05, loc=(sx * 0.27, -0.3, 0.1), m=black, rot=(0, math.pi / 2, 0), verts=16)
export('wheelie-bin')
