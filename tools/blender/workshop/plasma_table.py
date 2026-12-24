# The wing's CNC plasma table (Kelo-1 workshop; original work, CC0): a 4 x 4 ft water table of the Torchmate 4400 class.
# Size: 74 x 67 x 63 in = 1.880 x 1.702 x 1.600 m, about 60 US gal of water, 3 ft of clear floor asked for round it
# (Lincoln Electric Torchmate 4000 series catalog and user guide, torchmate.com, from web search text 2026-12-22: the
# sheets themselves could not be opened from here). Its weight is given as 1,322 lb (600 kg) in the catalog. Estimated:
# the slats' height (0.86 m), the console and stack light on their post, the gantry's sections, the power source under the table.
# The frame: metres, the table's own (x along the rails, y up, +z the operator's side), origin on the floor, its middle.
#   blender -b --python tools/blender/workshop/plasma_table.py  -> assets/models/workshop/plasma-table.glb and plasma_table.json
# Moving parts (named Empties): gantry (runs along x), torch (child of the gantry, runs along z). Marks: mark_screen,
# mark_estop (where his hands go), mark_arc (the torch's tip, child of torch).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import reset, mat, empty, box, cyl, export

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'workshop', 'plasma-table.glb'))
S = {'w': 1.880, 'd': 1.702, 'h': 1.600, 'slats': 0.86, 'weightKg': 600, 'cut': 1.22}
json.dump(S, open(os.path.join(HERE, 'plasma_table.json'), 'w'), indent=1)
W, D, H, T = S['w'], S['d'], S['h'], S['slats']

reset()
paint = mat('plasma_paint', 0x33383d, metal=0.3, rough=0.5)
red = mat('stop_red', 0xb3201c, metal=0.2, rough=0.45)
steel = mat('steel', 0x9aa3a8, metal=0.7, rough=0.4)
slat = mat('slat_steel', 0x6d6a66, metal=0.6, rough=0.7)
black = mat('black_plastic', 0x17191b, rough=0.6)
water = mat('water', 0x1d3a44, metal=0.1, rough=0.08)
glass = mat('screen', 0x0f2b3d, rough=0.2, emit=0x2f7fae, emit_strength=0.8)
copper = mat('copper', 0xb87333, metal=0.9, rough=0.35)

bx, bz = 0.78, 0.71            # the water pan's outside, half
# legs with levelling feet, cross braces
for sx in (-1, 1):
  for sz in (-1, 1):
    box('leg', (0.08, 0.50, 0.08), (sx * (bx - 0.05), 0.28, sz * (bz - 0.05)), paint, bevel=0.004)
    cyl('foot', 0.045, 0.03, (sx * (bx - 0.05), 0.015, sz * (bz - 0.05)), black, axis='y', verts=16)
  box('brace', (0.05, 0.05, 2 * bz - 0.18), (sx * (bx - 0.05), 0.20, 0), paint)
box('brace_back', (2 * bx - 0.18, 0.05, 0.05), (0, 0.20, -(bz - 0.05)), paint)
# the pan: bottom and four walls, the water in it, the drain
box('pan_floor', (2 * bx, 0.012, 2 * bz), (0, 0.53, 0), paint)
for s in (-1, 1):
  box('pan_wall', (2 * bx, 0.34, 0.012), (0, 0.69, s * (bz - 0.006)), paint)
  box('pan_wall', (0.012, 0.34, 2 * bz), (s * (bx - 0.006), 0.69, 0), paint)
box('water', (2 * bx - 0.022, 0.004, 2 * bz - 0.022), (0, 0.765, 0), water)
cyl('drain', 0.025, 0.10, (0.55, 0.48, 0.45), steel, axis='y', verts=14)
cyl('drain_valve', 0.012, 0.09, (0.55, 0.45, 0.50), red, axis='z', verts=10)
# slats on edge, across the table, their tops at T; and the comb rails they sit in
n = 17
for i in range(n):
  box('slat', (0.004, 0.10, 2 * bz - 0.06), (-0.72 + 1.44 * i / (n - 1), T - 0.05, 0), slat)
for s in (-1, 1):
  box('comb', (1.54, 0.05, 0.03), (0, T - 0.075, s * (bz - 0.026)), steel)
# the rails outside the pan, front and back, with their end stops (these carry the full length)
rz = 0.755
for s in (-1, 1):
  box('rail_beam', (W - 0.04, 0.09, 0.05), (0, 0.80, s * rz), paint, bevel=0.004)
  box('rail', (W - 0.06, 0.016, 0.02), (0, 0.853, s * rz), steel)
  for e in (-0.6, 0, 0.6): box('rail_bracket', (0.06, 0.08, 0.026), (e, 0.80, s * (bz + 0.010)), paint)   # (the beam bolted to the pan)
  for e in (-1, 1):
    box('end_stop', (0.02, 0.12, 0.06), (e * (W / 2 - 0.01), 0.81, s * rz), black)
