# Tin wind-up frog toy: 70 mm long, 45 mm tall, with its key.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
green = mat('tin', (0.25, 0.65, 0.2), metal=0.5, rough=0.35)
yellow = mat('belly', (0.95, 0.85, 0.2), metal=0.4, rough=0.4)
black = mat('eyes', (0.05, 0.05, 0.05), rough=0.3)
steel = mat('key', (0.75, 0.75, 0.77), metal=1.0, rough=0.3)
sphere(0.028, loc=(0, 0, 0.024), m=green, seg=16, rings=8, scale=(1.25, 1.0, 0.75))
sphere(0.024, loc=(0.003, 0, 0.016), m=yellow, seg=12, rings=6, scale=(1.3, 0.9, 0.5))
for s in (-1, 1):
    sphere(0.009, loc=(0.022, s * 0.013, 0.043), m=green, seg=10, rings=5)
    sphere(0.005, loc=(0.027, s * 0.015, 0.047), m=black, seg=8, rings=4)
    sphere(0.012, loc=(-0.02, s * 0.025, 0.012), m=green, seg=10, rings=5, scale=(1.5, 0.7, 0.8))  # back legs
    strut((-0.005, s * 0.03, 0.006), (-0.035, s * 0.032, 0.003), 0.004, green, verts=6)
    strut((0.022, s * 0.018, 0.012), (0.03, s * 0.024, 0.0), 0.003, green, verts=6)  # front legs
strut((-0.03, 0, 0.03), (-0.042, 0, 0.034), 0.0015, steel)
box((0.003, 0.016, 0.01), loc=(-0.043, 0, 0.034), m=steel, bevel=0.001)
export('wind-up-frog')
