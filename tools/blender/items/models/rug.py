# Woven wool rug laid flat: 1.5 x 0.9 m, 12 mm thick, border and diamond pattern.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
base = mat('wool', (0.65, 0.2, 0.15), rough=1.0)
border = mat('border', (0.92, 0.85, 0.7), rough=1.0)
dia = mat('diamond', (0.15, 0.3, 0.45), rough=1.0)
box((1.5, 0.9, 0.01), loc=(0, 0, 0.005), m=base)
for s in (-1, 1):
    box((1.5, 0.06, 0.0015), loc=(0, s * 0.39, 0.0105), m=border)
    box((0.06, 0.84, 0.0015), loc=(s * 0.72, 0, 0.0105), m=border)
for x in (-0.4, 0.0, 0.4):
    extrude_poly([(x - 0.15, 0), (x, 0.2), (x + 0.15, 0), (x, -0.2)], 0.0015, dia, loc=(0, 0, 0.0108))
for s in (-1, 1):
    for k in range(18):
        box((0.04, 0.008, 0.003), loc=(s * 0.77, -0.42 + k * 0.05, 0.002), m=border)
export('rug')
