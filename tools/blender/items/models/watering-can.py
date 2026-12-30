# Galvanised 9 litre watering can: 0.5 m from rose to back, 0.3 m tall.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
zinc = mat('galvanised', (0.68, 0.7, 0.72), metal=0.9, rough=0.45)
# body: an upright oval drum, open at the back half of its top (where the water goes in), a sheet over the front half
o = lathe([(0, 0.014), (0.096, 0.014), (0.096, 0.258), (0.1, 0.262), (0.1035, 0.258), (0.1, 0.25), (0.1, 0.0), (0, 0.0)], m=zinc, steps=28)
o.scale = (1.15, 0.85, 1); apply(o)
o = cyl(0.115 * 1.0, 0.012, loc=(0, 0, 0.006), m=zinc, verts=24); o.scale = (1.15, 0.85, 1); apply(o)
pts = [(0.099 * 1.15 * math.cos(t), 0.099 * 0.85 * math.sin(t)) for t in [math.radians(-78 + 156 * i / 14) for i in range(15)]]
extrude_poly(pts, 0.003, m=zinc, loc=(0, 0, 0.252))
# spout from low on the front, rising at 35 degrees
a = math.radians(35); L = 0.32
cx, cz = 0.1 + math.cos(a) * L / 2 - 0.02, 0.06 + math.sin(a) * L / 2
cyl(0.018, L, loc=(cx, 0, cz), m=zinc, rot=(0, math.pi / 2 - a, 0), verts=12, r2=0.012)
tip = (cx + math.cos(a) * L / 2, cz + math.sin(a) * L / 2)
cyl(0.014, 0.05, loc=(tip[0] + 0.015, 0, tip[1] + 0.01), m=zinc, rot=(0, math.pi / 2 - a, 0), verts=12, r2=0.035)
# handle arching over the top, from the back
o = torus(0.1, 0.009, loc=(-0.03, 0, 0.26), m=zinc, rot=(math.pi / 2, 0, 0), maj=24, mn=6)
apply(o)
bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0.244], context='VERTS'); bm.to_mesh(o.data); bm.free()   # (an arch: the ring's lower half stood in the open can)
box((0.02, 0.02, 0.12), loc=(-0.13, 0, 0.18), m=zinc)
export('watering-can')
