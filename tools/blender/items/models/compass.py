# Baseplate hiking compass: 0.1 x 0.06 m clear plate, 0.012 m thick at the bezel.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
plate = mat('plate', (0.75, 0.85, 0.9), rough=0.15, alpha=0.6)
bezel = mat('bezel', (0.1, 0.1, 0.12), rough=0.5)
face = mat('face', (0.95, 0.95, 0.9), rough=0.6)
red = mat('north', (0.85, 0.1, 0.1), rough=0.4)
white = mat('south', (0.9, 0.9, 0.9), rough=0.4)
box((0.06, 0.1, 0.003), loc=(0, 0.0, 0.0015), m=plate, bevel=0.002)
box((0.008, 0.035, 0.0008), loc=(0, 0.035, 0.0034), m=red)  # direction-of-travel arrow
lathe([(0.0, 0.003), (0.024, 0.003), (0.024, 0.012), (0.02, 0.012), (0.02, 0.006), (0.0, 0.006)], bezel, loc=(0, -0.015, 0), steps=24)
cyl(0.0198, 0.001, loc=(0, -0.015, 0.0065), m=face, verts=24)
extrude_poly([(0, 0.016), (0.003, 0), (-0.003, 0)], 0.001, red, loc=(0, -0.015, 0.0078))
extrude_poly([(0, -0.016), (0.003, 0), (-0.003, 0)], 0.001, white, loc=(0, -0.015, 0.0078))
export('compass')
