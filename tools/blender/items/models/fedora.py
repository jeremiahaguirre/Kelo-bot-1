# Felt fedora: brim 0.32 m across, 0.13 m tall, pinched crown and a band.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
felt = mat('felt', (0.25, 0.25, 0.27), rough=0.9)
band = mat('band', (0.45, 0.08, 0.12), rough=0.6)
lathe([(0.0, 0.006), (0.16, 0.0), (0.16, 0.006), (0.09, 0.014), (0.085, 0.03), (0.082, 0.11), (0.06, 0.125), (0.0, 0.118)], felt, steps=28)
o = bpy.context.scene.objects[-1]
for v in o.data.vertices:
    if v.co.z > 0.09: v.co.y *= 0.82  # pinch the crown
    r = math.hypot(v.co.x, v.co.y)
    if r > 0.12: v.co.z += 0.012 * (v.co.y / 0.16) ** 2  # brim snapped up at the sides
cyl(0.0855, 0.022, loc=(0, 0, 0.04), m=band, verts=28, fill=False)
export('fedora')
