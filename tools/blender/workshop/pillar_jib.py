# The pillar jib crane by the GM-2-5AX (Kelo-1 workshop, north building floor 1; original work, CC0).
# A floor-mounted pillar slewing jib crane, rated 3.2 t, 5 m jib, 3 m lift, slewing 360 degrees: the
# configuration of ABUS's pillar jib crane VS application example (ABUS jib crane brochure, "Capacity: 3.2 t,
# Jib length: 5 m, Lift height: 3 m", found by web search 2026-12-15; abuscranes.com itself was not reachable
# from the build machine, so the brochure's dimension drawings were not read). Every other size below is
# marked est.: sized for the load and for its spot (pillar between P/D A1 and A2 at local (0.3, 10.4)).
# Heights are set by the room: the GM-2-5AX is 3.48 m tall and deck 2's underside is 4.24 m above floor 1,
# so the arm's underside is at 3.62 m and its top at 3.92 m (HEB 300, est.).
# The frame: metres, the crane's own (x east = the arm's direction at slew 0, y up, z south), origin on the
# floor at the pillar's axis.
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/workshop/pillar_jib.py
#   -> assets/models/workshop/pillar_jib.glb
# Moving parts (named Empties): jib_arm (slews about y at the pillar's axis), jib_trolley (child of the arm,
# runs along its x), jib_hook (child of the trolley, its block hangs on the rope and goes up and down).
# base__pillar_solid is the collider (the game takes its footprint from that piece's bounds).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import reset, mat, empty, box, cyl, rod, export

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'workshop', 'pillar_jib.glb'))
SPEC = {
  'ratedKg': 3200, 'jib': 5.0, 'lift': 3.0, 'slew': 360,                  # ABUS VS example (sourced, see above)
  'pillarD': 0.457, 'plate': 0.9, 'plateT': 0.04,                         # est.
  'armBottom': 3.62, 'armDepth': 0.30, 'armFlange': 0.30,                 # est. (HEB 300), set by the room
  'headD': 0.60, 'headH': 0.42,                                           # slewing head, est.
  'trolleyMin': 0.75, 'trolleyMax': 4.75,                                 # hook radius range, est.
  'hoist': [0.95, 0.42, 0.48],                                            # low-headroom wire rope hoist, est.
  'hookTop': 3.0, 'hookBlock': [0.24, 0.32, 0.16],                        # est.
}
json.dump(SPEC, open(os.path.join(HERE, 'pillar_jib.json'), 'w'), indent=1)

reset()
yellow = mat('crane_yellow', 0xf2bf26, metal=0.3, rough=0.45)
dark = mat('dark_steel', 0x2b2f33, metal=0.6, rough=0.5)
steel = mat('steel', 0x9aa3a8, metal=0.7, rough=0.35)
grey = mat('hoist_grey', 0x6b7280, metal=0.4, rough=0.5)
black = mat('black', 0x111111, rough=0.6)
S = SPEC
armTop = S['armBottom'] + S['armDepth']

# --- The pillar on its base plate, anchored (the collider piece), and the slewing head on top
base = empty('base__pillar_solid')
box('plate', (S['plate'], S['plateT'], S['plate']), (0, S['plateT'] / 2, 0), dark, base)
for sx in (-1, 1):
  for sz in (-1, 1):
    cyl('anchor_nut', 0.03, 0.05, (sx * 0.36, S['plateT'] + 0.025, sz * 0.36), steel, axis='y', parent=base, verts=6)
cyl('pillar', S['pillarD'] / 2, S['armBottom'] - S['plateT'], (0, S['plateT'] + (S['armBottom'] - S['plateT']) / 2, 0), yellow, axis='y', parent=base, verts=32)
for a in range(4):  # gussets at the foot
  import math
  c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
  box('gusset', (0.2 if c else 0.02, 0.25, 0.02 if c else 0.2), (c * 0.32, S['plateT'] + 0.125, s * 0.32), yellow, base)
box('remote_holder', (0.12, 0.2, 0.06), (0, 1.25, S['pillarD'] / 2 + 0.03), dark, base)

# --- The arm (slews at the pillar's axis): head, HEB beam, end stops, cable festoon, tie
arm = empty('jib_arm', (0, 0, 0))
cyl('head', S['headD'] / 2, S['headH'], (0, S['armBottom'] + S['headH'] / 2 - 0.06, 0), yellow, axis='y', parent=arm, verts=32)
L = S['jib']
f, d, tw = S['armFlange'], S['armDepth'], 0.019
box('flange_bottom', (L, tw, f), (L / 2, S['armBottom'] + tw / 2, 0), yellow, arm)
box('flange_top', (L, tw, f), (L / 2, armTop - tw / 2, 0), yellow, arm)
box('web', (L, d - 2 * tw, 0.011), (L / 2, S['armBottom'] + d / 2, 0), yellow, arm)
box('end_stop', (0.04, 0.12, f + 0.04), (L - 0.03, S['armBottom'] - 0.05, 0), black, arm)
box('end_stop_inner', (0.04, 0.12, f + 0.04), (S['trolleyMin'] - 0.55, S['armBottom'] - 0.05, 0), black, arm)
rod('festoon_wire', (0.3, armTop + 0.06, 0.12), (L - 0.1, armTop + 0.06, 0.12), 0.004, steel, arm)

# --- The trolley and hoist under the bottom flange (at the arm's parked radius), the hook block on its rope
tro = empty('jib_trolley', (S['trolleyMin'], 0, 0), arm)
hw, hh, hd = S['hoist']
for sz in (-1, 1):
  box('trolley_side', (0.36, 0.14, 0.02), (0, S['armBottom'] - 0.05, sz * (f / 2 + 0.03)), dark, tro)
box('hoist_body', (hw, hh, hd), (0, S['armBottom'] - 0.1 - hh / 2, 0), grey, tro)
cyl('hoist_drum_end', hd / 2 - 0.04, 0.06, (hw / 2 + 0.03, S['armBottom'] - 0.1 - hh / 2, 0), dark, axis='x', parent=tro, verts=20)
hook = empty('jib_hook', (0, 0, 0), tro)
bw, bh, bd = S['hookBlock']
ropeTop = S['armBottom'] - 0.1 - hh
for sz in (-0.05, 0.05):
  rod('rope', (0, ropeTop, sz), (0, S['hookTop'] + bh, sz), 0.006, steel, hook)
box('hook_block', (bw, bh, bd), (0, S['hookTop'] + bh / 2, 0), yellow, hook)
cyl('hook_shank', 0.025, 0.12, (0, S['hookTop'] - 0.06, 0), steel, axis='y', parent=hook, verts=10)
box('hook_bowl', (0.1, 0.06, 0.03), (0.03, S['hookTop'] - 0.15, 0), steel, hook)

export(OUT)
print('pillar_jib.glb written', OUT)
