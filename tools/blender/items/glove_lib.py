# Shared by the gloves that go on Kelo's own hand (three fingers and a thumb): rings into a tube, a finger, one skin over
# all of it, a pair laid palms down. In the hand's own units (1.6 to the metre): y from his wrist, + to the elbow, fingers
# at -y; x across the hand (the thumb at +x here), z through it, + the back. js/weldgloves.js tells every point by where
# it lies in the model.
import math
from kelo_lib import *
U = 1 / 1.6
KNUCKLE = -0.083
FINGERS = [(0.034, 0.24), (0.0, 0.0), (-0.034, -0.24)]
THUMB = (-0.032, 0.046, 0.75)

def tube(rings, m=None, n=28, caps=False, e=0.85):
    vs = []; fs = []
    for y, w, h in rings:
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a)
            vs.append((w * math.copysign(abs(c) ** e, c), y, h * math.copysign(abs(s) ** e, s)))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if caps: fs.append(tuple(range(n))); fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if m: o.data.materials.append(m)
    return o

def finger(y, x, out, length, w, h):
    r = [(0.02 - (length - w + 0.02) * i / 8, w, h) for i in range(9)]
    for q in (0.4, 0.7, 0.9, 0.985): a = math.asin(q); r.append((w - length - w * q, w * math.cos(a), h * math.cos(a)))
    o = tube(r, None, 16, True); c, s = math.cos(out), math.sin(out)
    for v in o.data.vertices: px, py = v.co.x, v.co.y; v.co.x = x + px * c - py * s; v.co.y = y + px * s + py * c
    return o

def skin(hand, m, voxel, cut, fw, fh, tw, flen=0.0785, tlen=0.067):
    parts = [tube(hand, None, 28, True)] + [finger(KNUCKLE, x, out, flen, fw, fh) for x, out in FINGERS] + [finger(*THUMB, tlen, tw, fh)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object
    for kind, kw in (('REMESH', dict(mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)), ('SMOOTH', dict(factor=0.5, iterations=2))):
        md = o.modifiers.new(kind, kind)
        for a, v in kw.items(): setattr(md, a, v)
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.data.materials.clear(); o.data.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > cut], context='FACES')
    for v in bm.verts:
        if any(e.is_boundary for e in v.link_edges): v.co.y = cut + 0.002
    bm.to_mesh(o.data); bm.free(); return o

def lay(objs, side, H, apart, flat=1.0):   # blender: x across, y toward the fingers (glTF -z), z up. side +1: the thumb at +x
    for o in objs:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts: v.co = Vector(((v.co.x * side + side * apart) * U, -v.co.y * U, (H + v.co.z * flat) * U))
        if side > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = True
        bm.to_mesh(o.data); bm.free()
