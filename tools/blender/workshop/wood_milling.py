# Kelo-1 — tools/blender/workshop/wood_milling.py  (CC0, own work, no brand marks)
# The four machines a board is milled on in the woodshop, at real size, one GLB each:
#   jointer.glb    a 6 in jointer on its closed stand: tables 46 in (1.17 m) long, 7-1/2 in (0.19 m) wide, 32 in
#                  (0.81 m) off the floor, fence 36 x 4 in (typical 6 in jointer specs; stand and guard est.)
#   planer.glb     a 13 in benchtop planer on a stand: 22 in (0.56 m) across, 33 in (0.84 m) with its infeed and
#                  outfeed tables, bed 34 in (0.86 m) off the floor (est. from DW735-class specs and a 24 in stand)
#   table-saw.glb  a 10 in cabinet saw: table 34 in (0.864 m) high, 27 in (0.69 m) deep, 44 in (1.12 m) wide
#                  with its wings, 10 in blade; rip fence set 3-1/2 in right of the blade (cabinet saw specs)
#   mitre-saw.glb  a 12 in sliding mitre saw on a stand: table 36 in (0.91 m) high, fence 4 in; stand with
#                  support arms 1.2 m wide (est.)
# Three.js axes, metres: x along the machine (left to right as he stands at it), y up, he stands at +z.
# Each has a named moving part (cutterhead, feed_roller, blade / arm) and marks for the board (the wood-board.glb
# frame: length +x, width +z from its fence edge, its jointed face down):
#   mark_feed_a / mark_feed_b  the board's fence edge at mid-length, on the table, where a pass starts and ends
#   mark_stand                 where he stands (on the floor)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

IN = 0.0254
def mats():
    return dict(
        iron=mat('cast_iron', (0.20, 0.21, 0.23), metal=0.55, rough=0.55),
        paint=mat('machine_paint', (0.26, 0.29, 0.33), metal=0.3, rough=0.45),
        top=mat('machined_iron', (0.62, 0.63, 0.65), metal=0.8, rough=0.35),
        steel=mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3),
        black=mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5),
        red=mat('stop_red', (0.75, 0.08, 0.06), rough=0.45),
        yellow=mat('guard_yellow', (0.85, 0.65, 0.10), rough=0.5),
    )

# --- Jointer: fed right to left (-x), the board's jointed edge against the fence at the back ---
reset(); M = mats()
TH = 32 * IN                      # outfeed table top
box('stand', 0.0, 0.36, 0.0, 0.50, 0.72, 0.40, M['paint'], bevel=0.01)
box('base', 0.0, 0.02, 0.0, 0.56, 0.04, 0.46, M['iron'])
box('outfeed_table', -0.30, TH - 0.025, 0.0, 0.565, 0.05, 0.19, M['top'], bevel=0.004)
box('infeed_table', 0.30, TH - 0.0015 - 0.025, 0.0, 0.565, 0.05, 0.19, M['top'], bevel=0.004)   # (1.5 mm low: the cut)
box('table_web', 0.0, TH - 0.09, 0.0, 1.0, 0.08, 0.14, M['iron'])
FZ = -0.095                       # the fence's face (back edge of the tables)
box('fence_bracket', 0.0, TH - 0.02, FZ - 0.030, 0.12, 0.08, 0.075, M['iron'], bevel=0.004)
box('fence', 0.0, TH + 0.051, FZ - 0.012, 36 * IN, 4 * IN, 0.024, M['iron'], bevel=0.004)
cut = empty('cutterhead', 0.0, TH - 0.035, 0.0)
tube('cutterhead_drum', (0.0, TH - 0.035, -0.09), (0.0, TH - 0.035, 0.09), 0.036, m=M['steel'], parent=cut)
box('guard', 0.06, TH + 0.012, 0.03, 0.12, 0.02, 0.13, M['red'], bevel=0.006)
box('switch', 0.18, 0.55, 0.205, 0.08, 0.10, 0.03, M['black'])
L = 36 * IN
empty('mark_feed_a', 0.03 + L / 2, TH, FZ)        # all on the infeed side, its left end at the cutterhead
empty('mark_feed_b', -0.03 - L / 2, TH, FZ)       # through, all on the outfeed side
empty('mark_stand', 0.50, 0.0, 0.32)   # (at the infeed, square to the table: his hands 0.37 m out at its height)
export('jointer')

