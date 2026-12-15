# Paper packet of seeds: 140 x 90 mm, about 6 mm thick with the seeds in it, lying flat.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
paper = mat('paper', (0.95, 0.92, 0.82), rough=0.85)
art = mat('picture', (0.35, 0.62, 0.25), rough=0.8)
flower = mat('flower', (0.95, 0.55, 0.15), rough=0.8)
title = mat('title', (0.7, 0.12, 0.1), rough=0.8)
o = box((0.09, 0.14, 0.006), loc=(0, 0, 0.003), m=paper, bevel=0.0025)
# pillow it a little
for v in o.data.vertices:
    if v.co.z > 0.004: v.co.z += 0.0015 * (1 - (v.co.x / 0.045) ** 2) * (1 - (v.co.y / 0.07) ** 2)
box((0.074, 0.07, 0.0008), loc=(0, -0.012, 0.0068), m=art)
sphere(0.012, loc=(0, -0.01, 0.007), m=flower, seg=10, rings=4, scale=(1, 1, 0.08))
box((0.074, 0.018, 0.0008), loc=(0, 0.048, 0.0068), m=title)
box((0.09, 0.012, 0.007), loc=(0, 0.064, 0.0035), m=paper)  # folded flap
export('seed-packet')
