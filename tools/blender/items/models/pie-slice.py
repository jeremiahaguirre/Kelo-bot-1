# Slice of peach pie: an eighth of a pie from a 9 in Pyrex plate (9.0 in across, 1.25 in deep, pyrexhome.com):
# 0.114 m from tip to crust, 0.0875 m across it, 0.04 m high with the lattice.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
crust = mat('crust', (0.79, 0.52, 0.25), rough=0.75)
dark = mat('baked', (0.62, 0.35, 0.14), rough=0.75)
peach = mat('peach', (0.95, 0.55, 0.16), rough=0.3)
R, A = 0.1143, math.pi / 8
def wedge(r0, r1, z0, z1, m, a=A, n=8):
    pts = [(0, 0)] if r0 == 0 else [(r0 * math.cos(-a + 2 * a * i / n), r0 * math.sin(-a + 2 * a * i / n)) for i in range(n, -1, -1)]
    pts = [(r1 * math.cos(-a + 2 * a * i / n), r1 * math.sin(-a + 2 * a * i / n)) for i in range(n + 1)] + pts
    return extrude_poly(pts, z1 - z0, m=m, loc=(0, 0, (z0 + z1) / 2))
wedge(0, R - 0.012, 0, 0.004, crust); wedge(0, R - 0.016, 0.004, 0.028, peach, a=A * 0.985)
wedge(R - 0.017, R - 0.006, 0, 0.03, crust)
for i in range(9):  # crimped edge
    a = -A * 0.94 + 2 * A * 0.94 * i / 8
    sphere(0.0075, loc=((R - 0.0085) * math.cos(a), (R - 0.0085) * math.sin(a), 0.032), m=dark if i % 2 else crust, seg=10, rings=6, scale=(1.1, 0.85, 0.85))
def strip(p, q, z=0.0298):
    d = (q[0] - p[0], q[1] - p[1]); L = math.hypot(*d)
    box((L, 0.0095, 0.004), loc=((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z), m=crust, rot=(0, 0, math.atan2(d[1], d[0])), bevel=0.0012)
t = math.tan(A) * 0.95
for x in (0.035, 0.06, 0.085): strip((x, -x * t), (x, x * t))
strip((0.022, 0), (0.1, 0), 0.0312); strip((0.055, 0.019), (0.098, 0.0245), 0.0312); strip((0.055, -0.019), (0.098, -0.0245), 0.0312)  # woven over
for i, (x, s) in enumerate(((0.05, 1), (0.075, 1), (0.05, -1), (0.075, -1))):  # peach showing at the cut faces
    sphere(0.0085, loc=(x * math.cos(A), s * x * math.sin(A) * 0.96, 0.016), m=peach, seg=10, rings=6, scale=(1.4, 0.6, 1.0))
for o in bpy.context.scene.objects: o.location.x -= 0.06
export('pie-slice')
