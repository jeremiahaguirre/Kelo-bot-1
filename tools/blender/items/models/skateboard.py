# Skateboard lying on its wheels: an 8.0 in x 31.5 in deck (0.203 x 0.80 m, a common street size), 7-ply maple
# 12 mm thick with kicktails, two trucks, four 54 mm wheels. Deck top about 0.10 m off the ground (est.).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
deck = mat('deck', (0.85, 0.2, 0.2), rough=0.5)
grip = mat('griptape', (0.08, 0.08, 0.09), rough=0.95)
truck = mat('truck', (0.72, 0.74, 0.77), metal=0.8, rough=0.35)
wheel = mat('wheel', (0.95, 0.93, 0.85), rough=0.45)
L, W, T, Z = 0.80, 0.203, 0.012, 0.085
def outline():
    pts = []
    for k in range(13):   # round nose and tail
        a = math.pi / 2 - math.pi * k / 12
        pts.append((L / 2 - W / 2 + W / 2 * math.cos(a), W / 2 * math.sin(a)))
    for k in range(13):
        a = -math.pi / 2 - math.pi * k / 12
        pts.append((-L / 2 + W / 2 + W / 2 * math.cos(a), W / 2 * math.sin(a)))
    return pts
o = extrude_poly(outline(), T, deck, loc=(0, 0, Z))
g = extrude_poly(outline(), 0.001, grip, loc=(0, 0, Z + T / 2 + 0.0005))
for ob in (o, g):   # kicktails: the last 0.14 m of each end bent up to 0.05 m
    for v in ob.data.vertices:
        e = abs(v.co.x) - (L / 2 - 0.14)
        if e > 0: v.co.z += 0.05 * (e / 0.14) ** 1.4
for x in (-0.22, 0.22):
    box((0.06, 0.05, 0.012), loc=(x, 0, Z - 0.012), m=truck)          # baseplate
    box((0.03, 0.04, 0.03), loc=(x, 0, Z - 0.03), m=truck)            # hanger body
    cyl(0.005, 0.20, loc=(x, 0, 0.027), m=truck, rot=(math.pi / 2, 0, 0))   # axle
    for y in (-0.082, 0.082):
        cyl(0.027, 0.035, loc=(x, y, 0.027), m=wheel, rot=(math.pi / 2, 0, 0), verts=20)
export('skateboard')
