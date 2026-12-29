# A handful of highbush blueberries heaped in his palm: 26 berries of 13 to 17 mm (USDA large: under 129 to the cup, about 15 mm), the heap about 75 mm across; bite1 to bite5: fewer of them.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
A = mat('blueberry', (0.17, 0.22, 0.42), rough=0.65); B = mat('blueberry bloom', (0.30, 0.36, 0.56), rough=0.8); C = mat('blueberry crown', (0.09, 0.10, 0.20), rough=0.9)
rnd = random.Random(11); P = []
for ring, n, r, z in ((0, 1, 0, 0.0078), (1, 6, 0.0150, 0.0080), (2, 9, 0.0285, 0.0100), (3, 5, 0.0125, 0.0205), (4, 4, 0.0235, 0.0225), (5, 1, 0.0, 0.0325)):
    for i in range(n):
        a = i / max(1, n) * math.tau + ring * 0.5; P.append((r * math.cos(a), r * math.sin(a), z + (rnd.random() - 0.5) * 0.002, 0.0066 + rnd.random() * 0.0017, i % 3 == 0))
def berry(x, y, z, r, pale):
    o = sphere(r, loc=(x, y, z), m=B if pale else A, seg=8, rings=6, scale=(1, 1, 0.9)); tx, ty = rnd.random() - 0.5, rnd.random() - 0.5
    c = cyl(r * 0.36, r * 0.22, loc=(x + tx * r * 0.7, y + ty * r * 0.7, z + r * 0.86), m=C, verts=6, r2=r * 0.46); return [o, c]
for k, n in enumerate((26, 21, 16, 11, 7, 3)):
    s = []
    for b in P[:n]: s += berry(*b)
    join(s, 'bite%d' % k)
export_states('blueberries-bites')
