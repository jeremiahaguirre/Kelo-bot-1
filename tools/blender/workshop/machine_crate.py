# Kelo-1 — tools/blender/workshop/machine_crate.py
# The crates floor 2's three small machines come in, at real size (CC0, own work). Metres, x right, y up, the machine's front toward +z.
#   PYTHONPATH=<numpy<2 for Blender's Python> blender -b --python tools/blender/workshop/machine_crate.py   -> assets/models/workshop/machine-crate.glb
# One crate for each machine, cut to it: nodes crate_pcbmill, crate_aoi, crate_laser; its middle on the ground at x 0, z 0. A plywood
# crate on a pallet floor 144 mm high (as ISO pallets are), 12 mm ply on 45 x 22 battens (usual export crate sizes, est.). It is the kind that is
# used again: the lid and two sides are held by draw latches and lift off, the back and the left side stay on the floor.
#   base_<key> (floor, back, left side)   lid_<key>   front_<key> (+z)   side_<key> (+x, where the forks go in under the machine)
# Each loose one is a node of its own with its zero in its middle, on its outer face; mark_<node>_l / _r: where his hands hold it.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
from electronics_benches import join_by_material
reset()
# the machine's own width, depth to the front and to the back of its middle, height, with everything that sticks out (the GLBs' bounds)
SIZE = {'pcbmill': (.704, .455, .435, 1.315), 'aoi': (1.004, .645, .635, 1.760), 'laser': (1.004, .410, .420, 1.215)}
FLOOR, PLY, BT, BW, ROOM = .144, .012, .022, .045, .035
# (the AOI's lid, 1.9 m up, stays on: he reaches 1.5 m. It has the room for the forks to lift the machine 3 cm and draw it out from under it)
TOP = {'aoi': .085}
ply = mat('ply', (.70, .45, .24), 0, .8); pine = mat('wood', (.58, .33, .12), 0, .8); steel = mat('steel', (.6, .64, .68), .9, .4); ink = mat('plasticDark', (.15, .16, .18), 0, .7)
n = [0]
def b(cx, cy, cz, sx, sy, sz, m, p, bev=.002):
    n[0] += 1; return box('c%d' % n[0], cx, cy, cz, sx, sy, sz, m, p, bev if m is pine else 0)
def wall(p, axis, at, out, u0, u1, y0, y1, grips=0):
    # a ply sheet from u0 to u1 with battens round it and across its middle, on its outside. axis 'z': it stands across z at `at`, out: +1 or -1
    def w(u, y, o, su, sy, so, m):
        q = at + out * o
        return b(u, y, q, su, sy, so, m, p) if axis == 'z' else b(q, y, u, so, sy, su, m, p)
    um, ym, W, H = (u0 + u1) / 2, (y0 + y1) / 2, u1 - u0, y1 - y0
    w(um, ym, PLY / 2, W, H, PLY, ply)
    o = PLY + BT / 2
    for y in (y0 + BW / 2, y1 - BW / 2): w(um, y, o, W, BW, BT, pine)
    for u in (u0 + BW / 2, u1 - BW / 2): w(u, ym, o, BW, H - 2 * BW, BT, pine)
    w(um, ym + .06, o, W - 2 * BW, BW, BT, pine)
    # this side up: two arrows
    for k in (-1, 1):
        w(um + k * .055, ym + .245, PLY + .001, .014, .11, .002, ink); w(um + k * .055, ym + .305, PLY + .001, .045, .016, .002, ink); w(um + k * .055, ym + .32, PLY + .001, .022, .016, .002, ink)
def latch(p, x, y, z, axis):
    s = (.034, .085, .010) if axis == 'z' else (.010, .085, .034)
    b(x, y, z, *s, steel, p, .002)
for key, (w, f, k, h) in SIZE.items():
    g = empty('crate_' + key, 0, 0, 0)
    x1 = w / 2 + ROOM; z1 = f + ROOM; z0 = -k - ROOM; top = FLOOR + h + TOP.get(key, ROOM); zc, dz = (z0 + z1) / 2, z1 - z0
    base = empty('base_' + key, 0, 0, 0, g); X = 2 * x1 + 2 * (PLY + BT); Z = dz + 2 * (PLY + BT)
    # the floor: runners, blocks, the ply it stands on; open from the side (x) and from the front
    for sz in (-1, 0, 1):
        z = zc + sz * (Z / 2 - .05); b(0, .011, z, X, .022, .10, pine, base)
        for sx in (-1, 0, 1): b(sx * (X / 2 - .05), .061, z, .10, .078, .10, pine, base)
    b(0, .111, zc, X, .022, Z, pine, base); b(0, .133, zc, X, .022, Z, ply, base)
    wall(base, 'z', z0, -1, -x1, x1, FLOOR, top); wall(base, 'x', -x1, -1, z0, z1, FLOOR, top)
    # the front and the side: loose, between the floor and the lid
    for name, axis, at, u0, u1 in (('front', 'z', z1, -x1, x1), ('side', 'x', x1, z0, z1)):
        um, ym, face = (u0 + u1) / 2, (FLOOR + top) / 2, at + PLY + BT
        e = empty(name + '_' + key, um if axis == 'z' else face, ym, face if axis == 'z' else um, g)
        wall(e, axis, at, 1, u0, u1, FLOOR + .002, top - .002)
        y = 1.02
        for s in (-1, 1):
            u = um + s * .19; q = at + PLY + .016
            b(*((u, y, q) if axis == 'z' else (q, y, u)), *((.030, .16, .032) if axis == 'z' else (.032, .16, .030)), pine, e, .006)
            empty('mark_%s_%s_%s' % (name, key, 'l' if s < 0 else 'r'), *((u, y, face + .006) if axis == 'z' else (face + .006, y, u)), e)
        # (the top pair holds the lid, the pair at its edges holds this one to its neighbours; below it stands behind the floor's edge)
        for u, yy in ((u0 + .10, top - .03), (u1 - .10, top - .03), (u0 + .025, 1.0), (u1 - .025, 1.0)): latch(e, *((u, yy, face + .005) if axis == 'z' else (face + .005, yy, u)), axis)
    # the lid lies on the four walls, its battens on top
    e = empty('lid_' + key, 0, top + PLY + BT, zc, g); b(0, top + PLY / 2, zc, X, PLY, Z, ply, e)
    for sz in (-1, 0, 1): b(0, top + PLY + BT / 2, zc + sz * (Z / 2 - BW / 2), X, BT, BW, pine, e)
    for s in (-1, 1): empty('mark_lid_%s_' % key + ('l' if s < 0 else 'r'), s * .19, top + PLY / 2, zc + Z / 2 + .006, e)
for o in [o for o in bpy.data.objects if o.type == 'EMPTY']: join_by_material(o)
export('machine-crate')
