# The skid the GM-2-5AX's casting travels on, and the skid bay it is kept in by the Post Office's crate pad
# (js/machinemodels.js castingSkidModel, js/workshopnorth.js WS_SKID_BAY). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/casting_skid.py
#
# Model units are metres (the game scales by 1.6). Origin: on the ground under the middle; x is the way the
# forks go in.
# Skid: sized to the casting's footprint (1.49 x 1.62 m; a 1200 x 1000 mm pallet is smaller than the casting).
# A crane/forklift skid of two hardwood runners along the forks (est. 100 x 150 mm, the usual 4 x 6 in skid
# runner; the forks go in between them) and seven 140 mm deck boards across them (est. 25 mm, 1 in nominal),
# nailed; chamfered runner ends so the forks find the opening. Top of the deck 0.175 m.
# Skid bay: a flush yard slab like the crate pad (top 0.03 m over the ground, 0.18 m thick, the rest below
# ground), the skid with 0.2 m round it (1.9 x 2.0 m), 75 mm yellow lines round the skid's spot and fork-entry
# chevrons on the east edge, where the forklift comes in. Nothing on it stands up: it is walked over.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'buildings')

# --- The skid ------------------------------------------------------------------------------------------
kb.reset(1.0)
SW, SD = 1.49, 1.62          # along the forks (x), across (z)
RW, RH = 0.10, 0.15          # runner width (z), height
DT, DB = 0.025, 0.14         # deck board thickness, width (x)
oak = kb.mat('skid_oak', 0x8a6a45, 0.85)
deck = kb.mat('skid_deck', 0xb08a5a, 0.85)
nail = kb.mat('skid_nail', 0x52525b, 0.5, 0.6)
for sz in (-1, 1):
    z = sz * (SD / 2 - RW / 2)
    kb.box('skid', SW - 0.12, RH, RW, 0, RH / 2, z, oak)
    # chamfered ends: a lower, shorter block at each end
    for sx in (-1, 1):
        kb.box('skid', 0.06, RH * 0.6, RW, sx * (SW / 2 - 0.03), RH * 0.3, z, oak)
for i in range(7):
    x = -SW / 2 + DB / 2 + i * (SW - DB) / 6
    kb.box('skid', DB, DT, SD, x, RH + DT / 2, 0, deck)
    for sz in (-1, 1):
        kb.box('skid', 0.012, 0.003, 0.012, x, RH + DT + 0.0015, sz * (SD / 2 - RW / 2), nail)
kb.finish(os.path.abspath(os.path.join(OUT, 'casting-skid.glb')), meta={'prop': 'casting_skid', 'units_per_model': 1.0},
          render=os.environ.get('KELO_RENDER'))

# --- The skid bay --------------------------------------------------------------------------------------
kb.reset(1.0)
BW, BD = SW + 0.4, SD + 0.4
TOP, THK = 0.03, 0.18
conc = kb.mat('bay_concrete', 0xa8a29e, 0.92)
edge = kb.mat('bay_edge', 0x8b8580, 0.95)
paint = kb.mat('bay_paint', 0xfacc15, 0.6)
kb.box('bay', BW, THK, BD, 0, TOP - THK / 2, 0, conc)
kb.box('bay', BW + 0.02, 0.02, BD + 0.02, 0, TOP - 0.03, 0, edge)
LX, LZ, LW = SW + 0.1, SD + 0.1, 0.075
for sz in (-1, 1):
    kb.box('bay', LX + LW, 0.004, LW, 0, TOP + 0.002, sz * LZ / 2, paint)
for sx in (-1, 1):
    kb.box('bay', LW, 0.004, LZ - LW, sx * LX / 2, TOP + 0.002, 0, paint)
for sz in (-0.3, 0.3):
    kb.box('bay', 0.16, 0.004, LW, BW / 2 - 0.1, TOP + 0.002, sz, paint, ry=0.6 if sz < 0 else -0.6)
kb.finish(os.path.abspath(os.path.join(OUT, 'skid-bay.glb')), meta={'prop': 'skid_bay', 'units_per_model': 1.0},
          render=os.environ.get('KELO_RENDER'))
