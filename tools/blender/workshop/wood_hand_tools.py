# Kelo-1 — tools/blender/workshop/wood_hand_tools.py  (CC0, own work, no brand marks)
# The bench's hand tools at real size, all in one GLB (wood-hand-tools.glb), each its own node:
#   plane   a No. 5 jack plane: 14 in (356 mm) sole, 2-1/2 in wide, a closed tote behind the iron and a round knob in front
#   chisel  a 3/4 in bench chisel, 0.27 m overall            saw    a 20 in panel saw, 0.62 m with its closed handle
#   block   a cork-faced sanding block, 125 x 68 x 42 mm      rule   a 600 mm steel rule
#   clamp   a parallel-jaw bar clamp, 0.75 m bar, 95 mm jaws (two are used)
# (the plane's length and width are the No. 5's standard ones; the rest est. from what such tools usually measure)
# Each tool's own frame (three.js metres): it works along +x, its sole / teeth / edge at y = 0. Marks: <tool>_r and
# <tool>_l, where his right and left palm hold it.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
from workshop_lib import _obj

reset()
iron = mat('cast_iron', (0.20, 0.21, 0.23), metal=0.55, rough=0.55)
steel = mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3)
wood = mat('ash_handle', (0.72, 0.55, 0.36), rough=0.6)
cherry = mat('cherry', (0.55, 0.28, 0.16), rough=0.6)
brass = mat('brass', (0.80, 0.62, 0.30), metal=0.9, rough=0.35)
black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5)
belt = mat('sanding_belt', (0.55, 0.34, 0.20), rough=0.95)

def plate(name, pts, z0, z1, m, parent):
    """An outline in the x-y plane (counter-clockwise) between z0 and z1."""
    n = len(pts)
    me = bpy.data.meshes.new(name)
    me.from_pydata([B(x, y, z) for z in (z0, z1) for x, y in pts], [],
                   [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)])
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return _obj(name, me, m, parent)

# --- the jack plane: the iron bedded at 45 degrees, its edge 0.115 m behind the toe
p = empty('plane', 0, 0, 0)
W = 0.0635
plate('plane_sole', [(-0.178, 0), (0.178, 0), (0.178, 0.007), (-0.178, 0.007)], -W / 2, W / 2, iron, p)
for s, z in (('l', W / 2 - 0.0035), ('r', -W / 2)):
    plate('plane_cheek_' + s, [(-0.130, 0.006), (0.120, 0.006), (0.085, 0.016), (0.045, 0.047), (-0.015, 0.050), (-0.060, 0.020)], z, z + 0.0035, iron, p)
plate('plane_frog', [(0.030, 0.007), (-0.002, 0.045), (-0.030, 0.045), (-0.040, 0.007)], -0.022, 0.022, iron, p)
plate('plane_iron', [(0.063, 0.0), (0.0665, 0.003), (-0.050, 0.1195), (-0.0535, 0.116)], -0.0254, 0.0254, steel, p)
plate('plane_cap', [(0.050, 0.020), (0.054, 0.024), (-0.028, 0.106), (-0.034, 0.100)], -0.022, 0.022, steel, p)
tube('plane_screw', (-0.050, 0.048, 0), (-0.020, 0.030, 0), 0.0035, m=steel, parent=p, seg=8)   # (the wheel turns on it, out of the frog)
tube('plane_wheel', (-0.050, 0.048, -0.010), (-0.050, 0.048, 0.010), 0.011, m=brass, parent=p, seg=14)
# the tote: a handle leaning forward over a wide foot, its horn pointing back over the hand
plate('plane_tote', [(-0.160, 0.007), (-0.075, 0.007), (-0.082, 0.022), (-0.100, 0.030), (-0.098, 0.070), (-0.088, 0.092), (-0.094, 0.104), (-0.118, 0.106),
                     (-0.150, 0.112), (-0.152, 0.104), (-0.132, 0.092), (-0.130, 0.070), (-0.138, 0.034), (-0.156, 0.022)], -0.0125, 0.0125, cherry, p)
tube('plane_knob_stem', (0.122, 0.007, 0), (0.122, 0.030, 0), 0.016, 0.010, m=cherry, parent=p, seg=16)
tube('plane_knob', (0.122, 0.030, 0), (0.122, 0.048, 0), 0.011, 0.0185, m=cherry, parent=p, seg=16)
tube('plane_knob_top', (0.122, 0.048, 0), (0.122, 0.060, 0), 0.0185, 0.010, m=cherry, parent=p, seg=16)
empty('plane_r', -0.115, 0.065, 0, p); empty('plane_l', 0.122, 0.058, 0, p)

