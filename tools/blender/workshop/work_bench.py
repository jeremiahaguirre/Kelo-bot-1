# Kelo-1 — tools/blender/workshop/work_bench.py  (CC0, own work, no brand marks)
# His wood bench with everything on it (js/workbench.js), at real size, metres; origin: the middle of the bench on the floor,
# front toward +z. 1.375 x 0.60 m, 0.90 m high (a common height for a joiner's bench). On its board (sizes est. from what such tools
# usually measure): a 20 in hand saw 0.62 m long, a 16 oz claw hammer 0.33 m, a joiner's mallet 0.30 m, a 9 in try square, four bench chisels
# 0.24 to 0.27 m; under the saw two F clamps with 0.30 m bars; a pencil on the top; a 0.27 m wide front vise with
# two rods and a screw; under it offcuts and a toolbox.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
from workshop_lib import _obj

reset()
maple = mat('bench_maple', (0.78, 0.61, 0.38), rough=0.6)
beech = mat('ash_handle', (0.70, 0.53, 0.34), rough=0.6)
oak = mat('oak_dark', (0.42, 0.29, 0.17), rough=0.75)
steel = mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3)
iron = mat('bench_iron', (0.36, 0.38, 0.41), metal=0.35, rough=0.5)
black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5)
red = mat('tool_red', (0.72, 0.11, 0.11), metal=0.1, rough=0.45)
blue = mat('tool_blue', (0.08, 0.40, 0.70), rough=0.45)
amber = mat('tool_amber', (0.85, 0.47, 0.05), rough=0.5)
brass = mat('brass', (0.80, 0.62, 0.30), metal=0.9, rough=0.35)
T = 0.90

def plate(name, pts, z0, z1, m):
    """An outline in the x-y plane between z0 and z1."""
    n = len(pts); me = bpy.data.meshes.new(name)
    me.from_pydata([B(x, y, z) for z in (z0, z1) for x, y in pts], [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)])
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return _obj(name, me, m)
def turn(o, deg, about):
    """Turned in the board's plane (about +z) round a point (x, y)."""
    from mathutils import Matrix
    c = B(about[0], about[1], 0)
    o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(deg), 4, B(0, 0, 1)) @ Matrix.Translation(-c)); return o
def ring(name, x, y, z, r, t, m, n=18, half=False):
    """A ring of round bar in the x-y plane."""
    N = n // 2 if half else n
    for i in range(N):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        tube(name, (x + r * math.cos(a), y + r * math.sin(a), z), (x + r * math.cos(b), y + r * math.sin(b), z), t, m=m, seg=8)

# --- the bench: a laminated top with a tool slot, an apron, dog holes, four legs tenoned into rails, a shelf
for i in range(7): box('top', 0, T - 0.028, -0.219 + i * 0.0731, 1.375, 0.056, 0.0722, maple if i % 2 else beech, bevel=0.0015)
box('apron', 0, T - 0.063, 0.269, 1.375, 0.076, 0.030, beech, bevel=0.002)
for i in range(6): tube('dog', (-0.5 + i * 0.1875, T - 0.002, 0.206), (-0.5 + i * 0.1875, T + 0.0006, 0.206), 0.0095, m=black, seg=16)
for x in (-0.60, 0.60):
    for z in (-0.20, 0.20): box('leg', x, (T - 0.056) / 2, z, 0.07, T - 0.056, 0.07, oak, bevel=0.003)
    box('rail', x, 0.11, 0, 0.045, 0.07, 0.36, oak, bevel=0.002); box('rail', x, T - 0.10, 0, 0.045, 0.07, 0.36, oak, bevel=0.002)
for z in (-0.20, 0.20): box('long', 0, 0.11, z, 1.15, 0.07, 0.030, oak, bevel=0.002)
for i in range(4): box('shelf', 0, 0.155, -0.135 + i * 0.09, 1.22, 0.018, 0.086, beech, bevel=0.001)
for i, (x, z, l, y) in enumerate(((-0.21, -0.10, 0.28, 0.176), (-0.19, -0.03, 0.24, 0.176), (-0.21, -0.07, 0.20, 0.201))): box('offcut', x, y, z, l, 0.024, 0.060, maple if i % 2 else beech)

