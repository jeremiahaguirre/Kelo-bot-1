# The Welding Studio's pillar jib crane (Kelo-1 workshop, north wing; original work, CC0): lifts a cut part over
# 25 kg from its stand on the floor onto the build pallet (js/welding.js weldCraneBringPart).
# A light floor-mounted pillar jib of the ABUS LSX class: up to 500 kg, jib up to 7 m, 270 degree slew, electric chain
# hoist (abuscranes.com, "Pillar jib crane LSX", from a web search summary 2026-12-21; the page itself was not opened).
# From two used ABUS 250 kg cranes for sale (same search): column about 140 x 140 mm on a 600 x 600 mm base plate,
# and the highest hook 0.39 m under the arm (3034 of 3425 mm). Everything else is marked est.: the 2 m jib and the
# 2.8 m under the arm are set by the bay (the back wall 2.35 units north of the pillar, the room 3.5 m high).
# The frame: metres, the crane's own (x = the arm's direction at slew 0, y up), origin on the floor at the pillar's axis.
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/workshop/weld_jib.py
#   -> assets/models/workshop/weld_jib.glb and weld_jib.json (the sizes the game and the test read)
# Moving parts (named Empties): jib_arm (slews about y), jib_trolley (child of the arm, runs along its x), jib_hook
# (child of the trolley, goes up and down; the game draws the chain above it), jib_remote (the radio remote in its
# holder on the pillar). base__pillar_solid is the collider: the game takes the footprint from its bounds.
import os, sys, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import reset, mat, empty, box, cyl, export

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'workshop', 'weld_jib.glb'))
S = {
  'ratedKg': 500, 'slew': 270,                                            # LSX class (see above)
  'pillar': 0.14, 'plate': 0.6, 'hookUnder': 0.39,                        # from the two listings (see above)
  'plateT': 0.025, 'jib': 2.0, 'armBottom': 2.80, 'armDepth': 0.16, 'armFlange': 0.09,   # est.
  'trolley': [0.35, 1.87], 'hoist': [0.42, 0.24, 0.22],                   # est.
  'remoteY': 1.10, 'remote': [0.05, 0.20, 0.08],                          # est.
}
json.dump(S, open(os.path.join(HERE, 'weld_jib.json'), 'w'), indent=1)

reset()
yellow = mat('crane_yellow', 0xf2bf26, metal=0.3, rough=0.45)
dark = mat('dark_steel', 0x2b2f33, metal=0.6, rough=0.5)
steel = mat('steel', 0x9aa3a8, metal=0.7, rough=0.35)
grey = mat('hoist_grey', 0x4b5563, metal=0.4, rough=0.5)
black = mat('black', 0x111111, rough=0.6)
red = mat('stop_red', 0xc81e1e, rough=0.4)
green = mat('button_green', 0x15803d, rough=0.4)

# --- The pillar on its bolted base plate, with gussets and the remote's holder
base = empty('base__pillar_solid')
box('plate', (S['plate'], S['plateT'], S['plate']), (0, S['plateT'] / 2, 0), dark, base, bevel=0.004)
for sx in (-1, 1):
  for sz in (-1, 1):
    cyl('anchor_nut', 0.018, 0.03, (sx * 0.24, S['plateT'] + 0.015, sz * 0.24), steel, axis='y', parent=base, verts=6)
h = S['armBottom'] - 0.10 - S['plateT']
box('pillar', (S['pillar'], h, S['pillar']), (0, S['plateT'] + h / 2, 0), yellow, base, bevel=0.01)
for a in range(4):
  c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
  box('gusset', (0.13 if abs(c) > 0.5 else 0.012, 0.18, 0.012 if abs(c) > 0.5 else 0.13), (c * 0.13, S['plateT'] + 0.09, s * 0.13), yellow, base)
box('rating_plate', (0.004, 0.10, 0.12), (-S['pillar'] / 2 - 0.002, 1.55, 0), black, base)
ry = S['remoteY']
box('remote_holder', (0.03, 0.07, 0.12), (-S['pillar'] / 2 - 0.015, ry - 0.10, 0), dark, base)
box('remote_holder_lip', (0.075, 0.02, 0.12), (-S['pillar'] / 2 - 0.0375, ry - 0.125, 0), dark, base)
box('isolator', (0.10, 0.16, 0.06), (0, 1.60, S['pillar'] / 2 + 0.03), grey, base)
cyl('isolator_switch', 0.02, 0.03, (0, 1.60, S['pillar'] / 2 + 0.075), red, axis='z', parent=base, verts=12)

