# Brass fishing-lure souvenir: a spoon lure 0.1 m long with a treble hook and split ring.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
brass = mat('brass', (0.86, 0.66, 0.3), metal=1.0, rough=0.25)
red = mat('bead', (0.85, 0.1, 0.1), rough=0.3)
steel = mat('hook', (0.7, 0.7, 0.72), metal=1.0, rough=0.3)
o = sphere(0.035, loc=(0, 0, 0.006), m=brass, seg=16, rings=8, scale=(1.0, 0.42, 0.12))
torus(0.006, 0.0012, loc=(0.04, 0, 0.004), m=steel, rot=(math.pi / 2, 0, 0), maj=10, mn=4)
sphere(0.004, loc=(-0.037, 0, 0.004), m=red, seg=8, rings=4)
strut((-0.04, 0, 0.004), (-0.055, 0, 0.004), 0.0008, steel, verts=4)
for k in range(3):
    a = 2 * math.pi * k / 3
    strut((-0.055, 0, 0.004), (-0.065, 0.006 * math.cos(a), 0.006 + 0.004 * math.sin(a)), 0.0007, steel, verts=4)
export('pier-lure')
