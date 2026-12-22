# Two W410 steel edge girders 16 m long (403 mm deep, 140 mm flanges: W410x46), with stiffeners and bolted end plates,
# side by side on timber sleepers.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('primer', (0.36, 0.38, 0.4), metal=0.5, rough=0.55)
wood = mat('timber', (0.6, 0.45, 0.28), rough=0.85)
z0 = 0.09
for x in (-6, -2, 2, 6): box((0.09, 0.9, 0.09), loc=(x, 0, 0.045), m=wood)
for y in (-0.22, 0.22):
    for z in (z0 + 0.0056, z0 + 0.3974): box((16.0, 0.14, 0.0112), loc=(0, y, z), m=steel)
    box((16.0, 0.007, 0.381), loc=(0, y, z0 + 0.2015), m=steel)
    for x in (-7.99, 7.99): box((0.02, 0.16, 0.42), loc=(x, y, z0 + 0.21), m=steel)
    for k in range(-3, 4): box((0.01, 0.13, 0.38), loc=(k * 2.0, y, z0 + 0.2015), m=steel)
export('steel-girders')
