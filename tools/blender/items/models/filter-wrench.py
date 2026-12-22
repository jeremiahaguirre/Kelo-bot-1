# Band oil-filter wrench for a 4.66 in filter: a steel band 0.119 m inside and a 0.2 m vinyl grip (est.), handle up.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('band', (0.7, 0.71, 0.73), metal=1.0, rough=0.35)
red = mat('grip', (0.7, 0.08, 0.06), rough=0.55)
R = 0.0605
lathe([(R, -0.0125), (R + 0.0012, -0.0125), (R + 0.0012, 0.0125), (R, 0.0125), (R, -0.0125)], m=steel, steps=44).rotation_euler = (math.pi / 2, 0, 0)
for o in bpy.context.scene.objects: o.location = (0, 0, R + 0.0012)
box((0.022, 0.026, 0.02), loc=(0, 0, 2 * R + 0.009), m=steel, bevel=0.003); cyl(0.004, 0.034, loc=(0, 0, 2 * R + 0.009), m=steel, rot=(math.pi / 2, 0, 0), verts=10)
strut((0, 0, 2 * R + 0.015), (0, 0, 2 * R + 0.215), 0.006, steel, verts=10); strut((0, 0, 2 * R + 0.085), (0, 0, 2 * R + 0.219), 0.0125, red, verts=14)
export('filter-wrench')
