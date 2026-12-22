# The rowboat (js/gearmodels.js rowboatModel).
# blender -b --python tools/blender/vehicles/rowboat.py  ->  assets/models/vehicles/rowboat.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Lowe V1260 (12 ft): 3.68 m long, 1.52 m beam. The drawn boat is
# 4.6 x 1.9 x 0.75 units scaled by ROWBOAT_SCALE (3.68 * 1.6 / 4.6), so one drawn unit is 0.8 m here: hull 3.68 m
# long, 1.52 m beam, 0.6 m deep amidships.
# Kelo-1 rows as a real rower does (Jeremiah, 2026-12-15: "Face the back like a real rower"): he sits on the
# rowing thwart facing the STERN (-x), his back to the bow, and the boat still goes bow first. So the oarlocks are
# AFT of the rowing thwart, 13 in (0.33 m) back from its aft edge (Small Craft Advisor, 'Fixed Seat Rowing
# Geometry': "approximately 13 in back from the aft edge of the rowing seat"; builders' 12 in, boatdesign.net), on
# the gunwales (ROWBOAT_LOCK_Z); the oar grips in front of his chest, between him and the oarlocks; the foot brace
# toward the stern. The drive pulls the handles toward his chest (toward the bow): the blades sweep sternward in
# the water and the boat moves bow first (js/vehicles.js turns the oars, unchanged: a negative turn about up moves a
# blade on +z toward -x and its handle toward +x).
# Parked, the game ships the oars inside the hull (js/gearmodels.js rowboatOarPose); here they are at the oarlocks.
#
# Moving parts: oarL (s = +1, the stern-facing rower's left, +z) and oarR (-z) turn on the oarlocks, as the drawn oars do
# (js/vehicles.js sets their rotation each frame); their grips are mark_grip_L / mark_grip_R inside them.
# Anchors: seat (Kelo's origin seated, as the drawn userData.seat), mark_hpoint over the rowing thwart, turned to
# face the stern (a half turn about up: js/kelo-cab.js seats him facing the way it points), mark_eye (facing the
# stern too), mark_foot_L/R against the foot brace aft of him (L on +z: his left as he faces the stern),
# mark_step_1 (where he steps in), mark_oarlock_L/R.
# The thwarts are material 'thwart' (no body_seat: js/kelo-cab.js slides a body_seat on its rail; a thwart is fixed).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
from vkit import _obj
import math

U = 1.6
S = 3.68 / 4.6                    # metres per drawn unit (ROWBOAT_SCALE / 1.6)
LEN, BEAM, DEPTH, SHEER, LIFT = 4.6 * S, 1.9 * S, 0.75 * S, 0.25 * S, 0.35 * S
NX, NU = 32, 12

reset()
hull_out = mat('hull_white', 0xf8fafc, rough=0.45)
hull_in = mat('hull_inside', 0xb7793e, rough=0.8)
for m in (hull_out, hull_in):
    m.use_backface_culling = True   # one-sided skins (the outside white, the inside wood)
wood = mat('gunwale_wood', 0x8a5a2b, rough=0.8)
teal = mat('stripe_teal', 0x0d9488, rough=0.4)
floorm = mat('floorboards', 0x9a6b3f, rough=0.85)
slat = mat('floor_slats', 0x7c5230, rough=0.85)
thwart = mat('thwart', 0xa16207, rough=0.6)
steel = mat('oarlock_steel', 0x64748b, metal=0.8, rough=0.35)
oarw = mat('oar_wood', 0xd6a35c, rough=0.6)
rubber = mat('oar_grip', 0x334155, rough=0.9)
body = empty('body')


def station(i, inset=0.0):
    """The hull section at station i (as js/gearmodels.js hullGeometry): (x, top, half width, depth)."""
    t = (i / NX) * 2 - 1
    x = t * LEN / 2
    taper = math.sqrt(max(0, 1 - t ** 1.8)) if t > 0 else max(0.55, math.sqrt(1 - (-t) ** 3.5))
    w = max(0.02 * S, BEAM / 2 * taper) - inset
    top = SHEER * t * t + LIFT
    d = DEPTH * (1 - 0.35 * abs(t) ** 3) - inset
    return t, x, top, max(0.004, w), d


