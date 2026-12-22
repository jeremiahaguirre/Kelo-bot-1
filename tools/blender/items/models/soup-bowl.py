# Bowl of soup: an IKEA 365+ bowl (16 cm across, 7 cm high, ikea.com/sg 402.783.50), tomato soup with vegetables and a spoon
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
china = mat('china', (0.95, 0.94, 0.91), rough=0.18)
soup = mat('soup', (0.78, 0.28, 0.08), rough=0.25)
cream = mat('cream', (0.97, 0.9, 0.78), rough=0.4)
green = mat('herb', (0.2, 0.42, 0.12), rough=0.7)
orange = mat('carrot', (0.93, 0.47, 0.1), rough=0.6)
steel = mat('steel', (0.8, 0.8, 0.82), metal=1.0, rough=0.2)
lathe([(0, 0.004), (0.036, 0.004), (0.036, 0), (0.042, 0), (0.044, 0.006), (0.062, 0.02), (0.074, 0.042), (0.08, 0.068), (0.0785, 0.07), (0.0765, 0.068), (0.07, 0.043), (0.058, 0.023), (0.04, 0.0095), (0, 0.0085)], m=china, steps=36)
cyl(0.0722, 0.002, loc=(0, 0, 0.0515), m=soup, verts=36)
import random; random.seed(3)
for i in range(9):
    a, r = random.random() * 6.28, 0.015 + random.random() * 0.04
    cyl(0.0075, 0.005, loc=(r * math.cos(a), r * math.sin(a), 0.0535), m=orange, verts=10, rot=(random.uniform(-.3, .3), random.uniform(-.3, .3), 0))
for i in range(12):
    a, r = random.random() * 6.28, random.random() * 0.058
    box((0.006, 0.003, 0.001), loc=(r * math.cos(a), r * math.sin(a), 0.0535), m=green, rot=(0, 0, a))
torus(0.024, 0.0022, loc=(-0.004, 0.006, 0.0525), m=cream, maj=24, mn=5)
# the spoon leans on the rim: the bowl of it in the soup
sphere(0.019, loc=(0.02, -0.018, 0.052), m=steel, seg=14, rings=8, scale=(1.35, 0.9, 0.3))
strut((0.04, -0.026, 0.056), (0.078, -0.042, 0.0725), 0.0028, steel); strut((0.078, -0.042, 0.0725), (0.13, -0.064, 0.086), 0.0028, steel, r2=0.0045)
export('soup-bowl')
