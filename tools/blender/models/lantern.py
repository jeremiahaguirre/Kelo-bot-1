# Hurricane lantern: 0.3 m tall with its bail handle up, glass globe in a wire guard.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
iron = mat('iron', (0.15, 0.15, 0.16), metal=0.7, rough=0.5)
glass = mat('globe', (0.95, 0.9, 0.75), rough=0.05, alpha=0.45)
flame = mat('flame', (1.0, 0.75, 0.3), rough=0.5)
lathe([(0.0, 0.0), (0.07, 0.0), (0.075, 0.02), (0.07, 0.05), (0.04, 0.06), (0.0, 0.06)], iron, steps=20)  # fount
lathe([(0.0, 0.06), (0.04, 0.06), (0.055, 0.12), (0.045, 0.19), (0.0, 0.19)], glass, steps=20)
lathe([(0.0, 0.19), (0.05, 0.19), (0.05, 0.2), (0.03, 0.23), (0.0, 0.235)], iron, steps=20)  # top cap
sphere(0.012, loc=(0, 0, 0.1), m=flame, seg=8, rings=4, scale=(1, 1, 1.8))
for k in range(4):
    a = 2 * math.pi * k / 4 + math.pi / 4
    strut((0.045 * math.cos(a), 0.045 * math.sin(a), 0.06), (0.06 * math.cos(a), 0.06 * math.sin(a), 0.12), 0.003, iron, verts=5)
    strut((0.06 * math.cos(a), 0.06 * math.sin(a), 0.12), (0.048 * math.cos(a), 0.048 * math.sin(a), 0.19), 0.003, iron, verts=5)
torus(0.058, 0.003, loc=(0, 0, 0.12), m=iron, maj=20, mn=4)
arc = [(0.05 * math.cos(math.pi * k / 10), 0, 0.195 + 0.105 * math.sin(math.pi * k / 10)) for k in range(11)]
for p, q in zip(arc, arc[1:]):
    strut(p, q, 0.0025, iron, verts=5)
export('lantern')
