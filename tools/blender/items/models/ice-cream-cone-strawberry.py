# Strawberry ice cream in a sugar cone: Joy #310, 4 5/8 in high, 1 7/8 in across (webstaurantstore.com), one 62 mm scoop (est.).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
ice = mat('strawberry', (0.97, 0.74, 0.8), rough=0.55); bit = mat('berry', (0.85, 0.25, 0.32), rough=0.5)
cone = mat('cone', (0.78, 0.52, 0.25), rough=0.8); line = mat('waffle', (0.62, 0.37, 0.15), rough=0.85)
H, R, W = 0.1175, 0.0238, 0.0016
lathe([(0.001, 0), (0.0045, 0.002), (R - 0.0012, H - 0.018), (R, H - 0.016), (R, H), (R - W, H), (R - W - 0.001, H - 0.016), (0.002, 0.006)], m=cone, steps=28)
for d in (-1, 1):    # the waffle pressed into it: ridges winding both ways
    for k in range(7):
        q = [(0.0047 + (R - 0.0008 - 0.0047) * t, 0.004 + (H - 0.022) * t, k * 2 * math.pi / 7 + d * 1.5 * t) for t in [i / 5 for i in range(6)]]
        for (r, z, a), (r2, z2, a2) in zip(q, q[1:]): strut((r * math.cos(a), r * math.sin(a), z), (r2 * math.cos(a2), r2 * math.sin(a2), z2), 0.0007, line, verts=3)
import random; random.seed(6)
o = sphere(0.031, loc=(0, 0, 0), m=ice, seg=22, rings=14)
for v in o.data.vertices: v.co *= 1 + random.uniform(-0.03, 0.03)
o.location = (0, 0, H + 0.016)
for i in range(16):    # the ragged skirt of the scoop on the rim
    a = i * math.pi / 8; sphere(random.uniform(0.005, 0.0075), loc=(0.0265 * math.cos(a), 0.0265 * math.sin(a), H + random.uniform(-0.001, 0.003)), m=ice, seg=8, rings=5)
for i in range(18):
    a, b = random.random() * 6.28, random.uniform(0.1, 1.4); c = 0.0308
    box((0.005, 0.0035, 0.002), loc=(c * math.sin(b) * math.cos(a), c * math.sin(b) * math.sin(a), H + 0.016 + c * math.cos(b)), m=bit, rot=(random.random() * 3, b, a))
export('ice-cream-cone-strawberry')
