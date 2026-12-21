# TIG torch: a WP-17 air-cooled torch, 7.75 in long (0.197 m, 150 A; Miller Weldcraft A-150), with a No. 7 alumina cup,
# long back cap, 2.4 mm tungsten and the first of its lead.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
black = mat('body', (0.07, 0.07, 0.08), rough=0.55)
pink = mat('alumina', (0.86, 0.62, 0.55), rough=0.6)
steel = mat('tungsten', (0.72, 0.72, 0.74), metal=1.0, rough=0.3)
blue = mat('band', (0.1, 0.3, 0.7), rough=0.5)
# the handle along x, ribbed; the head at its front, cup turned down 70 degrees
cyl(0.0125, 0.125, loc=(-0.0135, 0, 0.055), m=black, rot=(0, math.pi / 2, 0), verts=18)
for i in range(9): torus(0.0126, 0.0014, loc=(-0.065 + i * 0.012, 0, 0.055), m=black, rot=(0, math.pi / 2, 0), maj=18, mn=5)
cyl(0.0132, 0.008, loc=(0.045, 0, 0.055), m=blue, rot=(0, math.pi / 2, 0), verts=18)
strut((0.049, 0, 0.055), (0.079, 0, 0.055), 0.0085, black, verts=14)
a = math.radians(20); d = Vector((math.sin(a), 0, -math.cos(a))); c = Vector((0.0805, 0, 0.055))
strut(c - d * 0.016, c + d * 0.016, 0.0125, black, verts=18)
strut(c + d * 0.016, c + d * 0.042, 0.0085, pink, verts=18, r2=0.0065)
strut(c + d * 0.04, c + d * 0.05, 0.0012, steel, r2=0.0003)
strut(c - d * 0.016, c - d * 0.045, 0.0085, black, verts=14, r2=0.0065); 
strut((-0.076, 0, 0.055), (-0.1, 0, 0.053), 0.0085, black, verts=12, r2=0.0065)
export('tig-torch')