def skin(name, material, inset, inward):
    bm = bmesh.new()
    rows = []
    for i in range(NX + 1):
        _, x, top, w, d = station(i, inset)
        rows.append([bm.verts.new(g2b(x, top - d * math.sin(math.pi * j / NU), w * math.cos(math.pi * j / NU))) for j in range(NU + 1)])
    for i in range(NX):
        for j in range(NU):
            q = (rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
            bm.faces.new(q if not inward else q[::-1])
    bm.normal_update()
    # the bottom face amidships must face down (outside skin) or up (inside skin)
    f = [f for f in bm.faces if rows[NX // 2][NU // 2] in f.verts][0]
    if (f.normal.z < 0) == inward:
        for f in bm.faces:
            f.normal_flip()
    o = _obj(name, bm, material, body, (0, 0, 0), None)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


skin('hull', hull_out, 0.0, False)
skin('hull_inner', hull_in, 0.005, True)


def tube(name, pts, r, material, verts=8):
    """A tube along game-frame points (metres)."""
    bm = bmesh.new()
    P = [g2b(*p) for p in pts]
    rings = []
    for k, p in enumerate(P):
        a = P[max(0, k - 1)]; b = P[min(len(P) - 1, k + 1)]
        tng = (b - a).normalized()
        side = tng.cross(Vector((0, 0, 1)))
        if side.length < 1e-4:
            side = tng.cross(Vector((0, 1, 0)))
        side.normalize()
        up = side.cross(tng).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(2 * math.pi * v / verts) + up * math.sin(2 * math.pi * v / verts)) * r) for v in range(verts)])
    for k in range(len(rings) - 1):
        for v in range(verts):
            bm.faces.new((rings[k][v], rings[k][(v + 1) % verts], rings[k + 1][(v + 1) % verts], rings[k + 1][v]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _obj(name, bm, material, body, (0, 0, 0), None)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


# gunwales (wood) along the sheer and the teal stripe below them, both sides
for s in (-1, 1):
    top_pts, band = [], []
    for i in range(NX + 1):
        _, x, top, w, d = station(i)
        top_pts.append((x, top, s * w))
        band.append((x, top - 0.18 * S, s * w * 0.97))
    tube('gunwale%d' % s, top_pts, 0.06 * S, wood)
    tube('stripe%d' % s, band, 0.035 * S, teal)

# the flat transom at the stern: the stern section's outline, 2 cm thick
_, xs, tops, ws, ds = station(0)
outline = [(tops - ds * math.sin(math.pi * j / NU), ws * math.cos(math.pi * j / NU)) for j in range(NU + 1)]
bm = bmesh.new()
f = bm.faces.new([bm.verts.new(g2b(xs, y, z)) for y, z in outline])
ext = bmesh.ops.extrude_face_region(bm, geom=[f])
bmesh.ops.translate(bm, verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0.02, 0, 0))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
_obj('transom', bm, hull_out, body, (0, 0, 0), None)

# floorboards just above the waterline, cut to the hull's shape (as drawn: y 0.13 drawn units)
FLOOR_Y = 0.13 * S
side = []
for i in range(NX + 1):
    t, x, top, w, d = station(i)
    below = (top - FLOOR_Y) / d
    if below >= 1:
        continue
    side.append((x, w * math.sqrt(1 - below * below) * 0.97))
bm = bmesh.new()
f = bm.faces.new([bm.verts.new(g2b(x, FLOOR_Y - 0.012, w)) for x, w in side] + [bm.verts.new(g2b(x, FLOOR_Y - 0.012, -w)) for x, w in reversed(side)])
ext = bmesh.ops.extrude_face_region(bm, geom=[f])
bmesh.ops.translate(bm, verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, 0.012))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
_obj('floor', bm, floorm, body, (0, 0, 0), None)
for k in range(-2, 3):
    box('slat%d' % k, (LEN * 0.7, 0.01, 0.025 * S), (0, FLOOR_Y + 0.005, k * 0.12 * S), slat, body)

# thwarts (as drawn: x -0.9 the rowing thwart, x 0.5 the bow thwart), their tops ROWBOAT_THWART_TOP (0.1775 drawn,
# 0.142 m) over the floorboards. Fixed-seat rowing geometry (Angus Rowboats, 'Fixed Seat Rowing Geometry': the seat
# 5.5-8 in over the bilge; John Welsford via Small Craft Advisor / 'Where do oarlocks go': the oarlocks 8-11 in,
# 20-28 cm, over the seat): 0.142 m over the floorboards, the oarlock rings (0.448 m) 0.202 m over it. Each reaches
# across to the hull's sides (0.97 of the inside width at its underside, as drawn).
TH_TOP = FLOOR_Y + 0.1775 * S
TH_H = 0.07 * S
TH_Y = TH_TOP - TH_H / 2
def half_at(x, y):
    """The hull's inside half width at x, height y (as the drawn floor outline)."""
    i = max(0, min(NX, round((x / LEN + 0.5) * NX)))
    t, _, top, w, d = station(i)
    below = (top - y) / d
    return 0.0 if below >= 1 else w * math.sqrt(1 - below * below)
for nm, x in (('thwart_rowing', -0.9), ('thwart_bow', 0.5)):
    w = 2 * 0.97 * min(half_at((x - 0.16) * S, TH_Y - TH_H / 2), half_at((x + 0.16) * S, TH_Y - TH_H / 2))
    box(nm, (0.32 * S, TH_H, w), (x * S, TH_Y, 0), thwart, body, bevel=0.01)
CUSHION = TH_TOP

