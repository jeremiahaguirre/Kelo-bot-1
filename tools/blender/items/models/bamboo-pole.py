# Bamboo pole: 2.44 m (8 ft) long, 38 mm at the butt and 30 mm at the top, a knot every 0.2 to 0.3 m (est.). Butt down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
cane = mat('bamboo', (0.80, 0.68, 0.38), rough=0.45)
knot = mat('bamboo knot', (0.62, 0.50, 0.27), rough=0.6)
hollow = mat('bamboo end', (0.90, 0.82, 0.60), rough=0.8)
L = 2.44; r = lambda z: 0.019 - 0.004 * z / L
z, k, nodes = 0.09, 0, []
while z < L - 0.05: nodes.append(z); z += 0.19 + 0.035 * ((k * 7) % 4); k += 1
cuts = [0.0] + nodes + [L]
for a, b in zip(cuts, cuts[1:]):
    n = 6; h = b - a
    lathe([(r(a + h * i / n) * (1 - 0.035 * math.sin(math.pi * i / n)), a + h * i / n) for i in range(n + 1)], cane, steps=18)
for i, z in enumerate(nodes):
    q = r(z); lathe([(q * 0.99, z - 0.006), (q * 1.05, z - 0.0025), (q * 1.02, z), (q * 1.075, z + 0.003), (q * 0.99, z + 0.007)], knot, steps=18)
for z, s in ((0.0, 1), (L, -1)):                                                  # sawn ends, hollow inside
    q = r(z); lathe([(q, z), (q * 0.72, z), (q * 0.72, z + s * 0.05), (0, z + s * 0.05)], hollow, steps=18)
export('bamboo-pole')
