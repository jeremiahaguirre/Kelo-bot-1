# Bodyboard (boogie board): 1.05 m long, 0.55 m wide, 55 mm thick foam with a leash.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
top = mat('deck', (0.95, 0.4, 0.1), rough=0.6)
bottom = mat('slick', (0.15, 0.3, 0.75), rough=0.25)
cord = mat('leash', (0.08, 0.08, 0.09), rough=0.6)
pts = []
for k in range(25):
    t = math.pi * k / 24
    pts.append((0.26 + 0.27 * math.sin(t) * 0.0 + 0.0, 0))
pts = [(-0.525, -0.23), (0.45, -0.275), (0.525, -0.2), (0.525, 0.2), (0.45, 0.275), (-0.525, 0.23)]
extrude_poly(pts, 0.04, top, loc=(0, 0, 0.035))
extrude_poly(pts, 0.015, bottom, loc=(0, 0, 0.0075))
strut((0.5, 0, 0.03), (0.6, 0.05, 0.005), 0.004, cord)
torus(0.05, 0.004, loc=(0.65, 0.08, 0.005), m=cord, maj=12, mn=4)
export('boogie-board')
