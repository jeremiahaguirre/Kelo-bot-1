# Kelo-1 — tools/blender/workshop/wood_lathe.py  (CC0, own work)
# A 20-inch bowl lathe on its cast stand, the size of a Powermatic 3520C (no brand marks):
#   floor to spindle centreline 40-5/8 in = 1.032 m (JPW manual, quoted by Packard Woodworks), overall length
#   69-1/2 in = 1.765 m, overall height 47 in with the 4 in riser = 1.19 m, so 1.09 m without it; swing over the
#   bed 20 in (0.508 m), 35 in between centres. The bed's depth and the stand's feet are est. from photos.
# Also the cherry bowl blank on the chuck: 8 x 3 in (203 x 76 mm), a common bowl blank; its shape keys are the
# stages of turning it (trued round, outside shaped with a foot, hollowed to an 8 mm wall), which the game blends
# with the job's progress, so the bowl appears out of the blank as he cuts.
# Three.js axes: bed along x (headstock at -x, the turner's left), y up, the turner stands at +z.
# Named nodes: spindle (turns about x, carries chuck + bowl), bowl (morph targets), toolrest, banjo, tailstock.
# Marks: mark_work (chuck face on the axis), mark_rest (top of the tool rest, middle).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

reset()
iron = mat('cast_iron', (0.20, 0.21, 0.23), metal=0.55, rough=0.55)
paint = mat('lathe_paint', (0.26, 0.29, 0.33), metal=0.3, rough=0.45)
steel = mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3)
machined = mat('machined_iron', (0.62, 0.63, 0.65), metal=0.8, rough=0.35)   # the ground tops of the ways
black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5)
red = mat('stop_red', (0.75, 0.08, 0.06), rough=0.45)
cherry = mat('cherry', (0.70, 0.40, 0.25), rough=0.62)

H = 1.032           # spindle centreline above the floor
BED_TOP = 0.905     # top of the ways (below the centreline: 20 in swing over the bed)
# --- Stand: two cast legs joined by a shelf ---
for i, x in enumerate((-0.66, 0.66)):
    box('leg_%d' % i, x, 0.40, 0.0, 0.12, 0.80, 0.42, paint, bevel=0.01)
    box('foot_%d' % i, x, 0.025, 0.0, 0.20, 0.05, 0.62, iron, bevel=0.008)
box('shelf', 0.0, 0.30, -0.02, 1.20, 0.03, 0.34, paint)
# --- Bed: two flat ways with the slot between ---
for i, z in enumerate((-0.07, 0.07)):
    box('way_%d' % i, 0.0, BED_TOP - 0.05, z, 1.70, 0.10, 0.10, machined, bevel=0.004)
box('bed_web', 0.0, BED_TOP - 0.13, 0.0, 1.70, 0.06, 0.24, iron)
# --- Headstock (slides on the bed; at the left end) with the motor below and the hand wheel outboard ---
box('headstock', -0.68, 0.99, 0.0, 0.34, 0.20, 0.30, paint, bevel=0.02)   # top 1.09 m: the overall 47 in less the 4 in riser
tube('motor', (-0.76, 0.60, -0.10), (-0.48, 0.60, -0.10), 0.11, m=paint)
box('belt_cover', -0.80, 0.80, -0.10, 0.05, 0.42, 0.20, paint)
tube('handwheel_shaft', (-0.88, H, 0), (-0.82, H, 0), 0.018, m=iron)
tube('handwheel', (-0.885, H, 0), (-0.855, H, 0), 0.055, m=iron)
box('control_box', -0.66, 1.00, 0.18, 0.18, 0.16, 0.06, black, bevel=0.008)
tube('speed_knob', (-0.70, 1.00, 0.21), (-0.70, 1.00, 0.235), 0.018, m=black)
tube('stop_button', (-0.62, 1.00, 0.21), (-0.62, 1.00, 0.235), 0.02, m=red)
# --- Spindle: nose, 4-jaw chuck and the bowl (turn together about x) ---
spindle = empty('spindle', -0.51, H, 0.0)
tube('spindle_nose', (-0.51, H, 0), (-0.47, H, 0), 0.03, m=steel, parent=spindle)
tube('chuck_body', (-0.47, H, 0), (-0.41, H, 0), 0.062, m=steel, parent=spindle, seg=24)
for j in range(4):
    a = j * math.pi / 2
    box('chuck_jaw_%d' % j, -0.395, H + 0.03 * math.cos(a), 0.03 * math.sin(a), 0.03, 0.022, 0.022, steel, parent=spindle)
