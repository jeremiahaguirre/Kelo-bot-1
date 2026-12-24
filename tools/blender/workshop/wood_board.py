# Kelo-1 — tools/blender/workshop/wood_board.py  (CC0, own work)
# The board he mills in the woodshop, one mesh whose stages are shape keys (glTF morph targets), as hardwood
# is sold and milled (standard US hardwood sizes):
#   basis     rough sawn 4/4 stock: 1 in (25.4 mm) thick, 6 in (152 mm) wide, 36 in (914 mm) long, cupped 3 mm
#             across its width and twisted 4 mm end to end (est.: typical air-dried stock)
#   jointed   one face and one edge made flat on the jointer (cup and twist gone, 1.5 mm off the face, 2 mm off the edge)
#   planed    planed to 3/4 in (19 mm) thick
#   ripped    ripped to 3-1/2 in (89 mm) wide on the table saw (the fence side, the jointed edge, stays)
#   crosscut  crosscut to 24 in (610 mm) on the mitre saw (the left end stays)
# Its own frame (three.js metres): length along +x from x = 0 (the end that stays), width along +z from z = 0
# (the jointed edge, against the fence), bottom face (the jointed face) at y = 0.
# Also the push stick (push-stick node, its own frame): a 3/4 in plywood push stick, 0.30 m long, a notched heel
# that hooks the board's end, a handle at the top; grip at mark grip_push.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
from workshop_lib import _obj
import bmesh

IN = 0.0254
STAGES = [
    # (thickness, width, length, cup, twist)
    (1.000 * IN, 6.0 * IN, 36.0 * IN, 0.003, 0.004),   # rough
    (0.940 * IN, 5.92 * IN, 36.0 * IN, 0.0, 0.0),      # jointed
    (0.750 * IN, 5.92 * IN, 36.0 * IN, 0.0, 0.0),      # planed
    (0.750 * IN, 3.50 * IN, 36.0 * IN, 0.0, 0.0),      # ripped
    (0.750 * IN, 3.50 * IN, 24.0 * IN, 0.0, 0.0),      # crosscut
]
NX, NZ = 12, 4

def at(stage, u, v, w):
    T, W, L, cup, tw = STAGES[stage]
    x = u * L
    z = v * W
    c = 2 * v - 1
    y = w * T + cup * c * c + tw * (u - 0.5) * c
    return (x, y, z)

# the board's surface as (u, v, w) grids, one per face (corner points repeated per face: flat shading)
faces = []
def grid(fn, na, nb):
    pts = [[fn(i / na, j / nb) for j in range(nb + 1)] for i in range(na + 1)]
    faces.append((pts, na, nb))
grid(lambda a, b: (a, b, 1.0), NX, NZ)            # top
grid(lambda a, b: (a, 1 - b, 0.0), NX, NZ)        # bottom
grid(lambda a, b: (a, 0.0, b), NX, 1)             # the jointed edge
grid(lambda a, b: (a, 1.0, 1 - b), NX, 1)         # the far edge
grid(lambda a, b: (0.0, 1 - a, b), NZ, 1)         # the end that stays
grid(lambda a, b: (1.0, a, b), NZ, 1)             # the end cut off

me = bpy.data.meshes.new('board')
bm = bmesh.new()
uvw = []
for pts, na, nb in faces:
    vs = []
    for i in range(na + 1):
        row = []
        for j in range(nb + 1):
            p = pts[i][j]
            row.append(bm.verts.new(B(*at(0, *p))))
            uvw.append(p)
        vs.append(row)
    for i in range(na):
        for j in range(nb):
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
maple = mat('maple_rough', (0.78, 0.63, 0.46), rough=0.85)
board = _obj('board', me, maple)
board.shape_key_add(name='Basis', from_mix=False)
for k, name in enumerate(['jointed', 'planed', 'ripped', 'crosscut']):
    sk = board.shape_key_add(name=name, from_mix=False)
    for i, p in enumerate(uvw):
        sk.data[i].co = B(*at(k + 1, *p))

# --- Push stick (est. from the common shop pattern: 15 in long overall, 3/4 in plywood, 1 in heel notch) ---
ply = mat('push_stick_ply', (0.86, 0.72, 0.42), rough=0.7)
ps = empty('push_stick', 0.0, 0.0, 0.0)
# the stick's frame: its sole along +x on y = 0 (forward, over the board, holding it down), heel notch at x = 0
# hooking the board's end, its body rising back from the heel at about 35 deg to the handle behind and above it (held
# so, the push goes down the stick into the heel and his hand stays well back from the blade, as a short person's
# arm can still finish the cut from the front rail)
box('push_sole', 0.075, 0.0125, 0.0, 0.15, 0.025, 0.019, ply, parent=ps)
box('push_heel', 0.008, 0.0, 0.0, 0.016, 0.012, 0.019, ply, parent=ps)
import math as _m
_a = _m.radians(35)
_b = box('push_body', -0.085, 0.095, 0.0, 0.24, 0.05, 0.019, ply, parent=ps)
_b.rotation_euler[1] = _a   # (about three.js z: its back end up), round its own middle: it hung over the sole and beside the handle
_b.location[0], _b.location[2] = -0.085 - (-0.085 * _m.cos(_a) + 0.095 * _m.sin(_a)), 0.095 - (0.085 * _m.sin(_a) + 0.095 * _m.cos(_a))
box('push_handle', -0.20, 0.17, 0.0, 0.08, 0.035, 0.019, ply, parent=ps)
empty('grip_push', -0.20, 0.17, 0.0, parent=ps)
export('wood-board')
