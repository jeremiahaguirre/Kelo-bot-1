# Souvenir snow globe: 0.11 m tall, glass dome 80 mm across on a wooden base, a palm tree and snow inside.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('base', (0.35, 0.2, 0.12), rough=0.5)
gold = mat('trim', (0.85, 0.68, 0.3), metal=1.0, rough=0.3)
glass = mat('glass', (0.85, 0.92, 1.0), rough=0.05, alpha=0.25)
snow = mat('snow', (0.97, 0.97, 1.0), rough=0.9)
trunk = mat('trunk', (0.5, 0.33, 0.18), rough=0.8)
leaf = mat('leaves', (0.15, 0.55, 0.2), rough=0.7)
lathe([(0.0, 0.0), (0.045, 0.0), (0.048, 0.008), (0.042, 0.03), (0.036, 0.032), (0.0, 0.032)], wood, steps=24)
torus(0.037, 0.003, loc=(0, 0, 0.032), m=gold, maj=24, mn=5)
sphere(0.04, loc=(0, 0, 0.068), m=glass, seg=20, rings=12)
cyl(0.034, 0.004, loc=(0, 0, 0.037), m=snow, verts=20)
strut((0, 0, 0.038), (0.004, 0, 0.085), 0.0025, trunk, verts=6)
for k in range(5):
    a = 2 * math.pi * k / 5
    o = sphere(0.012, loc=(0, 0, 0), m=leaf, seg=8, rings=4, scale=(1.4, 0.5, 0.25))
    o.rotation_euler = (0, 0.35, a); o.location = (0.004 + 0.011 * math.cos(a), 0.011 * math.sin(a), 0.083); apply(o)
import random; random.seed(2)
for i in range(14):
    a = random.uniform(0, 2 * math.pi); r = random.uniform(0.005, 0.03); z = random.uniform(0.045, 0.095)
    sphere(0.0015, loc=(r * math.cos(a), r * math.sin(a), z), m=snow, seg=4, rings=2)
export('snow-globe')