# oarlocks: a socket on the gunwale and the ring the oar turns in, at ROWBOAT_LOCK_X
LOCK_X, LOCK_Y, LOCK_Z = -1.47 * S, 0.52 * S, 0.8 * S   # ROWBOAT_LOCK_X / ROWBOAT_LOCK_Z: 0.33 m aft of the thwart (aft edge -1.06)
for s in (-1, 1):
    z = s * LOCK_Z
    _, _, gtop, _, _ = station(round((LOCK_X / LEN + 0.5) * NX))
    torus('oarlock%d' % s, 0.06 * S, 0.015 * S, (LOCK_X, 0.56 * S, z), steel, 'z', body, 16, 6)
    rod('oarlock_post%d' % s, (LOCK_X, gtop, z), (LOCK_X, 0.56 * S - 0.06 * S, z), 0.012, steel, body)
    empty('mark_oarlock_' + ('L' if s == 1 else 'R'), (LOCK_X, 0.56 * S, z))

def blade(parent, a, b, width, thick):
    """A flat oar blade from game-frame point a to b (metres, in the parent's frame), level across."""
    d = (b - a).normalized()
    across = d.cross(Vector((0, 1, 0))).normalized()
    up = across.cross(d).normalized()
    bm = bmesh.new()
    vs = []
    for e in (a, b):
        for sa in (-1, 1):
            for su in (-1, 1):
                p = e + across * (sa * width / 2) + up * (su * thick / 2)
                vs.append(bm.verts.new(g2b(p.x, p.y, p.z)))
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([vs[i] for i in q])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj('blade', bm, oarw, parent, (0, 0, 0), None)


# the oars: s = +1 is the stern-facing rower's left (oarL). Modelled in the oar's own frame round the oarlock pivot,
# as drawn (js/gearmodels.js ROWBOAT_OAR, drawn units): 2.29 m (7.5 ft, the usual oar for a 12 ft rowboat), 0.545 m
# inboard of the oarlock to the handle's end (the grips stay 0.2 m either side of the middle, in front of his chest),
# the rest outboard. At rest the oar is square across the boat, its handle a little toward the bow.
G = Vector((0.0725, 0.19, -0.55))                 # the grip from the oarlock (left oar; drawn units)
UN = G.normalized()
IN_END, GRIP_HALF, OUT_END = 0.681, 0.094, 1.606  # drawn units along the oar: handle end, half the rubber grip, shaft end
for s, nm in ((1, 'L'), (-1, 'R')):
    oar = empty('oar' + nm, (LOCK_X, LOCK_Y, s * LOCK_Z))
    f = lambda v: Vector((v.x * S, v.y * S, s * v.z * S))
    a, b = f(UN * IN_END), f(-UN * OUT_END)
    rod('shaft', tuple(a), tuple(b), 0.04 * S, oarw, oar, 10)
    rod('grip', tuple(f(UN * (G.length - GRIP_HALF))), tuple(a), 0.046 * S, rubber, oar, 10)
    # the blade: the shaft's own continuation, flat to the water
    blade(oar, b - (b - a).normalized() * 0.05 * S, b + (b - a).normalized() * 0.575 * S, 0.2 * S, 0.03 * S)   # ROWBOAT_BLADE
    # the hand grip (the drawn oar's userData.gripOffset)
    empty('mark_grip_' + nm, tuple(f(G)), parent=oar)

# Kelo-1 seated on the rowing thwart (the drawn userData.seat: x -0.9, y its top 0.13 + 0.1775 drawn units, less KELO_SIT_OFFSET)
SX = -0.9 * S
empty('seat', (SX, CUSHION - 0.3 / U, 0))
empty('mark_hpoint', (SX, CUSHION + 0.1, 0), ry=math.pi)          # facing the stern
empty('mark_eye', (SX - 0.03, CUSHION + 0.1 + 0.72, 0), ry=math.pi)
# the foot brace: a board across the floorboards aft of him, his feet against it (the marks: the balls of his feet)
FOOT_X = SX - 0.6
box('foot_brace', (0.04, 0.08, 0.5), (FOOT_X - 0.07, FLOOR_Y + 0.04, 0), wood, body, bevel=0.008)
for s, nm in ((1, 'L'), (-1, 'R')):
    empty('mark_foot_' + nm, (FOOT_X, FLOOR_Y, s * 0.15))
empty('mark_step_1', (SX + 0.45, FLOOR_Y, 0))   # on the floorboards between the thwarts, where he steps in

bpy.context.view_layer.update()
if os.environ.get("ROW_DEBUG"):
    _, _, gt, gw, _ = station(round((LOCK_X / LEN + 0.5) * NX)); print("ROWDBG gunwale half width at the oarlocks", round(gw, 3), "lock z", round(LOCK_Z, 3), "gunwale top", round(gt, 3))
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/rowboat.glb')))
if os.environ.get('RENDER_DIR'):
    render(os.path.join(os.environ['RENDER_DIR'], 'rowboat.png'), views=('front3q', 'side', 'top'))
