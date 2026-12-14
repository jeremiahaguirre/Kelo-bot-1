# Baseball cap: crown 0.19 m long, 0.27 m from back to the tip of the brim, 0.12 m tall.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
cloth = mat('cloth', (0.45, 0.1, 0.15), rough=0.95)
under = mat('under', (0.2, 0.2, 0.22), rough=0.9)
o = sphere(0.095, loc=(0, 0, 0), m=cloth, seg=20, rings=10, scale=(1.0, 0.95, 1.15))
# keep the top half: cut off below z = 0
import bmesh
bm = bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
bm.to_mesh(o.data); bm.free()
sphere(0.008, loc=(0, 0, 0.108), m=cloth, seg=8, rings=4)  # button
# brim: a flat, gently curved shape out the front (+X)
pts = [(0.07 + 0.095 * math.cos(t) * 0.95, 0.09 * math.sin(t)) for t in [math.pi / 2 - math.pi * k / 16 for k in range(17)]]
pts = [(0.0, 0.09)] + pts + [(0.0, -0.09)]
b = extrude_poly(pts, 0.004, cloth, loc=(0, 0, 0.004))
for v in b.data.vertices:
    v.co.z -= 0.025 * (v.co.y / 0.09) ** 2 + 0.01 * max(0, v.co.x - 0.07) / 0.09
export('ball-cap')
