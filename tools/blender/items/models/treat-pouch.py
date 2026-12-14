# Stand-up pouch of dog treats or birdseed: 0.3 m tall, 0.2 m wide, 0.09 m deep at the gusseted base.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
foil = mat('pouch', (0.85, 0.45, 0.12), metal=0.2, rough=0.5)
panel = mat('panel', (0.98, 0.94, 0.85), rough=0.7)
window = mat('window', (0.6, 0.42, 0.25), rough=0.4)
o = box((0.2, 0.09, 0.28), loc=(0, 0, 0.14), m=foil, bevel=0.015)
# flatten toward the sealed top
for v in o.data.vertices:
    t = v.co.z / 0.28
    v.co.y *= 1.0 - 0.85 * t ** 1.5
box((0.2, 0.006, 0.025), loc=(0, 0, 0.2875), m=foil)  # heat-sealed top strip
for side in (-1, 1):
    box((0.15, 0.003, 0.09), loc=(0, side * 0.04, 0.13), m=panel)
    box((0.09, 0.003, 0.05), loc=(0, side * 0.0415, 0.12), m=window)
export('treat-pouch')