# --- Planer: fed right to left (-x) through the head; he feeds it at the right and takes it at the left ---
reset(); M = mats()
BED = 34 * IN
# (BUG-254: the head hung 27 cm over its stand. A splayed stand with a shelf, the planer's base on it, four screw posts, the head on them)
for i, (x, z) in enumerate(((-0.24, -0.19), (0.24, -0.19), (-0.24, 0.19), (0.24, 0.19))):
    tube('stand_leg_%d' % i, (x * 1.12, 0.004, z * 1.12), (x, BED - 0.125, z), 0.020, m=M['paint'], seg=4)
    box('stand_foot_%d' % i, x * 1.12, 0.008, z * 1.12, 0.07, 0.016, 0.07, M['black'], bevel=0.003)
    tube('post_%d' % i, (x * 0.93, BED - 0.06, z * 1.16), (x * 0.93, BED + 0.08, z * 1.16), 0.013, m=M['steel'], seg=14)
box('stand_shelf', 0.0, 0.25, 0.0, 0.54, 0.022, 0.44, M['paint'], bevel=0.004)
box('stand_top', 0.0, BED - 0.115, 0.0, 0.56, 0.03, 0.50, M['paint'], bevel=0.004)
box('planer_base', 0.0, BED - 0.07, 0.0, 0.50, 0.062, 0.52, M['iron'], bevel=0.008)
box('bed', 0.0, BED - 0.02, 0.0, 0.50, 0.04, 0.36, M['top'])
box('infeed_table', 0.42, BED - 0.015, 0.0, 0.34, 0.03, 0.34, M['top'], bevel=0.004)
box('outfeed_table', -0.42, BED - 0.015, 0.0, 0.34, 0.03, 0.34, M['top'], bevel=0.004)
for i, s_ in enumerate((-1, 1)):
    for j, z in enumerate((-0.13, 0.13)): tube('table_brace_%d%d' % (i, j), (s_ * 0.54, BED - 0.028, z), (s_ * 0.245, BED - 0.075, z), 0.007, m=M['steel'], seg=8)
box('body', 0.0, BED + 0.155, 0.0, 0.46, 0.17, 0.54, M['paint'], bevel=0.02)   # (the head on its posts: the board goes under it)
box('head_side_l', 0.0, BED + 0.10, -0.245, 0.44, 0.12, 0.05, M['black'], bevel=0.008)
box('head_side_r', 0.0, BED + 0.10, 0.245, 0.44, 0.12, 0.05, M['black'], bevel=0.008)
box('chip_hood', -0.235, BED + 0.15, 0.0, 0.05, 0.09, 0.36, M['black'], bevel=0.012)
tube('dust_port', (-0.24, BED + 0.16, -0.12), (-0.33, BED + 0.16, -0.12), 0.032, m=M['black'], seg=20)
box('motor_cover', 0.05, BED + 0.245, -0.12, 0.24, 0.04, 0.22, M['black'], bevel=0.012)
for i in range(6): box('motor_vent_%d' % i, -0.03 + i * 0.032, BED + 0.266, -0.12, 0.012, 0.004, 0.16, M['iron'])
for i, z in enumerate((-0.15, 0.15)): box('head_handle_%d' % i, 0.232, BED + 0.20, z, 0.03, 0.03, 0.10, M['black'], bevel=0.008)
box('depth_scale', 0.232, BED + 0.12, 0.20, 0.006, 0.07, 0.022, M['yellow'])
roll = empty('feed_roller', 0.0, BED + 0.044, 0.0)   # (its bottom on the planed 3/4 in board)
tube('feed_roller_drum', (0.0, BED + 0.044, -0.225), (0.0, BED + 0.044, 0.225), 0.025, m=M['steel'], parent=roll)
tube('crank_post', (0.10, BED + 0.23, 0.14), (0.10, BED + 0.275, 0.14), 0.012, m=M['steel'], seg=12)
tube('crank', (0.10, BED + 0.27, 0.14), (0.10, BED + 0.284, 0.14), 0.055, m=M['black'])
tube('crank_knob', (0.135, BED + 0.28, 0.165), (0.135, BED + 0.30, 0.165), 0.012, m=M['black'], seg=12)
box('switch', 0.20, BED + 0.12, 0.276, 0.06, 0.05, 0.02, M['red'])
# (the board crosses the bed square to the head, its fence edge 3 in in front of the bed's back edge)
empty('mark_feed_a', 0.26 + L / 2, BED, -0.12)
empty('mark_feed_b', -0.26 - L / 2, BED, -0.12)
empty('mark_stand', 0.70, 0.0, 0.34)
export('planer')

