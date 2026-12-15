# The kayak (js/gearmodels.js kayakBoatModel, KAYAK_DIM): a Wilderness Systems Pungo 120.
# blender -b --python tools/blender/vehicles/kayak.py  ->  assets/models/vehicles/kayak.glb
#
# Reference: Wilderness Systems Pungo 120 (Wilderness Systems listing; Paddling Magazine buyer's guide; REI):
# 12 ft 2 in (3.71 m) long, 29 in (0.74 m) wide, 13 in (0.33 m) deck height, 57 x 22 in (1.47 x 0.56 m) cockpit.
# Estimates (no published figure): sheer 0.24 m and end deck 0.26 m over the keel, rocker 2 cm, the cockpit's centre
# 0.12 m aft of the middle, the seat (0.11 m over the keel, on the floor, 0.5 m aft), the paddle (230 cm, 46 x 17 cm blades), the
# draft (keel 0.02 m under the origin, as the canoe) and the floor at floorY 0.07 m.
#
# Moving part: paddle (its origin the shaft's middle, rest = across in front of Kelo's chest; the game lays it fore
# and aft over the cockpit when parked: js/gearmodels.js rowboatOarPose). Grips mark_grip_L (+z, his left) and
# mark_grip_R (-z) ride on it, 0.32 m either side of the middle.
# Anchors: seat (the drawn userData.seat), mark_hpoint over the seat pad, mark_eye, mark_foot_L/R on the floor under
# the fore deck (his legs out in front, as in a real sit-inside kayak), mark_step_1 in the cockpit.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boatkit import *
from vkit import _obj

U = 1.6
D = js_dim('KAYAK_DIM')

reset()
hull_out = mat('hull_orange', 0xe8742c, rough=0.45)
hull_in = mat('hull_inside', 0xd9692a, rough=0.7)
for m in (hull_out, hull_in):
    m.use_backface_culling = True
deckm = mat('deck_orange', 0xe8742c, rough=0.45)
trim = mat('coaming', 0x1f2937, rough=0.6)
pad = mat('seat_pad', 0x111827, rough=0.8)
shaftm = mat('paddle_shaft', 0x334155, rough=0.4)
bladem = mat('paddle_blade', 0xfacc15, rough=0.5)
body = empty('body')
floorm = mat('floor', 0xd9692a, rough=0.8)

skin(D, 'hull', hull_out, body, 0.0, False)
skin(D, 'hull_inner', hull_in, body, 0.005, True)
hull_floor(D, floorm, body)

# the deck: an arch from sheer to sheer, open over the cockpit (two-sided: a thin shell)
NZ = 8
bm = bmesh.new()
rows = []
for i in range(NX + 1):
    x, w, _, _ = station(D, i / NX * 2 - 1)
    rows.append([(x, z, bm.verts.new(g2b(x, deck_y(D, x, z), z))) for z in (w * (j / NZ * 2 - 1) for j in range(NZ + 1))])
for i in range(NX):
    for j in range(NZ):
        cx = (rows[i][j][0] + rows[i + 1][j][0]) / 2; cz = (rows[i][j][1] + rows[i][j + 1][1]) / 2
        if not in_cockpit(D, cx, cz):
            bm.faces.new((rows[i][j][2], rows[i + 1][j][2], rows[i + 1][j + 1][2], rows[i][j + 1][2]))
bm.normal_update()
for f in bm.faces:
    if f.normal.z < 0:
        f.normal_flip()
o = _obj('deck', bm, deckm, body, (0, 0, 0), None)
for p in o.data.polygons:
    p.use_smooth = True

# the coaming round the cockpit, the seat pad and its backrest
rim = []
for k in range(40):
    a = 2 * math.pi * k / 40
    x, z = D['cockX'] + math.cos(a) * D['cockLen'] / 2, math.sin(a) * D['cockW'] / 2
    rim.append((x, deck_y(D, x, z) + 0.015, z))
tube('coaming', rim, 0.02, trim, body, 6, closed=True)
box('seat_pad', (0.42, 0.04, 0.4), (D['seatX'], D['keel'] + D['seatY'] - 0.02, 0), pad, body, bevel=0.015)
box('seat_back', (0.05, 0.3, 0.38), (D['seatX'] - 0.24, D['keel'] + D['seatY'] + 0.16, 0), pad, body, bevel=0.015, rot=(0, 0, 0.2))

# the paddle, across in front of his chest (shaft along z), blades flat to the water's push (width up)
paddle = empty('paddle', (D['seatX'] + 0.42, D['keel'] + D['seatY'] + 0.42, 0))
rod('shaft', (0, 0, -D['paddle'] / 2 + D['blade'] - 0.02), (0, 0, D['paddle'] / 2 - D['blade'] + 0.02), 0.016, shaftm, paddle, 10)
for s in (1, -1):
    box('blade%d' % s, (0.012, D['bladeW'], D['blade']), (0, 0, s * (D['paddle'] - D['blade']) / 2), bladem, paddle)
empty('mark_grip_L', (0, 0, -0.32), paddle)
empty('mark_grip_R', (0, 0, 0.32), paddle)

SX, CUSHION = D['seatX'], D['keel'] + D['seatY']
empty('seat', (SX, CUSHION - 0.3 / U, 0))
empty('mark_hpoint', (SX, CUSHION + 0.1, 0))
empty('mark_eye', (SX + 0.03, CUSHION + 0.1 + 0.72, 0))
def floor_at(x, z=0.0):
    """The floor's top, where he puts his feet."""
    return D['floorY']
for s, nm in ((-1, 'L'), (1, 'R')):            # his left foot on the -z side
    empty('mark_foot_' + nm, (SX + 0.95, floor_at(SX + 0.95, s * 0.15), s * 0.15))
empty('mark_step_1', (D['cockX'], floor_at(D['cockX']), 0))

bpy.context.view_layer.update()
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/kayak.glb')))
if os.environ.get('RENDER_DIR'):
    render(os.path.join(os.environ['RENDER_DIR'], 'kayak.png'), views=('front3q', 'side', 'top'))
