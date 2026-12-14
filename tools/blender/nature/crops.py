# Kelo-1 — the farm's crop clumps, one per crop and growth look, built in metres.
# Run: blender -b --python tools/blender/nature/crops.py
# Writes assets/models/nature/crops.glb.
#
# One clump is one square metre of field (js/farmmodels.js draws one every 1.6 x 1.6 units, about 8 700 per
# field, instanced, one draw call), so each is a few dozen triangles. The heights are the ones the farm code
# already uses (js/farmmodels.js says they are real: wheat to 0.9 m, canola 1.3 m, corn 2.6 m; js/farm2models.js
# potato 0.55 m, carrot 0.42 m, squash 0.65 m, bean 0.45 m, hay 0.75 m); they agree with general agronomy
# figures but were NOT checked against a published source here.
#
# Object names: crop_<crop>_<look>_<role>. The game (js/naturefarm.js) gives each role its colour from the
# farm's own palette (FARM_CROPS colours: green, turning, ripe), so the crops keep their colours and seasons.
# Roles: plant (stems and leaves: green, turning or ripe), head, tassel, ear, flower, fruit, pod, root.
# The looks are every look js/farmdata.js gives a stage (sprout, leafy, head, flower, turning, ripe) and the
# stubble left after harvest.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
mat = material('crop', (0.3, 0.45, 0.15), 0.85)
GOLD = 2.39996
objs = []
current = {}


def mesh_for(role):
    if role not in current:
        bm = bmesh.new()
        current[role] = bm
    return current[role]


def flush(name):
    for role, bm in current.items():
        if not bm.faces:
            bm.free(); continue
        objs.append(new_object('crop_%s_%s' % (name, role), bm, mat, smooth=False))
    current.clear()


def blade(role, x, y, ang, length, width, lean, segs=2, twist=0.0, z0=0.0):
    """A leaf blade: a tapering strip rising from (x, y) and arching out toward `ang`."""
    bm = mesh_for(role)
    d = Vector((math.cos(ang), math.sin(ang), 0))
    side = Vector((-d.y, d.x, 0))
    prev = None
    for i in range(segs + 1):
        t = i / segs
        h = length * t
        out = lean * length * t * t
        c = Vector((x, y, z0)) + d * out + Vector((0, 0, h * (1 - 0.35 * lean * t * t)))
        w = width * (1 - t * 0.85)
        s = side * math.cos(twist * t) + Vector((0, 0, math.sin(twist * t) * 0.3))
        a, b = bm.verts.new(c - s * w / 2), bm.verts.new(c + s * w / 2)
        if prev:
            bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)


def stem(role, x, y, h, r, lean_ang=0.0, lean=0.0, sides=3):
    bm = mesh_for(role)
    top = Vector((x + math.cos(lean_ang) * lean * h, y + math.sin(lean_ang) * lean * h, h))
    base = [bm.verts.new((x + math.cos(2 * math.pi * k / sides) * r, y + math.sin(2 * math.pi * k / sides) * r, 0)) for k in range(sides)]
    tip = bm.verts.new(top)
    for k in range(sides):
        bm.faces.new((base[k], base[(k + 1) % sides], tip))
    return top


def spindle(role, c, length, r, axis=Vector((0, 0, 1)), sides=4):
    """A closed spindle (wheat ear, pod, ear of corn, carrot shoulder)."""
    bm = mesh_for(role)
    axis = axis.normalized()
    u = axis.cross(Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))).normalized()
    v = axis.cross(u)
    ring = [bm.verts.new(c + (u * math.cos(2 * math.pi * k / sides) + v * math.sin(2 * math.pi * k / sides)) * r) for k in range(sides)]
    a, b = bm.verts.new(c - axis * length / 2), bm.verts.new(c + axis * length / 2)
    for k in range(sides):
        bm.faces.new((ring[k], ring[(k + 1) % sides], b))
        bm.faces.new((ring[(k + 1) % sides], ring[k], a))


