# Mini film clapperboard: 0.2 x 0.18 m slate with a hinged striped clapper, standing a little open.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
black = mat('slate', (0.06, 0.06, 0.07), rough=0.5)
white = mat('white', (0.95, 0.95, 0.95), rough=0.5)
chalk = mat('lines', (0.85, 0.85, 0.85), rough=0.7)
# lying flat on the ground, slate along X/Y
box((0.2, 0.15, 0.006), loc=(0, 0, 0.003), m=black)
for y in (-0.04, 0.0, 0.04):
    box((0.18, 0.003, 0.0006), loc=(0, y, 0.0063), m=chalk)
box((0.003, 0.08, 0.0006), loc=(0.0, -0.02, 0.0063), m=chalk)
def stripes(z, tilt):
    for i in range(6):
        o = box((0.0333, 0.028, 0.006), loc=(0, 0, 0), m=black if i % 2 else white)
        o.rotation_euler = (tilt, 0, 0)
        o.location = (-0.1 + 0.0333 * (i + 0.5), 0.089 + 0.014 * (1 - math.cos(tilt)), z + 0.014 * math.sin(tilt)); apply(o)
stripes(0.003, 0.0)
stripes(0.01, 0.35)
cyl(0.004, 0.012, loc=(-0.1, 0.077, 0.006), m=white, rot=(0, math.pi / 2, 0), verts=8)
export('clapperboard')
