# Stacking plastic crate, 600 x 400 x 300 mm (the common Euro footprint): ribbed vented walls, a stacking lip and two hand holes.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
blue = mat('hdpe', (0.1, 0.33, 0.62), rough=0.45)
W, D, H0, t = 0.6, 0.4, 0.3, 0.004
box((W - 0.03, D - 0.03, t), loc=(0, 0, 0.012), m=blue)
for x in range(-2, 3): box((0.006, D - 0.04, 0.012), loc=(x * 0.11, 0, 0.006), m=blue)
def wall(L, off, along):
    def b(l, h, c, z, d=t):
        box((l, d, h) if along == 'x' else (d, l, h), loc=(c, off, z) if along == 'x' else (off, c, z), m=blue)
    b(L, 0.07, 0, 0.043, 0.0052); b(L, 0.018, 0, 0.288, 0.0055)
    hole = 0.12 if along == 'y' else 0
    # upright slats with vents between, a hand hole under the rim of the short sides
    k = int(L / 0.04)
    for i in range(k + 1):
        c = -L / 2 + 0.008 + (L - 0.016) * i / k
        top = 0.2 if hole and abs(c) < hole / 2 + 0.005 else 0.28
        b(0.016, top - 0.078, c, (top + 0.078) / 2)
    for z in (0.14, 0.2): b(L, 0.012, 0, z, 0.0062)
    if hole:
        b(hole + 0.03, 0.014, 0, 0.207)
        b(hole, 0.02, 0, 0.28, 0.016)
for s in (-1, 1):
    wall(W - 0.02, s * (D / 2 - 0.01), 'x'); wall(D - 0.02, s * (W / 2 - 0.01), 'y')
    box((W, 0.02, 0.008), loc=(0, s * (D / 2 - 0.01), 0.296), m=blue)
    box((0.02, D - 0.0404, 0.008), loc=(s * (W / 2 - 0.01), 0, 0.296), m=blue)
    for q in (-1, 1): box((0.022, 0.022, 0.2915), loc=(s * (W / 2 - 0.014), q * (D / 2 - 0.014), 0.1458), m=blue)
export('plastic-crate')
