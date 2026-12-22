# Kelo-1's skins, built in Blender: the shared tools. One script per skin in tools/blender/kelo/skins/, one file per
# skin in assets/models/kelo/skins/<id>.glb:   blender -b --python tools/blender/kelo/skins/<id>.py
#
# Everything is written in the game's own space (x right, y up, z forward, 1.6 units a metre) and in the space of the joint
# it hangs on (js/kelo-body.js); it is turned to Blender's axes and metres only when it is written.
# A part is put(joint or moving part, material slot, object). A moving part is node(name, joint, place): the game gets it
# by that name (R.parts.<name>, js/kelo-model.js) and turns it. Slots are his palette (KELO_MAT_DEFS) or the skin's own
# `stuff` (js/skins.js). uv: none (plain colour), 'm' = metres on the side it faces (real-size surfaces; save's `real` names
# the slots that are always so), 'keep' = the shape's own (colour runs).
# save() bakes contact shading into the vertices, writes the file and packs it (16-bit places, 8-bit normals).
import bpy, bmesh, math, os, sys, json, struct
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PI, U = math.pi, 1 / 1.6
sin, cos = math.sin, math.cos
HIP, LEG_Y, SH, UPPER, FORE, THIGH, SHIN = 1.06, 1.04, (0.33, 0.60), 0.36, 0.32, 0.44, 0.45
ANKLE = LEG_Y - THIGH - SHIN      # his ankle above his soles
JOINTS = {'body': (None, (0, HIP, 0)), 'pack': ('body', (0, 0.34, 0)), 'head': ('body', (0, 0.71, 0))}
for sd, s in (('l', -1), ('r', 1)):
    JOINTS.update({sd + 'Arm': ('body', (s * SH[0], SH[1], 0)), sd + 'Elbow': (sd + 'Arm', (0, -UPPER, 0)), sd + 'Hand': (sd + 'Elbow', (0, -FORE, 0)),
        sd + 'Leg': (None, (s * 0.12, LEG_Y, 0)), sd + 'Knee': (sd + 'Leg', (0, -THIGH, 0)), sd + 'Foot': (sd + 'Knee', (0, -SHIN, 0))})
bpy.ops.wm.read_factory_settings(use_empty=True)
COL = bpy.context.scene.collection
nodes, puts = {}, []      # name -> (parent, matrix); (node, slot, object, uv)
twins = {'r' + k: 'l' + k for k in ('Arm', 'Elbow', 'Hand', 'Leg', 'Knee', 'Foot')}      # right -> left: the same shape, mirrored
def node(name, parent, at=(0, 0, 0)): nodes[name] = (parent, Matrix.Translation(at)); return name
def pair(name, parent, at):      # a moving part on both sides: name + 'R' is built, name + 'L' is its mirror image
    node(name + 'R', parent if parent in JOINTS else parent + 'R', at); node(name + 'L', parent if parent in JOINTS else parent + 'L', (-at[0], at[1], at[2])); twins[name + 'R'] = name + 'L'; return name + 'R'
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
FLIP = S(-1, 1, 1)
def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def facing(p, n, turn=0):
    z = Vector(n).normalized(); up = Vector((0, 1, 0)) if abs(z.y) < 0.99 else Vector((0, 0, -1)); x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix(((x.x, y.x, z.x, p[0]), (x.y, y.y, z.y, p[1]), (x.z, y.z, z.z, p[2]), (0, 0, 0, 1))) @ RZ(turn)

# --- shapes: every one is a Blender object ---------------------------------------------------------------
def mesh(v, f, uv=None, M=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], f)
    if uv:
        L = me.uv_layers.new(name='UVMap')
        for lp in me.loops: L.data[lp.index].uv = uv[lp.vertex_index]
    o = bpy.data.objects.new('o', me); COL.objects.link(o)
    return xf(o, M) if M is not None else o
def xf(o, M):
    o.data.transform(M)
    if M.determinant() < 0: o.data.flip_normals()
    return o
def copy(o, M=None): c = o.copy(); c.data = o.data.copy(); COL.objects.link(c); return xf(c, M) if M is not None else c
def grid(nu, nv, f, closed=False, M=None):
    w = nu + 1; v = [f(0 if closed and i == nu else i / nu, j / nv) for j in range(nv + 1) for i in range(w)]; uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(w)]
    F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    o = mesh(v, F, uv, M)
    if closed: weld(o)
    return o
def weld(o, d=1e-5, out=True):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6)
    if out: bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(o.data); b.free(); return o
