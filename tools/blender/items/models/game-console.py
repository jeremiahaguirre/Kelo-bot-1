# Retro handheld game console (a generic landscape design): 0.16 x 0.07 x 0.025 m, lying flat.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
shell = mat('shell', (0.1, 0.55, 0.55), rough=0.45)
bezel = mat('bezel', (0.06, 0.06, 0.07), rough=0.3)
screen = mat('screen', (0.2, 0.35, 0.6), metal=0.2, rough=0.15)
dark = mat('dpad', (0.08, 0.08, 0.09), rough=0.5)
btn = mat('buttons', (0.97, 0.75, 0.15), rough=0.4)
o = box((0.16, 0.07, 0.025), loc=(0, 0, 0.0125), m=shell, bevel=0.008)
box((0.075, 0.052, 0.002), loc=(0, 0, 0.0255), m=bezel, bevel=0.003)
box((0.062, 0.042, 0.0015), loc=(0, 0, 0.0265), m=screen)
cyl(0.011, 0.003, loc=(-0.06, 0.004, 0.026), m=dark, verts=14)  # thumb stick pad
box((0.016, 0.005, 0.003), loc=(-0.06, 0.004, 0.0285), m=shell)
box((0.005, 0.016, 0.003), loc=(-0.06, 0.004, 0.0285), m=shell)
for (x, y) in ((0.054, 0.012), (0.066, 0.0), (0.054, -0.012), (0.042, 0.0)):
    cyl(0.0042, 0.004, loc=(x, y, 0.0265), m=btn, verts=10)
for x in (-0.045, 0.045):
    box((0.02, 0.006, 0.006), loc=(x, 0.034, 0.02), m=dark, bevel=0.002)  # shoulder buttons
export('game-console')
