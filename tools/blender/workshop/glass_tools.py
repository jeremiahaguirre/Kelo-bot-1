# Kelo-1 — tools/blender/workshop/glass_tools.py  (CC0, own work)
# The glassblower's hand tools he works with in the glass studio (js/glassstudio.js), at real size
# (est. from glass-supply catalogue listings):
#   - blowpipe: a 4 ft (1.22 m) stainless tube, 3/4 in (19 mm) across, a heavier head where the gather sits and a
#     brass mouthpiece at the end he blows into
#   - punty: a 4 ft (1.22 m) solid 1/2 in (13 mm) steel rod
#   - jacks: about 17 in (0.43 m) of spring steel, two blades joined by the bow he squeezes
#   - paddle: a cherry paddle about 15 in (0.38 m), a 4 in (0.1 m) blade
#   - block: a wet cherry block about 12 in (0.31 m), a cup 4 in (0.1 m) across on a handle
# Each tool is its own root (glass_<name>), in its own frame (three.js metres): it lies along +x from the end he
# holds (x = 0) to its working end; marks: grip (his hand), tip (the working point, the gather end of a pipe).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

reset()
steel = mat('steel', (0.72, 0.73, 0.75), metal=0.95, rough=0.3)
brass = mat('brass', (0.80, 0.62, 0.30), metal=0.9, rough=0.35)
cherry = mat('cherry', (0.66, 0.38, 0.24), rough=0.6)
scorch = mat('flute_dark', (0.18, 0.12, 0.09), rough=0.8)

def root(name):
    return empty('glass_' + name, 0, 0, 0)

# blowpipe
r = root('blowpipe')
tube('blowpipe_mouth', (0.0, 0, 0), (0.035, 0, 0), 0.008, 0.0095, m=brass, parent=r, seg=16)
tube('blowpipe_tube', (0.035, 0, 0), (1.12, 0, 0), 0.0095, m=steel, parent=r, seg=16)
tube('blowpipe_head', (1.12, 0, 0), (1.22, 0, 0), 0.0095, 0.0125, m=steel, parent=r, seg=16)
empty('blowpipe_grip', 0.2, 0, 0, parent=r)
empty('blowpipe_tip', 1.22, 0, 0, parent=r)

# punty
r = root('punty')
tube('punty_rod', (0.0, 0, 0), (1.22, 0, 0), 0.0065, m=steel, parent=r, seg=12)
empty('punty_grip', 0.2, 0, 0, parent=r)
empty('punty_tip', 1.22, 0, 0, parent=r)

# jacks: the bow (a U of spring steel) and two blades out from it, open 6 cm at the tips
r = root('jacks')
for s in (-1, 1):
    tube('jacks_bow_%s' % ('a' if s < 0 else 'b'), (0.0, 0, s * 0.012), (0.09, 0, s * 0.012), 0.005, m=steel, parent=r, seg=10)
    tube('jacks_blade_%s' % ('a' if s < 0 else 'b'), (0.09, 0, s * 0.012), (0.43, 0, s * 0.03), 0.004, 0.003, m=steel, parent=r, seg=10)
tube('jacks_bend', (0.0, 0, -0.012), (0.0, 0, 0.012), 0.005, m=steel, parent=r, seg=10)
empty('jacks_grip', 0.1, 0, 0, parent=r)
empty('jacks_tip', 0.4, 0, 0, parent=r)

# paddle: a round handle and a flat blade, its face scorched dark where it meets the glass
r = root('paddle')
tube('paddle_handle', (0.0, 0, 0), (0.18, 0, 0), 0.012, 0.014, m=cherry, parent=r, seg=12)
box('paddle_blade', 0.28, 0, 0, 0.2, 0.1, 0.012, cherry, parent=r, bevel=0.002)
box('paddle_face', 0.29, 0, 0.0062, 0.16, 0.08, 0.001, scorch, parent=r)
empty('paddle_grip', 0.08, 0, 0, parent=r)
empty('paddle_tip', 0.29, 0, 0.007, parent=r)

# block: a handle and the wet cup the gather turns in (cup open upward, +y)
r = root('block')
tube('block_handle', (0.0, 0, 0), (0.21, 0, 0), 0.012, 0.014, m=cherry, parent=r, seg=12)
tube('block_cup', (0.26, -0.035, 0), (0.26, 0.035, 0), 0.05, 0.05, m=cherry, parent=r, seg=20)
tube('block_hollow', (0.26, 0.034, 0), (0.26, 0.036, 0), 0.04, 0.04, m=scorch, parent=r, seg=20)
empty('block_grip', 0.1, 0, 0, parent=r)
empty('block_tip', 0.26, 0.04, 0, parent=r)

export('glass-tools')
