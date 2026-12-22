# Kelo-1 — tools/blender/workshop/metal_bench.py  (CC0, own work, no brand marks)
# The steel bench beside the wood bench and the machines bolted on it for tube work (js/benchtools.js), at real size, metres:
#   bench       1.99 x 0.53 m, 0.594 m high (est.; the height Kelo works at, he is 1.3 m tall)
#   notcher     a hole-saw tube notcher: base plate 0.20 x 0.24 m, 0.47 m high, a 32 mm (1-1/4 in) hole saw on a lever-fed slide
#               (hand-drill notchers of this kind ship in boxes of 12 x 7 x 5 in to 24 x 12 x 12 in, 2 to 2-1/2 in capacity:
#               Baileigh TN-210H and TN-250 spec sheet; the drill motor and the feed lever on it are est.)
#   chop saw    a 14 in (355 mm) abrasive chop saw, 0.467 x 0.333 m on the bench (18.38 x 13.13 in, a retailer's listing for
#               the DeWalt D28710; the height is est.)
#   vise        a 4 in (102 mm) steel bench vise (est.)
# metal-hand-tools.glb: an angle grinder with a 4-1/2 in (115 mm) disc, 0.30 m long (est.), and safety glasses (est., his size).
# Origin: the middle of the bench on the floor, front toward +z. Moving parts are nodes: notch_carriage (slides down), notch_saw
# (spins, y), notch_lever (x), notch_clamp, chop_arm (x), chop_disc (x), vise_jaw (slides, z), vise_screw. Marks: mark_*.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def join(name, parent=None, keep=()):
    """Everything not under a moving part becomes one object (one draw a material)."""
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent == parent and o.name not in keep]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    obs[0].name = name
    return obs[0]

def pal():
    return dict(iron=mat('bench_iron', (0.42, 0.45, 0.48), metal=0.35, rough=0.55), steel=mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3),
                black=mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5), paint=mat('tool_orange', (0.95, 0.50, 0.12), metal=0.1, rough=0.45),
                blue=mat('vise_blue', (0.20, 0.38, 0.62), metal=0.15, rough=0.5), stone=mat('abrasive', (0.16, 0.14, 0.13), rough=0.95))

reset()
M = pal(); iron, steel, black, paint, blue, stone = (M[k] for k in ('iron', 'steel', 'black', 'paint', 'blue', 'stone'))
T, W, D = 0.594, 1.99, 0.53
box('b_top', 0, T - 0.015, 0, W, 0.03, D, iron, bevel=0.003)
box('b_shelf', 0, 0.156, 0, W - 0.08, 0.012, D - 0.07, iron)
for x in (-W / 2 + 0.04, 0, W / 2 - 0.04):
    for z in (-D / 2 + 0.04, D / 2 - 0.04):
        box('b_leg', x, (T - 0.03) / 2, z, 0.05, T - 0.03, 0.05, iron)
for z in (-D / 2 + 0.04, D / 2 - 0.04): box('b_rail', 0, T - 0.055, z, W - 0.1, 0.05, 0.03, iron)

# --- the notcher at NX: the tube lies along z, its end under the saw at z = NZ, its middle at 0.10 m over the bench
NX, NZ, NY = -0.15, -0.03, T + 0.10
box('n_base', NX, T + 0.006, 0.02, 0.20, 0.012, 0.24, iron, bevel=0.002)
for sx in (-1, 1):
    for z in (-0.08, 0.12): tube('n_bolt', (NX + sx * 0.085, T + 0.012, z), (NX + sx * 0.085, T + 0.020, z), 0.008, m=steel, seg=6)
box('n_post', NX, T + 0.235, NZ - 0.115, 0.09, 0.45, 0.022, paint, bevel=0.003)
for sx in (-1, 1): tube('n_slide', (NX + sx * 0.032, T + 0.13, NZ - 0.085), (NX + sx * 0.032, T + 0.455, NZ - 0.085), 0.009, m=steel, seg=14)
box('n_cap', NX, T + 0.455, NZ - 0.09, 0.10, 0.02, 0.05, paint, bevel=0.002)
# the V block under the tube, and the clamp's bridge over it
for sx in (-1, 1):
    box('n_vee', NX + sx * 0.026, T + 0.052, 0.085, 0.022, 0.08, 0.05, steel, bevel=0.002)
    tube('n_stud', (NX + sx * 0.040, T + 0.012, 0.085), (NX + sx * 0.040, T + 0.145, 0.085), 0.005, m=steel, seg=10)
