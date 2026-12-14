# Fire hydrant: 0.8 m tall, barrel 0.3 m across, two hose outlets and a pumper outlet.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
red = mat('paint', (0.8, 0.12, 0.08), metal=0.3, rough=0.45)
cap = mat('caps', (0.85, 0.85, 0.85), metal=0.5, rough=0.4)
lathe([(0.0, 0.0), (0.2, 0.0), (0.2, 0.04), (0.15, 0.06), (0.14, 0.6), (0.17, 0.62), (0.17, 0.66), (0.13, 0.7), (0.08, 0.76), (0.03, 0.78), (0.0, 0.8)], red, steps=20)
for a in (0, math.pi):
    strut((0.12 * math.cos(a), 0.12 * math.sin(a), 0.45), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.45), 0.04, red, verts=12)
    cyl(0.045, 0.02, loc=(0.205 * math.cos(a), 0.205 * math.sin(a), 0.45), m=cap, rot=(0, math.pi / 2, a), verts=6)
strut((0, 0.12, 0.42), (0, 0.22, 0.42), 0.06, red, verts=14)
cyl(0.065, 0.025, loc=(0, 0.23, 0.42), m=cap, rot=(math.pi / 2, 0, 0), verts=6)
cyl(0.02, 0.04, loc=(0, 0, 0.8), m=cap, verts=5)
export('fire-hydrant')