def spline(P, sub=4):
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(sub): t = k / sub; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
def lathe(prof, seg=28, sx=1, sz=1, sub=3, M=None):      # [radius, y] bottom to top; sub 1 keeps the corners
    p = [(max(0, q[0]), q[1]) for q in (spline(prof, sub) if sub > 1 else prof)]; n = len(p) - 1
    return grid(seg, n, lambda u, v: (p[round(v * n)][0] * sin(u * 2 * PI) * sx, p[round(v * n)][1], p[round(v * n)][0] * cos(u * 2 * PI) * sz), True, M)
def ball(r, seg=20, rings=12, sx=1, sy=1, sz=1, M=None): return lathe([(r * sin(PI * i / rings), -r * cos(PI * i / rings) * sy) for i in range(rings + 1)], seg, sx, sz, 1, M)
def torus(R, r, seg=28, tube=6, sx=1, sz=1, M=None): return grid(seg, tube, lambda u, v: ((R + r * cos(v * 2 * PI)) * sin(u * 2 * PI) * sx, r * sin(v * 2 * PI), (R + r * cos(v * 2 * PI)) * cos(u * 2 * PI) * sz), True, M)
def tube(P, r, seg=8, sub=4, flat=1, M=None):      # through points; r: one radius or f(t); closed ends
    C = spline(P, sub); n = len(C) - 1; R = r if callable(r) else (lambda t: r); fr = []; up = None
    for i, c in enumerate(C):
        t = (C[min(n, i + 1)] - C[max(0, i - 1)]).normalized()
        if up is None: up = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
        up = (up - t * up.dot(t)).normalized(); fr.append((c, up.copy(), t.cross(up)))
    def f(u, v):
        j = v * (n + 2); k = max(0, min(n, round(j) - 1)); c, a, b = fr[k]; q = 0 if round(j) in (0, n + 2) else R(k / n)
        return c + a * cos(u * 2 * PI) * q + b * sin(u * 2 * PI) * q * flat
    return grid(seg, n + 2, f, True, M)
def cyl(rt, rb, h, seg=24, bev=0.006, M=None): return lathe([(0, -h / 2), (rb - bev, -h / 2), (rb, -h / 2 + bev), (rt, h / 2 - bev), (rt - bev, h / 2), (0, h / 2)], seg, sub=1, M=M)
def box(w, h, d, r=0.012, seg=2, M=None):
    v = [(x * w / 2, y * h / 2, z * d / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    return bevel(xf(weld(mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])), M or Matrix()), r, seg)
def plate(pts, d, r=0.004, seg=1, M=None):      # an outline (x, y) made d thick (z)
    n = len(pts); return bevel(xf(weld(mesh([(x, y, z) for z in (-d / 2, d / 2) for x, y in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])), M or Matrix()), r, seg)
def mod(o, kind, **k):
    m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def bevel(o, w, seg=2, ang=35): return mod(o, 'BEVEL', width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(ang)) if w else o
def soft(o, n=1): return mod(o, 'SUBSURF', levels=n, render_levels=n)
def thick(o, t, off=0): return mod(o, 'SOLIDIFY', thickness=t, offset=off)
def cut(o, c, op='DIFFERENCE'): mod(o, 'BOOLEAN', object=c, operation=op, solver='EXACT'); bpy.data.objects.remove(c); return o
def join(L):
    b = bmesh.new()
    for o in L: b.from_mesh(o.data)
    o = L[0]; b.to_mesh(o.data); b.free()
    for x in L[1:]: bpy.data.objects.remove(x)
    return o
def sculpt(L, vox=0.014, faces=1600, rounds=6):      # shapes grown into one skin: melted together, smoothed, thinned out
    o = join(L); mod(o, 'REMESH', mode='VOXEL', voxel_size=vox); mod(o, 'SMOOTH', factor=0.5, iterations=rounds)
    return mod(o, 'DECIMATE', ratio=min(1, faces * 2 / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))
# a feather growing up +y, facing +z: w half width, cup across, curl back; slits: notches in its edge
def feather(L, w, cup=0.25, curl=0.1, nu=4, nv=8, slits=(), tip=7, root=0.35, M=None):
    def f(u, v):
        k = u * 2 - 1; q = w * max(0.02, 1 - v ** tip) ** 0.6 * (root + (1 - root) * smooth(0, 0.45, v))
        for s in slits: q *= 1 - 0.22 * max(0, 1 - abs(v - s) * nv)
        return (k * q, L * v * (1 - 0.25 * abs(curl) * v) - abs(k) * L * 0.05 * (1 - v), cup * q * k * k - curl * L * v * v - (0.06 * w if abs(k) < 0.01 else 0) + 0.06 * w)
    return grid(nu, nv, f, False, M)
def flame(L, w, wave=0, curl=0.3, t=0.35, nv=9, M=None):      # a solid tongue of fire: round at the root, a hooked tip
    q = lambda v: w * (1 - v) * (0.62 + 2.7 * v * (1 - v)); return weld(grid(8, nv, lambda u, v: (cos(u * 2 * PI) * q(v) + wave * sin(v * 5) * v, L * v, sin(u * 2 * PI) * q(v) * t - curl * L * v * v), True, M))

