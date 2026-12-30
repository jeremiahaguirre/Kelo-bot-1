# Gas-powered fence post driver with the long handle kit that lets one man set a tall post from the ground (such kits: Rhino extended
# handles, Titan 15 in extended handle kit, tractorsupply.com, search summary 2026-12-30). The driver itself 0.75 m (29.5 in) tall, Sportsman
# GPDR (tractorsupply.com, 2026-12-22). Guide tube for the farm's own 125 mm posts, width over the grips 0.46 m, how far the handles reach below the
# tube's mouth (UP, 0.35 m), engine and hammer case est.
# Standing on its handles' ends, up +Z, the tube's mouth UP above them, the engine away from him, the handles to the sides.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
UP = 0.35
reset()
red = mat('paint', (0.72, 0.12, 0.08), rough=0.42)
black = mat('dark', (0.07, 0.07, 0.08), rough=0.65)
steel = mat('steel', (0.55, 0.57, 0.6), metal=0.85, rough=0.4)
alu = mat('alu', (0.68, 0.69, 0.7), metal=0.8, rough=0.5)
rub = mat('rubber', (0.05, 0.05, 0.055), rough=0.92)
tank = mat('tank', (0.86, 0.86, 0.82), rough=0.45)
# the guide tube the post goes up into, open at the bottom, with its collar
cyl(0.071, 0.30, loc=(0, 0, 0.15), m=steel, verts=28, fill=False)
cyl(0.066, 0.30, loc=(0, 0, 0.15), m=black, verts=28, fill=False)
cyl(0.077, 0.022, loc=(0, 0, 0.011), m=steel, verts=28, fill=False)
cyl(0.084, 0.035, loc=(0, 0, 0.30), m=black, verts=28)
for k in range(6):
    a = k * math.pi / 3
    cyl(0.006, 0.012, loc=(math.cos(a) * 0.052, math.sin(a) * 0.074, 0.322), m=steel, verts=6)
# the hammer cylinder, its bands and the crank case above
cyl(0.066, 0.20, loc=(0, 0, 0.415), m=red, verts=28)
for z in (0.35, 0.48): cyl(0.070, 0.014, loc=(0, 0, z), m=steel, verts=28)
box((0.14, 0.15, 0.12), loc=(0, 0.012, 0.565), m=red, bevel=0.016)
cyl(0.060, 0.02, loc=(0, 0.012, 0.632), m=black, verts=28)
# the engine on top: finned cylinder, starter, muffler, air filter, tank
box((0.12, 0.13, 0.05), loc=(0, 0.02, 0.660), m=black, bevel=0.01)
for k in range(5): box((0.092, 0.092, 0.005), loc=(0, 0.045, 0.688 + k * 0.0095), m=alu)
cyl(0.034, 0.05, loc=(0, 0.045, 0.71), m=alu, verts=18)
cyl(0.011, 0.012, loc=(0, 0.045, 0.743), m=black, verts=10)
cyl(0.055, 0.03, loc=(0, 0.10, 0.655), m=red, rot=(math.pi / 2, 0, 0), verts=26)
cyl(0.036, 0.012, loc=(0, 0.119, 0.655), m=black, rot=(math.pi / 2, 0, 0), verts=22)
box((0.034, 0.012, 0.018), loc=(0.03, 0.128, 0.675), m=black, bevel=0.004)
box((0.05, 0.075, 0.055), loc=(-0.083, 0.045, 0.70), m=steel, bevel=0.01)
box((0.05, 0.07, 0.055), loc=(0.083, 0.045, 0.70), m=black, bevel=0.012)
box((0.10, 0.055, 0.075), loc=(0, -0.045, 0.70), m=tank, bevel=0.016)
cyl(0.016, 0.016, loc=(0.022, -0.045, 0.741), m=black, verts=14)
# two handles, one each side, down past the tube's mouth, a grip to carry it by and one at the end to work with; the throttle by the lower right one
for s in (-1, 1):
    strut((s * 0.055, -0.01, 0.60), (s * 0.165, -0.01, 0.60), 0.011, black)
    strut((s * 0.055, -0.01, 0.36), (s * 0.213, -0.01, 0.36), 0.011, black)
    cyl(0.019, 0.035, loc=(s * 0.10, -0.01, 0.60), m=rub, rot=(0, math.pi / 2, 0), verts=14)
    cyl(0.019, 0.035, loc=(s * 0.10, -0.01, 0.36), m=rub, rot=(0, math.pi / 2, 0), verts=14)
    strut((s * 0.165, -0.01, 0.60), (s * 0.213, -0.01, 0.555), 0.011, black)
    strut((s * 0.213, -0.01, 0.56), (s * 0.213, -0.01, -0.345), 0.011, black)
    cyl(0.0175, 0.125, loc=(s * 0.213, -0.01, 0.465), m=rub, verts=16)
    cyl(0.0175, 0.15, loc=(s * 0.213, -0.01, -0.26), m=rub, verts=16)
    cyl(0.016, 0.01, loc=(s * 0.213, -0.01, -0.345), m=rub, verts=14)
strut((0.213, -0.03, -0.17), (0.213, -0.045, -0.235), 0.005, steel)
strut((0.205, 0.004, -0.17), (0.205, 0.004, 0.55), 0.003, rub)
strut((0.205, 0.004, 0.55), (0.10, 0.03, 0.62), 0.003, rub)
# (built with the engine to +Y; turned half round for the game, where he looks along -Y: it was towards his face)
from mathutils import Matrix
for o in list(bpy.data.objects): apply(o); o.data.transform(Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation((0, 0, UP)))
export('post-driver')
