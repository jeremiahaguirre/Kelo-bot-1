# The grain dryer: a tower (column) dryer with its wet-holding tank, burner and fan, a propane tank, and the
# bucket-elevator leg from the dump pit up over the bins (js/farmdata.js FARM_BUILDINGS.dryer: lot 7 x 9 m,
# in the yard beside the bins). Sizes chosen for a small farm tower dryer (3.4 x 5.0 m column, 7.5 m tall on a
# 0.6 m base, about 12 t/h); no maker's sheet was found, so these are not from a reference. Everything that
# stands on the ground stays inside the lot; the dump pit's hopper is in the ground in front (+z), where the
# grain cart unloads (js/farm.js farmCartToDryer), and the leg rises from it.
# blender -b --python tools/blender/farm/dryer.py  ->  assets/models/farm/dryer.glb
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fkit import *

reset()
steel = mat('frame_galv', 0xc7ccd0, metal=0.6, rough=0.35)
tower = mat('tower_steel', 0xc4c9cc, metal=0.55, rough=0.4)
louv = mat('louvre_grey', 0x8f979c, metal=0.5, rough=0.45)
burner = mat('burner_red', 0x9a3b2a, rough=0.5)
cream = mat('leg_cream', 0xe9dfc4, rough=0.4)
white = mat('propane_white', 0xe6e6e2, rough=0.4)
TZ = 1.6  # the column's middle (+z, toward the pit)
fr = piece('frame', 'base_solid')
box('base', (3.4, 0.3, 5.2), (0, FY + 0.6, TZ), steel, fr)
for x in (-1.75, 1.75):
    for z in (TZ - 2.55, TZ + 2.55):
        box('leg', (0.2, 9.0, 0.2), (x, FY + 4.5, z), steel, fr)
wl = piece('walls', 'tower_solid')
box('column', (3.4, 7.5, 5.0), (0, FY + 4.8, TZ), tower, wl)
for k in range(10):
    box('louvre', (3.5, 0.06, 5.1), (0, FY + 1.3 + k * 0.75, TZ), louv, wl)
bu = piece('walls', 'burner_solid')
box('burner_fan', (1.3, 1.4, 1.2), (2.35, FY + 1.4, TZ + 1.0), burner, bu)
cyl('fan_ring', 0.5, 0.12, (3.0, FY + 1.4, TZ + 1.0), burner, 'x', bu, 18)
wt = piece('roof', 'wettank_round')
cyl('wet_tank', 1.4, 4.5, (-0.6, FY + 2.25, -2.9), tower, 'y', wt, 28)
cyl('wet_tank_roof', 1.45, 0.6, (-0.6, FY + 4.8, -2.9), tower, 'y', wt, 28, r2=0.3)
lg = piece('roof', 'leg')
rod('elevator_leg', (1.2, FY + 0.3, 6.5), (-0.6, FY + 13.0, -1.0), 0.25, cream, lg, 10)
rod('spout', (-0.6, FY + 12.8, -1.0), (-0.6, FY + 5.0, -2.9), 0.1, cream, lg, 8)
pt = piece('fit', 'propane_solid')
cyl('propane_tank', 0.6, 3.0, (2.9, FY + 0.75, -2.6), white, 'z', pt, 20)
for z in (-3.6, -1.6):
    box('saddle', (0.9, 0.3, 0.25), (2.9, FY + 0.15, z), steel, pt)
pit = piece('fit', 'pit')
cyl('hopper', 1.0, 0.8, (1.2, FY + 0.6, 6.7), cream, 'y', pit, 4, r2=0.05, cap=False)
save('dryer')
