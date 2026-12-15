# Bar of surf wax in its paper wrapper: 90 mm across, 25 mm thick (a rounded puck).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wax = mat('wax', (0.96, 0.92, 0.75), rough=0.6)
paper = mat('wrapper', (0.2, 0.6, 0.75), rough=0.7)
print_ = mat('print', (0.98, 0.7, 0.2), rough=0.7)
lathe([(0.0, 0.0), (0.04, 0.0), (0.045, 0.006), (0.045, 0.014), (0.0, 0.014)], paper, steps=24)
lathe([(0.0, 0.014), (0.045, 0.014), (0.043, 0.022), (0.035, 0.026), (0.0, 0.026)], wax, steps=24)
cyl(0.03, 0.001, loc=(0, -0.0, 0.0005), m=print_, verts=16)
export('surf-wax')
