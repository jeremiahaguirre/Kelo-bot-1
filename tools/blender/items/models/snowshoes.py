# Pair of aluminium-frame snowshoes, 0.76 m long and 0.23 m wide each, lying side by side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
frame = mat('frame', (0.75, 0.76, 0.78), metal=1.0, rough=0.35)
deck = mat('deck', (0.1, 0.35, 0.6), rough=0.7)
strap = mat('strap', (0.08, 0.08, 0.09), rough=0.8)
def shoe(ox):
    # teardrop outline: round toe at +Y, tapering tail at -Y
    pts = []
    for k in range(24):
        t = 2 * math.pi * k / 24
        x = 0.115 * math.cos(t)
        y = 0.38 * math.sin(t)
        if y < 0: x *= (1 + y / 0.38 * 0.55)
        pts.append((ox + x, y))
    extrude_poly(pts, 0.004, deck, loc=(0, 0, 0.02))
    for i in range(24):
        a, b = pts[i], pts[(i + 1) % 24]
        strut((a[0], a[1], 0.02), (b[0], b[1], 0.02), 0.009, frame, verts=6)
    # binding: a toe cage and heel strap
    box((0.13, 0.12, 0.03), loc=(ox, 0.08, 0.04), m=strap, bevel=0.01)
    torus(0.05, 0.008, loc=(ox, -0.03, 0.05), m=strap, rot=(0, 0, 0), maj=14, mn=4)
    box((0.1, 0.03, 0.012), loc=(ox, 0.02, 0.026), m=frame)
shoe(-0.13); shoe(0.13)
export('snowshoes')
