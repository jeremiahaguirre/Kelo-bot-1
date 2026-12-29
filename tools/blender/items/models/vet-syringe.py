# A pistol-grip livestock syringe, 50 mL (as cattle are treated with): 0.24 m long with its 38 mm needle, barrel 32 mm across, grip and trigger below (sizes est.). Along +x, needle first; the grip's middle at the origin.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('syringe steel', (0.70, 0.71, 0.73), metal=0.9, rough=0.3); glass = mat('syringe barrel', (0.85, 0.90, 0.90), rough=0.15); med = mat('medicine', (0.92, 0.80, 0.45), rough=0.3); grip = mat('syringe grip', (0.10, 0.28, 0.55), rough=0.6)
R = (0, math.pi / 2, 0)
cyl(0.016, 0.085, (0.045, 0, 0.075), glass, rot=R, verts=20); cyl(0.0163, 0.040, (0.066, 0, 0.075), med, rot=R, verts=20)
for x in (0.002, 0.089): cyl(0.0185, 0.008, (x, 0, 0.075), steel, rot=R, verts=20)
cyl(0.006, 0.014, (0.100, 0, 0.075), steel, rot=R, verts=10); cyl(0.0012, 0.038, (0.126, 0, 0.075), steel, rot=R, verts=6)
cyl(0.004, 0.075, (-0.037, 0, 0.075), steel, rot=R, verts=8); cyl(0.013, 0.005, (-0.075, 0, 0.075), steel, rot=R, verts=14)
box((0.024, 0.020, 0.100), (-0.008, 0, 0.012), grip, rot=(0, 0.18, 0), bevel=0.005); box((0.010, 0.014, 0.080), (0.032, 0, 0.022), grip, rot=(0, 0.10, 0), bevel=0.003); box((0.034, 0.014, 0.012), (0.012, 0, 0.060), steel, bevel=0.002)
export('vet-syringe', render=False)
