# Box kite: 0.9 m long, two square cells 0.3 m across, red sailcloth on wooden spars.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
cloth = mat('sail', (0.85, 0.15, 0.12), rough=0.8)
cloth2 = mat('sail2', (0.98, 0.85, 0.2), rough=0.8)
wood = mat('spar', (0.8, 0.65, 0.42), rough=0.6)
w = 0.3; L = 0.9; cell = 0.28
# kite lies on its side on the ground; long axis along X
for (cx, m) in ((-L / 2 + cell / 2, cloth), (L / 2 - cell / 2, cloth2)):
    for (dy, dz, sy, sz) in ((0, w / 2, w, 0.002), (0, -w / 2, w, 0.002), (w / 2, 0, 0.002, w), (-w / 2, 0, 0.002, w)):
        box((cell, sy, sz), loc=(cx, dy, w / 2 + dz + 0.01), m=m)
for (dy, dz) in ((w / 2, w / 2), (-w / 2, w / 2), (w / 2, -w / 2), (-w / 2, -w / 2)):
    box((L, 0.01, 0.01), loc=(0, dy, w / 2 + dz + 0.01), m=wood)
# cross braces
for cx in (-L / 2 + cell / 2, L / 2 - cell / 2):
    for r in (math.pi / 4, -math.pi / 4):
        box((0.006, w * 1.41, 0.006), loc=(cx, 0, w / 2 + 0.01), m=wood, rot=(r, 0, 0))
export('box-kite')
