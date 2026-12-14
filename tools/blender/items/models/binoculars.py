# 10x42 roof-prism binoculars: 0.15 m long, 0.125 m wide, 0.055 m deep, lying on their back.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
armour = mat('armour', (0.12, 0.2, 0.14), rough=0.85)
black = mat('black', (0.05, 0.05, 0.06), rough=0.6)
glass = mat('lens', (0.25, 0.35, 0.5), metal=0.3, rough=0.05)
rot = (0, math.pi / 2, 0)  # barrels along X
for s in (-1, 1):
    y = s * 0.034
    cyl(0.026, 0.12, loc=(0.0, y, 0.027), m=armour, rot=rot, verts=16)
    cyl(0.025, 0.012, loc=(0.064, y, 0.027), m=black, rot=rot, verts=16, r2=0.026)
    cyl(0.021, 0.002, loc=(0.0705, y, 0.027), m=glass, rot=rot, verts=16)
    cyl(0.017, 0.02, loc=(-0.068, y, 0.027), m=black, rot=rot, verts=14)
    cyl(0.011, 0.002, loc=(-0.0785, y, 0.027), m=glass, rot=rot, verts=12)
box((0.06, 0.03, 0.02), loc=(-0.01, 0, 0.03), m=armour)  # hinge bridge
cyl(0.01, 0.022, loc=(-0.045, 0, 0.03), m=black, rot=(math.pi / 2, 0, 0), verts=12)  # focus wheel
export('binoculars')
