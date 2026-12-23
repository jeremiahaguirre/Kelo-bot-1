# Photo tripod folded for carrying: 0.61 m long, head 0.10 m, three legs of 28 / 24 / 20 mm tube side by side round the column (est. from common catalogue sizes). Upright, feet down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
alu = mat('anodised', (0.16, 0.17, 0.19), metal=0.6, rough=0.4)
black = mat('black', (0.05, 0.05, 0.06), rough=0.6)
grip = mat('foam', (0.10, 0.10, 0.11), rough=0.95)
steel = mat('steel', (0.75, 0.76, 0.78), metal=0.9, rough=0.3)
for k in range(3):
    a = 2 * math.pi * k / 3 + math.pi / 6; c, s = math.cos(a), math.sin(a)
    P = lambda r, z: (c * r, s * r, z)
    cyl(0.013, 0.02, loc=P(0.027, 0.01), m=black, verts=14, r2=0.011)             # rubber foot
    cyl(0.010, 0.07, loc=P(0.027, 0.05), m=alu, verts=14)
    cyl(0.0155, 0.022, loc=P(0.028, 0.09), m=black, verts=16)                     # twist locks
    cyl(0.012, 0.03, loc=P(0.028, 0.112), m=alu, verts=14)
    cyl(0.0165, 0.022, loc=P(0.029, 0.136), m=black, verts=16)
    cyl(0.014, 0.35, loc=P(0.029, 0.32), m=alu, verts=16)
    if k == 0: cyl(0.0175, 0.15, loc=P(0.029, 0.39), m=grip, verts=18)
    box((0.03, 0.026, 0.04), loc=P(0.03, 0.505), m=black, rot=(0, 0, a), bevel=0.004)
cyl(0.012, 0.36, loc=(0, 0, 0.33), m=alu, verts=14)                               # centre column
cyl(0.034, 0.028, loc=(0, 0, 0.514), m=black, verts=24)                           # spider
sphere(0.021, loc=(0, 0, 0.553), m=steel, seg=18, rings=10)                       # ball head
cyl(0.026, 0.028, loc=(0, 0, 0.541), m=black, verts=24)
cyl(0.022, 0.016, loc=(0, 0, 0.582), m=black, verts=24)
box((0.062, 0.05, 0.010), loc=(0, 0, 0.596), m=black, bevel=0.003)                # plate
strut((0, 0, 0.60), (0, 0, 0.61), 0.0032, steel, verts=8)
strut((0.024, 0, 0.541), (0.05, 0, 0.541), 0.008, black, verts=12)                # lock knob
strut((0.0, -0.02, 0.585), (0.0, -0.045, 0.56), 0.0045, black, verts=8)
export('camera-tripod')
