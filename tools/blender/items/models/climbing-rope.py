# Coiled 10 mm dynamic climbing rope (about 0.36 m across) with two aluminium carabiners clipped on.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
rope = mat('rope', (0.95, 0.35, 0.1), rough=0.9)
rope2 = mat('rope2', (0.2, 0.55, 0.85), rough=0.9)
alu = mat('carabiner', (0.55, 0.15, 0.6), metal=0.9, rough=0.35)
gate = mat('gate', (0.8, 0.8, 0.82), metal=1.0, rough=0.3)
# a flat coil of loops, slightly offset so it reads as many turns
for k in range(14):
    a = k * 2.4
    layer = k % 3
    o = torus(0.16 - 0.007 * ((k * 5) % 4), 0.0055, loc=(0.01 * math.cos(a), 0.01 * math.sin(a), 0.006 + 0.009 * layer),
              m=rope if k % 3 else rope2, maj=22, mn=5)
    o.rotation_euler = (0.04 * math.cos(a), 0.04 * math.sin(a), 0); apply(o)
# tie wrap around the coil
torus(0.025, 0.007, loc=(0.165, 0, 0.016), m=rope, rot=(math.pi / 2, 0, math.pi / 2), maj=12, mn=5)
# two carabiners lying on top: D shapes
def biner(cx, cy, ang):
    o = torus(0.03, 0.0045, loc=(cx, cy, 0.04), m=alu, maj=16, mn=5)
    o.scale = (1.0, 0.62, 1.0); o.rotation_euler = (0, 0, ang); apply(o)
biner(-0.06, -0.1, 0.4); biner(0.0, -0.13, -0.2)
export('climbing-rope')
