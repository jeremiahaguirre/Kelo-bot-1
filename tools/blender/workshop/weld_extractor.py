# Kelo-1 — tools/blender/workshop/weld_extractor.py  (CC0, own work)
# The fume extraction arm over his welding table, weld-extractor.glb, at real size (three.js metres): like a 2 m arm with a 160 mm tube
# (Nederman and Plymovent sell this kind; sizes of the type, shape est.): fan on the column, duct up to the roof, two tubes with flexible
# sleeves at the joints, a round hood 0.33 m across with its handle and a ring lamp in its mouth. It hangs 1.9 m up, clear of his head.
# Origin: the column's face at the fan's bracket. extractor_mouth: the middle of the hood's mouth.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def V(p): return Vector(p)
def lathe(name, a, b, prof, m, parent, seg=28):
    """[(along 0..1 from a to b, radius), ...], open or closed as the radii say."""
    a, b = B(*a), B(*b); d = b - a; q = Vector((0, 0, 1)).rotation_difference(d.normalized()); me = bpy.data.meshes.new(name); bm = bmesh.new(); rows = []
    for t, r in prof: rows.append([bm.verts.new(a + d * t + q @ Vector((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), 0))) for i in range(seg)])
    for i in range(len(rows) - 1):
        for k in range(seg): bm.faces.new((rows[i][k], rows[i][(k + 1) % seg], rows[i + 1][(k + 1) % seg], rows[i + 1][k]))
    bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    for f in me.polygons: f.use_smooth = True
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(35); return o
def sleeve(name, p0, p1, p2, r, m, parent, n=16, seg=22):
    """A corrugated hose bent from p0 to p2 by p1."""
    P = [V(p0) * (1 - t) ** 2 + V(p1) * 2 * t * (1 - t) + V(p2) * t * t for t in [i / (2 * n) for i in range(2 * n + 1)]]; me = bpy.data.meshes.new(name); bm = bmesh.new(); rows = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, 2 * n)] - P[max(i - 1, 0)]); d = B(*d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d); rr = r * (1.0 if i % 2 else 0.925)
        rows.append([bm.verts.new(B(*p) + q @ Vector((rr * math.cos(2 * math.pi * k / seg), rr * math.sin(2 * math.pi * k / seg), 0))) for k in range(seg)])
    for i in range(2 * n):
        for k in range(seg): bm.faces.new((rows[i][k], rows[i][(k + 1) % seg], rows[i + 1][(k + 1) % seg], rows[i + 1][k]))
    bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    for f in me.polygons: f.use_smooth = True
    return o
def mix(a, b, t): return tuple(V(a).lerp(V(b), t))