# --- Table saw: fed away from him (-z) between the blade and the fence on its right ---
reset(); M = mats()
TT = 34 * IN
box('cabinet', 0.0, (TT - 0.04) / 2, -0.02, 0.52, TT - 0.04, 0.52, M['paint'], bevel=0.01)
box('table', 0.0, TT - 0.02, 0.0, 0.69, 0.04, 0.69, M['top'], bevel=0.004)
box('wing_l', -0.43, TT - 0.02, 0.0, 0.17, 0.04, 0.69, M['iron'])
box('wing_r', 0.43, TT - 0.02, 0.0, 0.17, 0.04, 0.69, M['iron'])
box('front_rail', 0.0, TT - 0.06, 0.365, 1.12, 0.05, 0.04, M['steel'])
blade = empty('blade', 0.0, TT - 0.06, 0.0)
tube('blade_disc', (-0.0016, TT - 0.06, 0.0), (0.0016, TT - 0.06, 0.0), 5 * IN, m=M['steel'], parent=blade, seg=40)
box('riving_knife', 0.0, TT + 0.06, -0.15, 0.003, 0.11, 0.10, M['steel'])
box('blade_guard', 0.0, TT + 0.11, -0.04, 0.05, 0.08, 0.30, M['yellow'], bevel=0.006)
FX = 3.5 * IN + 0.0016            # the fence's face: 3-1/2 in right of the blade's right side
box('rip_fence', FX + 0.025, TT + 0.035, 0.0, 0.05, 0.07, 0.72, M['black'], bevel=0.006)
box('switch_plate', -0.20, TT - 0.115, 0.372, 0.12, 0.12, 0.008, M['black'])
box('switch', -0.20, TT - 0.12, 0.388, 0.10, 0.06, 0.03, M['red'], bevel=0.004)
# board along z (its +x is -z), fence edge on the fence: the fence edge point at mid-length
empty('mark_feed_a', FX, TT, 0.13 + L / 2)        # its leading end just short of the blade's teeth at the table
empty('mark_feed_b', FX, TT, -0.115 - L / 2)      # its trailing end past the blade's back: cut through
empty('mark_stand', -0.14, 0.0, 0.56)             # (left of the blade's line, at the front rail)
export('table-saw')

# --- Mitre saw: the board across (along x) against the fence, slid right to left to length, then cut ---
reset(); M = mats()
TM = 36 * IN
# (BUG-254: the side tables and the head touched nothing. A folding stand: the beam under the saw, legs splayed to the floor, the side
# tables on arms out of the beam)
box('stand_beam', 0.0, TM - 0.21, -0.05, 1.20, 0.07, 0.09, M['paint'], bevel=0.006)
for i, x in enumerate((-0.45, 0.45)):
    for j, z in enumerate((-0.24, 0.14)):
        tube('stand_leg_%d%d' % (i, j), (x * 1.10, 0.008, z), (x * 0.94, TM - 0.19, -0.05 + (0.02 if j else -0.02)), 0.020, m=M['paint'], seg=14)
        tube('stand_foot_%d%d' % (i, j), (x * 1.10, 0.0, z), (x * 1.098, 0.03, z), 0.027, m=M['black'], seg=14)
    tube('leg_brace_%d' % i, (x * 1.06, 0.25, -0.17), (x * 1.06, 0.25, 0.08), 0.011, m=M['steel'], seg=10)
    tube('support_post_%d' % i, (x, TM - 0.20, -0.05), (x, TM - 0.028, -0.05), 0.016, m=M['steel'], seg=14)
    box('support_bracket_%d' % i, x, TM - 0.036, -0.03, 0.24, 0.016, 0.09, M['iron'], bevel=0.003)
    box('support_%d' % i, x, TM - 0.015, -0.02, 0.30, 0.03, 0.12, M['top'], bevel=0.004)
    tube('support_knob_%d' % i, (x, TM - 0.12, -0.05), (x, TM - 0.12, 0.0), 0.018, m=M['black'], seg=12)
