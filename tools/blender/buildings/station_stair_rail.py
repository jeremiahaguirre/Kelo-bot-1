# Handrail of Valley Station's stairs from East Road (js/railway.js places one on each side). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/station_stair_rail.py
#
# Real size, the 2010 ADA Standards / IBC 1014: grip 42 mm across (1 1/4 to 2 in allowed), its top 0.90 m over the nosings (34 to
# 38 in), level 0.305 m past the top nosing, sloping one tread past the bottom nosing, then level; both ends returned down to a post. Posts 48 mm pipe,
# at most 1.2 m apart, each on a 100 mm base plate with four bolts on its tread; a second rail at mid height.
# The stairs as js/railway.js railHomeStationInfo builds them: 10 risers of 0.18232 m, treads of 0.28 m.
# In metres. Origin: the top nosing (the platform's edge), at the platform's height; the stairs go down toward +z.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, mathutils
import kb

kb.reset(1.0)
paint = kb.mat('rail_paint', 0x1e293b, 0.45, 0.35)
bolt = kb.mat('rail_bolt', 0x9aa1a8, 0.45, 0.6)
N, RISE, TREAD = 10, 0.29171317407955 / 1.6, 0.448 / 1.6
H, R, POST = 0.90 - 0.021, 0.021, 0.024
SLOPE = RISE / TREAD
def nose(z):                                   # the line over the nosings
    return -max(0.0, min(z, (N - 1) * TREAD)) * SLOPE
def bar(z0, y0, z1, y1, r, m):
    L, a = math.hypot(z1 - z0, y1 - y0), math.atan2(y1 - y0, z1 - z0)
    o = kb.cyl('rail', r, L, 0, 0, 0, m, verts=12, axis='z')
    o.data.transform(o.matrix_basis); o.matrix_basis.identity()
    o.data.transform(mathutils.Matrix.Translation(kb._g2b(0, (y0 + y1) / 2, (z0 + z1) / 2)) @ mathutils.Matrix.Rotation(-a, 4, 'X'))
def ball(z, y, r, m):
    me = bpy.data.meshes.new('s'); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r * kb.U); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new('s', me); me.materials.append(m); o.location = kb._g2b(0, y, z); kb._link(o, 'rail')
END = (N - 1) * TREAD
FOOT = -N * RISE                               # the paving
TOP, LOW = -0.305, END + TREAD                 # the level piece at the top; one tread's depth sloping on past the bottom nosing
for h, r in ((H, R), (H * 0.5, 0.016)):
    y1 = h - (LOW) * SLOPE
    P = [(TOP, h), (0.0, h), (LOW, y1), (LOW + 0.305, y1)]
    for (a, b), (c, d) in zip(P, P[1:]):
        bar(a, b, c, d, r, paint)
    for z, y in P:
        ball(z, y, r, paint)
def post(z, foot, top):
    kb.cyl('rail', POST, top - foot, 0, (top + foot) / 2, z, paint, verts=12)
    kb.box('rail', 0.10, 0.010, 0.10, 0, foot + 0.005, z, paint)
    for sx in (-1, 1):
        for sz in (-1, 1):
            kb.cyl('rail', 0.007, 0.012, sx * 0.036, foot + 0.015, z + sz * 0.036, bolt, verts=6)
post(TOP, 0.0, H)
for k in (1, 4, 7):                            # in the middle of these treads (the k-th lies k risers down)
    z = (k - 0.5) * TREAD
    post(z, -k * RISE, H - z * SLOPE)
post(LOW + 0.305, FOOT, H - LOW * SLOPE)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'station-stair-rail.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'station_stair_rail', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
