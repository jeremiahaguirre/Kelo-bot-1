# A pair of disposable nitrile gloves lying flat, palms down, fitted to Kelo's hand (three fingers and a thumb):
# one thin seamless skin with a beaded cuff. Pattern after the usual 9.5 in (240 mm) powder-free nitrile glove
# (ASTM D6319: at least 230 mm long, about 0.1 mm thick) for a hand about 190 mm long: the cuff ends 1.26 hand
# lengths from the fingertips; here scaled to his hand the same way. js/weldgloves.js puts them on: NITRILE_GLOVE
# there has the same numbers, change both together.
# In the hand's own units (1.6 to the metre): y from his wrist, + to the elbow, fingers at -y; z across, thumb at +z.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
U = 1 / 1.6
skin = mat('nitrile', (0.07, 0.2, 0.62), rough=0.45)
H, APART, KNUCKLE, THICK, FLAT = 0.004, 0.09, -0.083, 0.0145, 0.2   # built round, then pressed flat to FLAT of its height
FINGERS = [(0.034, 0.24), (0.0, 0.0), (-0.034, -0.24)]
THUMB = (-0.032, 0.046, 0.75)
HAND = [(0.066, 0.060), (0.05, 0.057), (0.03, 0.053), (0.0, 0.049), (-0.03, 0.051), (-0.06, 0.053), (-0.083, 0.051), (-0.094, 0.044)]
MOUTH = 0.062

def tube(rings, n=28):
    vs = []; fs = []
    for y, w, h in rings:
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); e = 0.85
            vs.append((w * math.copysign(abs(c) ** e, c), y, h * math.copysign(abs(s) ** e, s)))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    fs.append(tuple(range(n))); fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return o

def finger(y, z, out, length, w):
    r = [(0.02 - (length - w + 0.02) * i / 8, w, THICK) for i in range(9)]
    for q in (0.4, 0.7, 0.9, 0.985): a = math.asin(q); r.append((w - length - w * q, w * math.cos(a), THICK * math.cos(a)))
    o = tube(r, 16); c, s = math.cos(out), math.sin(out)
    for v in o.data.vertices: px, py = v.co.x, v.co.y; v.co.x = z + px * c - py * s; v.co.y = y + px * s + py * c
    return o

def glove(side):
    parts = [tube([(y, w, THICK) for y, w in HAND])] + [finger(KNUCKLE, z, out, 0.0775, 0.0165) for z, out in FINGERS] + [finger(*THUMB, 0.066, 0.0165)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object
    for kind, kw in (('REMESH', dict(mode='VOXEL', voxel_size=0.0058, use_smooth_shade=True)), ('SMOOTH', dict(factor=0.5, iterations=2))):
        md = o.modifiers.new(kind, kind)
        for a, v in kw.items(): setattr(md, a, v)
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.data.materials.clear(); o.data.materials.append(skin); o.name = 'nitrile ' + ('right' if side > 0 else 'left')
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > MOUTH - 0.003], context='FACES')
    for v in bm.verts:
        if any(e.is_boundary for e in v.link_edges): v.co.y = MOUTH
    rim = [e for e in bm.edges if e.is_boundary]           # the beaded cuff: rolled outward
    for dy, k in ((0.0012, 1.02), (0.0, 1.04), (-0.0022, 1.03)):
        new = [g for g in bmesh.ops.extrude_edge_only(bm, edges=rim)['geom']]
        for v in [g for g in new if isinstance(g, bmesh.types.BMVert)]: v.co = Vector((v.co.x * k, MOUTH + dy, v.co.z * k))
        rim = [g for g in new if isinstance(g, bmesh.types.BMEdge) and g.is_boundary]
    for v in bm.verts:
        x, y, z = v.co; v.co = Vector(((x * side + side * APART) * U, -y * U, (H + z * FLAT) * U))
    if side > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    bm.to_mesh(o.data); bm.free(); return o
glove(1); glove(-1)
export('nitrile-gloves')
