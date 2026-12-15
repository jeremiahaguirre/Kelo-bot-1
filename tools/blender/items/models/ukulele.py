# Soprano ukulele: 0.53 m long, body 0.18 m wide and 0.065 m deep, lying on its back.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('mahogany', (0.62, 0.35, 0.18), rough=0.45)
dark = mat('fretboard', (0.18, 0.1, 0.06), rough=0.5)
black = mat('black', (0.04, 0.04, 0.04), rough=0.5)
nylon = mat('strings', (0.95, 0.95, 0.9), rough=0.4)
# body outline: two bouts and a waist, along X (lower bout at the tail, upper bout toward the neck)
def half(x):
    w = 0.0
    for c, r in ((-0.18, 0.08), (-0.07, 0.064)):
        if abs(x - c) < r: w = max(w, math.sqrt(r * r - (x - c) ** 2))
    return w
xs = [-0.26 + 0.254 * k / 30 for k in range(31)]
top = [(x, max(half(x), 0.004)) for x in xs]
pts = top + [(x, -y) for x, y in reversed(top)]
o = extrude_poly(pts, 0.065, wood, loc=(0, 0, 0.0325))
cyl(0.024, 0.002, loc=(-0.085, 0, 0.0655), m=black, verts=20)  # sound hole
box((0.012, 0.06, 0.006), loc=(-0.2, 0, 0.068), m=dark)       # bridge
box((0.2, 0.038, 0.018), loc=(0.09, 0, 0.055), m=wood)       # neck
box((0.2, 0.036, 0.004), loc=(0.09, 0, 0.066), m=dark)      # fretboard
box((0.07, 0.055, 0.016), loc=(0.225, 0, 0.055), m=wood, bevel=0.004)  # headstock
for i in range(4):
    y = -0.012 + i * 0.008
    strut((-0.2, y, 0.072), (0.19, y, 0.07), 0.0006, nylon, verts=4)
for sx, sy in ((0.21, 0.03), (0.245, 0.03), (0.21, -0.03), (0.245, -0.03)):
    strut((sx, sy, 0.055), (sx, sy * 1.6, 0.055), 0.004, black, verts=6)
export('ukulele')
