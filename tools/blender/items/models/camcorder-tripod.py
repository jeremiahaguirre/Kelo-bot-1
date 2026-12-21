# Casting camera: a prosumer camcorder (0.24 x 0.09 x 0.1 m with its lens hood, est.) on a video tripod with a fluid
# head and pan bar, the lens at 1.45 m (est., eye level for a standing read); legs spread 0.9 m. The lens looks +y in Blender (-z in the game).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
alu = mat('legs', (0.2, 0.2, 0.22), metal=0.7, rough=0.4)
black = mat('body', (0.06, 0.06, 0.07), rough=0.45)
glass = mat('lens', (0.1, 0.15, 0.25), metal=0.3, rough=0.1)
red = mat('tally', (0.9, 0.1, 0.1), rough=0.3)
HUB = 1.33
for k in range(3):
    a = math.pi / 2 + k * 2 * math.pi / 3
    strut((0.45 * math.cos(a), 0.45 * math.sin(a), 0.0), (0.04 * math.cos(a), 0.04 * math.sin(a), HUB), 0.012, m=alu)
    strut((0.2 * math.cos(a), 0.2 * math.sin(a), 0.75), (0, 0, 0.62), 0.006, m=alu)
cyl(0.035, 0.08, loc=(0, 0, HUB + 0.02), m=black, verts=14)
box((0.07, 0.09, 0.03), loc=(0, 0, HUB + 0.075), m=black)
strut((0, -0.04, HUB + 0.07), (0.05, -0.38, HUB - 0.02), 0.009, m=black)
box((0.09, 0.2, 0.1), loc=(0, 0.02, HUB + 0.14), m=black, bevel=0.01)
cyl(0.035, 0.07, loc=(0, 0.155, HUB + 0.14), m=black, rot=(math.pi / 2, 0, 0), verts=16)
cyl(0.028, 0.004, loc=(0, 0.19, HUB + 0.14), m=glass, rot=(math.pi / 2, 0, 0), verts=16)
sphere(0.006, loc=(0, 0.12, HUB + 0.193), m=red, seg=8, rings=4)
# (the feet on the floor: the slanted legs' ends trimmed to z = 0)
o = join_all('camcorder-tripod')
from mathutils import Vector
o.location = (0, 0, -min((o.matrix_world @ Vector(c)).z for c in o.bound_box)); apply(o)
export('camcorder-tripod')
