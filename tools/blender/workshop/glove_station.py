# A glove station (original work, CC0): a box of 100 nitrile gloves lying in an open steel tray on a post, its slot up,
# and beside it a waste bin for the used ones. Box 240 x 125 x 75 mm (est.: the usual 100-glove dispenser box, no
# maker's sheet read). Bin 0.26 m square, 0.55 m high (est.). The tray at 0.72 m: his elbows' height.
# Metres, y up, origin on the floor in the middle, +z the front. Nodes: slot (the middle of the box's opening), rim (the
# middle of the bin's mouth), glove_box (gone when he has no gloves left), used (crumpled gloves in the bin).
#   blender -b --python tools/blender/workshop/glove_station.py -> assets/models/workshop/glove-station.glb
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
reset()
steel = mat('steel', (0.62, 0.64, 0.66), metal=0.8, rough=0.35)
white = mat('bin_white', (0.82, 0.84, 0.85), rough=0.5)
card = mat('card_blue', (0.08, 0.24, 0.60), rough=0.75)
paper = mat('card_white', (0.93, 0.94, 0.95), rough=0.75)
dark = mat('inside', (0.02, 0.025, 0.03), rough=0.95)
nitrile = mat('nitrile', (0.07, 0.20, 0.62), rough=0.45)
BX, NX, TRAY = -0.135, 0.145, 0.72
# base and post
box('base', BX, 0.006, 0, 0.24, 0.012, 0.24, steel, bevel=0.003)
tube('post', (BX, 0.012, 0), (BX, TRAY, 0), 0.0165, m=steel)
box('tray', BX, TRAY + 0.0015, 0, 0.252, 0.003, 0.137, steel)
for s in (-1, 1):
  box('tray_side', BX + s * 0.1255, TRAY + 0.014, 0, 0.0015, 0.028, 0.137, steel)
  box('tray_edge', BX, TRAY + 0.014, s * 0.0678, 0.252, 0.028, 0.0015, steel)
# the box, open at its slot
b0, W, H, D, SW, SD = TRAY + 0.003, 0.24, 0.075, 0.125, 0.11, 0.032
g = empty('glove_box', BX, b0, 0)
for s in (-1, 1):
  box('side', BX + s * (W / 2 - 0.0005), b0 + H / 2, 0, 0.001, H, D, card, g)
  box('front', BX, b0 + H / 2, s * (D / 2 - 0.0005), W, H, 0.001, card, g)
  box('label', BX, b0 + H * 0.5, s * (D / 2 + 0.0002), W * 0.62, H * 0.5, 0.0006, paper, g)
  box('top', BX + s * (W + SW) / 4, b0 + H - 0.0005, 0, (W - SW) / 2, 0.001, D, card, g)
  box('top', BX, b0 + H - 0.0005, s * (D + SD) / 4, SW, 0.001, (D - SD) / 2, paper, g)
box('inside', BX, b0 + H - 0.012, 0, W - 0.004, 0.001, D - 0.004, nitrile, g)
empty('slot', BX, b0 + H, 0)
# the bin: four walls, a floor, a rolled rim
bw, bh, t = 0.26, 0.55, 0.003
box('bin_floor', NX, 0.004, 0, bw, 0.008, bw, white)
for s in (-1, 1):
  box('bin_wall', NX + s * (bw - t) / 2, bh / 2, 0, t, bh, bw, white)
  box('bin_wall', NX, bh / 2, s * (bw - t) / 2, bw, bh, t, white)
  tube('rim_x', (NX - bw / 2, bh, s * bw / 2), (NX + bw / 2, bh, s * bw / 2), 0.005, m=white)
  tube('rim_z', (NX + s * bw / 2, bh, -bw / 2), (NX + s * bw / 2, bh, bw / 2), 0.005, m=white)
box('liner', NX, 0.10, 0, bw - 0.01, 0.002, bw - 0.01, dark)
empty('rim', NX, bh, 0)
u = empty('used', NX, 0.10, 0)
random.seed(4)
for i in range(7):
  x, z, a = NX + random.uniform(-0.07, 0.07), random.uniform(-0.07, 0.07), random.uniform(0, 3)
  tube('used_glove', (x - 0.045 * math.cos(a), 0.115 + i * 0.006, z - 0.045 * math.sin(a)), (x + 0.045 * math.cos(a), 0.125 + i * 0.006, z + 0.045 * math.sin(a)), 0.012, 0.022, nitrile, u, seg=9)
export('glove-station')
