# Six-foot folding table: 1.83 x 0.76 m top, 0.74 m high (72 x 30 x 29 in, the standard 6 ft folding table), a
# dark laminate top with a 40 mm apron and folding steel legs, a modesty panel at the front (+y in Blender, -z in the game) where he stands.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
top = mat('laminate', (0.36, 0.27, 0.21), rough=0.5)
steel = mat('legs', (0.15, 0.15, 0.17), metal=0.6, rough=0.4)
panel = mat('panel', (0.2, 0.2, 0.24), rough=0.7)
L, W, H = 1.83, 0.76, 0.74
box((L, W, 0.03), loc=(0, 0, H - 0.015), m=top, bevel=0.005)
box((L - 0.04, W - 0.04, 0.04), loc=(0, 0, H - 0.05), m=panel)
box((L - 0.2, 0.012, 0.4), loc=(0, W / 2 - 0.06, H - 0.27), m=panel)
for sx in (-1, 1):
    for sy in (-1, 1):
        strut((sx * (L / 2 - 0.12), sy * (W / 2 - 0.08), 0.0), (sx * (L / 2 - 0.12), sy * (W / 2 - 0.08), H - 0.07), 0.013, m=steel)
    strut((sx * (L / 2 - 0.12), -(W / 2 - 0.08), 0.12), (sx * (L / 2 - 0.12), W / 2 - 0.08, 0.12), 0.01, m=steel)
export('casting-table')
