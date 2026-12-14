# Wooden dining / desk chair: seat 0.45 m high, 0.46 m wide, 0.52 m deep, 0.88 m to the top of the back.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
wood = mat('oak', (0.68, 0.5, 0.32), rough=0.55)
seat = mat('seat', (0.62, 0.44, 0.27), rough=0.5)
W, D, S, T = 0.46, 0.52, 0.45, 0.88
box((W, D, 0.03), loc=(0, 0, S - 0.015), m=seat, bevel=0.006)
for sx in (-1, 1):
    box((0.04, 0.04, S - 0.03), loc=(sx * (W / 2 - 0.03), -(D / 2 - 0.03), (S - 0.03) / 2), m=wood)      # front legs
    box((0.04, 0.04, T), loc=(sx * (W / 2 - 0.03), D / 2 - 0.03, T / 2), m=wood)                        # back legs run up into the back
    box((0.02, D - 0.1, 0.03), loc=(sx * (W / 2 - 0.03), 0, 0.15), m=wood)                              # side stretchers
for z in (0.62, 0.76, 0.85):
    box((W - 0.06, 0.02, 0.05 if z < 0.8 else 0.07), loc=(0, D / 2 - 0.03, z), m=wood, bevel=0.004)      # back rails
box((W - 0.06, 0.02, 0.03), loc=(0, -(D / 2 - 0.03), S - 0.06), m=wood)
export('dining-chair')
