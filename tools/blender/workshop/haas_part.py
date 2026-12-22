# Kelo-1 — tools/blender/workshop/haas_part.py  (CC0, own work)
# The Haas job at real size (js/cnc.js): the billet he loads in the vise and the part it becomes, and the hand tools he
# finishes it with (est. from supplier listings):
#   - billet: a 6061 aluminium (or 1018 steel) block 150 x 75 x 75 mm, saw-cut, as sold for a bracket
#   - its cut stages, each its own node scaled in by the job as the cutter passes (js/cnc.js haasPartShow):
#       face (the top faced flat and bright), pocket (a 100 x 40 mm pocket 20 mm deep), hole_a / hole_b (two 10 mm
#       holes through), chamfer (the edges broken by the deburring tool)
#   - deburr: a swivel-blade deburring tool, a 120 mm handle and its 50 mm blade
#   - calipers: 150 mm digital calipers, 235 mm overall
# Frames (three.js metres): the billet stands on y = 0, long along x, centred; a tool lies along +x from its back end
# (x = 0); marks: grip (his hand), tip (its working point).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

reset()
alu = mat('alu_stock', (0.78, 0.80, 0.83), metal=0.85, rough=0.45)
bright = mat('alu_cut', (0.90, 0.91, 0.93), metal=0.95, rough=0.18)
dark = mat('cut_dark', (0.30, 0.31, 0.33), metal=0.8, rough=0.35)
steel = mat('steel', (0.72, 0.73, 0.75), metal=0.95, rough=0.3)
handle = mat('black_plastic', (0.08, 0.08, 0.09), rough=0.6)
lcd = mat('lcd', (0.55, 0.62, 0.52), rough=0.3)

L, W, H = 0.15, 0.075, 0.075
r = empty('haas_billet', 0, 0, 0)
box('billet_body', 0, H / 2, 0, L, H, W, alu, parent=r)
box('billet_face', 0, H + 0.0005, 0, L - 0.002, 0.001, W - 0.002, bright, parent=r)
box('billet_pocket', 0, H - 0.0095, 0, 0.1, 0.02, 0.04, dark, parent=r)
tube('billet_hole_a', (-0.06, 0.0, 0), (-0.06, H + 0.001, 0), 0.005, m=dark, parent=r, seg=12)
tube('billet_hole_b', (0.06, 0.0, 0), (0.06, H + 0.001, 0), 0.005, m=dark, parent=r, seg=12)
for sx in (-1, 1):
    box('billet_chamfer_%s' % ('a' if sx < 0 else 'b'), sx * (L / 2 - 0.0008), H - 0.0008, 0, 0.0016, 0.0016, W, bright, parent=r)

r = empty('haas_deburr', 0, 0, 0)
tube('deburr_handle', (0.0, 0, 0), (0.12, 0, 0), 0.0075, 0.007, m=handle, parent=r, seg=12)
tube('deburr_shank', (0.12, 0, 0), (0.16, 0, 0), 0.0016, m=steel, parent=r, seg=8)
tube('deburr_blade', (0.16, 0, 0), (0.17, 0.004, 0), 0.0016, 0.0008, m=steel, parent=r, seg=8)
empty('deburr_grip', 0.06, 0, 0, parent=r)
empty('deburr_tip', 0.17, 0.004, 0, parent=r)

r = empty('haas_calipers', 0, 0, 0)
box('calipers_beam', 0.1175, 0, 0, 0.235, 0.016, 0.0035, steel, parent=r)
box('calipers_fixed_jaw', 0.03, -0.028, 0, 0.012, 0.04, 0.0035, steel, parent=r)
box('calipers_slider', 0.07, -0.004, 0.003, 0.05, 0.028, 0.006, steel, parent=r)
box('calipers_lcd', 0.07, 0.0, 0.0065, 0.03, 0.012, 0.001, lcd, parent=r)
box('calipers_moving_jaw', 0.05, -0.028, 0, 0.012, 0.04, 0.0035, steel, parent=r)
empty('calipers_grip', 0.07, 0, 0, parent=r)
empty('calipers_tip', 0.04, -0.045, 0, parent=r)

export('haas-part')
