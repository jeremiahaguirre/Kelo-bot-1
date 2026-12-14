# Hand-loomed throw blanket, folded: 0.42 x 0.32 m, 0.1 m tall, striped with fringes.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
cols = [mat('w1', (0.9, 0.85, 0.75), rough=1.0), mat('w2', (0.75, 0.35, 0.2), rough=1.0), mat('w3', (0.25, 0.4, 0.35), rough=1.0)]
for i in range(5):
    box((0.42, 0.32, 0.02), loc=(0, 0, 0.01 + i * 0.02), m=cols[i % 3], bevel=0.008)
for k in range(12):
    y = -0.15 + k * 0.0273
    box((0.03, 0.006, 0.004), loc=(0.225, y, 0.09), m=cols[0])
export('throw-blanket')
