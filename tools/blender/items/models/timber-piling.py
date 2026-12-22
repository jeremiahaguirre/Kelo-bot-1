# Pressure-treated timber piling: 8 in (0.203 m) at the butt, 3 m long (est., the boathouse piles are 0.2 m), lying down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('treated', (0.42, 0.43, 0.27), rough=0.9)
end = mat('end', (0.68, 0.6, 0.38), rough=0.9)
dark = mat('check', (0.2, 0.19, 0.12), rough=0.95)
strut((-1.49, 0, 0.1015), (1.49, 0, 0.1015), 0.1015, wood, verts=20, r2=0.09)
cyl(0.098, 0.02, loc=(-1.49, 0, 0.1015), m=end, rot=(0, math.pi / 2, 0), verts=20); cyl(0.087, 0.02, loc=(1.49, 0, 0.1015), m=end, rot=(0, math.pi / 2, 0), verts=20)
for x, r in ((-1.5, 0.03), (-1.5, 0.062)): torus(r, 0.0015, loc=(x, 0, 0.1015), m=dark, rot=(0, math.pi / 2, 0), maj=20, mn=4)
import random; random.seed(2)
for i in range(16):  # drying checks along the grain
    a, x, L = random.random() * 6.28, random.uniform(-1.1, 1.0), random.uniform(0.25, 0.7); r = 0.0958 - x * 0.0038
    box((L, 0.004, 0.003), loc=(x, r * math.cos(a), 0.1015 + r * math.sin(a)), m=dark, rot=(a - math.pi / 2, 0, 0))
for x, a in ((-0.7, 1.2), (0.2, 2.4), (0.8, 0.8)): sphere(0.022, loc=(x, 0.094 * math.cos(a), 0.1015 + 0.094 * math.sin(a)), m=dark, seg=8, rings=5, scale=(1.3, 0.5, 0.5))
export('timber-piling')
