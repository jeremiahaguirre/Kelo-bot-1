# Blister pack of four AA batteries: card 0.1 x 0.16 m, 15 mm thick, lying flat.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
card = mat('card', (0.95, 0.75, 0.1), rough=0.7)
blister = mat('blister', (0.9, 0.95, 1.0), rough=0.05, alpha=0.35)
body = mat('battery', (0.08, 0.08, 0.09), metal=0.4, rough=0.4)
band = mat('band', (0.85, 0.55, 0.1), metal=0.6, rough=0.35)
tip = mat('tip', (0.8, 0.8, 0.82), metal=1.0, rough=0.3)
box((0.1, 0.16, 0.0015), loc=(0, 0, 0.00075), m=card)
box((0.075, 0.06, 0.003), loc=(0, 0.045, 0.003), m=mat('logo', (0.1, 0.2, 0.6), rough=0.6))
box((0.074, 0.058, 0.016), loc=(0, -0.025, 0.0095), m=blister)
for i in range(4):
    x = -0.0255 + i * 0.017
    strut((x, -0.0495, 0.0087), (x, -0.0005, 0.0087), 0.007, body, verts=12)
    strut((x, -0.015, 0.0087), (x, -0.0005, 0.0087), 0.00705, band, verts=12)
    strut((x, -0.0005, 0.0087), (x, 0.0012, 0.0087), 0.0025, tip, verts=8)
export('battery-pack')
