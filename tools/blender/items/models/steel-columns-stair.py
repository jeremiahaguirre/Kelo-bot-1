# Two W200 steel columns 4.0 m long (203 x 203 mm, 11 mm flanges, 7.2 mm web: W200x46) with base plates, lying beside one flight of
# steel stair 0.9 m wide: C200 stringers, twelve 0.28 m treads at a 0.18 m rise. Lengths est.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('primer', (0.36, 0.38, 0.4), metal=0.5, rough=0.55)
tread = mat('grating', (0.62, 0.64, 0.66), metal=0.8, rough=0.45)
for y in (-0.75, -1.05):
    box((4.0, 0.203, 0.011), loc=(0, y, 0.0055 + 0.0), m=steel)
    box((4.0, 0.203, 0.011), loc=(0, y, 0.1975), m=steel)
    box((4.0, 0.0072, 0.181), loc=(0, y, 0.1015), m=steel)
    box((0.02, 0.28, 0.28), loc=(-2.0, y, 0.14), m=steel)
n, rise, going = 12, 0.18, 0.28
a = math.atan2(rise, going); L = n * math.hypot(rise, going)
# the flight lies on its stringers' long edge, treads upright in it
for s in (-1, 1):
    box((L, 0.008, 0.203), loc=(0, s * 0.45 + 0.1, 0.1015), m=steel)
    for z in (0.004, 0.199): box((L, 0.05, 0.008), loc=(0, s * 0.429 + 0.1, z), m=steel)
for k in range(n):
    x = -L / 2 + (k + 0.5) * L / n
    box((0.26, 0.86, 0.025), loc=(x, 0.1, 0.1), m=tread, rot=(0, a, 0))
export('steel-columns-stair')
