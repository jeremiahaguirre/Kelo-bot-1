# Kelo-1 — tools/blender/workshop/weld_bench.py  (CC0, own work)
# What lies on his welding table besides the work, weld-bench.glb, at real size (three.js metres):
#   bench_vise     a 5 inch machinist's vise of the Wilton 1755 kind: jaws 0.127 m wide, 0.21 m high, 0.40 m long over the handle, on a round
#                  swivel base with bolt lugs (sizes of the type; shape est.). Origin under its base, the screw's handle toward +z (him)
#   angle_grinder  a compact 4 1/2 inch grinder: disc 0.115 m, 0.22 m long, side handle on his left (+x). Origin: the disc's middle, 0 its underside;
#                  the body along +z, where his hands take it (js/welding.js weldGrind)
#   spray_can      a 400 ml paint can: 0.065 m across, 0.19 m high with its cap. Origin under it, nozzle toward -z
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
import bpy, bmesh, math

def join(name, g):
    ms = [o for o in g.children if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); ms[0].name = name
def V(name, x, z, prof, m, g, seg=40):   # (turned about an upright axis: (height, radius) from the bottom up)
    for i in range(len(prof) - 1):
        (y0, r0), (y1, r1) = prof[i], prof[i + 1]
        if abs(y1 - y0) > 1e-6: tube(name, (x, y0, z), (x, y1, z), r0, r1, m=m, parent=g, seg=seg)

reset()
cast = mat('vise_cast', (0.20, 0.24, 0.29), metal=0.25, rough=0.62); steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
dark = mat('black_plastic', (0.09, 0.09, 0.10), rough=0.55); yellow = mat('grinder_shell', (0.86, 0.62, 0.05), rough=0.42)
disc = mat('grind_disc', (0.17, 0.14, 0.12), rough=0.95); can = mat('can_side', (0.80, 0.82, 0.84), metal=0.3, rough=0.35); cap = mat('can_cap', (0.10, 0.42, 0.62), rough=0.4)

g = empty('bench_vise', 0, 0, 0)
V('base', 0, 0, [(0, 0.078), (0.012, 0.078), (0.018, 0.070), (0.034, 0.062)], cast, g)
for a in (0.0, 2.094, 4.189):   # (its three lugs, a bolt through each)
    x, z = 0.086 * math.sin(a), -0.086 * math.cos(a); tube('lug', (x, 0, z), (x, 0.014, z), 0.022, m=cast, parent=g, seg=28); tube('bolt', (x, 0.014, z), (x, 0.022, z), 0.0095, m=steel, parent=g, seg=6)
V('neck', 0, 0, [(0.034, 0.055), (0.060, 0.048)], cast, g)
box('body', 0, 0.098, -0.022, 0.092, 0.082, 0.150, cast, g, bevel=0.020)          # the fixed half, its anvil behind
box('anvil', 0, 0.142, -0.066, 0.074, 0.020, 0.062, cast, g, bevel=0.006); box('anvil_top', 0, 0.154, -0.066, 0.062, 0.006, 0.050, steel, g, bevel=0.001)
box('jaw_back', 0, 0.165, 0.006, 0.127, 0.072, 0.034, cast, g, bevel=0.009); box('jaw_front', 0, 0.165, 0.066, 0.127, 0.072, 0.034, cast, g, bevel=0.009)
for z, s in ((0.0245, 1), (0.0475, -1)):   # (hardened jaw faces, cut across, a hand's width of screw open)
    box('face', 0, 0.184, z, 0.127, 0.034, 0.005, steel, g, bevel=0.0008)
    for i in range(7): box('cut', 0, 0.171 + i * 0.0042, z + s * 0.0026, 0.125, 0.0012, 0.0008, dark, g)
box('slide', 0, 0.105, 0.075, 0.056, 0.054, 0.110, cast, g, bevel=0.012); box('nose', 0, 0.118, 0.090, 0.082, 0.078, 0.062, cast, g, bevel=0.022)
tube('screw_head', (0, 0.105, 0.128), (0, 0.105, 0.168), 0.019, 0.017, m=steel, parent=g, seg=32); tube('screw_neck', (0, 0.105, 0.115), (0, 0.105, 0.130), 0.014, m=steel, parent=g, seg=28)
tube('handle', (-0.095, 0.083, 0.152), (0.075, 0.122, 0.152), 0.0062, m=steel, parent=g, seg=20)
for p, q in (((-0.099, 0.0821, 0.152), (-0.091, 0.0839, 0.152)), ((0.071, 0.1211, 0.152), (0.079, 0.1229, 0.152))): tube('knob', p, q, 0.010, m=steel, parent=g, seg=24)
join('bench_vise_mesh', g)

