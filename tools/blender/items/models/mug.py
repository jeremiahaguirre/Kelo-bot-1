# Ceramic coffee mug: 95 mm tall, 82 mm across, 120 mm including the handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
glaze = mat('glaze', (0.15, 0.55, 0.65), rough=0.25)
inner = mat('inside', (0.95, 0.94, 0.9), rough=0.25)
coffee = mat('coffee', (0.25, 0.14, 0.07), rough=0.1)
lathe([(0.0, 0.0), (0.036, 0.0), (0.041, 0.006), (0.041, 0.095), (0.037, 0.095)], glaze, steps=28)
lathe([(0.037, 0.095), (0.037, 0.01), (0.0, 0.01)], inner, steps=28)
cyl(0.0368, 0.002, loc=(0, 0, 0.075), m=coffee, verts=28)
o = torus(0.028, 0.006, loc=(0.052, 0, 0.05), m=glaze, rot=(math.pi / 2, 0, 0), maj=18, mn=6)
o.scale = (0.85, 1, 1.15); apply(o)
export('mug')