# --- putting it on him --------------------------------------------------------------------------------------
def put(on, slot, o, uv=None, ang=40):
    for x in (o if isinstance(o, list) else [o]): puts.append((on, slot, x, uv, ang))
def both(on, slot, o, uv=None, ang=40): put('r' + on, slot, o, uv, ang)      # on 'Arm', 'Leg'...: the left one is the same shape, mirrored (in save)
def world(n):
    if n in nodes: p, M = nodes[n]; return world(p) @ M
    p, at = JOINTS[n]; return (world(p) if p else Matrix()) @ T(*at)
def bone(n): return bone(nodes[n][0]) if n in nodes else n
def r_at(prof, y):
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        if y <= y1: return r0 + (r1 - r0) * max(0, min(1, (y - y0) / ((y1 - y0) or 1)))
    return prof[-1][0]
def on(prof, sx, sz, y, phi, lift=0):      # a point on a turned shape and the way it faces, as js/kelo-body.js keloOnSurface
    r = r_at(prof, y); n = Vector((sin(phi) / sx, 0, cos(phi) / sz)).normalized(); return Vector((r * sin(phi) * sx, y, r * cos(phi) * sz)) + n * lift, n

def cling(*objs):      # where the real surface is, seen from outside at height y, phi round from the front: f(y, phi, lift) -> point, normal
    V, F = [], []
    for o in objs: k = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(V, F)
    def f(y, phi, lift=0, x=0, z=0):
        d = Vector((sin(phi), 0, cos(phi))); p, n, _, _ = tree.ray_cast(Vector((x, y, z)) + d * 3, -d)
        if p is None: p, n, _, _ = tree.find_nearest(Vector((x, y, z)) + d * 0.3)
        n = n if n.dot(d) > 0 else -n; return p + n * lift, n
    return f
def along(P, t, sub=6): C = spline(P, sub); q = t * (len(C) - 1); i = min(len(C) - 2, int(q)); return C[i].lerp(C[i + 1], q - i)      # a point on a curve

def shade(M, far=0.22, rays=20):      # contact shading: how much of the sky each point sees within `far`, on its own bone
    by = {}
    for (n, slot), o in M.items(): by.setdefault(bone(n), []).append((n, o))
    dirs = [Vector((sin(i * 2.39996) * math.sqrt(1 - ((i + .5) / rays) ** 2), cos(i * 2.39996) * math.sqrt(1 - ((i + .5) / rays) ** 2), (i + .5) / rays)) for i in range(rays)]
    for b, L in by.items():
        V, F = [], []
        for n, o in L: W = world(n); k = len(V); V += [W @ v.co for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons]
        tree = BVHTree.FromPolygons(V, F)
        for n, o in L:
            W = world(n); a = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
            for v in o.data.vertices:
                p, z = W @ v.co, (W.to_3x3() @ v.normal).normalized(); x = z.orthogonal().normalized(); y = z.cross(x); s = 0
                for d in dirs:
                    h = tree.ray_cast(p + z * 0.004, x * d.x + y * d.y + z * d.z, far)[3]
                    if h is not None: s += (1 - h / far) * 1.0
                g = max(0.3, 1 - 1.05 * s / rays); a.data[v.index].color = (g, g, g, 1)

def save(name, real=(), out=None):
    M = {}
    for n, slot, o, uv, ang in puts:
        me = o.data; uv = uv or ('m' if slot in real else None)
        for p in me.polygons: p.use_smooth = True
        if uv is None:
            while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        else: L = me.uv_layers.active or me.uv_layers.new(name='UVMap'); L.name = 'UVMap'
        if uv == 'm':
            for p in me.polygons:
                k = max(range(3), key=lambda i: abs(p.normal[i])); a, b = ((2, 1), (0, 2), (0, 1))[k]
                for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; L.data[li].uv = (c[a] * U, c[b] * U)
        # crisp edges where two faces meet sharply
        b = bmesh.new(); b.from_mesh(me); sharp = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang)]
        bmesh.ops.split_edges(b, edges=sharp); b.to_mesh(me); b.free()
        M.setdefault((n, slot), []).append(o)
    M = {k: join(v) for k, v in M.items()}
    shade(M)
    conv = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); objs, mats = {}, {}
    def empty(n):
        if n in objs: return objs[n]
        par, at = (nodes[n][0], nodes[n][1].to_translation()) if n in nodes else JOINTS[n]
        e = objs[n] = bpy.data.objects.new(n, None); COL.objects.link(e); e.location = (conv @ Vector(at)) * U
        if n in nodes: e['kelo_move'] = 1
        if par: e.parent = empty(par)
        return e
    for j in list(JOINTS) + list(nodes): empty(j)
    tris = 0
    for (n, slot), o in M.items():
        o.data.transform(S(U) @ conv); o.name = n + '.' + slot; o.parent = objs[n]
        m = mats.get(slot) or bpy.data.materials.new(slot); mats[slot] = m; m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.material_index = 0
        if n in twins: c = bpy.data.objects.new(twins[n] + '.' + slot, o.data); COL.objects.link(c); c.parent = objs[twins[n]]; c.scale = (-1, 1, 1)
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles) * (2 if n in twins else 1); print('KELO_T', n, slot, len(o.data.loop_triangles), len(o.data.vertices))
    path = out or os.path.join(ROOT, 'assets', 'models', 'kelo', 'skins', name + '.glb'); os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.environ.get('KELO_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['KELO_BLEND'])
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_extras=True, export_yup=True, export_texcoords=True, export_normals=True, export_colors=True, export_animations=False)
    pack(path); print('KELO', name, 'triangles', tris, 'meshes', len(M), 'bytes', os.path.getsize(path))

