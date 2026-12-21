# Blush (powder) brush: 0.17 m long (est., typical blush brushes are 16-18 cm), lacquered wood handle 9.5 mm across
# tapering to 7 mm, a 25 mm aluminium ferrule, a domed goat-hair head 30 mm across and 32 mm long. Lies along +x
# (bristles at +x), resting on its head and the end of its handle.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('handle', (0.08, 0.07, 0.08), rough=0.25)
ferrule = mat('ferrule', (0.78, 0.6, 0.45), metal=1.0, rough=0.3)
hair = mat('bristles', (0.86, 0.78, 0.68), rough=0.9)
dark = mat('tips', (0.35, 0.27, 0.22), rough=0.9)
# along z first (handle end at z=0), then laid down
lathe([(0.0, 0.0), (0.0035, 0.0), (0.004, 0.004), (0.0048, 0.06), (0.00475, 0.11), (0.0055, 0.113)], wood, steps=20)
lathe([(0.0055, 0.113), (0.007, 0.115), (0.007, 0.135), (0.0085, 0.138)], ferrule, steps=20)
lathe([(0.0085, 0.138), (0.0125, 0.146), (0.015, 0.155)], hair, steps=20)
lathe([(0.015, 0.155), (0.0145, 0.162), (0.011, 0.167), (0.0055, 0.1695), (0.0, 0.170)], dark, steps=20)
o = join_all('makeup-brush')
# lying: axis along +x, tilted so the head (r 15 mm) and the handle end (r 3.5 mm) both touch z = 0
tilt = math.asin((0.015 - 0.0035) / 0.155)
o.rotation_euler = (0, math.pi / 2 - tilt, 0); apply(o)
import bpy
from mathutils import Vector
bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
mnx = min(v.x for v in bb); mxx = max(v.x for v in bb); mnz = min(v.z for v in bb)
o.location = (-(mnx + mxx) / 2, 0, -mnz); apply(o)
export('makeup-brush')