box('n_under', NX, T + 0.046, 0.085, 0.035, 0.068, 0.05, steel)
c = empty('notch_clamp', NX, NY + 0.014, 0.085)
box('n_bridge', NX, NY + 0.026, 0.085, 0.10, 0.014, 0.034, paint, c, bevel=0.002)
box('n_pad', NX, NY + 0.017, 0.085, 0.022, 0.006, 0.030, black, c)
for sx in (-1, 1): tube('n_wing', (NX + sx * 0.040, NY + 0.033, 0.085), (NX + sx * 0.040, NY + 0.046, 0.085), 0.010, m=steel, parent=c, seg=6)
join('notch_clamp_mesh', c)
# the carriage: a drill motor on the slide, the arbor and the hole saw under it (built up: the teeth 45 mm over the tube's middle)
k = empty('notch_carriage', NX, NY + 0.045, NZ)
box('k_plate', NX, NY + 0.165, NZ - 0.078, 0.10, 0.10, 0.03, paint, k, bevel=0.003)
box('k_arm', NX, NY + 0.165, NZ - 0.05, 0.07, 0.05, 0.05, iron, k)
tube('k_motor', (NX, NY + 0.14, NZ), (NX, NY + 0.29, NZ), 0.040, 0.036, m=black, parent=k, seg=22)
tube('k_ring', (NX, NY + 0.155, NZ), (NX, NY + 0.175, NZ), 0.043, m=paint, parent=k, seg=22)
join('notch_carriage_mesh', k)
s = empty('notch_saw', NX, NY + 0.045, NZ, k)
tube('s_chuck', (NX, NY + 0.105, NZ), (NX, NY + 0.142, NZ), 0.016, m=steel, parent=s, seg=16)
tube('s_arbor', (NX, NY + 0.080, NZ), (NX, NY + 0.107, NZ), 0.009, m=steel, parent=s, seg=6)
tube('s_cup', (NX, NY + 0.050, NZ), (NX, NY + 0.084, NZ), 0.016, m=paint, parent=s, seg=24)
for i in range(12):
    a = i * math.pi / 6
    box('s_tooth', NX + 0.0145 * math.cos(a), NY + 0.0475, NZ + 0.0145 * math.sin(a), 0.004, 0.005, 0.004, steel, s)
join('notch_saw_mesh', s)
# the feed lever on the right: its hub on the slide's post, its arm built standing forward and up
HX = NX + 0.075
tube('n_axle', (NX + 0.045, NY + 0.165, NZ - 0.10), (HX + 0.012, NY + 0.165, NZ - 0.10), 0.010, m=steel, seg=14)
l = empty('notch_lever', HX, NY + 0.165, NZ - 0.10)
tube('l_hub', (HX - 0.010, NY + 0.165, NZ - 0.10), (HX + 0.014, NY + 0.165, NZ - 0.10), 0.018, m=iron, parent=l, seg=18)
tube('l_arm', (HX, NY + 0.165, NZ - 0.10), (HX, NY + 0.165, NZ + 0.13), 0.0065, m=steel, parent=l, seg=10)
tube('l_grip', (HX, NY + 0.165, NZ + 0.10), (HX, NY + 0.165, NZ + 0.20), 0.0125, m=black, parent=l, seg=14)
empty('mark_lever', HX, NY + 0.165, NZ + 0.155, l)
join('notch_lever_mesh', l)

