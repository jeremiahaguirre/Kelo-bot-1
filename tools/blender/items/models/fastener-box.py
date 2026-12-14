# Small cardboard box of screws or nails: 0.12 x 0.08 x 0.05 m, lid open with screws showing.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
card = mat('card', (0.85, 0.7, 0.3), rough=0.85)
label = mat('label', (0.15, 0.3, 0.6), rough=0.7)
zinc = mat('zinc', (0.75, 0.75, 0.72), metal=1.0, rough=0.35)
# an open box: base and four walls
box((0.12, 0.08, 0.002), loc=(0, 0, 0.001), m=card)
for s in (-1, 1):
    box((0.12, 0.002, 0.05), loc=(0, s * 0.039, 0.025), m=card)
    box((0.002, 0.08, 0.05), loc=(s * 0.059, 0, 0.025), m=card)
box((0.08, 0.0015, 0.03), loc=(0, -0.0405, 0.025), m=label)
box((0.116, 0.076, 0.03), loc=(0, 0, 0.017), m=mat('heap', (0.62, 0.62, 0.6), metal=0.8, rough=0.5))
# a heap of screw heads and shanks at the top
import random
random.seed(4)
for i in range(22):
    x = random.uniform(-0.035, 0.035); y = random.uniform(-0.02, 0.02)
    a = random.uniform(0, math.pi); t = random.uniform(-0.4, 0.4)
    strut((x - 0.018 * math.cos(a), y - 0.018 * math.sin(a), 0.033 + t * 0.004), (x + 0.018 * math.cos(a), y + 0.018 * math.sin(a), 0.036), 0.0018, zinc, verts=5)
    cyl(0.004, 0.002, loc=(x + 0.019 * math.cos(a), y + 0.019 * math.sin(a), 0.037), m=zinc, verts=8)
# the open lid flap leaning back
o = box((0.12, 0.08, 0.002), loc=(0, 0, 0), m=card)
o.location = (0, 0.04 + 0.04 * math.cos(1.2), 0.05 + 0.04 * math.sin(1.2)); o.rotation_euler = (1.2 + math.pi, 0, 0); apply(o)
export('fastener-box')
