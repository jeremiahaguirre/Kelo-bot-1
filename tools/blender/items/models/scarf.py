# Folded scarf: 0.3 x 0.18 m, 40 mm thick, two tails hanging over the end.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
wool = mat('scarf', (0.85, 0.65, 0.2), rough=1.0)
stripe = mat('stripe', (0.55, 0.12, 0.15), rough=1.0)
for i in range(4):
    box((0.3, 0.18, 0.01), loc=(0, 0, 0.005 + i * 0.01), m=wool if i % 2 else stripe, bevel=0.004)
for s in (-1, 1):
    box((0.012, 0.07, 0.03), loc=(0.156, s * 0.045, 0.02), m=wool, bevel=0.004)
    for k in range(5):
        box((0.02, 0.004, 0.002), loc=(0.17, s * 0.045 - 0.028 + k * 0.014, 0.002), m=wool)
export('scarf')