# --- the chisel, its edge at the origin, its handle back along -x
c = empty('chisel', 0, 0, 0)
plate('chisel_blade', [(0, 0), (0, 0.0006), (-0.010, 0.0045), (-0.115, 0.0050), (-0.115, 0)], -0.0095, 0.0095, steel, c)
tube('chisel_neck', (-0.115, 0.0025, 0), (-0.140, 0.0025, 0), 0.005, 0.008, m=steel, parent=c, seg=12)
tube('chisel_ferrule', (-0.140, 0.0025, 0), (-0.150, 0.0025, 0), 0.0105, m=brass, parent=c, seg=16)
tube('chisel_handle', (-0.150, 0.0025, 0), (-0.225, 0.0025, 0), 0.0115, 0.0155, m=wood, parent=c, seg=16)
tube('chisel_butt', (-0.225, 0.0025, 0), (-0.270, 0.0025, 0), 0.0155, 0.0125, m=wood, parent=c, seg=16)
empty('chisel_r', -0.215, 0.010, 0, c); empty('chisel_l', -0.060, 0.010, 0, c)

# --- the panel saw: toe forward, teeth along y = 0
s = empty('saw', 0, 0, 0)
plate('saw_blade', [(-0.254, 0), (0.254, 0), (0.254, 0.055), (-0.254, 0.125)], -0.0005, 0.0005, steel, s)
plate('saw_handle_foot', [(-0.300, 0.004), (-0.215, 0.004), (-0.222, 0.030), (-0.290, 0.026)], -0.011, 0.011, cherry, s)
plate('saw_handle_front', [(-0.262, 0.026), (-0.222, 0.026), (-0.228, 0.112), (-0.262, 0.112)], -0.011, 0.011, cherry, s)
plate('saw_handle_top', [(-0.350, 0.104), (-0.225, 0.104), (-0.222, 0.130), (-0.262, 0.140), (-0.345, 0.126)], -0.011, 0.011, cherry, s)
plate('saw_grip', [(-0.300, 0.004), (-0.276, 0.018), (-0.302, 0.108), (-0.336, 0.112), (-0.324, 0.060)], -0.012, 0.012, cherry, s)
for i, y in enumerate((0.040, 0.075, 0.100)):
    tube('saw_bolt_%d' % i, (-0.242, y, -0.013), (-0.242, y, 0.013), 0.006, m=brass, parent=s, seg=12)
empty('saw_r', -0.307, 0.062, 0, s)

# --- the sanding block
b = empty('block', 0, 0, 0)
box('block_paper', 0, 0.0015, 0, 0.125, 0.003, 0.068, belt, b)
box('block_cork', 0, 0.0225, 0, 0.125, 0.039, 0.068, wood, b, bevel=0.006)
empty('block_r', 0, 0.044, 0, b)

# --- the rule
r = empty('rule', 0, 0, 0)
box('rule_blade', 0, 0.0008, 0, 0.62, 0.0016, 0.030, steel, r)
empty('rule_r', 0.20, 0.004, 0, r); empty('rule_l', -0.20, 0.004, 0, r)

# --- the bar clamp: the bar along x, both jaws up; clamp_jaw slides, its handle turns
k = empty('clamp', 0, 0, 0)
box('clamp_bar', 0, 0.010, 0, 0.75, 0.029, 0.009, steel, k)
box('clamp_fixed', -0.355, 0.060, 0, 0.030, 0.125, 0.040, black, k, bevel=0.004)
j = empty('clamp_jaw', 0.20, 0, 0, k)
box('clamp_slide', 0.215, 0.060, 0, 0.030, 0.125, 0.040, black, j, bevel=0.004)
tube('clamp_spindle', (0.230, 0.030, 0), (0.262, 0.030, 0), 0.006, m=steel, parent=j, seg=12)
tube('clamp_handle', (0.262, 0.030, 0), (0.375, 0.030, 0), 0.015, 0.017, m=wood, parent=j, seg=16)
empty('clamp_r', 0.320, 0.030, 0, j); empty('clamp_l', -0.300, 0.012, 0, k)
export('wood-hand-tools')
