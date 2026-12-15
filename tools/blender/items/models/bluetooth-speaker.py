# Little Bluetooth speaker: a fabric-covered cylinder 0.18 m long, 70 mm across, lying on its side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
fabric = mat('fabric', (0.12, 0.3, 0.55), rough=0.95)
rubber = mat('rubber', (0.08, 0.08, 0.09), rough=0.7)
light = mat('button', (0.9, 0.9, 0.92), rough=0.4)
rot = (0, math.pi / 2, 0)
cyl(0.035, 0.16, loc=(0, 0, 0.035), m=fabric, rot=rot, verts=20)
for s in (-1, 1):
    cyl(0.036, 0.012, loc=(s * 0.085, 0, 0.035), m=rubber, rot=rot, verts=20)
    cyl(0.025, 0.002, loc=(s * 0.092, 0, 0.035), m=rubber, rot=rot, verts=16)
box((0.11, 0.022, 0.006), loc=(0, 0, 0.069), m=rubber, bevel=0.002)
for x in (-0.03, 0.0, 0.03):
    cyl(0.005, 0.003, loc=(x, 0, 0.073), m=light, verts=10)
strut((-0.095, 0, 0.05), (-0.105, 0, 0.065), 0.003, rubber)
export('bluetooth-speaker')
