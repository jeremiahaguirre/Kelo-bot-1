# Tin watercolour paint set, open: 0.2 x 0.09 m base, lid open behind it, 12 pans of colour and a brush.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
tin = mat('tin', (0.12, 0.12, 0.14), metal=0.6, rough=0.45)
white = mat('enamel', (0.95, 0.95, 0.93), rough=0.4)
wood = mat('brush', (0.75, 0.55, 0.3), rough=0.5)
hair = mat('bristle', (0.25, 0.18, 0.12), rough=0.8)
colors = [(0.9, 0.85, 0.15), (0.95, 0.55, 0.1), (0.85, 0.15, 0.12), (0.7, 0.1, 0.35), (0.45, 0.15, 0.6), (0.15, 0.25, 0.75),
          (0.15, 0.55, 0.85), (0.15, 0.55, 0.3), (0.45, 0.65, 0.15), (0.55, 0.35, 0.18), (0.35, 0.2, 0.12), (0.1, 0.1, 0.1)]
box((0.2, 0.09, 0.015), loc=(0, 0, 0.0075), m=tin, bevel=0.003)
for i, c in enumerate(colors):
    x = -0.0825 + (i % 6) * 0.033; y = -0.018 + (i // 6) * 0.036
    box((0.028, 0.03, 0.003), loc=(x, y, 0.0155), m=white)
    box((0.022, 0.024, 0.002), loc=(x, y, 0.017), m=mat('c%d' % i, c, rough=0.5))
o = box((0.2, 0.09, 0.006), loc=(0, 0, 0), m=white)
o.location = (0, 0.045 + 0.045 * math.cos(1.25), 0.015 + 0.045 * math.sin(1.25)); o.rotation_euler = (1.25, 0, 0); apply(o)
strut((-0.09, -0.06, 0.005), (0.08, -0.06, 0.005), 0.0035, wood, r2=0.002)
strut((-0.11, -0.06, 0.005), (-0.09, -0.06, 0.005), 0.0015, hair, r2=0.003)
export('watercolour-set')