# the gantry on its trucks (the full depth), the beam, belt cover, cable chain
g = empty('gantry')
for s in (-1, 1):
  box('truck', (0.24, 0.10, 0.03), (0, 0.90, s * (D / 2 - 0.045)), red, g, bevel=0.004)
  box('upright', (0.12, 0.26, 0.03), (0, 1.02, s * (D / 2 - 0.045)), red, g, bevel=0.004)
  cyl('motor', 0.042, 0.03, (0, 0.95, s * (D / 2 - 0.015)), black, axis='z', parent=g, verts=20)
  for e in (-1, 1):
    cyl('wheel', 0.022, 0.038, (e * 0.09, 0.882, s * (rz + 0.019)), steel, axis='z', parent=g, verts=16)
box('beam', (0.10, 0.12, D - 0.12), (-0.02, 1.09, 0), red, g, bevel=0.006)
box('beam_rail', (0.012, 0.03, D - 0.20), (0.036, 1.11, 0), steel, g)
box('cable_chain', (0.05, 0.03, D - 0.30), (-0.03, 1.164, 0), black, g)
# the carriage: height control slide, the machine torch in its breakaway mount, nozzle
t = empty('torch', (0, 0, 0), g)
box('carriage', (0.040, 0.17, 0.12), (0.0605, 1.10, 0), black, t, bevel=0.004)
box('height_slide', (0.03, 0.26, 0.06), (0.092, 1.09, 0), steel, t)
cyl('z_motor', 0.028, 0.08, (0.092, 1.26, 0), black, axis='y', parent=t, verts=18)
box('breakaway', (0.05, 0.03, 0.05), (0.128, 1.00, 0), black, t)
cyl('torch_body', 0.0175, 0.22, (0.15, 1.00, 0), steel, axis='y', parent=t, verts=20)
cyl('torch_nozzle', 0.0155, 0.022, (0.15, 0.879, 0), copper, axis='y', parent=t, verts=18, r2=0.008)
empty('mark_arc', (0.15, 0.866, 0), t)
# the power source and air filter on the shelf under the pan, the torch lead up the back
box('shelf', (0.62, 0.015, 0.46), (-0.36, 0.232, -0.30), paint)
for sx in (-0.655, -0.065):                       # the shelf's hangers, from the pan above it
    for sz in (-0.52, -0.08): box('shelf_hanger', (0.02, 0.31, 0.02), (sx, 0.378, sz), paint)
box('power_source', (0.52, 0.26, 0.26), (-0.36, 0.37, -0.34), red, bevel=0.012)
box('power_face', (0.006, 0.20, 0.20), (-0.103, 0.37, -0.34), black)
cyl('air_filter', 0.03, 0.12, (0.0, 0.40, -(bz - 0.03)), glass, axis='y', verts=16)
box('air_regulator', (0.06, 0.05, 0.05), (0.0, 0.485, -(bz - 0.03)), black)
box('air_hanger', (0.03, 0.03, 0.03), (0.0, 0.518, -(bz - 0.03)), steel)   # (under the pan's floor)
# the console: a post on the front right corner, the touch screen tilted to him, the emergency stop under it
px, pz = 0.80, 0.80
box('post_bracket', (0.10, 0.10, 0.10), (px, 0.72, 0.77), paint)
box('post', (0.045, 0.72, 0.045), (px, 1.08, pz), paint)
box('screen_case', (0.24, 0.24, 0.05), (px, 1.27, pz + 0.022), black, bevel=0.008)
box('screen', (0.20, 0.15, 0.004), (px, 1.29, pz + 0.049), glass)
box('estop_box', (0.08, 0.08, 0.045), (px, 1.06, pz + 0.028), paint)
cyl('estop', 0.02, 0.018, (px, 1.06, pz + 0.041), red, axis='z', verts=18)
# the stack light on the post, which makes the overall height
cyl('stack_light_red', 0.024, 0.05, (px, H - 0.025, pz), red, axis='y', verts=18)
cyl('stack_light_amber', 0.024, 0.05, (px, H - 0.075, pz), copper, axis='y', verts=18)
cyl('stack_light_base', 0.02, 0.06, (px, H - 0.13, pz), black, axis='y', verts=18)
empty('mark_screen', (px + 0.05, 1.23, pz + 0.051))
empty('mark_estop', (px, 1.06, pz + 0.051))
export(OUT)
