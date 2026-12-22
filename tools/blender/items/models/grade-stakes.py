# Bundle of wooden grade stakes: 1 x 2 x 24 in (19 x 38 x 610 mm dressed), pointed, 5 x 9 banded with two straps, and lath on top.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('pine', (0.83, 0.68, 0.45), rough=0.85)
wood2 = mat('pine2', (0.74, 0.58, 0.36), rough=0.85)
pink = mat('flag', (0.95, 0.25, 0.45), rough=0.6)
band = mat('strap', (0.1, 0.1, 0.11), rough=0.5)
import random; random.seed(4)
W, T, L = 0.038, 0.019, 0.61
for r in range(8):
    for c in range(5):
        x = (c - 2) * (W + 0.0008); z = T / 2 + r * (T + 0.0004); j = random.uniform(-0.006, 0.006); m = wood if random.random() < 0.6 else wood2
        extrude_poly([(-W / 2, -L / 2), (W / 2, -L / 2), (W / 2, L / 2 - 0.07), (0, L / 2), (-W / 2, L / 2 - 0.07)], T, m=m, loc=(x, j, z))
top = 8 * (T + 0.0004)
for c in range(4): box((0.038, 0.6, 0.008), loc=((c - 1.5) * 0.045, random.uniform(-0.004, 0.004), top + 0.004), m=wood2 if c % 2 else wood)
for y in (-0.19, 0.12):
    box((0.2, 0.016, 0.0012), loc=(0, y, top + 0.0088), m=band)
    for s in (-1, 1): box((0.0012, 0.016, top + 0.0088), loc=(s * 0.0985, y, (top + 0.0088) / 2), m=band)
for c in range(3): box((0.03, 0.025, 0.001), loc=((c - 1) * 0.05, -0.27, top + 0.0088), m=pink)
export('grade-stakes')
