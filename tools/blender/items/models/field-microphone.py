# Field recording microphone in a furry windshield on a pistol grip: 0.3 m long.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
fur = mat('windshield', (0.55, 0.5, 0.45), rough=1.0)
black = mat('grip', (0.07, 0.07, 0.08), rough=0.6)
steel = mat('steel', (0.6, 0.6, 0.62), metal=1.0, rough=0.3)
rot = (0, math.pi / 2, 0)
o = sphere(0.035, loc=(0.04, 0, 0.1), m=fur, seg=14, rings=8, scale=(3.6, 1, 1))
# give the fur a shaggy edge: jitter it
import random; random.seed(3)
for v in o.data.vertices:
    v.co += (v.co - Vector((0.04, 0, 0.1))).normalized() * random.uniform(0, 0.006)
strut((-0.1, 0, 0.1), (-0.07, 0, 0.1), 0.012, black, verts=12)
strut((-0.085, 0, 0.09), (-0.095, 0, 0.0), 0.014, black, verts=12)   # pistol grip down to the ground
box((0.03, 0.04, 0.005), loc=(-0.095, 0, 0.0025), m=black)
strut((-0.115, 0, 0.1), (-0.13, 0, 0.1), 0.006, steel)               # XLR plug
export('field-microphone')
