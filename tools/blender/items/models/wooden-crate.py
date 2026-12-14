# Slatted pine shipping crate: 0.6 x 0.4 x 0.4 m, corner posts and a nailed lid.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
pine = mat('pine', (0.82, 0.66, 0.44), rough=0.8)
pine2 = mat('pine2', (0.74, 0.57, 0.36), rough=0.8)
L, W, H = 0.6, 0.4, 0.4
box((L - 0.02, W - 0.02, H - 0.02), loc=(0, 0, H / 2), m=mat('inside', (0.35, 0.27, 0.18), rough=0.9))
# side slats: three per face with gaps
for k in range(3):
    z = 0.065 + k * 0.135
    for s in (-1, 1):
        box((L, 0.018, 0.11), loc=(0, s * (W / 2 - 0.009), z), m=pine if k % 2 else pine2, bevel=0.003)
        box((0.018, W, 0.11), loc=(s * (L / 2 - 0.009), 0, z), m=pine2 if k % 2 else pine, bevel=0.003)
# corner posts
for sx in (-1, 1):
    for sy in (-1, 1):
        box((0.04, 0.04, H), loc=(sx * (L / 2 - 0.01), sy * (W / 2 - 0.01), H / 2), m=pine2, bevel=0.003)
# lid boards
for k in range(4):
    box((L + 0.01, W / 4 - 0.006, 0.018), loc=(0, -W / 2 + W / 8 + k * W / 4, H + 0.009), m=pine if k % 2 else pine2, bevel=0.003)
export('wooden-crate')
