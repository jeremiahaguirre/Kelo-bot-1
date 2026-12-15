# The Post Office's crate staging pad (js/cratepad.js, SITE.poCratePad in js/sitedata.js): heavy deliveries
# the forklift handles are set down here in crates, on the yard side, so the forklift never drives into the
# Post Office or the town (Jeremiah, 2026-12-15). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/po_crate_pad.py
#
# Model units are metres (the game scales the group by 1.6). x east, z south (toward the shore), the
# forklift comes from the east (+x) with its forks pointing west.
# Sizes: one pallet spot for an ISO 6780 1200 x 1000 mm pallet (1.2 m along the forks, 1.0 m across)
# with 0.2 m round it: the slab is 1.6 x 1.56 m, 0.18 m thick, its top 0.03 m above the ground (a
# flush yard slab with a slight edge; the rest is below the ground so a slope leaves no gap). Two
# concrete-filled steel pipe bollards guard the Post Office wall (114 mm pipe, 1.07 m / 42 in tall, a
# common guard-post size, est.), 75 mm yellow safety lines mark the spot (the usual 2-4 in floor tape).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
PW, PD = 1.6, 1.56          # slab, metres (x, z)
TOP, THK = 0.03, 0.18       # slab top over the ground, thickness
SPOT_X = 0.05               # the pallet's middle (x) on the slab: a little east, off the bollards
BOL_X, BOL_Z, BOL_R, BOL_H = -0.74, 0.62, 0.057, 1.07

conc = kb.mat('pad_concrete', 0xa8a29e, 0.92)
edge = kb.mat('pad_edge', 0x8b8580, 0.95)
paint = kb.mat('pad_paint', 0xfacc15, 0.6)
steel = kb.mat('pad_bollard', 0xf59e0b, 0.45, 0.35)
cap = kb.mat('pad_bollard_cap', 0x1f2937, 0.5, 0.3)

# Slab with a 20 mm chamfer-like lip (a slightly darker, smaller band at the edge)
kb.box('pad', PW, THK, PD, 0, TOP - THK / 2, 0, conc)
kb.box('pad', PW + 0.02, 0.02, PD + 0.02, 0, TOP - 0.03, 0, edge)
# The pallet spot: 75 mm lines round 1.3 x 1.1 m (the pallet with 50 mm each side)
LX, LZ, LW = 1.3, 1.1, 0.075
for sz in (-1, 1):
    kb.box('pad', LX + LW, 0.004, LW, SPOT_X, TOP + 0.002, sz * LZ / 2, paint)
for sx in (-1, 1):
    kb.box('pad', LW, 0.004, LZ - LW, SPOT_X + sx * LX / 2, TOP + 0.002, 0, paint)
# Fork-entry chevrons on the east edge (where the forks come in)
for sz in (-0.25, 0.25):
    kb.box('pad', 0.18, 0.004, LW, 0.72, TOP + 0.002, sz, paint, ry=0.6 if sz < 0 else -0.6)
# Bollards on the Post Office side, set in the slab
for sz in (-1, 1):
    kb.cyl('pad', BOL_R, BOL_H, BOL_X, TOP + BOL_H / 2, sz * BOL_Z, steel, verts=16)
    kb.cyl('pad', BOL_R * 1.02, 0.04, BOL_X, TOP + BOL_H - 0.01, sz * BOL_Z, cap, verts=16, r2=BOL_R * 0.6)
    kb.box('pad', 0.08, 0.05, 0.004, BOL_X + BOL_R - 0.004, TOP + BOL_H - 0.2, sz * BOL_Z, cap)   # reflective band stand-in

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'po-crate-pad.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'po_crate_pad', 'units_per_model': 1.0, 'spot_x': SPOT_X},
          render=os.environ.get('KELO_RENDER'))