# --- the front vise: a wooden jaw on two rods and a screw, its bar through the screw's head
VX = -0.47
box('jaw', VX, T - 0.066, 0.330, 0.27, 0.125, 0.038, beech, bevel=0.006)
for sx in (-1, 1): tube('rod', (VX + sx * 0.085, T - 0.085, 0.20), (VX + sx * 0.085, T - 0.085, 0.311), 0.009, m=steel, seg=12)
tube('screw', (VX, T - 0.080, 0.20), (VX, T - 0.080, 0.375), 0.0125, m=steel, seg=16); tube('head', (VX, T - 0.080, 0.349), (VX, T - 0.080, 0.392), 0.021, 0.018, m=iron, seg=18)
tube('bar', (VX - 0.095, T - 0.080, 0.376), (VX + 0.095, T - 0.080, 0.376), 0.0065, m=steel, seg=10)
for sx in (-1, 1): tube('knob', (VX + sx * 0.090, T - 0.080, 0.376), (VX + sx * 0.104, T - 0.080, 0.376), 0.0115, 0.009, m=beech, seg=12)
box('held', VX, T + 0.010, 0.302, 0.31, 0.075, 0.017, maple)

# --- the tool board
box('board', 0, T + 0.262, -0.275, 1.375, 0.47, 0.020, beech, bevel=0.002)
for x in (-0.60, 0.60): box('post', x, T + 0.25, -0.292, 0.044, 0.50, 0.030, oak, bevel=0.002)
Z = -0.262
peg = lambda x, y: tube('peg', (x, y, Z - 0.004), (x, y, Z + 0.030), 0.004, m=steel, seg=8)
# the hand saw, its teeth down, its toe to the left: the blade, and a closed handle with a hand hole
SX, SY = -0.40, T + 0.30
plate('saw', [(SX - 0.245, SY), (SX + 0.245, SY), (SX + 0.245, SY + 0.118), (SX - 0.245, SY + 0.050)], Z + 0.010, Z + 0.0112, steel)
hz0, hz1 = Z + 0.002, Z + 0.020
plate('sh', [(SX + 0.205, SY + 0.004), (SX + 0.300, SY + 0.002), (SX + 0.292, SY + 0.024), (SX + 0.225, SY + 0.030)], hz0, hz1, beech)
plate('sh', [(SX + 0.222, SY + 0.026), (SX + 0.250, SY + 0.026), (SX + 0.244, SY + 0.104), (SX + 0.214, SY + 0.104)], hz0, hz1, beech)
plate('sh', [(SX + 0.214, SY + 0.100), (SX + 0.318, SY + 0.098), (SX + 0.330, SY + 0.124), (SX + 0.250, SY + 0.128)], hz0, hz1, beech)
plate('sh', [(SX + 0.284, SY + 0.004), (SX + 0.306, SY + 0.002), (SX + 0.334, SY + 0.060), (SX + 0.336, SY + 0.112), (SX + 0.312, SY + 0.106), (SX + 0.304, SY + 0.060)], hz0, hz1, beech)
for y in (0.036, 0.085): tube('sb', (SX + 0.234, SY + y, hz0 - 0.001), (SX + 0.231, SY + y, hz1 + 0.001), 0.006, m=brass, seg=12)
peg(SX - 0.12, SY + 0.080); peg(SX + 0.270, SY + 0.094)
# the claw hammer, head up, hanging on two pegs under its head
HX, HY = -0.02, T + 0.40
tube('hh', (HX, HY - 0.290, Z + 0.018), (HX, HY - 0.150, Z + 0.018), 0.0150, 0.0115, m=beech, seg=16); tube('hh', (HX, HY - 0.150, Z + 0.018), (HX, HY + 0.012, Z + 0.018), 0.0115, 0.0105, m=beech, seg=16)
box('he', HX, HY, Z + 0.018, 0.030, 0.027, 0.024, steel, bevel=0.004)
tube('hn', (HX - 0.013, HY, Z + 0.018), (HX - 0.038, HY, Z + 0.018), 0.0095, m=steel, seg=16); tube('hf', (HX - 0.036, HY, Z + 0.018), (HX - 0.056, HY, Z + 0.018), 0.0140, m=steel, seg=20)
for s in (-1, 1): plate('hc', [(HX + 0.012, HY + 0.012), (HX + 0.040, HY + 0.010), (HX + 0.064, HY - 0.006), (HX + 0.080, HY - 0.028), (HX + 0.060, HY - 0.014), (HX + 0.036, HY - 0.008), (HX + 0.012, HY - 0.011)], Z + 0.018 + (0.002 if s > 0 else -0.011), Z + 0.018 + (0.011 if s > 0 else -0.002), steel)
peg(HX - 0.022, HY - 0.020); peg(HX + 0.022, HY - 0.020)
# the mallet
MX, MY = 0.52, T + 0.40
tube('mh', (MX, MY - 0.250, Z + 0.032), (MX, MY + 0.050, Z + 0.032), 0.0145, 0.0125, m=oak, seg=14)
box('mt', MX, MY + 0.005, Z + 0.032, 0.130, 0.085, 0.060, beech, bevel=0.005)
peg(MX - 0.030, MY - 0.042); peg(MX + 0.030, MY - 0.042)
# the try square: a wooden stock faced with brass, a steel blade
QX, QY = 0.115, T + 0.27
box('qs', QX, QY + 0.055, Z + 0.012, 0.026, 0.150, 0.016, oak, bevel=0.001); box('qf', QX + 0.0138, QY + 0.055, Z + 0.012, 0.0016, 0.150, 0.016, brass)
box('qb', QX + 0.105, QY + 0.112, Z + 0.012, 0.230, 0.036, 0.0016, steel); peg(QX + 0.050, QY + 0.090)
# four bench chisels in a rack, edges down
box('rack', 0.345, T + 0.335, Z + 0.018, 0.200, 0.024, 0.040, oak, bevel=0.002)
for i, w in enumerate((0.006, 0.012, 0.019, 0.025)):
    cx, z = 0.273 + i * 0.048, Z + 0.020
    plate('cb', [(cx - w / 2, T + 0.200 - i * 0.004), (cx + w / 2, T + 0.200 - i * 0.004), (cx + w / 2, T + 0.310), (cx - w / 2, T + 0.310)], z - 0.0018, z + 0.0018, steel)
    tube('cn', (cx, T + 0.308, z), (cx, T + 0.352, z), 0.0045, 0.0070, m=steel, seg=10); tube('cf', (cx, T + 0.350, z), (cx, T + 0.360, z), 0.0100, m=brass, seg=14)
    tube('ch', (cx, T + 0.360, z), (cx, T + 0.425, z), 0.0100, 0.0140, m=amber, seg=14); tube('ch', (cx, T + 0.425, z), (cx, T + 0.452, z), 0.0140, 0.0105, m=amber, seg=14)

