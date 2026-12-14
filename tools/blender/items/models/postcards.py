# A small stack of picture postcards: 148 x 105 mm, fanned a little.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
card = mat('card', (0.97, 0.96, 0.92), rough=0.8)
pics = [mat('sky', (0.35, 0.65, 0.92), rough=0.6), mat('sunset', (0.95, 0.55, 0.25), rough=0.6),
        mat('palms', (0.2, 0.55, 0.35), rough=0.6), mat('sea', (0.1, 0.4, 0.7), rough=0.6)]
for i in range(4):
    a = math.radians(-12 + i * 9)
    z = 0.0006 + i * 0.0012
    o = box((0.148, 0.105, 0.0006), loc=(0.01 * i, 0.004 * i, z), m=card)
    o.rotation_euler = (0, 0, a); apply(o)
    o = box((0.136, 0.093, 0.0002), loc=(0.01 * i, 0.004 * i, z + 0.0004), m=pics[i])
    o.rotation_euler = (0, 0, a); apply(o)
export('postcards')