# --- packing: the exporter writes 48 bytes a corner; this writes 20 (KHR_mesh_quantization, read by three.js as it is) ----
def pack(path):
    d = open(path, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]
    size, code = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}, {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
    num = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}; out, views, acc = bytearray(), [], []
    def read(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = num[a['type']]
        return list(struct.unpack_from('<%d%s' % (a['count'] * k, code[a['componentType']]), B, v.get('byteOffset', 0) + a.get('byteOffset', 0))), a, k
    def write(fmt, vals, comp, typ, count, target, extra={}, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': 0, 'target': target, **({'byteStride': stride} if stride else {})}); at = len(out)
        out.extend(struct.pack('<%d%s' % (len(vals), fmt), *vals)); views[-1]['byteLength'] = len(out) - at
        acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': count, 'type': typ, **extra}); return len(acc) - 1
    host = {}
    for nd in J['nodes']:
        if 'mesh' in nd: host.setdefault(nd['mesh'], []).append(nd)
    for mi, me in enumerate(J['meshes']):
        for p in me['primitives']:
            A = p['attributes']; P, a, _ = read(A['POSITION']); c = a['count']
            lo = [min(P[k::3]) for k in range(3)]; hi = [max(P[k::3]) for k in range(3)]; mid = [(x + y) / 2 for x, y in zip(lo, hi)]; ext = max(max(y - x for x, y in zip(lo, hi)) / 2, 1e-6)
            q = [round((P[i] - mid[i % 3]) / ext * 32767) for i in range(len(P))]; q4 = [w for i in range(c) for w in (*q[i * 3:i * 3 + 3], 0)]
            N, _, _ = read(A['NORMAL']); n4 = [w for i in range(c) for w in (*[max(-127, min(127, round(x * 127))) for x in N[i * 3:i * 3 + 3]], 0)]
            new = {'POSITION': write('h', q4, 5122, 'VEC3', c, 34962, {'normalized': True, 'min': [min(q[k::3]) for k in range(3)], 'max': [max(q[k::3]) for k in range(3)]}, 8),
                   'NORMAL': write('b', n4, 5120, 'VEC3', c, 34962, {'normalized': True}, 4)}
            if 'TEXCOORD_0' in A: uv, _, _ = read(A['TEXCOORD_0']); new['TEXCOORD_0'] = write('h', [max(-32767, min(32767, round(x / 4 * 32767))) for x in uv], 5122, 'VEC2', c, 34962, {'normalized': True})      # (a quarter of its size: up to 4)
            if 'COLOR_0' in A:
                C, ca, k = read(A['COLOR_0']); top = {5121: 255, 5123: 65535, 5126: 1}[ca['componentType']]
                new['COLOR_0'] = write('B', [round(C[i * k + j] / top * 255) if j < 3 else 255 for i in range(c) for j in range(4)], 5121, 'VEC4', c, 34962, {'normalized': True})
            I, _, _ = read(p['indices']); p['attributes'] = new; p['indices'] = write('H' if c < 65536 else 'I', I, 5123 if c < 65536 else 5125, 'SCALAR', len(I), 34963)
            assert len(me['primitives']) == 1
            for nd in host[mi]: m = -1 if 'scale' in nd else 1; nd.pop('rotation', None); assert 'translation' not in nd; nd['translation'] = [m * mid[0], mid[1], mid[2]]; nd['scale'] = [m * ext, ext, ext]
    J.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(out)}], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    J['materials'] = [{'name': m['name']} for m in J['materials']]      # (the game gives him his materials)
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); out += b'\0' * (-len(out) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)
