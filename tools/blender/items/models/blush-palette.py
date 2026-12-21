# Blush trio palette: 0.11 x 0.045 x 0.012 m (est., typical three-shade blush palettes are about 11 x 4.5 cm), a black
# compact with three round 30 mm pans pressed in rose, pink and coral (the studio's three blush shades).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
case = mat('compact', (0.06, 0.06, 0.07), rough=0.35)
rim = mat('rim', (0.75, 0.62, 0.45), metal=1.0, rough=0.3)
shades = [mat('rose', (0.98, 0.44, 0.52), rough=0.85), mat('pink', (0.99, 0.64, 0.69), rough=0.85), mat('coral', (0.99, 0.65, 0.65), rough=0.85)]
box((0.11, 0.045, 0.012), loc=(0, 0, 0.006), m=case, bevel=0.003)
for i, sm in enumerate(shades):
    x = (i - 1) * 0.035
    cyl(0.0155, 0.002, loc=(x, 0, 0.0115), m=rim, verts=24)
    cyl(0.0145, 0.0022, loc=(x, 0, 0.0118), m=sm, verts=24)
export('blush-palette')
