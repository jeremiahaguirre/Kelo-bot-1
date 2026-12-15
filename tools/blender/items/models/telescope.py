# Brass refracting telescope on a wooden tripod: tube 1.0 m long, about 1.25 m tall on its legs.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
brass = mat('brass', (0.86, 0.66, 0.3), metal=1.0, rough=0.3)
wood = mat('tripod', (0.55, 0.36, 0.2), rough=0.6)
black = mat('black', (0.06, 0.06, 0.06), rough=0.5)
H = 1.0  # height of the mount head
# tripod legs, splayed out from the head to feet 0.42 m out
for k in range(3):
    a = 2 * math.pi * k / 3 + math.pi / 6
    strut((0.03 * math.cos(a), 0.03 * math.sin(a), H), (0.42 * math.cos(a), 0.42 * math.sin(a), 0), 0.014, wood, verts=8)
    strut((0.21 * math.cos(a), 0.21 * math.sin(a), H / 2), (0, 0, H * 0.45), 0.005, brass, verts=6)
cyl(0.05, 0.05, loc=(0, 0, H + 0.02), m=brass, verts=16)
cyl(0.02, 0.06, loc=(0, 0, H + 0.07), m=brass, verts=10)
# tube pointing up at 25 degrees, along +X: objective end wider, eyepiece drawtubes narrower
tilt = math.radians(25)
def along(d):  # point d metres along the tube axis from the mount
    return (d * math.cos(tilt), 0, H + 0.12 + d * math.sin(tilt))
rot = (0, math.pi / 2 - tilt, 0)
cyl(0.045, 0.62, loc=along(0.12), m=brass, rot=rot, verts=18)
cyl(0.052, 0.12, loc=along(0.47), m=brass, rot=rot, verts=18)  # dew shield
cyl(0.047, 0.01, loc=along(0.53), m=black, rot=rot, verts=18)
cyl(0.032, 0.2, loc=along(-0.28), m=brass, rot=rot, verts=14)
cyl(0.022, 0.14, loc=along(-0.44), m=brass, rot=rot, verts=12)
cyl(0.02, 0.05, loc=along(-0.53), m=black, rot=rot, verts=12)
for d in (-0.18, 0.0, 0.42):
    torus(0.047, 0.006, loc=along(d), m=brass, rot=rot, maj=18, mn=6)
export('telescope')
