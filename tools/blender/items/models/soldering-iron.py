# Pen soldering iron resting in its coil stand: iron 0.23 m long, stand 0.13 m long.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
handle = mat('handle', (0.1, 0.35, 0.75), rough=0.5)
black = mat('black', (0.07, 0.07, 0.08), rough=0.6)
steel = mat('steel', (0.7, 0.7, 0.72), metal=1.0, rough=0.3)
sponge = mat('sponge', (0.95, 0.85, 0.2), rough=0.95)
# stand base with a sponge tray
box((0.13, 0.09, 0.012), loc=(0, 0, 0.006), m=black, bevel=0.004)
box((0.05, 0.05, 0.01), loc=(-0.035, 0, 0.017), m=sponge)
# coil holder, tilted up toward +X
a = math.radians(30)
base = Vector((0.0, 0.0, 0.03))
d = Vector((math.cos(a), 0, math.sin(a)))
for k in range(9):
    p = base + d * (0.012 * k)
    torus(0.016, 0.0015, loc=p, m=steel, rot=(0, math.pi / 2 - a, 0), maj=12, mn=4)
strut((0.0, 0.0, 0.012), tuple(base), 0.004, steel)
strut((0.05, 0, 0.012), tuple(base + d * 0.06), 0.004, steel)
# the iron lies in the coil: tip down-left, handle up-right
p0 = base + d * -0.06
tipend = p0 - d * 0.03
strut(tuple(tipend), tuple(p0), 0.0012, steel, r2=0.003)
strut(tuple(p0), tuple(p0 + d * 0.09), 0.0035, steel)
strut(tuple(p0 + d * 0.09), tuple(p0 + d * 0.11), 0.009, black, r2=0.006, verts=12)
strut(tuple(p0 + d * 0.11), tuple(p0 + d * 0.2), 0.009, handle, verts=12)
strut(tuple(p0 + d * 0.2), tuple(p0 + d * 0.225), 0.004, black, r2=0.009, verts=10)
export('soldering-iron')
