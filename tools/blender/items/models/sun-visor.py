# Sun visor: a headband 0.19 m across with a 0.09 m peak, lying flat.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
cloth = mat('visor', (0.98, 0.95, 0.9), rough=0.9)
peak = mat('peak', (0.1, 0.5, 0.75), rough=0.6)
o = cyl(0.095, 0.04, loc=(0, 0, 0.02), m=cloth, verts=24, fill=False)
o.scale = (1.0, 0.85, 1.0); apply(o)
pts = [(0.0, 0.08)] + [(0.09 + 0.09 * math.cos(t), 0.085 * math.sin(t)) for t in [math.pi / 2 - math.pi * k / 16 for k in range(17)]] + [(0.0, -0.08)]
b = extrude_poly(pts, 0.003, peak, loc=(0, 0, 0.004))
export('sun-visor')