# --- the chop saw at CX: the tube along x at z = CZ, 0.075 over the bench; the arm built down, the disc through the tube
CX, CZ, CY = -0.7625, 0.02, T + 0.075
box('c_base', CX, T + 0.026, 0.0, 0.333, 0.052, 0.467, iron, bevel=0.006)
box('c_fence', CX - 0.09, T + 0.080, CZ - 0.024, 0.13, 0.056, 0.012, steel); box('c_fence', CX + 0.09, T + 0.080, CZ - 0.024, 0.13, 0.056, 0.012, steel)
box('c_rest', CX - 0.085, T + 0.0565, CZ + 0.01, 0.12, 0.009, 0.05, steel); box('c_rest', CX + 0.085, T + 0.0565, CZ + 0.01, 0.12, 0.009, 0.05, steel)
box('c_jaw', CX - 0.085, T + 0.080, CZ + 0.021, 0.10, 0.050, 0.012, steel, bevel=0.001)
tube('c_screw', (CX - 0.085, T + 0.080, CZ + 0.027), (CX - 0.085, T + 0.080, CZ + 0.17), 0.008, m=steel, seg=12)
box('c_nut', CX - 0.085, T + 0.072, CZ + 0.13, 0.05, 0.05, 0.03, iron)
tube('c_crank', (CX - 0.125, T + 0.080, CZ + 0.172), (CX - 0.045, T + 0.080, CZ + 0.172), 0.006, m=steel, seg=10)
for sx in (-1, 1): box('c_ear', CX + sx * 0.05, T + 0.10, -0.185, 0.02, 0.10, 0.05, iron, bevel=0.003)
PY, PZ = T + 0.13, -0.185
a = empty('chop_arm', CX, PY, PZ)
tube('a_pin', (CX - 0.07, PY, PZ), (CX + 0.07, PY, PZ), 0.012, m=steel, parent=a, seg=14)
R = 0.1775; DY = CY - 0.020 + R
box('a_beam', CX + 0.045, (PY + DY) / 2 + 0.01, (PZ + CZ) / 2, 0.035, 0.06, 0.24, paint, a, bevel=0.004)
tube('a_motor', (CX + 0.03, DY, CZ), (CX + 0.165, DY, CZ), 0.052, m=paint, parent=a, seg=24)
tube('a_motor_end', (CX + 0.165, DY, CZ), (CX + 0.180, DY, CZ), 0.048, 0.040, m=black, parent=a, seg=24)
# (the guard: the upper half of the disc covered)
me = bpy.data.meshes.new('a_guard'); vs, fs, N, RG = [], [], 20, R + 0.012
for sx in (-0.022, 0.022):
    vs.append(B(CX + sx, DY, CZ))
    for i in range(N + 1):
        t = math.radians(-12 + 204 * i / N); vs.append(B(CX + sx, DY + RG * math.sin(t), CZ + RG * math.cos(t)))
