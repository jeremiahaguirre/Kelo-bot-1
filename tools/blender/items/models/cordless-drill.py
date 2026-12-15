# Cordless drill-driver: about 0.25 m tall with its battery, 0.2 m long with the chuck.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
body = mat('body', (0.95, 0.68, 0.1), rough=0.5)
black = mat('black', (0.08, 0.08, 0.09), rough=0.7)
chrome = mat('chuck', (0.55, 0.56, 0.58), metal=1.0, rough=0.3)
# battery pack
box((0.1, 0.075, 0.075), loc=(-0.005, 0, 0.0375), m=black, bevel=0.008)
box((0.085, 0.07, 0.012), loc=(-0.005, 0, 0.081), m=body, bevel=0.004)
# grip, leaning back a little
box((0.045, 0.05, 0.12), loc=(-0.015, 0, 0.145), m=black, rot=(0, math.radians(-12), 0), bevel=0.012)
# motor housing
cyl(0.034, 0.14, loc=(0.015, 0, 0.22), m=body, rot=(0, math.pi / 2, 0), verts=16)
sphere(0.034, loc=(-0.055, 0, 0.22), m=body, seg=16, rings=8, scale=(0.6, 1, 1))
cyl(0.03, 0.03, loc=(0.1, 0, 0.22), m=black, rot=(0, math.pi / 2, 0), verts=16, r2=0.026)
# chuck and bit
cyl(0.021, 0.045, loc=(0.137, 0, 0.22), m=chrome, rot=(0, math.pi / 2, 0), verts=14, r2=0.016)
cyl(0.003, 0.05, loc=(0.183, 0, 0.22), m=chrome, rot=(0, math.pi / 2, 0), verts=6)
# trigger
box((0.012, 0.016, 0.03), loc=(0.017, 0, 0.175), m=black, bevel=0.003)
export('cordless-drill')
