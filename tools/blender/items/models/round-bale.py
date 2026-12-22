# Round hay bale from a 4 x 5 ft baler: 4 ft (1.22 m) wide, 5 ft (1.524 m) across, net wrapped, lying on its round side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
hay = mat('hay', (0.72, 0.61, 0.33), rough=0.95)
dark = mat('stem', (0.55, 0.45, 0.22), rough=0.95)
net = mat('net', (0.86, 0.84, 0.72), rough=0.8)
R, W = 0.762, 1.22
prof = [(0, -W / 2 + 0.03), (0.35, -W / 2 + 0.012), (R - 0.05, -W / 2), (R - 0.008, -W / 2 + 0.05), (R - 0.004, 0), (R - 0.008, W / 2 - 0.05), (R - 0.05, W / 2), (0.35, W / 2 - 0.012), (0, W / 2 - 0.03)]
o = lathe(prof, m=hay, steps=28); o.rotation_euler = (0, math.pi / 2, 0); o.location = (0, 0, R); apply(o)
for s in (-1, 1):  # the rolled layers on its ends
    for i in range(6): torus(0.1 + i * 0.11, 0.007, loc=(s * (W / 2 - (0.018 if i < 2 else 0.007 if i < 4 else 0.003)), 0, R), m=dark, rot=(0, math.pi / 2, 0), maj=24, mn=3)
for i in range(11): torus(R - 0.0055, 0.0035, loc=(-0.54 + i * 0.108, 0, R), m=net, rot=(0, math.pi / 2, 0), maj=28, mn=3)
export('round-bale')
