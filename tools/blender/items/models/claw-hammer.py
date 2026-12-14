# Claw hammer: 330 mm long, steel head 130 mm, wooden handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('handle', (0.72, 0.52, 0.30), rough=0.7)
steel = mat('steel', (0.62, 0.63, 0.66), metal=1.0, rough=0.35)
rubber = mat('grip', (0.12, 0.12, 0.13), rough=0.9)
# handle along Z
lathe([(0.0, 0.0), (0.016, 0.0), (0.017, 0.02), (0.015, 0.11), (0.012, 0.2), (0.011, 0.29), (0.0, 0.295)], wood, steps=12, name='handle')
cyl(0.0175, 0.11, loc=(0, 0, 0.06), m=rubber, verts=12)
# head: poll (striking face) on +X, claw on -X
cyl(0.016, 0.055, loc=(0.03, 0, 0.305), m=steel, rot=(0, math.pi/2, 0), verts=14)
cyl(0.0145, 0.016, loc=(0.064, 0, 0.305), m=steel, rot=(0, math.pi/2, 0), verts=14, r2=0.0125)
box((0.03, 0.026, 0.034), loc=(0, 0, 0.305), m=steel, bevel=0.003)
# curved claw: a split, curving blade seen side-on (profile in X/Z, extruded across Y)
prof = []
for k in range(7):
    a = k / 6 * 1.15
    prof.append((-0.012 - 0.058 * math.sin(a), 0.32 - 0.03 * (1 - math.cos(a)) * 1.6))
for k in range(6, -1, -1):
    a = k / 6 * 1.15
    t = 0.016 * (1 - k / 7)
    prof.append((-0.012 - (0.058 - t * 0.3) * math.sin(a), 0.32 - 0.03 * (1 - math.cos(a)) * 1.6 - 0.002 - t))
for side in (-1, 1):
    extrude_poly(prof, 0.01, steel, loc=(0, side * 0.0075, 0), rot=(math.pi / 2, 0, 0))
export('claw-hammer')