o2 = N + 2
for i in range(N): fs += [(0, i + 1, i + 2), (o2, o2 + i + 2, o2 + i + 1), (i + 1, o2 + i + 1, o2 + i + 2, i + 2)]
me.from_pydata(vs, [], fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
g = bpy.data.objects.new('a_guard', me); bpy.context.collection.objects.link(g); g.data.materials.append(paint); set_parent(g, a)
box('a_stem', CX, DY + 0.155, CZ + 0.135, 0.025, 0.03, 0.10, black, a, bevel=0.003)
tube('a_grip', (CX - 0.055, DY + 0.155, CZ + 0.195), (CX + 0.055, DY + 0.155, CZ + 0.195), 0.0145, m=black, parent=a, seg=16)
empty('mark_chop', CX, DY + 0.155, CZ + 0.195, a)
join('chop_arm_mesh', a)
d = empty('chop_disc', CX, DY, CZ, a)
tube('d_disc', (CX - 0.0014, DY, CZ), (CX + 0.0014, DY, CZ), R, m=stone, parent=d, seg=48)
tube('d_flange', (CX - 0.007, DY, CZ), (CX + 0.007, DY, CZ), 0.030, m=steel, parent=d, seg=6)
join('chop_disc_mesh', d)

# --- the vise at VX: its jaws along x, the tube across it at VY; the front jaw slides out toward him
VX, VY, VZ = -0.42, T + 0.155, 0.13
tube('v_foot', (VX, T, VZ - 0.04), (VX, T + 0.03, VZ - 0.04), 0.062, m=blue, seg=24)
box('v_body', VX, T + 0.075, VZ - 0.045, 0.060, 0.095, 0.10, blue, bevel=0.008)
box('v_jaw_back', VX, T + 0.140, VZ - 0.030, 0.102, 0.050, 0.030, blue, bevel=0.004)
box('v_face_back', VX, T + 0.150, VZ - 0.0165, 0.102, 0.028, 0.005, steel)
j = empty('vise_jaw', VX, VY, VZ)
box('j_slide', VX, T + 0.092, VZ + 0.01, 0.040, 0.036, 0.13, steel, j)
box('j_jaw', VX, T + 0.130, VZ + 0.0315, 0.102, 0.070, 0.030, blue, j, bevel=0.004)
box('j_face', VX, T + 0.150, VZ + 0.0165, 0.102, 0.028, 0.005, steel, j)
join('vise_jaw_mesh', j)
h = empty('vise_screw', VX, T + 0.092, VZ + 0.05, j)
tube('h_screw', (VX, T + 0.092, VZ + 0.04), (VX, T + 0.092, VZ + 0.115), 0.010, m=steel, parent=h, seg=14)
tube('h_bar', (VX - 0.065, T + 0.092, VZ + 0.105), (VX + 0.065, T + 0.092, VZ + 0.105), 0.005, m=steel, parent=h, seg=10)
for sx in (-1, 1): tube('h_end', (VX + sx * 0.062, T + 0.092, VZ + 0.105), (VX + sx * 0.072, T + 0.092, VZ + 0.105), 0.0085, m=steel, parent=h, seg=10)
join('vise_screw_mesh', h)
join('bench_fixed', None)
export('metal-bench')

# --- hand tools ------------------------------------------------------------------------------------------------------
reset()
M = pal(); iron, steel, black, paint, blue, stone = (M[k] for k in ('iron', 'steel', 'black', 'paint', 'blue', 'stone'))
# the grinder along x, its disc end toward +x, the disc's plane x-y at z = 0 (it cuts and grinds on its rim), body behind it (-z)
g = empty('grinder', 0, 0, 0)
tube('g_body', (-0.27, 0.0, -0.045), (-0.06, 0.0, -0.045), 0.031, 0.033, m=paint, parent=g, seg=22)
tube('g_tail', (-0.30, 0.0, -0.045), (-0.27, 0.0, -0.045), 0.025, 0.031, m=black, parent=g, seg=22)
tube('g_neck', (-0.06, 0.0, -0.045), (-0.035, 0.0, -0.045), 0.033, 0.024, m=steel, parent=g, seg=22)
box('g_head', -0.01, 0.0, -0.045, 0.062, 0.050, 0.046, steel, g, bevel=0.006)
box('g_switch', -0.16, 0.031, -0.045, 0.07, 0.008, 0.018, black, g, bevel=0.002)
tube('g_side', (-0.005, 0.022, -0.045), (-0.005, 0.13, -0.045), 0.0125, 0.015, m=black, parent=g, seg=16)
me = bpy.data.meshes.new('g_guard'); vs, fs, N, RG = [], [], 14, 0.064
for z in (-0.018, 0.008):
    vs.append(B(0, 0, z))
    for i in range(N + 1):
        t = math.radians(95 + 170 * i / N); vs.append(B(RG * math.cos(t), RG * math.sin(t), z))
o2 = N + 2
for i in range(N): fs += [(0, i + 1, i + 2), (i + 1, o2 + i + 1, o2 + i + 2, i + 2)]
me.from_pydata(vs, [], fs); gg = bpy.data.objects.new('g_guard', me); bpy.context.collection.objects.link(gg); gg.data.materials.append(steel); set_parent(gg, g)
join('grinder_mesh', g)
dd = empty('grinder_disc', 0, 0, 0, g)
tube('gd', (0, 0, -0.0016), (0, 0, 0.0016), 0.0575, m=stone, parent=dd, seg=36)
tube('gn', (0, 0, -0.024), (0, 0, 0.006), 0.010, m=steel, parent=dd, seg=6)
join('grinder_disc_mesh', dd)
empty('grinder_r', -0.17, 0, -0.045, g); empty('grinder_l', -0.005, 0.085, -0.045, g)
# safety glasses: a clear wrap lens, a brow bar and two arms back to his ears; origin on the bridge, facing +z
clear = mat('lens_clear', (0.80, 0.90, 0.95), rough=0.08)
b = clear.node_tree.nodes.get('Principled BSDF'); b.inputs['Alpha'].default_value = 0.35; clear.blend_method = 'BLEND'
e = empty('glasses', 0, 0, 0); ANG, RL, N = 72, 0.218, 24   # (round his eyes at 0.32 u from the middle of his head)
def wrap(name, y0, y1, r, m, thick=0.0):
    me = bpy.data.meshes.new(name); vs, fs = [], []
    for i in range(N + 1):
        t = math.radians(-ANG + 2 * ANG * i / N)
        for y in (y0, y1): vs.append(B(r * math.sin(t), y, r * math.cos(t) - r))
    for i in range(N): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, e)
    if thick:
        md = o.modifiers.new('t', 'SOLIDIFY'); md.thickness = thick
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='t')
    return o
wrap('e_brow', 0.058, 0.070, RL, black, 0.006)
for sx in (-1, 1):
    x, z = sx * RL * math.sin(math.radians(ANG)), RL * math.cos(math.radians(ANG)) - RL
    box('e_arm', x, 0.063, z - 0.045, 0.005, 0.012, 0.10, black, e)
join('glasses_frame', e)
wrap('glasses_lens', -0.070, 0.059, RL, clear)
export('metal-hand-tools')
