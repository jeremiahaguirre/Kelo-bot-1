# Two loose things on the Workshop's floor 1 (original work, CC0): a tool roll cabinet and a swarf bin.
# Roll cabinet: a 27 in class roller cabinet, 0.68 wide x 0.46 deep x 1.00 m high on 5 in casters (est. from the class,
# no maker's sheet read). Swarf bin: a 0.36 m square steel bin 0.39 m high with a rolled rim and chips in it (est.).
# Metres, y up, origin on the floor in the middle, +z the front.
#   blender -b --python tools/blender/workshop/floor_kit.py -> assets/models/workshop/roll-cabinet.glb, swarf-bin.glb
import os, sys, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import reset, mat, box, cyl, export
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'workshop'))

reset()
red = mat('cabinet_red', 0xb91c1c, metal=0.4, rough=0.4)
steel = mat('steel', 0x9aa3a8, metal=0.7, rough=0.35)
black = mat('black_plastic', 0x17191b, rough=0.75)
W, D, H, y0 = 0.64, 0.44, 1.00, 0.165
for sx in (-1, 1):
  for sz in (-1, 1):
    x, z = sx * 0.26, sz * 0.16
    cyl('wheel', 0.0635, 0.032, (x, 0.0635, z), black, axis='x', verts=24)
    cyl('hub', 0.022, 0.036, (x, 0.0635, z), steel, axis='x', verts=14)
    for s in (-1, 1):
      box('fork', (0.004, 0.10, 0.04), (x + s * 0.022, 0.105, z), steel)
    box('caster_plate', (0.09, 0.012, 0.09), (x, 0.158, z), steel)
box('body', (W, H - 0.02 - y0, D - 0.02), (0, (H - 0.02 + y0) / 2, -0.01), red, bevel=0.006)
box('top_mat', (W, 0.02, D), (0, H - 0.01, 0), black, bevel=0.004)
y = y0 + 0.02
for h in (0.20, 0.15, 0.13, 0.09, 0.09, 0.07):
  box('drawer', (W - 0.05, h - 0.008, 0.012), (0, y + h / 2, D / 2 - 0.016), red, bevel=0.003)
  box('drawer_pull', (W - 0.07, 0.014, 0.010), (0, y + h - 0.018, D / 2 - 0.006), steel, bevel=0.002)
  y += h
cyl('push_handle', 0.012, D - 0.12, (W / 2 + 0.03, H - 0.09, 0), steel, axis='z', verts=14)
for s in (-1, 1):
  box('handle_stub', (0.03, 0.02, 0.02), (W / 2 + 0.012, H - 0.09, s * (D / 2 - 0.08)), steel)
export(os.path.join(OUT, 'roll-cabinet.glb'))

reset()
bin_ = mat('bin_paint', 0x3f4a52, metal=0.4, rough=0.6)
chip = mat('chips', 0xa9adb0, metal=0.8, rough=0.35)
w, h, t = 0.36, 0.39, 0.004
box('bin_floor', (w, t, w), (0, 0.03, 0), bin_)
for s in (-1, 1):
  box('skid', (w, 0.028, 0.05), (0, 0.014, s * 0.12), bin_)
  box('wall', (w, h - 0.03, t), (0, 0.03 + (h - 0.03) / 2, s * (w / 2 - t / 2)), bin_)
  box('wall', (t, h - 0.03, w), (s * (w / 2 - t / 2), 0.03 + (h - 0.03) / 2, 0), bin_)
  cyl('rim', 0.008, w, (0, h - 0.008, s * (w / 2 - 0.002)), bin_, axis='x', verts=10)
  cyl('rim', 0.008, w, (s * (w / 2 - 0.002), h - 0.008, 0), bin_, axis='z', verts=10)
box('chips_bed', (w - 0.012, 0.02, w - 0.012), (0, 0.26, 0), chip)
random.seed(7)
for i in range(60):
  a, r = random.random() * math.tau, random.random() * 0.14
  box('chip', (0.03 + random.random() * 0.03, 0.002, 0.006), (math.cos(a) * r, 0.272 + random.random() * 0.014, math.sin(a) * r), chip, rot=(random.uniform(-0.5, 0.5), random.random() * 3.14, random.uniform(-0.5, 0.5)))
export(os.path.join(OUT, 'swarf-bin.glb'))
