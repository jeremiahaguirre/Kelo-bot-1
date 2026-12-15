# Wooden workbench: 1.5 m long, 0.6 m deep, 0.9 m to the worktop, lower shelf and a vice.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
top = mat('beech', (0.82, 0.66, 0.44), rough=0.6)
frame = mat('frame', (0.55, 0.38, 0.22), rough=0.7)
steel = mat('vice', (0.2, 0.3, 0.5), metal=0.6, rough=0.4)
box((1.5, 0.6, 0.05), loc=(0, 0, 0.875), m=top, bevel=0.005)
for sx in (-1, 1):
    for sy in (-1, 1):
        box((0.07, 0.07, 0.85), loc=(sx * 0.68, sy * 0.24, 0.425), m=frame)
    box((0.07, 0.48, 0.07), loc=(sx * 0.68, 0, 0.12), m=frame)
box((1.4, 0.5, 0.025), loc=(0, 0, 0.18), m=top)  # lower shelf
box((1.36, 0.05, 0.1), loc=(0, -0.26, 0.8), m=frame)   # apron
box((0.18, 0.12, 0.1), loc=(-0.55, -0.34, 0.86), m=steel, bevel=0.01)
strut((-0.55, -0.4, 0.86), (-0.55, -0.5, 0.86), 0.01, steel)
export('workbench')