g = empty('angle_grinder', 0, 0, 0)
V('disc', 0, 0, [(0, 0.0575), (0.0032, 0.0575)], disc, g, 48); V('hub', 0, 0, [(-0.0006, 0.0115), (0.012, 0.0115), (0.013, 0.020), (0.018, 0.021)], steel, g, 32)
for i in range(18):   # (the guard: half round, on his side of the disc)
    a, b = math.pi * i / 18, math.pi * (i + 1) / 18; p = lambda t, r: (r * math.cos(t), r * math.sin(t))
    (x0, z0), (x1, z1) = p(a, 0.061), p(b, 0.061); m = ((x0 + x1) / 2, (z0 + z1) / 2); o = box('guard', 0, 0, 0, 0.0112, 0.016, 0.0014, dark, g); t = (a + b) / 2
    o.rotation_euler = (0, 0, -(t - math.pi / 2)); o.location = B(m[0], 0.010, m[1]); bpy.context.view_layer.update()
    (x2, z2) = p(t, 0.040); o = box('guard_top', 0, 0, 0, 0.0112, 0.0014, 0.042, dark, g); o.rotation_euler = (0, 0, -(t - math.pi / 2)); o.location = B(x2, 0.018, z2)
V('head', 0, 0, [(0.018, 0.024), (0.024, 0.027), (0.046, 0.026), (0.053, 0.018)], steel, g, 32)
tube('gear', (0, 0.031, 0.010), (0, 0.030, 0.046), 0.022, 0.026, m=steel, parent=g, seg=32)
tube('motor', (0, 0.030, 0.044), (0, 0.030, 0.104), 0.029, 0.029, m=yellow, parent=g, seg=36); tube('band', (0, 0.030, 0.042), (0, 0.030, 0.046), 0.0298, m=dark, parent=g, seg=36)
tube('taper', (0, 0.030, 0.104), (0, 0.031, 0.122), 0.029, 0.0225, m=yellow, parent=g, seg=36); tube('grip', (0, 0.031, 0.120), (0, 0.031, 0.182), 0.0225, 0.0235, m=dark, parent=g, seg=32)
tube('end', (0, 0.031, 0.182), (0, 0.031, 0.188), 0.0235, 0.017, m=dark, parent=g, seg=32); box('switch', 0, 0.0535, 0.135, 0.014, 0.006, 0.030, steel, g, bevel=0.002)
tube('stud', (0.020, 0.025, 0.030), (0.036, 0.025, 0.030), 0.0045, m=steel, parent=g, seg=16); tube('side_flange', (0.034, 0.025, 0.030), (0.040, 0.025, 0.030), 0.017, m=dark, parent=g, seg=28)
tube('side_grip', (0.040, 0.025, 0.030), (0.128, 0.025, 0.030), 0.0125, 0.0145, m=dark, parent=g, seg=28); tube('side_end', (0.128, 0.025, 0.030), (0.134, 0.025, 0.030), 0.0145, 0.009, m=dark, parent=g, seg=28)
join('angle_grinder_mesh', g)

g = empty('spray_can', 0, 0, 0)
V('can', 0, 0, [(0, 0.031), (0.003, 0.0325), (0.150, 0.0325), (0.154, 0.031), (0.163, 0.016), (0.166, 0.012)], can, g, 28)
V('label', 0, 0, [(0.030, 0.0327), (0.122, 0.0327)], cap, g, 28)
V('nozzle', 0, 0, [(0.166, 0.0055), (0.174, 0.0055), (0.176, 0.0075), (0.188, 0.0068)], dark, g, 14); tube('jet', (0, 0.182, -0.006), (0, 0.182, -0.0085), 0.0016, m=steel, parent=g, seg=12)
join('spray_can_mesh', g)
export('weld-bench')
