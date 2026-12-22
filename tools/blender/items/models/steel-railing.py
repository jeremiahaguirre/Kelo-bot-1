# Steel railing section: 1.5 m long (as the building jobs ask for), 42 in (1.07 m) high (IBC guard height), 40 mm posts and
# rail, 14 mm balusters under 4 in apart, base plates.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.2, 0.23, 0.27), metal=0.7, rough=0.42)
bolt = mat('bolt', (0.7, 0.7, 0.72), metal=1.0, rough=0.35)
for s in (-1, 1):
    box((0.04, 0.04, 1.03), loc=(s * 0.7, 0, 0.52), m=steel, bevel=0.003); box((0.1, 0.1, 0.01), loc=(s * 0.7, 0, 0.005), m=steel)
    for x in (-1, 1):
        for y in (-1, 1): cyl(0.007, 0.008, loc=(s * 0.7 + x * 0.036, y * 0.036, 0.014), m=bolt, verts=6)
box((1.5, 0.05, 0.03), loc=(0, 0, 1.055), m=steel, bevel=0.005)
box((1.36, 0.025, 0.025), loc=(0, 0, 0.1), m=steel); box((1.36, 0.025, 0.025), loc=(0, 0, 0.95), m=steel)
for i in range(13): cyl(0.007, 0.85, loc=(-0.6 + i * 0.1, 0, 0.525), m=steel, verts=8)
export('steel-railing')
