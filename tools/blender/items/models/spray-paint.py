# 400 ml can of spray paint: 66 mm across, 0.2 m tall with its cap.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
can = mat('can', (0.85, 0.2, 0.55), metal=0.6, rough=0.35)
tin = mat('tin', (0.75, 0.76, 0.78), metal=1.0, rough=0.3)
label = mat('label', (0.95, 0.95, 0.93), rough=0.6)
cap = mat('cap', (0.95, 0.95, 0.95), rough=0.4)
lathe([(0.0, 0.0), (0.03, 0.0), (0.033, 0.006), (0.033, 0.012)], tin, steps=24)
lathe([(0.033, 0.012), (0.0331, 0.012), (0.0331, 0.155), (0.033, 0.155)], can, steps=24)
cyl(0.0335, 0.04, loc=(0, 0, 0.08), m=label, verts=24)
lathe([(0.033, 0.155), (0.031, 0.16), (0.0, 0.16)], tin, steps=24)
lathe([(0.0, 0.158), (0.0305, 0.158), (0.0305, 0.196), (0.026, 0.2), (0.0, 0.2)], cap, steps=24)
export('spray-paint')
