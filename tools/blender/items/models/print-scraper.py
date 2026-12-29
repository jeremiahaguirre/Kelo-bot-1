# The scraper that comes with a desktop 3D printer: 0.205 m long, a 60 x 0.8 mm spring steel blade, bevelled, in a black moulded handle (est., after
# pictures of the ones sold with bed-slinger printers, 8 in long, 2 to 2 1/2 in blade). It lies along x, its blade at +x.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('scraper steel', (0.78, 0.80, 0.82), metal=0.9, rough=0.3); grip = mat('scraper grip', (0.08, 0.09, 0.10), rough=0.6); red = mat('scraper band', (0.82, 0.16, 0.10), rough=0.5)
extrude_poly([(0.010, -0.011), (0.045, -0.030), (0.094, -0.030), (0.1025, -0.027), (0.1025, 0.027), (0.094, 0.030), (0.045, 0.030), (0.010, 0.011)], 0.0010, steel, loc=(0, 0, 0.0085))
pts = [(0.0, -0.1025), (0.007, -0.1015), (0.0105, -0.096), (0.0115, -0.080), (0.0100, -0.055), (0.0112, -0.030), (0.0122, -0.005), (0.0112, 0.012), (0.006, 0.020), (0.0, 0.021)]
h = lathe([(r, z + 0.1025) for r, z in pts], grip, steps=16); h.rotation_euler = (0, math.radians(90), 0); h.location = (-0.1025, 0, 0.009); apply(h)
b = cyl(0.0126, 0.006, loc=(-0.002, 0, 0.009), m=red, rot=(0, math.radians(90), 0), verts=16)
for o in (h, b):
    for v in o.data.vertices: v.co.z = 0.009 + (v.co.z - 0.009) * 0.72
apply(b)
export('print-scraper')
