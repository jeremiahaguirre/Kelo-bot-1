# Two fish tacos in a paper food boat: boat 0.2 x 0.13 m (est., a 2 lb boat), tortillas 6 in (0.152 m) across, folded.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset(); random.seed(4)
paper = mat('paper', (0.93, 0.9, 0.84), rough=0.85)
corn = mat('tortilla', (0.86, 0.66, 0.34), rough=0.75)
fish = mat('batter', (0.72, 0.4, 0.12), rough=0.65)
red = mat('cabbage', (0.4, 0.1, 0.32), rough=0.5)
green = mat('cilantro', (0.16, 0.4, 0.1), rough=0.6)
cream = mat('crema', (0.95, 0.92, 0.82), rough=0.35)

def skin(name, vs, fs, m):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    return o

def thick(o, t):
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = t; s.offset = 0; bpy.ops.object.modifier_apply(modifier='s'); shade_smooth(o, 50)

# the boat: a flat bottom, four flared sides, its rim at 4 cm
def ring(l, w, z, r, n=5):
    p = []
    for cx, cy, a0 in ((l / 2 - r, w / 2 - r, 0), (-l / 2 + r, w / 2 - r, 90), (-l / 2 + r, -w / 2 + r, 180), (l / 2 - r, -w / 2 + r, 270)):
        for i in range(n): a = math.radians(a0 + 90 * i / (n - 1)); p.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
    return p
R = [ring(0.165, 0.095, 0.001, 0.012), ring(0.199, 0.129, 0.04, 0.02)]; n = len(R[0])
o = skin('boat', R[0] + R[1], [tuple(range(n))[::-1]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], paper); thick(o, 0.0014)

RAD, FOLD, OPEN = 0.076, 0.011, math.radians(13)
def fold(x, s):   # s along the tortilla across the fold -> (y, z): round the fold, then straight up and a little out
    q = abs(s); a = min(q / FOLD, math.pi / 2 - OPEN); rest = max(0, q - FOLD * (math.pi / 2 - OPEN))
    y = FOLD * math.sin(a) + rest * math.sin(OPEN); z = FOLD * (1 - math.cos(a)) + rest * math.cos(OPEN)
    return math.copysign(y, s), z
def taco(cy, turn):
    made = []; N, M = 28, 7; vs = [(0, 0, 0.0)]; fs = []
    for j in range(1, M + 1):
        for i in range(N):
            a = 2 * math.pi * i / N; r = RAD * j / M; x, s = r * math.cos(a), r * math.sin(a); y, z = fold(x, s)
            vs.append((x, y + 0.0016 * math.sin(a * 5 + j), z))
    for i in range(N): fs.append((0, 1 + i, 1 + (i + 1) % N))
    for j in range(M - 1):
        for i in range(N): k = 1 + j * N; fs.append((k + i, k + N + i, k + N + (i + 1) % N, k + (i + 1) % N))
    o = skin('taco', vs, fs, corn); thick(o, 0.0022); made.append(o)
    made.append(sphere(1, loc=(0.002, 0, 0.032), m=fish, seg=12, rings=8, scale=(0.054, 0.0125, 0.016)))
    for _ in range(26):
        x = random.uniform(-0.05, 0.05); top = 0.052 * math.sqrt(max(0.1, 1 - (x / 0.07) ** 2)) + 0.006
        made.append(box((random.uniform(0.014, 0.026), 0.0022, 0.0022), loc=(x, random.uniform(-0.009, 0.009), top + random.uniform(-0.006, 0.006)), m=random.choice((red, red, green)), rot=(random.random(), random.uniform(-0.5, 0.5), random.uniform(-0.7, 0.7))))
    for x in (-0.03, -0.005, 0.022): made.append(sphere(1, loc=(x, 0.001, 0.058 * math.sqrt(1 - (x / 0.075) ** 2) + 0.003), m=cream, seg=8, rings=5, scale=(0.011, 0.005, 0.0035)))
    bpy.ops.object.select_all(action='DESELECT')
    c, s = math.cos(turn), math.sin(turn)
    for q in made:
        apply(q)
        for v in q.data.vertices: x, y, z = v.co; v.co = (x, cy + y * c - z * s, 0.004 + y * s + z * c)
taco(-0.024, math.radians(9)); taco(0.026, math.radians(-7))
export('fish-tacos')
