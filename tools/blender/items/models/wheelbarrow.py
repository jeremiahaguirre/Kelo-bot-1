# Contractor's wheelbarrow resting on its legs: 1.45 m long, 0.64 m wide, handles 0.6 m up, steel tray,
# pneumatic wheel at the front. Handles at +Y (they end up toward Kelo, as on the drawn one).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
tray = mat('tray', (0.12, 0.45, 0.25), metal=0.5, rough=0.45)
frame = mat('frame', (0.45, 0.3, 0.18), rough=0.6)
rubber = mat('tyre', (0.07, 0.07, 0.08), rough=0.9)
steel = mat('steel', (0.6, 0.6, 0.62), metal=0.9, rough=0.35)
grip = mat('grips', (0.1, 0.1, 0.11), rough=0.8)
# tray: a tapered open box, wider at the top
o = box((0.52, 0.62, 0.24), loc=(0, -0.08, 0.55), m=tray)
import bmesh
bm = bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > 0.9], context='FACES')
for v in bm.verts:
    if v.co.z > 0.6:
        v.co.x *= 1.18; v.co.y = v.co.y * 1.15 - 0.05
bm.to_mesh(o.data); bm.free()
for p in o.data.polygons: pass
# handles: from the wheel axle back past the tray, ending 0.6 m up
for sx in (-1, 1):
    strut((sx * 0.2, -0.52, 0.18), (sx * 0.27, 0.68, 0.57), 0.02, frame, verts=8)
    strut((sx * 0.27, 0.62, 0.55), (sx * 0.27, 0.75, 0.59), 0.022, grip, verts=8)
    strut((sx * 0.235, 0.2, 0.38), (sx * 0.25, 0.26, 0.0), 0.012, steel, verts=6)   # legs
cyl(0.18, 0.09, loc=(0, -0.52, 0.18), m=rubber, rot=(0, math.pi / 2, 0), verts=20)
cyl(0.065, 0.1, loc=(0, -0.52, 0.18), m=steel, rot=(0, math.pi / 2, 0), verts=12)
strut((-0.2, -0.52, 0.18), (0.2, -0.52, 0.18), 0.008, steel)
export('wheelbarrow')
