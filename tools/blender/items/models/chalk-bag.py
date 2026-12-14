# Climbing chalk bag: 0.17 m tall, 0.13 m across, fleece-lined with a drawcord, a waist belt and a brush loop.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
fabric = mat('fabric', (0.15, 0.55, 0.45), rough=0.9)
fleece = mat('fleece', (0.85, 0.85, 0.82), rough=1.0)
black = mat('webbing', (0.08, 0.08, 0.09), rough=0.85)
chalk = mat('chalk', (0.97, 0.97, 0.96), rough=1.0)
lathe([(0.0, 0.0), (0.055, 0.0), (0.064, 0.015), (0.065, 0.1), (0.062, 0.15), (0.06, 0.16)], fabric, steps=20)
lathe([(0.06, 0.16), (0.063, 0.172), (0.052, 0.172), (0.05, 0.15)], fleece, steps=20)
cyl(0.05, 0.004, loc=(0, 0, 0.15), m=chalk, verts=20)
torus(0.063, 0.005, loc=(0, 0, 0.162), m=black, maj=20, mn=4)
box((0.012, 0.03, 0.06), loc=(-0.066, 0, 0.1), m=black)  # belt loop at the back
cyl(0.007, 0.08, loc=(0.068, 0, 0.09), m=black, verts=8)   # brush holder
export('chalk-bag')