CH = -0.38   # chuck face (the bowl's foot sits in the jaws)
empty('mark_work', CH, H, 0.0, parent=spindle)
# Bowl profiles (x along the axis from the chuck face, r radius), same point count for every stage
T, R0 = 0.076, 0.1015
NF, NO, NI = 4, 12, 12
def prof(foot_r, foot_x, outer, front_x, inner):
    p = [(0.0, 0.0)] + [(0.0, foot_r * (i + 1) / NF) for i in range(NF)]
    p += [(foot_x * (i + 1) / 2, foot_r) for i in range(2)]
    p += outer
    p += inner
    return [(CH + x, r) for x, r in p]
def flat_outer(r):  # a cylinder wall up to the face
    return [(0.006 + (T - 0.006) * (i + 1) / NO, r) for i in range(NO)]
def flat_face(r, x=T):  # the front face, flat, from the rim in to the axis
    return [(x, r * (1 - (i + 1) / (NI + 1))) for i in range(NI)] + [(x, 0.0)]
def curve_outer(foot_r, rim_r, x0, x1):  # an ogee-free bowl curve, tangent to the foot, steep at the rim
    return [(x0 + (x1 - x0) * ((i + 1) / NO) ** 1.15, foot_r + (rim_r - foot_r) * math.sin(math.pi / 2 * ((i + 1) / NO) ** 0.75)) for i in range(NO)]
FOOT, RIM, FRONT, WALL = 0.042, 0.096, 0.072, 0.008
blank = prof(R0, 0.006, flat_outer(R0), T, flat_face(R0))
trued = prof(0.098, 0.006, flat_outer(0.098), 0.074, flat_face(0.098, 0.074))
outer = curve_outer(FOOT, RIM, 0.006, FRONT)
shaped = prof(FOOT, 0.006, outer, FRONT, flat_face(RIM, FRONT))
inner = [(FRONT - (FRONT - 0.016) * ((i + 1) / NI) ** 0.9, max(0.0, (RIM - WALL) * math.cos(math.pi / 2 * ((i + 1) / NI) ** 1.6))) for i in range(NI)] + [(0.016, 0.0)]
hollow = prof(FOOT, 0.006, outer, FRONT, inner)
rough = lambda a, x, r: r * (1 + 0.035 * math.cos(3 * a) + 0.02 * math.sin(5 * a + 1)) if r > 0.09 else r
revolve_x('bowl', [blank, trued, shaped, hollow], m=cherry, parent=spindle, steps=48, radial=rough, key_names=['trued', 'shaped', 'hollowed'], centre=(H, 0.0))
# --- Banjo and tool rest, in front of the bowl's outside (where the outside is shaped) ---
banjo = empty('banjo', -0.30, BED_TOP, 0.0)
box('banjo_body', -0.30, BED_TOP + 0.03, 0.06, 0.10, 0.06, 0.32, paint, parent=banjo, bevel=0.006)
tube('banjo_lock', (-0.27, BED_TOP + 0.03, 0.22), (-0.27, BED_TOP + 0.03, 0.29), 0.008, m=black, parent=banjo)
rest = empty('toolrest', -0.30, H - 0.057, 0.15)
# (the rest's top 45 mm under the centreline: the gouge cuts at centre height with its handle dropped)
tube('toolrest_post', (-0.30, BED_TOP + 0.06, 0.17), (-0.30, H - 0.07, 0.17), 0.0125, m=iron, parent=rest)
tube('toolrest_bar', (-0.45, H - 0.057, 0.15), (-0.15, H - 0.057, 0.15), 0.012, m=steel, parent=rest)
tube('toolrest_lock', (-0.30, H - 0.10, 0.18), (-0.30, H - 0.10, 0.24), 0.007, m=black, parent=rest)
empty('mark_rest', -0.30, H - 0.045, 0.15, parent=rest)
# --- Tailstock, slid back to the right end with the live centre ---
tail = empty('tailstock', 0.66, H, 0.0)
box('tailstock_body', 0.66, 0.98, 0.0, 0.22, 0.17, 0.22, paint, parent=tail, bevel=0.015)
tube('tail_quill', (0.44, H, 0), (0.55, H, 0), 0.024, m=steel, parent=tail)
tube('live_centre', (0.40, H, 0), (0.44, H, 0), 0.002, 0.02, m=steel, parent=tail)
tube('tail_screw', (0.77, H, 0), (0.855, H, 0), 0.012, m=steel, parent=tail)
tube('tail_wheel', (0.855, H, 0), (0.88, H, 0), 0.06, m=iron, parent=tail)
export('wood-lathe')
