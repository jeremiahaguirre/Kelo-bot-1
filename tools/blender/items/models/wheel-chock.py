# Rubber wheel chock: Buyers Products WC1086, 10 x 8 x 6 in (0.254 x 0.203 x 0.152 m, homedepot.com), with its chain eye.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
rubber = mat('rubber', (0.07, 0.07, 0.075), rough=0.85)
steel = mat('eye', (0.7, 0.71, 0.73), metal=1.0, rough=0.35); yellow = mat('band', (0.95, 0.75, 0.08), rough=0.6)
def slab(w, m, grow=0.0):
    c = [(-0.127, 0), (0.127, 0), (0.127, 0.012)] + [(0.127 - 0.158 * t - 0.0, 0.012 + 0.14 * (t ** 1.45)) for t in [i / 8 for i in range(1, 9)]] + [(-0.052, 0.152), (-0.127, 0.03)]
    o = extrude_poly([(x, z + (grow if z > 0.005 else 0)) for x, z in c], w, m=m, rot=(math.pi / 2, 0, 0)); return o
bevel_obj(slab(0.203, rubber), 0.004); slab(0.028, yellow, 0.0015)
for i in range(6): box((0.006, 0.19, 0.004), loc=(0.1 - i * 0.022, 0, 0.0165 + 0.14 * (((0.027 + i * 0.022) / 0.158) ** 1.45)), m=rubber, rot=(0, 0.35 + i * 0.09, 0))
torus(0.014, 0.0035, loc=(-0.107, 0, 0.082), m=steel, rot=(math.pi / 2, 0, 0), maj=16, mn=6)
export('wheel-chock')