# --- two F clamps hung on the board under the saw (the top stays free for the work); a pencil and brass dogs on the top,
# the drill's battery on its charger on the shelf
def fclamp(x, y):
    P = lambda u, v: (x + u, y - v, Z + 0.022)
    tube('fb', P(-0.15, 0), P(0.15, 0), 0.0060, m=steel, seg=4)
    for u in (-0.142, 0.050): tube('fj', P(u, -0.010), P(u, 0.085), 0.0095, 0.0075, m=iron, seg=8)
    tube('fp', P(-0.134, 0.078), P(-0.128, 0.078), 0.013, m=black, seg=16)
    tube('fs', P(-0.020, 0.078), P(0.090, 0.078), 0.0050, m=steel, seg=10); tube('fp', P(-0.026, 0.078), P(-0.018, 0.078), 0.013, m=steel, seg=16)
    tube('fh', P(0.088, 0.078), P(0.180, 0.078), 0.0125, 0.0140, m=red, seg=12)
    peg(x - 0.10, y - 0.010); peg(x + 0.02, y - 0.010)
fclamp(-0.45, T + 0.255); fclamp(-0.45, T + 0.135)
tube('pencil', (0.35, T + 0.0038, 0.150), (0.505, T + 0.0038, 0.118), 0.0037, m=amber, seg=6); tube('lead', (0.505, T + 0.0038, 0.118), (0.523, T + 0.0038, 0.1143), 0.0037, 0.0006, m=beech, seg=6)
box('charger', 0.02, 0.164 + 0.022, 0.045, 0.110, 0.044, 0.130, black, bevel=0.008); box('chtop', 0.02, 0.164 + 0.047, 0.05, 0.070, 0.010, 0.085, iron, bevel=0.002)
box('battery', 0.02, 0.164 + 0.074, 0.05, 0.072, 0.050, 0.108, blue, bevel=0.007); box('batt', 0.02, 0.164 + 0.101, 0.05, 0.050, 0.006, 0.080, black, bevel=0.001)
for x in (-0.125, 0.25): tube('dogp', (x, T, 0.206), (x, T + 0.022, 0.206), 0.0090, m=brass, seg=16)

# --- under it: a steel toolbox with its handle and catches
box('tb', 0.31, 0.225, 0.02, 0.40, 0.115, 0.185, red, bevel=0.005); box('tl', 0.31, 0.300, 0.02, 0.404, 0.040, 0.189, red, bevel=0.012)
for sx in (-1, 1): tube('tp', (0.31 + sx * 0.07, 0.318, 0.02), (0.31 + sx * 0.07, 0.350, 0.02), 0.005, m=steel, seg=8); box('tc', 0.31 + sx * 0.12, 0.283, 0.116, 0.024, 0.034, 0.005, steel)
tube('tg', (0.235, 0.350, 0.02), (0.385, 0.350, 0.02), 0.009, m=black, seg=12)
bpy.ops.object.select_all(action='DESELECT')
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]
bpy.ops.object.join(); obs[0].name = 'work_bench'
export('work-bench')
