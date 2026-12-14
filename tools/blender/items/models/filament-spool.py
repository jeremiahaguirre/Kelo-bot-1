# 1 kg spool of 1.75 mm PLA filament: 200 mm across, 65 mm wide.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
spool = mat('spool', (0.12, 0.12, 0.13), rough=0.5)
pla = mat('pla', (0.1, 0.55, 0.85), rough=0.35)
# standing on its rim, axis along Y
rot = (math.pi / 2, 0, 0)
for s in (-1, 1):
    o = lathe([(0.027, -0.002), (0.1, -0.002), (0.1, 0.002), (0.027, 0.002)], spool, steps=32)
    o.rotation_euler = rot; o.location = (0, s * 0.0305, 0.1); apply(o)
o = lathe([(0.027, -0.03), (0.05, -0.03), (0.05, 0.03), (0.027, 0.03)], spool, steps=24)
o.rotation_euler = rot; o.location = (0, 0, 0.1); apply(o)
# wound filament with slight ridges
prof = [(0.05, -0.0295)] + [(0.088 + 0.0015 * (k % 2), -0.0295 + 0.059 * k / 10) for k in range(11)] + [(0.05, 0.0295)]
o = lathe(prof, pla, steps=32)
o.rotation_euler = rot; o.location = (0, 0, 0.1); apply(o)
export('filament-spool')
