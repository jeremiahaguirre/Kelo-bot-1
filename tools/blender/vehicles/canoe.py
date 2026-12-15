# The canoe (js/gearmodels.js canoeBoatModel, CANOE_DIM): an Old Town Discovery 158.
# blender -b --python tools/blender/vehicles/canoe.py  ->  assets/models/vehicles/canoe.glb
#
# Reference: Old Town Discovery 158 (Old Town / Johnson Outdoors listing; MEC; Paddling Magazine buyer's guide):
# 477.5 cm long, 90 cm (35.5 in) beam, 34 cm centre depth, 55 cm bow height, three-layer polyethylene, two web seats.
# Estimates (no published figure): rocker 3 cm, seat positions (stern -1.62 m, bow +1.45 m from the middle) and their
# height (0.27 m over the keel), the paddle (a 57 in / 1.45 m T-grip paddle, 50 x 20 cm blade), the draft (the keel
# 0.02 m under the model's origin, which floats 0.05 units under the water: js/vehicles.js) and the floor over the water
# line at floorY 0.07 m (so the lake does not show inside, as the rowboat's floorboards).
#
# Moving part: paddle (its origin the T-grip, rest = in Kelo's hands, blade in the water on his left (-z); the game
# lays it in the boat when parked: js/gearmodels.js rowboatOarPose). Paddling on the left, his right hand is the top
# hand: mark_grip_R on the T-grip, mark_grip_L (lower hand) 0.5 m down the shaft; both ride on it.
# Sides as every cab: the driver's left is -z (he faces +x, the bow), his right +z.
# Anchors: seat (Kelo's origin seated: the drawn userData.seat), mark_hpoint over the stern seat, mark_eye,
# mark_foot_L/R on the floor ahead of him, mark_step_1 where he steps in, mark_seat_bow on the bow seat.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from boatkit import *
from vkit import _obj

U = 1.6
D = js_dim('CANOE_DIM')

reset()
hull_out = mat('hull_green', 0x2f6b3a, rough=0.5)
hull_in = mat('hull_inside', 0x3d7a48, rough=0.7)
for m in (hull_out, hull_in):
    m.use_backface_culling = True
vinyl = mat('gunwale_vinyl', 0x1f2937, rough=0.6)
web = mat('seat_web', 0x111827, rough=0.8)
wood = mat('paddle_wood', 0xc8a06a, rough=0.6)
body = empty('body')
floorm = mat('floor', 0x3d7a48, rough=0.8)

skin(D, 'hull', hull_out, body, 0.0, False)
skin(D, 'hull_inner', hull_in, body, 0.006, True)
hull_floor(D, floorm, body)
for s in (1, -1):
    tube('gunwale%d' % s, gunwale_pts(D, s), 0.018, vinyl, body, 6)

# two web seats hung under the gunwales (frame 0.26 m fore and aft, 90 % of the beam there), the centre yoke, grab handles
for nm, x in (('seat_stern', D['seatX']), ('seat_bow', D['bowSeatX'])):
    _, w, _, _ = station(D, 2 * x / D['len'])
    box(nm, (0.26, 0.04, 2 * w * 0.9), (x, D['keel'] + D['seatY'] - 0.02, 0), web, body, bevel=0.01)
    _, w, top, _ = station(D, 2 * x / D['len'])
    for s in (1, -1):   # the hangers from the gunwales down to the seat frame
        rod(nm + '_hanger%d' % s, (x, D['keel'] + top - 0.01, s * w * 0.88), (x, D['keel'] + D['seatY'], s * w * 0.88), 0.006, vinyl, body)
_, w0, _, _ = station(D, 0)
box('yoke', (0.08, 0.03, 2 * w0), (0, D['keel'] + D['depth'] - 0.01, 0), web, body, bevel=0.01)
for e in (1, -1):
    box('grab%d' % e, (0.14, 0.03, 0.12), (e * (D['len'] / 2 - 0.2), D['keel'] + D['bowH'] - 0.04, 0), web, body, bevel=0.01)

# the paddle: built along its own x (the shaft, origin the T-grip), turned to the stroke by the node's rest rotation
# (the same axes as js/gearmodels.js paddleCanoeAxes: x the shaft down to the blade, y the blade's thickness, z its width)
d = Vector((0.2, -1, -0.6)).normalized()
width = d.cross(Vector((1, 0, 0))).normalized()
thick = width.cross(d).normalized()
m = [[d.x, thick.x, width.x], [d.y, thick.y, width.y], [d.z, thick.z, width.z]]
ry = math.asin(max(-1.0, min(1.0, m[0][2])))          # three.js Euler XYZ from the rotation matrix
rx, rz = math.atan2(-m[1][2], m[2][2]), math.atan2(-m[0][1], m[0][0])
G = (D['seatX'] + 0.3, D['keel'] + D['seatY'] + 0.6, -0.1)
paddle = empty('paddle', G, rx=rx, ry=ry, rz=rz)
rod('shaft', (0, 0, 0), (D['paddle'] - D['blade'] + 0.02, 0, 0), 0.015, wood, paddle, 10)
rod('tgrip', (0, 0, -0.06), (0, 0, 0.06), 0.016, wood, paddle, 8)
box('blade', (D['blade'], 0.012, D['bladeW']), (D['paddle'] - D['blade'] / 2, 0, 0), wood, paddle)
empty('mark_grip_R', (0, 0, 0), paddle)       # top hand (his right) on the T-grip
empty('mark_grip_L', (0.5, 0, 0), paddle)     # lower hand (his left) down the shaft, on the blade's side

# Kelo seated on the stern seat (the drawn userData.seat), facing the bow
SX, CUSHION = D['seatX'], D['keel'] + D['seatY']
empty('seat', (SX, CUSHION - 0.3 / U, 0))
empty('mark_hpoint', (SX, CUSHION + 0.1, 0))
empty('mark_eye', (SX + 0.03, CUSHION + 0.1 + 0.72, 0))
def floor_at(x, z=0.0):
    """The floor's top, where he puts his feet."""
    return D['floorY']
for s, nm in ((-1, 'L'), (1, 'R')):            # his left foot on the -z side
    empty('mark_foot_' + nm, (SX + 0.6, floor_at(SX + 0.6, s * 0.12), s * 0.12))
empty('mark_step_1', (SX + 0.8, floor_at(SX + 0.8), 0))
empty('mark_seat_bow', (D['bowSeatX'], CUSHION, 0))

bpy.context.view_layer.update()
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/canoe.glb')))
if os.environ.get('RENDER_DIR'):
    render(os.path.join(os.environ['RENDER_DIR'], 'canoe.png'), views=('front3q', 'side', 'top'))