# --- The arm (slews at the pillar's axis): bearing head with its drive, I-beam, end stops, brace
arm = empty('jib_arm')
top = S['armBottom'] + S['armDepth']
L, f, d, tw = S['jib'], S['armFlange'], S['armDepth'], 0.009
cyl('head', 0.11, 0.24, (0, S['armBottom'] + 0.02, 0), yellow, axis='y', parent=arm, verts=28)
cyl('slew_drive', 0.055, 0.20, (-0.15, S['armBottom'] + 0.05, 0), grey, axis='y', parent=arm, verts=20)
box('flange_bottom', (L, tw, f), (L / 2, S['armBottom'] + tw / 2, 0), yellow, arm)
box('flange_top', (L, tw, f), (L / 2, top - tw / 2, 0), yellow, arm)
box('web', (L, d - 2 * tw, 0.006), (L / 2, S['armBottom'] + d / 2, 0), yellow, arm)
for x in (0.12, L - 0.012):
  box('end_stop', (0.024, 0.05, f + 0.02), (x, S['armBottom'] - 0.02, 0), black, arm)

# --- The trolley and the electric chain hoist under the arm; the hook under its chain
tro = empty('jib_trolley', (S['trolley'][0], 0, 0), arm)
hw, hh, hd = S['hoist']
for sz in (-1, 1):
  box('trolley_side', (0.15, 0.10, 0.012), (0, S['armBottom'] - 0.015, sz * (f / 2 + 0.014)), dark, tro)
  for sx in (-1, 1):
    cyl('trolley_wheel', 0.022, 0.02, (sx * 0.05, S['armBottom'] + tw + 0.022, sz * (f / 2 - 0.018)), steel, axis='z', parent=tro, verts=14)
box('hoist_body', (hw, hh * 0.72, hd * 0.8), (0, S['armBottom'] - 0.07 - hh * 0.36, 0), grey, tro, bevel=0.02)
cyl('hoist_motor', hd * 0.36, 0.12, (hw / 2 - 0.02, S['armBottom'] - 0.07 - hh * 0.36, 0), dark, axis='x', parent=tro, verts=20)
box('chain_bag', (0.13, 0.15, 0.13), (-hw / 2 + 0.05, S['armBottom'] - 0.07 - hh * 0.72 - 0.06, 0), black, tro, bevel=0.02)
hook = empty('jib_hook', (0, 0, 0), tro)
bowl = S['armBottom'] - S['hookUnder']            # the bowl's bottom at the top of its travel
cyl('hook_block', 0.028, 0.07, (0, bowl + 0.105, 0), yellow, axis='y', parent=hook, verts=16)
cyl('hook_shank', 0.010, 0.04, (0, bowl + 0.055, 0), steel, axis='y', parent=hook, verts=10)
for k in range(9):                                # the hook's bend
  a = math.radians(80 - k * 32)
  box('hook_bend', (0.017, 0.013, 0.013), (0.026 * math.cos(a), bowl + 0.026 + 0.026 * math.sin(a), 0), steel, hook, rot=(0, 0, a))

# --- The radio remote (its origin at its middle), standing in the holder
rem = empty('jib_remote', (-S['pillar'] / 2 - 0.045, ry, 0))
rw, rh, rd = S['remote']
box('remote_body', (rw, rh, rd), (0, 0, 0), yellow, rem, bevel=0.01)
cyl('remote_stop', 0.014, 0.012, (-rw / 2 - 0.006, rh / 2 - 0.03, 0), red, axis='x', parent=rem, verts=16)
for i in range(3):
  for sz in (-1, 1):
    cyl('remote_button', 0.009, 0.008, (-rw / 2 - 0.004, 0.025 - i * 0.035, sz * 0.018), black if i else green, axis='x', parent=rem, verts=12)

export(OUT)
print('weld_jib.glb written', OUT)
