# Inflatable beach ball, 0.4 m across, six coloured panels.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
import bmesh
reset()
cols = [(0.9, 0.15, 0.15), (0.97, 0.97, 0.95), (0.15, 0.4, 0.9), (0.98, 0.8, 0.1), (0.97, 0.97, 0.95), (0.2, 0.7, 0.3)]
R = 0.2
o = sphere(R, loc=(0, 0, R * 0.97), seg=24, rings=12)
mats = [mat('panel%d' % i, c, rough=0.35) for i, c in enumerate(cols)]
o.data.materials.clear()
for m in mats: o.data.materials.append(m)
for p in o.data.polygons:
    c = p.center
    a = math.atan2(c.y, c.x) % (2 * math.pi)
    p.material_index = int(a / (2 * math.pi) * 6) % 6
for z in (R * 0.97 + R, R * 0.97 - R):
    cyl(0.03, 0.004, loc=(0, 0, z - 0.002 * (1 if z > R else -1)), m=mats[1], verts=16)
# sits slightly squashed on the ground
for v in o.data.vertices:
    if v.co.z < 0.03: v.co.z = max(v.co.z, 0.0)
export('beach-ball')
