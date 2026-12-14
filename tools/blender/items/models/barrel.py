# Oak barrel: 0.88 m tall, 0.68 m across the bilge, iron hoops.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
oak = mat('oak', (0.55, 0.35, 0.18), rough=0.7)
iron = mat('hoops', (0.18, 0.18, 0.19), metal=0.7, rough=0.5)
lathe([(0.0, 0.0), (0.28, 0.0), (0.34, 0.44), (0.28, 0.88), (0.0, 0.88)], oak, steps=24)
for z, r in ((0.06, 0.29), (0.2, 0.32), (0.68, 0.32), (0.82, 0.29)):
    o = cyl(r + 0.006, 0.04, loc=(0, 0, z), m=iron, verts=24, fill=False)
export('barrel')
