# Terracotta flower pot with a saucer: 0.2 m across the rim, 0.18 m tall, soil and a little succulent.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
clay = mat('terracotta', (0.78, 0.4, 0.25), rough=0.85)
soil = mat('soil', (0.25, 0.17, 0.1), rough=1.0)
leaf = mat('succulent', (0.35, 0.6, 0.45), rough=0.6)
lathe([(0.0, 0.0), (0.095, 0.0), (0.098, 0.012), (0.0, 0.012)], clay, steps=28)  # saucer
lathe([(0.0, 0.012), (0.07, 0.012), (0.09, 0.15), (0.1, 0.152), (0.1, 0.18), (0.088, 0.18), (0.085, 0.155), (0.0, 0.155)], clay, steps=28)
cyl(0.084, 0.004, loc=(0, 0, 0.16), m=soil, verts=24)
for k in range(8):
    a = 2 * math.pi * k / 8
    o = sphere(0.025, loc=(0, 0, 0), m=leaf, seg=8, rings=4, scale=(1.3, 0.5, 0.35))
    o.rotation_euler = (0, -0.5, a); o.location = (0.026 * math.cos(a), 0.026 * math.sin(a), 0.172); apply(o)
sphere(0.018, loc=(0, 0, 0.178), m=leaf, seg=8, rings=4, scale=(1, 1, 0.9))
export('terracotta-planter')