def leaf(role, c, length, width, ang, tilt):
    """A flat oval leaf (4 triangles, folded a little along the midrib)."""
    bm = mesh_for(role)
    d = Vector((math.cos(ang) * math.cos(tilt), math.sin(ang) * math.cos(tilt), math.sin(tilt)))
    s = Vector((-math.sin(ang), math.cos(ang), 0))
    up = d.cross(s).normalized()
    p0 = bm.verts.new(c); p1 = bm.verts.new(c + d * length)
    l = bm.verts.new(c + d * length * 0.45 + s * width / 2 - up * width * 0.12)
    r = bm.verts.new(c + d * length * 0.45 - s * width / 2 - up * width * 0.12)
    bm.faces.new((p0, l, p1)); bm.faces.new((p0, p1, r))


def blob(role, c, r, squash=1.0, sub=1):
    bm = mesh_for(role)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for vv in ret['verts']:
        vv.co.z *= squash
        vv.co += c


def flower_disc(role, c, r, petals=5, tilt=0.0):
    bm = mesh_for(role)
    centre = bm.verts.new(c + Vector((0, 0, 0.005)))
    rim = [bm.verts.new(c + Vector((math.cos(2 * math.pi * k / petals) * r, math.sin(2 * math.pi * k / petals) * r, tilt * r))) for k in range(petals)]
    for k in range(petals):
        bm.faces.new((centre, rim[k], rim[(k + 1) % petals]))


def ring_pos(i, n, spread):
    a = i * GOLD
    rr = spread * math.sqrt((i + 0.5) / n)
    return math.cos(a) * rr, math.sin(a) * rr, a


rnd = random.Random(7)

# --- grain ------------------------------------------------------------------------------------------------
def wheat(look):
    H = {'sprout': 0.1, 'leafy': 0.35, 'head': 0.85, 'turning': 0.88, 'ripe': 0.85}[look]
    n = 5 if look == 'sprout' else 8
    for i in range(n):
        x, y, a = ring_pos(i, n, 0.42)
        if look in ('sprout', 'leafy'):
            blade('plant', x, y, a + 0.6, H * rnd.uniform(0.8, 1.1), 0.018, 0.35, 2, 0.5)
        else:
            top = stem('plant', x, y, H - 0.08, 0.006, a, 0.04 + (0.08 if look == 'ripe' else 0))
            if i % 2 == 0:
                blade('plant', x, y, a + 1.3, H * 0.45, 0.016, 0.6, 2)
            if i < 7:
                ax = Vector((math.cos(a) * (0.35 if look == 'ripe' else 0.12), math.sin(a) * (0.35 if look == 'ripe' else 0.12), 1))
                spindle('head', top + ax.normalized() * 0.04, 0.09, 0.011, ax, 3)


def canola(look):
    H = {'sprout': 0.08, 'leafy': 0.3, 'flower': 1.2, 'turning': 1.3, 'ripe': 1.25}[look]
    if look in ('sprout', 'leafy'):
        n = 4 if look == 'sprout' else 8
        for i in range(n):
            x, y, a = ring_pos(i, n, 0.35)
            stem('plant', x * 0.3, y * 0.3, H * 0.5, 0.004)
            leaf('plant', Vector((x * 0.3, y * 0.3, H * 0.5)), (0.07 if look == 'sprout' else 0.2), (0.05 if look == 'sprout' else 0.13), a, 0.5)
        return
    for i in range(6):
        x, y, a = ring_pos(i, 6, 0.38)
        top = stem('plant', x, y, H, 0.008, a, 0.05)
        leaf('plant', Vector((x, y, H * 0.35)), 0.16, 0.08, a + 0.5, 0.4)
        # the raceme: a cloud of yellow flowers, later the pods
        if look == 'flower':
            blob('flower', top + Vector((0, 0, -0.04)), 0.09, 0.6)
        else:
            for k in range(3):
                spindle('pod', top + Vector((math.cos(a + k * 2.1) * 0.04, math.sin(a + k * 2.1) * 0.04, -0.06 - k * 0.07)), 0.07, 0.006, Vector((math.cos(a + k * 2.1), math.sin(a + k * 2.1), 1.5)), 3)


