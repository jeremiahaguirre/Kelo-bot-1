# Root beer float: Libbey 5020 16 oz panelled glass mug, 6 1/8 in high, 3 1/2 in across, 5 in with its handle (webstaurantstore.com), root beer, foam and one 62 mm vanilla scoop (est.).
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
glass = mat('mug-glass', (0.9, 0.96, 0.97), rough=0.05, alpha=0.09); beer = mat('root-beer', (0.42, 0.16, 0.06), rough=0.3)
foam = mat('foam', (0.93, 0.83, 0.68), rough=0.85); ice = mat('vanilla', (0.98, 0.93, 0.78), rough=0.55)
H, R, W = 0.1556, 0.0889 / 2, 0.0045
lathe([(0.0, 0.0), (R - 0.003, 0.0), (R, 0.003), (R, H - 0.002), (R - 0.002, H), (R - W, H - 0.002), (R - W, 0.016), (0.0, 0.016)], m=glass, steps=20)
for k in range(10):    # the panels' ribs
    a = k * math.pi / 5; strut((R * math.cos(a), R * math.sin(a), 0.014), (R * math.cos(a), R * math.sin(a), H - 0.035), 0.0012, glass, verts=6)
r = R - W - 0.0004
lathe([(0.0, 0.0165), (r, 0.0165), (r, H - 0.032), (0.0, H - 0.032)], m=beer, steps=28)
random.seed(4)
lathe([(r, H - 0.032), (r, H - 0.004), (r - 0.006, H + 0.004), (0.0, H + 0.007)], m=foam, steps=28)
for i in range(16):
    a = i * math.pi / 8; sphere(random.uniform(0.006, 0.009), loc=((r - 0.009) * math.cos(a), (r - 0.009) * math.sin(a), H + 0.001), m=foam, seg=8, rings=5)
o = sphere(0.031, loc=(0, 0, 0), m=ice, seg=22, rings=14)
for v in o.data.vertices: v.co *= 1 + random.uniform(-0.03, 0.03)
o.location = (0.003, 0, H + 0.006)
P = [(R - 0.002, H - 0.03), (R + 0.021, H - 0.034), (R + 0.033, H - 0.05), (R + 0.033, 0.06), (R + 0.021, 0.042), (R - 0.002, 0.036)]    # the handle
for (x, z), (x2, z2) in zip(P, P[1:]): strut((x, 0, z), (x2, 0, z2), 0.005, glass, verts=10)
for x, z in P[1:-1]: sphere(0.005, loc=(x, 0, z), m=glass, seg=10, rings=6)
export('root-beer-float')
