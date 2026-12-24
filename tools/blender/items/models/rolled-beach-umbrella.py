# The striped beach umbrella as a shop sells it: canopy rolled round its upper pole and tied, the lower half of the
# pole strapped alongside. A 1.8 m (6 ft) two-piece umbrella: each half about 1.05 m, the roll 9 cm across (est.).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
pole = mat('pole', (0.85, 0.85, 0.86), metal=0.8, rough=0.35)
c1 = mat('stripe1', (0.9, 0.2, 0.2), rough=0.8)
c2 = mat('stripe2', (0.97, 0.95, 0.9), rough=0.8)
strap = mat('strap', (0.12, 0.13, 0.16), rough=0.85)
tip = mat('tip', (0.95, 0.95, 0.93), rough=0.45)
# upper pole, crown cap at the top
strut((0, 0, 0.0), (0, 0, 1.02), 0.016, pole, verts=14)
cyl(0.024, 0.03, loc=(0, 0, 1.03), m=tip, verts=16)
sphere(0.016, loc=(0, 0, 1.05), m=tip, seg=12, rings=6)
# the rolled canopy: eight gores, each a soft fold laid round the pole the same way, thick at the hem, thin at the crown
N, S = 8, 6
prof = [(0.09, 0.040), (0.11, 0.046), (0.22, 0.047), (0.36, 0.044), (0.385, 0.036), (0.40, 0.035), (0.415, 0.036), (0.44, 0.042), (0.62, 0.037), (0.80, 0.031), (0.95, 0.024), (1.015, 0.018)]
for k in range(N):
    vs, fs = [], []
    for z, r in prof:
        tw = 0.9 * z          # the roll winds a little on its way up
        for j in range(S + 1):
            u = j / S; a = 2 * math.pi * (k + u) / N + tw
            rr = r * (0.88 + 0.20 * u ** 0.7) if j < S else r * 0.88
            vs.append((rr * math.cos(a), rr * math.sin(a), z + (0.012 * math.sin(math.pi * u) if z < 0.1 else 0)))
    W = S + 1
    for i in range(len(prof) - 1):
        for j in range(S): fs.append((i * W + j, i * W + j + 1, (i + 1) * W + j + 1, (i + 1) * W + j))
    c = len(vs); vs.append((0, 0, prof[0][0] + 0.02))
    for j in range(S): fs.append((c, j + 1, j))
    me = bpy.data.meshes.new('gore%d' % k); me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('gore%d' % k, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(c1 if k % 2 else c2)
# its tie round the middle
torus(0.036, 0.0045, loc=(0, 0, 0.40), m=strap, maj=28, mn=6)
# the lower half of the pole alongside, its ground point down, held by two straps
x = 0.064
strut((x, 0, 0.09), (x, 0, 0.98), 0.0165, pole, verts=14)
cyl(0.0165, 0.09, loc=(x, 0, 0.045), m=tip, r2=0.0165, verts=14).name = 'point'
for o in [q for q in bpy.context.scene.objects if q.name.startswith('point')]:
    for v in o.data.vertices:
        if v.co.z < 0: v.co.x *= 0.12; v.co.y *= 0.12
def loop(z, r):      # a strap round the roll and the lower pole: a stadium-shaped band
    pts = []
    for i in range(13): a = math.pi / 2 + math.pi * i / 12; pts.append((r * math.cos(a), r * math.sin(a)))
    for i in range(13): a = -math.pi / 2 + math.pi * i / 12; pts.append((x + 0.018 * math.cos(a), 0.018 * math.sin(a)))
    vs = [(px * f if px < 0 else px + (f - 1) * 0.05, py * f, z + h) for f in (1.0, 1.05) for h in (-0.0125, 0.0125) for px, py in pts]
    n = len(pts); fs = []
    for i in range(n):
        j = (i + 1) % n
        fs += [(2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i), (i, n + i, n + j, j), (n + i, 3 * n + i, 3 * n + j, n + j), (i, j, 2 * n + j, 2 * n + i)]
    me = bpy.data.meshes.new('strap'); me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('strap', me); bpy.context.collection.objects.link(o); o.data.materials.append(strap)
loop(0.25, 0.051); loop(0.78, 0.035)
export('rolled-beach-umbrella')
