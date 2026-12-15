# 9 ft longboard surfboard lying on the ground: 2.74 m long, 0.57 m wide, 75 mm thick, fin underneath.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
foam = mat('board', (0.97, 0.95, 0.88), rough=0.3)
stripe = mat('stripe', (0.1, 0.45, 0.7), rough=0.3)
fin = mat('fin', (0.15, 0.15, 0.17), rough=0.4)
L, W, T = 2.74, 0.57, 0.075
def outline(scale=1.0):
    pts = []
    for k in range(41):
        t = k / 40; x = -L / 2 + L * t
        w = W / 2 * scale * math.sin(math.pi * min(1, t * 1.08)) ** 0.6 * (1 - 0.25 * t ** 3)
        pts.append((x, max(w, 0.01)))
    return pts + [(x, -y) for x, y in reversed(pts)]
o = extrude_poly(outline(), T, foam, loc=(0, 0, 0.07))
for v in o.data.vertices:   # nose rocker and rounded rails
    t = (v.co.x + L / 2) / L
    v.co.z += 0.12 * max(0, t - 0.8) ** 2 / 0.04
o2 = extrude_poly([(-L / 2 + 0.3, 0.012), (L / 2 - 0.25, 0.012), (L / 2 - 0.25, -0.012), (-L / 2 + 0.3, -0.012)], 0.002, stripe, loc=(0, 0, 0.1085))
extrude_poly([(0, 0), (0.2, 0), (0.06, 0.03 + 0.0), (-0.02, 0.03)], 0.008, fin, loc=(-L / 2 + 0.25, 0, 0.0), rot=(math.pi / 2, 0, 0))
export('surfboard')
