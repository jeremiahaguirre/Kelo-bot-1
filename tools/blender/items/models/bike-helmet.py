# Youth bike helmet: a 54-56 cm head size shell, about 0.26 m long, 0.21 m wide, 0.15 m tall (est.), with vents,
# a peak at the front and the chin straps tucked inside. Sits on its rim (z = 0), front to +x.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
shell = mat('shell', (0.1, 0.55, 0.85), rough=0.35)
liner = mat('liner', (0.12, 0.12, 0.13), rough=0.9)
strap = mat('strap', (0.06, 0.06, 0.07), rough=0.8)
s = sphere(0.5, m=shell, seg=24, rings=12, scale=(0.26, 0.21, 0.30))
for v in s.data.vertices:   # keep the top half (the shell), the open rim on z = 0
    if v.co.z < 0: v.co.z = 0
i = sphere(0.5, m=liner, seg=20, rings=10, scale=(0.235, 0.185, 0.27), loc=(0, 0, -0.002))
for v in i.data.vertices:
    if v.co.z < 0: v.co.z = 0
def crown(x, y): return 0.15 * math.sqrt(max(0.0, 1 - (x / 0.13) ** 2 - (y / 0.105) ** 2))
for k in range(5):   # vents: dark slots set into the crown
    x = -0.08 + k * 0.04
    for y in (-0.035, 0.035):
        box((0.026, 0.011, 0.008), loc=(x, y, crown(x, y) - 0.002), m=liner, rot=(0, math.atan2(0.15 * x / 0.13 ** 2, max(0.05, crown(x, y) / 0.15)), 0))
box((0.05, 0.16, 0.006), loc=(0.135, 0, 0.03), m=shell, rot=(0, -0.25, 0))   # peak
for y in (-0.095, 0.095):   # the chin straps tucked inside the rim, as it sits on a shelf
    strut((0.02, y, 0.012), (-0.06, y * 0.5, 0.008), 0.004, strap)
box((0.03, 0.05, 0.008), loc=(-0.07, 0, 0.006), m=strap)   # buckle
export('bike-helmet')
