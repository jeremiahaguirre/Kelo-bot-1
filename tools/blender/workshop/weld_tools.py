# Kelo-1 — tools/blender/workshop/weld_tools.py  (CC0, own work)
# What he welds with, weld-tools.glb, at real size (three.js metres):
#   tig_torch     an air-cooled torch like a WP-17: handle 0.165 m long and 23 mm across, head at 70 degrees to it, long back cap,
#                 ceramic cup 47 mm long, 2.4 mm tungsten 6 mm out of it, ground to a point (sizes of the type; shape est.)
#   mig_gun       an air-cooled gun like a 250 A Bernard/Tweco: curved handle 0.17 m with its trigger, swan neck, brass nozzle 19 mm
#                 across, 0.8 mm wire 12 mm out of it (est. from catalogue photos)
#   stick_holder  electrode tongs 0.24 m long with a 2.5 mm electrode (250 mm, bare for 25 mm where it is held)
#   filler_rod    a 2.4 mm stainless TIG rod, 0.60 m (a 0.91 m one cut to length), along x from its end at 0
#   rod_tube      the open tube the rods lie in, with five of them, 0.60 m
# The three in his right hand: his fist round the origin, the handle along z (front +z), the working end down (-y).
# Marks: <tool>_tip (the working end: tungsten, wire or electrode), <tool>_axis (0.1 m back from the tip along the electrode), <tool>_back (the lead).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def path(name, pts, r, m, parent, seg=16):   # (one smooth skin along the points, all in the plane x = 0; it was tube after tube with a ball at each bend, and looked like a string of rings)
    P = [B(*p) for p in pts]; me = bpy.data.meshes.new(name); bm = bmesh.new(); X = Vector((1, 0, 0)); rings = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = X.cross(t)
        rings.append([bm.verts.new(p + (X * math.cos(2 * math.pi * k / seg) + n * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for q in (rings[0], rings[-1]): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    return o

def ball(name, p, r, m, parent, sy=1.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
    for v in bm.verts: v.co = B(*p) + Vector((v.co.x, v.co.y, v.co.z * sy))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    for q in o.data.polygons: q.use_smooth = True
    return o

def curve(p0, p1, p2, n):   # (a quadratic bend from p0 to p2, leaning on p1)
    return [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for a, b, c in zip(p0, p1, p2)) for t in [i / n for i in range(n + 1)]]

def join(name, g):   # (all the meshes right under g into one, a material a mesh in the file)
    ms = [o for o in g.children if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); ms[0].name = name

reset()
black = mat('black_plastic', (0.09, 0.09, 0.10), rough=0.55); rubber = mat('rubber', (0.07, 0.07, 0.075), rough=0.85)
brass = mat('brass', (0.80, 0.60, 0.30), metal=0.95, rough=0.32); copper = mat('copper', (0.80, 0.46, 0.30), metal=0.95, rough=0.35)
steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3); ceramic = mat('cup_ceramic', (0.86, 0.55, 0.47), rough=0.6)
red = mat('stop_red', (0.75, 0.12, 0.10), rough=0.5); flux = mat('electrode_flux', (0.52, 0.50, 0.46), rough=0.9)
paper = mat('tube_clear', (0.80, 0.82, 0.80), rough=0.4)

# --- TIG
g = empty('tig_torch', 0, 0, 0); a = math.radians(20); n = (0.0, -math.cos(a), math.sin(a)); h = (0.0, 0.0, 0.092)
at = lambda d: tuple(h[i] + n[i] * d for i in range(3))
tube('handle', (0, 0, -0.085), (0, 0, 0.062), 0.0115, 0.0110, m=black, parent=g, seg=20)
for i in range(7): tube('rib', (0, 0, -0.050 + i * 0.015), (0, 0, -0.045 + i * 0.015), 0.0122, m=rubber, parent=g, seg=20)
tube('neck', (0, 0, 0.060), h, 0.0085, 0.0095, m=black, parent=g)
tube('head', at(-0.016), at(0.014), 0.0125, m=black, parent=g, seg=20)
tube('collar', at(0.014), at(0.020), 0.0100, m=copper, parent=g, seg=20)
tube('back_cap', at(-0.016), at(-0.075), 0.0095, 0.0055, m=black, parent=g, seg=18); ball('back_cap_end', at(-0.075), 0.0055, black, g)
tube('cup', at(0.020), at(0.046), 0.0092, 0.0082, m=ceramic, parent=g, seg=22); tube('cup_lip', at(0.046), at(0.063), 0.0082, 0.0060, m=ceramic, parent=g, seg=22)
tube('tungsten', at(0.060), at(0.0655), 0.0012, m=steel, parent=g, seg=10); tube('tungsten_point', at(0.0655), at(0.0695), 0.0012, 0.0002, m=steel, parent=g, seg=10)
empty('tig_torch_tip', *at(0.0695), g); empty('tig_torch_axis', *at(-0.0305), g); empty('tig_torch_back', 0, 0, -0.095, g)
path('lead', [(0, 0, -0.085), (0, 0.0, -0.100)], 0.0075, rubber, g); join('tig_torch_mesh', g)

# --- MIG
g = empty('mig_gun', 0, 0, 0)
path('grip', curve((0, 0.004, -0.095), (0, 0.010, 0.0), (0, 0.000, 0.080), 14), 0.0165, black, g, 32)
box('trigger', 0, -0.020, 0.038, 0.012, 0.014, 0.040, red, g, bevel=0.003)
tube('collar', (0, 0.000, 0.078), (0, -0.003, 0.092), 0.0150, 0.0120, m=black, parent=g)
b = math.radians(28); n = (0.0, -math.cos(b), math.sin(b)); e = (0.0, -0.040, 0.165); at = lambda d: tuple(e[i] + n[i] * d for i in range(3))
path('swan_neck', curve((0, -0.003, 0.090), (0, -0.006, 0.150), e, 26), 0.0085, black, g, 24)
tube('insulator', at(-0.004), at(0.012), 0.0100, m=rubber, parent=g, seg=20); tube('nozzle', at(0.010), at(0.055), 0.0110, 0.0098, m=brass, parent=g, seg=24, cap=False)
tube('contact_tip', at(0.030), at(0.053), 0.0038, 0.0030, m=copper, parent=g, seg=12); tube('wire', at(0.050), at(0.067), 0.0005, m=copper, parent=g, seg=8)
empty('mig_gun_tip', *at(0.067), g); empty('mig_gun_axis', *at(-0.033), g); empty('mig_gun_back', 0, 0.004, -0.112, g)
path('lead', [(0, 0.004, -0.095), (0, 0.004, -0.118)], 0.0120, rubber, g); join('mig_gun_mesh', g)

# --- Stick: the tongs, and the electrode in them at 80 degrees (its own node: it burns shorter)
g = empty('stick_holder', 0, 0, 0)
tube('handle', (0, 0, -0.095), (0, 0, 0.050), 0.0165, 0.0155, m=black, parent=g, seg=20)
box('jaw_low', 0, -0.007, 0.092, 0.020, 0.012, 0.090, black, g, bevel=0.003); box('jaw_high', 0, 0.009, 0.096, 0.020, 0.012, 0.080, black, g, bevel=0.003)
box('lever', 0, 0.022, 0.020, 0.012, 0.006, 0.090, black, g, bevel=0.002); box('jaw_copper', 0, 0.001, 0.125, 0.014, 0.010, 0.020, copper, g)
join('stick_holder_mesh', g)
c = math.radians(12); n = (0.0, -math.cos(c), math.sin(c)); e = (0.0, 0.0, 0.125); at = lambda d: tuple(e[i] + n[i] * d for i in range(3))
k = empty('electrode', *e, g); tube('core', at(-0.012), at(0.020), 0.00125, m=steel, parent=k, seg=10); tube('flux', at(0.014), at(0.233), 0.0021, m=flux, parent=k, seg=12); tube('core_end', at(0.232), at(0.235), 0.00125, m=steel, parent=k, seg=10)
empty('stick_holder_tip', *at(0.235), k); join('electrode_mesh', k)
empty('stick_holder_axis', *at(0.135), g); empty('stick_holder_back', 0, 0, -0.112, g)

# --- The filler rods
g = empty('filler_rod', 0, 0, 0); tube('rod', (0, 0, 0), (0.60, 0, 0), 0.0012, m=steel, parent=g, seg=8); join('filler_rod_mesh', g)
g = empty('rod_tube', 0, 0, 0)
box('tray', 0.24, 0.0015, 0, 0.48, 0.003, 0.034, paper, g); box('side', 0.24, 0.008, 0.0165, 0.48, 0.016, 0.002, paper, g); box('side', 0.24, 0.008, -0.0165, 0.48, 0.016, 0.002, paper, g)
box('end', 0.001, 0.008, 0, 0.002, 0.016, 0.034, red, g)
for i in range(5): tube('spare', (0.004, 0.0044 + 0.0002 * (i % 2), -0.010 + i * 0.005), (0.60, 0.0044, -0.010 + i * 0.005), 0.0012, m=steel, parent=g, seg=6)
join('rod_tube_mesh', g)
export('weld-tools')