box('saw_mount', 0.0, TM - 0.178, -0.03, 0.42, 0.012, 0.30, M['steel'], bevel=0.002)
for i, x in enumerate((-0.21, 0.21)): tube('base_foot_%d' % i, (x, TM - 0.185, 0.15), (x, TM - 0.12, 0.15), 0.022, m=M['black'], seg=12)
box('head_yoke', 0.0, TM + 0.035, -0.240, 0.16, 0.25, 0.058, M['iron'], bevel=0.012)
box('yoke_foot', 0.0, TM - 0.09, -0.21, 0.20, 0.05, 0.12, M['iron'], bevel=0.008)
tube('yoke_pin', (-0.095, TM + 0.16, -0.24), (0.095, TM + 0.16, -0.24), 0.018, m=M['steel'], seg=16)
box('saw_base', 0.0, TM - 0.12, 0.0, 0.50, 0.12, 0.45, M['iron'], bevel=0.01)
tube('turntable_ring', (0.0, TM - 0.07, 0.03), (0.0, TM - 0.03, 0.03), 0.145, m=M['iron'], seg=36)
box('turntable', 0.0, TM - 0.02, 0.03, 0.30, 0.04, 0.36, M['top'])
FZM = -0.10
box('fence', 0.0, TM + 0.05, FZM - 0.012, 0.62, 0.10, 0.024, M['iron'])
arm = empty('arm', 0.0, TM + 0.16, -0.24)        # pivots about x at the back
box('arm_rails', 0.0, TM + 0.16, -0.12, 0.10, 0.06, 0.30, M['steel'], parent=arm)
box('head_neck', 0.03, TM + 0.215, 0.03, 0.05, 0.07, 0.16, M['iron'], parent=arm, bevel=0.008)
tube('motor_head', (0.03, TM + 0.24, 0.05), (0.155, TM + 0.24, 0.05), 0.068, m=M['paint'], parent=arm, seg=28)
tube('motor_cap', (0.15, TM + 0.24, 0.05), (0.175, TM + 0.24, 0.05), 0.060, 0.045, m=M['black'], parent=arm, seg=28)
tube('arbor', (-0.034, TM + 0.18, 0.04), (0.05, TM + 0.18, 0.04), 0.013, m=M['steel'], parent=arm, seg=14)
box('handle_root', 0.0, TM + 0.305, 0.135, 0.034, 0.05, 0.08, M['black'], parent=arm, bevel=0.008)
box('handle', 0.0, TM + 0.32, 0.16, 0.04, 0.10, 0.04, M['black'], parent=arm, bevel=0.012)
sb = empty('blade', 0.0, TM + 0.18, 0.04, parent=arm)
tube('blade_disc', (-0.0015, TM + 0.18, 0.04), (0.0015, TM + 0.18, 0.04), 6 * IN, m=M['steel'], parent=sb, seg=40)
box('blade_guard', 0.0, TM + 0.25, 0.04, 0.06, 0.12, 0.26, M['red'], parent=arm, bevel=0.01)
# its left end 24 in left of the blade: crosscut there, the 12 in offcut to the right
empty('mark_feed_a', -0.61 + 0.25 + L / 2, TM, FZM)
empty('mark_feed_b', -0.61 + L / 2, TM, FZM)
empty('mark_stand', -0.32, 0.0, 0.36)   # (left of the blade: his head clear of the saw's arm, his right hand on its handle)
export('mitre-saw')
