# Stacking waiting-room chair: seat 0.43 m high, 0.48 x 0.46 m, back to 0.80 m, 0.53 m wide over the legs (est., from
# typical commercial stacking chairs: seat 17-18 in, overall 31-32 in high). Charcoal fabric on a chromed steel frame.
# Front toward +y in Blender (-z in the game): the seat's front edge toward +y, the back at -y.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
fab = mat('fabric', (0.13, 0.15, 0.19), rough=0.9)
steel = mat('frame', (0.75, 0.77, 0.8), metal=1.0, rough=0.3)
SH, SW, SD = 0.43, 0.48, 0.46
box((SW, SD, 0.05), loc=(0, 0, SH - 0.025), m=fab, bevel=0.012)
box((SW - 0.02, 0.04, 0.3), loc=(0, -SD / 2 - 0.01, 0.62), m=fab, rot=(-0.12, 0, 0), bevel=0.012)
for sx in (-1, 1):
    x = sx * 0.255
    strut((x, SD / 2 - 0.03, 0.0), (x, SD / 2 - 0.05, SH - 0.05), 0.011, m=steel)
    strut((x, -SD / 2 + 0.03, 0.0), (x, -SD / 2 + 0.01, SH - 0.05), 0.011, m=steel)
    strut((x, SD / 2 - 0.05, SH - 0.05), (x, -SD / 2 + 0.01, SH - 0.05), 0.01, m=steel)
    strut((x, -SD / 2 + 0.01, SH - 0.05), (x, -SD / 2 - 0.06, 0.8), 0.01, m=steel)
export('waiting-chair')
