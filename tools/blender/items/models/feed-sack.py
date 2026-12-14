# Paper sack of feed, seed or fertiliser: 0.65 m tall, 0.42 m wide, 0.15 m deep, folded and stitched top.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
kraft = mat('kraft', (0.78, 0.62, 0.42), rough=0.9)
band = mat('print', (0.2, 0.5, 0.22), rough=0.85)
stitch = mat('stitch', (0.9, 0.88, 0.8), rough=0.9)
o = box((0.42, 0.15, 0.6), loc=(0, 0, 0.3), m=kraft, bevel=0.03)
# bulge it: full at the bottom, pinched toward the top
for v in o.data.vertices:
    t = v.co.z / 0.6
    v.co.y *= 1.0 + 0.25 * math.sin(math.pi * min(1, t * 1.1)) - 0.45 * max(0, t - 0.8) / 0.2
    v.co.x *= 1.0 + 0.04 * math.sin(math.pi * t)
box((0.4, 0.04, 0.06), loc=(0, 0, 0.62), m=kraft, bevel=0.01)   # folded top
box((0.4, 0.045, 0.008), loc=(0, 0, 0.615), m=stitch)
for side in (-1, 1):
    box((0.34, 0.004, 0.16), loc=(0, side * 0.092, 0.3), m=band)
export('feed-sack')