reset()
tube_m = mat('extractor_tube', (0.80, 0.81, 0.80), metal=0.1, rough=0.42); black = mat('extractor_hose', (0.06, 0.06, 0.065), rough=0.85); grey = mat('extractor_grey', (0.22, 0.24, 0.27), metal=0.3, rough=0.5)
red = mat('extractor_hood', (0.72, 0.16, 0.10), rough=0.42); steel = mat('extractor_steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.32); lamp = mat('extractor_lamp', (1.0, 0.96, 0.86), rough=0.4)
g = empty('weld_extractor', 0, 0, 0); r = 0.080
# bracket and fan
box('plate', 0, 0, 0.005, 0.135, 0.34, 0.010, grey, g, bevel=0.002)
for x in (-0.05, 0.05):
    for y in (-0.14, 0.14): tube('bolt', (x, y, 0.009), (x, y, 0.018), 0.010, m=steel, parent=g, seg=6)
box('arm_low', 0, -0.10, 0.09, 0.05, 0.05, 0.17, grey, g, bevel=0.003)
lathe('fan', (0, -0.075, 0.20), (0, 0.075, 0.20), [(0, 0.001), (0, 0.150), (0.06, 0.165), (0.94, 0.165), (1, 0.150), (1, 0.001)], grey, g)
lathe('motor', (0, -0.075, 0.20), (0, -0.215, 0.20), [(0, 0.085), (0.9, 0.082), (1, 0.070), (1, 0.001)], black, g)
# out of the fan: up to the roof
tube('duct', (0, 0.06, 0.12), (0, 1.52, 0.12), r, m=tube_m, parent=g, seg=24)
for y in (0.10, 0.80, 1.44): tube('clamp', (0, y, 0.12), (0, y + 0.030, 0.12), r + 0.005, m=steel, parent=g, seg=24)
box('stay', 0, 0.815, 0.030, 0.04, 0.03, 0.062, grey, g); tube('flange', (0, 1.49, 0.12), (0, 1.52, 0.12), r + 0.045, m=grey, parent=g, seg=24)
# the arm: turntable on the fan, two tubes, three sleeves
sh, el, wr, mouth = (0.0, 0.20, 0.28), (0.225, 0.58, 0.50), (0.455, 0.36, 0.85), (0.500, 0.035, 0.935)
tube('turntable', (0, 0.070, 0.26), (0, 0.105, 0.26), 0.100, m=steel, parent=g, seg=26)
a1, a2 = mix(sh, el, 0.22), mix(sh, el, 0.80); b1, b2 = mix(el, wr, 0.22), mix(el, wr, 0.82); n0 = mix(wr, mouth, 0.24)
sleeve('sleeve_low', (0, 0.10, 0.26), (0, 0.19, 0.265), a1, r + 0.006, black, g, 9)
tube('tube_low', a1, a2, r, m=tube_m, parent=g, seg=24); sleeve('sleeve_mid', a2, el, b1, r + 0.006, black, g, 12); tube('tube_high', b1, b2, r, m=tube_m, parent=g, seg=24)
sleeve('sleeve_top', b2, wr, n0, r + 0.006, black, g, 9)
for p, q in ((a1, a2), (a2, a1), (b1, b2), (b2, b1)): tube('clamp', p, mix(p, q, 0.10), r + 0.009, m=steel, parent=g, seg=24)
# the bars that carry it (outside, over the elbow)
side = V((0.70, 0, -0.71)).normalized() * 0.098
for s in (1, -1):
    o = side * s; pt = lambda p: tuple(V(p) + o)
    tube('bar', pt(mix(sh, el, 0.10)), pt(el), 0.009, m=steel, parent=g, seg=8); tube('bar', pt(el), pt(mix(el, wr, 0.92)), 0.009, m=steel, parent=g, seg=8)
tube('axle', tuple(V(el) + side * 1.12), tuple(V(el) - side * 1.12), 0.012, m=steel, parent=g, seg=12)
for p in (mix(sh, el, 0.24), mix(el, wr, 0.80)): tube('yoke', tuple(V(p) + side * 1.05), tuple(V(p) - side * 1.05), 0.010, m=steel, parent=g, seg=10)
# the hood: neck, damper knob, bell with a rolled rim, wall inside; the lamp's ring; a handle round it
lathe('bell', n0, mouth, [(-0.10, r - 0.004), (-0.10, r + 0.009), (0.20, r + 0.009), (0.50, 0.118), (0.88, 0.160), (0.97, 0.165), (1.0, 0.162), (0.98, 0.157), (0.88, 0.153), (0.50, 0.111), (0.20, r - 0.004), (-0.10, r - 0.004)], red, g)
lathe('lamp_ring', mix(n0, mouth, 0.80), mix(n0, mouth, 0.92), [(0, 0.146), (0, 0.118), (1, 0.128), (1, 0.1555), (0, 0.146)], lamp, g)
for i in range(3):
    e = i * math.pi / 3; ax = (V(mouth) - V(n0)).normalized(); u = ax.cross(V((0, 0, 1))).normalized(); w = ax.cross(u); d = (u * math.cos(e) + w * math.sin(e)) * 0.121; c = V(mix(n0, mouth, 0.84)); tube('grille', tuple(c + d), tuple(c - d), 0.0022, m=steel, parent=g, seg=6)
ax = (V(mouth) - V(n0)).normalized(); u = ax.cross(V((0, 0, 1))).normalized(); w = ax.cross(u); c = V(mix(n0, mouth, 0.70)); ring = [c + (u * math.cos(t) + w * math.sin(t)) * 0.190 for t in [2 * math.pi * i / 28 for i in range(28)]]
for i in range(28): tube('handle', tuple(ring[i]), tuple(ring[(i + 1) % 28]), 0.008, m=black, parent=g, seg=8, cap=False)
for i in range(4): p = ring[i * 7]; tube('spoke', tuple(p), tuple(c + (p - c) * 0.72), 0.006, m=black, parent=g, seg=8)
p = V(mix(n0, mouth, 0.12)); tube('damper', tuple(p + u * 0.08), tuple(p + u * 0.115), 0.013, m=black, parent=g, seg=12)
empty('extractor_mouth', *mouth, g)
ms = [o for o in g.children if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); ms[0].name = 'weld_extractor_mesh'
export('weld-extractor')
