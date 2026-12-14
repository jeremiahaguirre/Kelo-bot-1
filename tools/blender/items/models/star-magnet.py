# Walk of Fame star fridge magnet: 60 mm tile, 6 mm thick, a gold star on pink.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
pink = mat('tile', (0.85, 0.45, 0.5), rough=0.4)
gold = mat('star', (0.88, 0.7, 0.3), metal=1.0, rough=0.3)
box((0.06, 0.06, 0.004), loc=(0, 0, 0.002), m=mat('frame', (0.2, 0.2, 0.22), rough=0.4), bevel=0.001)
box((0.054, 0.054, 0.0015), loc=(0, 0, 0.0045), m=pink)
pts = []
for k in range(10):
    a = math.pi / 2 + k * math.pi / 5; r = 0.022 if k % 2 == 0 else 0.009
    pts.append((r * math.cos(a), r * math.sin(a)))
extrude_poly(pts, 0.0015, gold, loc=(0, 0, 0.006))
export('star-magnet')