def corn(look):
    H = {'sprout': 0.2, 'leafy': 0.9, 'head': 2.4, 'turning': 2.5, 'ripe': 2.5}[look]
    # two plants per square metre-clump (rows 76 cm, ~8 plants/m2 drawn as 2)
    for j, (dx, dy) in enumerate([(-0.35, 0.0), (0.35, 0.2)]):
        stem('plant', dx, dy, H, 0.02, 0, 0, 3)
        nl = 3 if look == 'sprout' else 4
        for k in range(nl):
            a = k * 2.6 + j
            h0 = H * (0.12 + 0.18 * k)
            blade('plant', dx + math.cos(a) * 0.01, dy + math.sin(a) * 0.01, a, H * (0.5 if look == 'sprout' else 0.45), 0.08, 0.85, 2, 0.0, h0 if look != 'sprout' else 0.0)
        if look in ('head', 'turning', 'ripe'):
            for k in range(3):
                a = k * 2.1
                spindle('tassel', Vector((dx + math.cos(a) * 0.04, dy + math.sin(a) * 0.04, H + 0.12)), 0.28, 0.008, Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, 1)), 3)
            spindle('ear', Vector((dx + 0.06, dy, H * 0.5)), 0.24, 0.03, Vector((0.4, 0, 1)), 3)


# --- stage-2 crops ----------------------------------------------------------------------------------------
def potato(look):
    H = {'sprout': 0.12, 'leafy': 0.4, 'flower': 0.55, 'turning': 0.4, 'ripe': 0.15}[look]
    for i in range(5):
        x, y, a = ring_pos(i, 5, 0.25)
        stem('plant', x, y, H, 0.01, a, 0.4)
    n = 4 if look == 'sprout' else 11
    for i in range(n):
        x, y, a = ring_pos(i, n, 0.35)
        leaf('plant', Vector((x * (0.5 if look == 'sprout' else 1), y * (0.5 if look == 'sprout' else 1), H * 0.7 + (i % 3) * 0.1 * H)), 0.06 if look == 'sprout' else 0.14, 0.04 if look == 'sprout' else 0.08, a, 0.25 if look != 'ripe' else -0.3)
    if look == 'flower':
        for i in range(5):
            flower_disc('flower', Vector((math.cos(i * 1.3) * 0.2, math.sin(i * 1.3) * 0.2, H + 0.04)), 0.035)


def carrot(look):
    H = {'sprout': 0.06, 'leafy': 0.2, 'head': 0.38, 'ripe': 0.42}[look]
    for dy in (-0.3, 0.3):
        n = 3 if look == 'sprout' else 7
        for i in range(n):
            a = i * GOLD
            blade('plant', 0.05 * math.cos(a), dy + 0.05 * math.sin(a), a, H, 0.035, 0.45, 2, 1.2)
        if look in ('head', 'ripe'):
            spindle('root', Vector((0.05, dy, 0.01)), 0.06, 0.022, Vector((0, 0, 1)), 5)


def squash(look):
    R = {'sprout': 0.12, 'leafy': 0.45, 'flower': 0.6, 'turning': 0.65, 'ripe': 0.55}[look]
    n = 2 if look == 'sprout' else 8
    for i in range(n):
        x, y, a = ring_pos(i, n, R)
        sz = 0.07 if look == 'sprout' else 0.2
        stem('plant', x * 0.5, y * 0.5, 0.25 if look != 'sprout' else 0.06, 0.006, a, 0.3)
        leaf('plant', Vector((x, y, 0.22 if look != 'sprout' else 0.05)), sz * 1.2, sz * 1.2, a, 0.15)
    if look == 'flower':
        for i in range(2):
            spindle('flower', Vector(((i - 0.5) * 0.4, 0.2, 0.28)), 0.12, 0.045, Vector((0, 0.3, 1)), 5)
    if look in ('turning', 'ripe'):
        blob('fruit', Vector((0.15, -0.1, 0.09)), 0.1, 1.0, 2)
        # stretch the fruit (a butternut-like squash ~ 25 cm long)
        bm = current['fruit']
        for vv in bm.verts:
            vv.co.y = -0.1 + (vv.co.y + 0.1) * 1.9


