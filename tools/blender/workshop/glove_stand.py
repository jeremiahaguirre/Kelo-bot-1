# Where his gloves that are worn again and again lie (original work, CC0): a steel top on a post, at his elbows' height,
# just big enough for one pair laid flat; and the same with a tray beside it, where what he has just taken out hot or
# sharp lies while he takes the gloves off: firebrick for hot, a steel tray with a rubber mat for sharp. Sizes est.
# (an ordinary shop pedestal, 0.72 m high). Metres, y up, origin on the floor in the middle, +z the front.
# Nodes: gloves (the middle of the top they lie on), tray (the middle of what the part lies on).
#   blender -b --python tools/blender/workshop/glove_stand.py -> assets/models/workshop/glove-stand.glb, -hot.glb, -sharp.glb
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
TOP, GW, GD = 0.72, 0.36, 0.33
for name in ('glove-stand', 'glove-stand-hot', 'glove-stand-sharp'):
  reset()
  steel = mat('steel', (0.60, 0.62, 0.64), metal=0.8, rough=0.4)
  frame = mat('frame', (0.13, 0.15, 0.18), metal=0.4, rough=0.5)
  brick = mat('firebrick', (0.86, 0.78, 0.62), rough=0.95)
  mat_ = mat('rubber', (0.05, 0.05, 0.055), rough=0.9)
  tray = name != 'glove-stand'; TW = 0.28; W = GW + (TW + 0.02 if tray else 0)
  gx = -W / 2 + GW / 2; tx = W / 2 - TW / 2
  box('base', 0, 0.005, 0, min(0.44, W), 0.010, 0.30, frame, bevel=0.003)
  tube('post', (0, 0.010, 0), (0, TOP - 0.013, 0), 0.024, m=frame)
  box('cross', 0, TOP - 0.013, 0, 0.07, 0.020, 0.19, frame)   # (the post's head: it carries the two arms)
  for s in (-1, 1): box('arm', 0, TOP - 0.013, s * 0.10, W - 0.03, 0.022, 0.03, frame, bevel=0.002)
  box('top', gx, TOP - 0.001, 0, GW, 0.002, GD, steel)
  for s in (-1, 1): box('top_side', gx + s * (GW / 2 - 0.0008), TOP + 0.004, 0, 0.0016, 0.012, GD, steel)
  box('top_back', gx, TOP + 0.012, -GD / 2 + 0.0008, GW, 0.028, 0.0016, steel)
  empty('gloves', gx, TOP, 0)
  if tray:
    if name.endswith('hot'):
      for i in (-1, 1):
        for j in (-1, 0, 1): box('brick', tx + i * 0.0705, TOP + 0.0115, j * 0.108, 0.139, 0.023, 0.106, brick, bevel=0.003)
      top = TOP + 0.023
    else:
      box('tray_floor', tx, TOP + 0.001, 0, TW, 0.002, GD, steel)
      box('tray_mat', tx, TOP + 0.004, 0, TW - 0.012, 0.004, GD - 0.012, mat_)
      top = TOP + 0.006
    for s in (-1, 1): box('tray_side', tx + s * (TW / 2 + 0.0008), TOP + 0.012, 0, 0.0016, 0.028, GD, steel)
    box('tray_back', tx, TOP + 0.012, -GD / 2 + 0.0008, TW, 0.028, 0.0016, steel)
    empty('tray', tx, top, 0)
  export(name)
