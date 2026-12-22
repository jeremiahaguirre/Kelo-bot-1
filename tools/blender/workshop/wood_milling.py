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
for i, x in enumerate((-0.22, 0.22)):
    box('stand_leg_%d' % i, x, (BED - 0.32) / 2, 0.0, 0.05, BED - 0.32, 0.46, M['paint'])
box('stand_top', 0.0, BED - 0.33, 0.0, 0.56, 0.03, 0.50, M['paint'])
box('body', 0.0, BED + 0.10, 0.0, 0.50, 0.30, 0.56, M['paint'], bevel=0.02)   # (the head over the bed)
box('bed', 0.0, BED - 0.02, 0.0, 0.50, 0.04, 0.34, M['top'])
box('infeed_table', 0.42, BED - 0.015, 0.0, 0.34, 0.03, 0.34, M['top'], bevel=0.004)
box('outfeed_table', -0.42, BED - 0.015, 0.0, 0.34, 0.03, 0.34, M['top'], bevel=0.004)
roll = empty('feed_roller', 0.0, BED + 0.044, 0.0)   # (its bottom on the planed 3/4 in board)
tube('feed_roller_drum', (0.0, BED + 0.044, -0.17), (0.0, BED + 0.044, 0.17), 0.025, m=M['steel'], parent=roll)
tube('crank', (0.0, BED + 0.26, 0.0), (0.0, BED + 0.30, 0.0), 0.06, m=M['black'])
box('switch', 0.20, BED + 0.12, 0.285, 0.06, 0.05, 0.02, M['red'])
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
box('switch', -0.20, TT - 0.12, 0.395, 0.10, 0.06, 0.03, M['red'])
# board along z (its +x is -z), fence edge on the fence: the fence edge point at mid-length
empty('mark_feed_a', FX, TT, 0.13 + L / 2)        # its leading end just short of the blade's teeth at the table
empty('mark_feed_b', FX, TT, -0.115 - L / 2)      # its trailing end past the blade's back: cut through
empty('mark_stand', -0.14, 0.0, 0.56)             # (left of the blade's line, at the front rail)
export('table-saw')

# --- Mitre saw: the board across (along x) against the fence, slid right to left to length, then cut ---
reset(); M = mats()
TM = 36 * IN
box('stand_beam', 0.0, TM - 0.22, -0.05, 1.20, 0.06, 0.08, M['paint'])
for i, x in enumerate((-0.45, 0.45)):
    box('stand_leg_%d' % i, x, (TM - 0.22) / 2, -0.05, 0.05, TM - 0.22, 0.40, M['paint'])
    box('support_%d' % i, x, TM - 0.015, -0.02, 0.30, 0.03, 0.12, M['steel'])
box('saw_base', 0.0, TM - 0.12, 0.0, 0.50, 0.12, 0.45, M['iron'], bevel=0.01)
box('turntable', 0.0, TM - 0.02, 0.03, 0.30, 0.04, 0.36, M['top'])
FZM = -0.10
box('fence', 0.0, TM + 0.05, FZM - 0.012, 0.62, 0.10, 0.024, M['iron'])
arm = empty('arm', 0.0, TM + 0.16, -0.24)        # pivots about x at the back
box('arm_rails', 0.0, TM + 0.16, -0.12, 0.10, 0.06, 0.30, M['steel'], parent=arm)
box('motor_head', 0.08, TM + 0.24, 0.05, 0.14, 0.16, 0.20, M['paint'], parent=arm, bevel=0.01)
box('handle', 0.0, TM + 0.32, 0.16, 0.04, 0.10, 0.04, M['black'], parent=arm)
sb = empty('blade', 0.0, TM + 0.18, 0.04, parent=arm)
tube('blade_disc', (-0.0015, TM + 0.18, 0.04), (0.0015, TM + 0.18, 0.04), 6 * IN, m=M['steel'], parent=sb, seg=40)
box('blade_guard', 0.0, TM + 0.25, 0.04, 0.06, 0.12, 0.26, M['red'], parent=arm, bevel=0.01)
# its left end 24 in left of the blade: crosscut there, the 12 in offcut to the right
empty('mark_feed_a', -0.61 + 0.25 + L / 2, TM, FZM)
empty('mark_feed_b', -0.61 + L / 2, TM, FZM)
empty('mark_stand', -0.03, 0.0, 0.36)
export('mitre-saw')
