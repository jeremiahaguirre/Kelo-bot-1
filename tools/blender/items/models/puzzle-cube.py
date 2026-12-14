# Wooden 3D puzzle cube: 60 mm across, 27 small blocks in maple and walnut, checkered.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
light = mat('maple', (0.88, 0.75, 0.52), rough=0.6)
dark = mat('walnut', (0.45, 0.28, 0.16), rough=0.6)
s = 0.0195; step = 0.0202
for i in range(3):
    for j in range(3):
        for k in range(3):
            box((s, s, s), loc=((i - 1) * step, (j - 1) * step, s / 2 + k * step), m=light if (i + j + k) % 2 == 0 else dark, bevel=0.0012)
export('puzzle-cube')
