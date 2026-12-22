# 80 lb bag of concrete mix: 19 x 12.5 x 4.5 in (0.483 x 0.318 x 0.114 m, dkhardware.com for Quikrete 110180; the mix makes
# 0.60 cu ft), paper sack lying flat with a printed panel.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
paper = mat('paper', (0.8, 0.74, 0.62), rough=0.9)
grey = mat('panel', (0.36, 0.38, 0.41), rough=0.85)
yellow = mat('yellow', (0.93, 0.74, 0.1), rough=0.8)
stitch = mat('tape', (0.93, 0.92, 0.88), rough=0.85)
N, M = 14, 10; X, Y, Z = 0.2415, 0.159, 0.057
def h(u, v): return Z * (max(0, 1 - abs(u) ** 5) * max(0, 1 - abs(v) ** 4)) ** 0.42 * (1 + 0.035 * math.sin(5 * u + 2) * math.cos(4 * v))
top = max(h(-1 + 2 * i / N, -1 + 2 * j / M) for i in range(N + 1) for j in range(M + 1))
def surf(s, m, u0=-1, u1=1, v0=-1, v1=1, off=0.0):
    vs = []; fs = []
    for i in range(N + 1):
        for j in range(M + 1):
            u, v = u0 + (u1 - u0) * i / N, v0 + (v1 - v0) * j / M
            pinch = 1 - 0.05 * (1 - (1 - abs(v)) ** 0.5) * abs(u) ** 6
            vs.append((u * X * (1 if abs(v) < 1 else 0.985), v * Y * pinch, Z + (h(u, v) * Z / top + off) * (s if s > 0 else -1)))
    for i in range(N):
        for j in range(M): a = i * (M + 1) + j; f = (a, a + M + 1, a + M + 2, a + 1); fs.append(f if s > 0 else f[::-1])
    me = bpy.data.meshes.new('b'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
surf(1, paper); surf(-1, paper)
surf(1, grey, -0.72, 0.72, -0.62, 0.62, 0.0008); surf(1, yellow, -0.72, 0.72, 0.2, 0.48, 0.0014); surf(1, stitch, -0.5, 0.5, -0.35, 0.05, 0.0014)
for s in (-1, 1): box((0.012, 0.3, 0.006), loc=(s * 0.2355, 0, Z), m=stitch)
export('concrete-bag')