def bean(look):
    H = {'sprout': 0.08, 'leafy': 0.3, 'flower': 0.4, 'ripe': 0.45}[look]
    for i in range(4):
        x, y, a = ring_pos(i, 4, 0.2)
        stem('plant', x, y, H, 0.008, a, 0.25)
    n = 2 if look == 'sprout' else 10
    for i in range(n):
        x, y, a = ring_pos(i, n, 0.25)
        leaf('plant', Vector((x, y, H * 0.75)), 0.09, 0.07, a, 0.2)
    if look == 'flower':
        for i in range(4):
            flower_disc('flower', Vector((math.cos(i * 1.6) * 0.15, math.sin(i * 1.6) * 0.15, H * 0.6)), 0.02)
    if look == 'ripe':
        for i in range(6):
            a = i * 1.1
            spindle('pod', Vector((math.cos(a) * 0.16, math.sin(a) * 0.16, H * 0.4)), 0.13, 0.008, Vector((math.sin(a) * 0.3, 0.1, 1)), 3)


def hay(look):
    H = {'sprout': 0.15, 'leafy': 0.4, 'head': 0.65, 'ripe': 0.75}[look]
    n = 6 if look == 'sprout' else 11
    for i in range(n):
        x, y, a = ring_pos(i, n, 0.5)
        blade('plant', x, y, a + 0.4, H * rnd.uniform(0.85, 1.05), 0.022, 0.3, 2)
    for i in range(3 if look == 'sprout' else 8):
        x, y, a = ring_pos(i, 8, 0.4)
        leaf('leaf', Vector((x, y, H * 0.55)), 0.05, 0.03, a, 0.3)
    if look in ('head', 'ripe'):
        for i in range(7 if look == 'ripe' else 3):
            spindle('flower', Vector((math.cos(i * 2.1) * 0.35, math.sin(i * 2.1) * 0.35, H - 0.03)), 0.06, 0.016, Vector((0, 0, 1)), 4)


def stubble(look):
    for i in range(12):
        x, y, a = ring_pos(i, 12, 0.6)
        stem('plant', x, y, rnd.uniform(0.12, 0.2), 0.006, a, 0.1)


CROPS = {
    'wheat': (wheat, ['sprout', 'leafy', 'head', 'turning', 'ripe']),
    'canola': (canola, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'corn': (corn, ['sprout', 'leafy', 'head', 'turning', 'ripe']),
    'potato': (potato, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'carrot': (carrot, ['sprout', 'leafy', 'head', 'ripe']),
    'squash': (squash, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'bean': (bean, ['sprout', 'leafy', 'flower', 'ripe']),
    'hay': (hay, ['sprout', 'leafy', 'head', 'ripe']),
}
for crop, (fn, looks) in CROPS.items():
    for look in looks:
        fn(look)
        flush('%s_%s' % (crop, look))
stubble('stubble')
flush('any_stubble')

# a check render: one row of every crop's ripe-ish look
show = [o for o in objs if any(o.name.startswith('crop_%s_%s_' % (c, l)) for c, l in
        [('wheat', 'head'), ('canola', 'flower'), ('corn', 'head'), ('potato', 'flower'), ('carrot', 'ripe'), ('squash', 'turning'), ('bean', 'ripe'), ('hay', 'head')])]
groups = {}
for o in show:
    groups.setdefault('_'.join(o.name.split('_')[1:3]), []).append(o)
for i, (k, os_) in enumerate(sorted(groups.items())):
    for o in os_:
        o.location.x = (i % 4) * 1.6; o.location.y = (i // 4) * 1.6
render_check(show, 'crops.png', res=640)
for o in show:
    o.location = (0, 0, 0)
export(objs, 'crops.glb')
print('objects', len(objs))
for o in objs:
    if o.name.endswith('_plant'):
        lo, hi = bounds([o]); print('  %s  h=%.2f m  tris=%d' % (o.name, (hi - lo).z, tri_count([o])))
