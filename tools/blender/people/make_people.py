# Kelo-bot-1 — tools/blender/people/make_people.py
# Builds the LA crowd's people: rigged, animated, low-poly adults at real heights, as glTF-Binary files in
# assets/models/people/. Original work, CC0 (assets/LICENSES.md). Rebuild with:
#   blender -b --python tools/blender/people/make_people.py            (all of them)
#   blender -b --python tools/blender/people/make_people.py -- woman-a  (one)
# Each file: one skinned mesh (one material, colours in the vertices), one 17-bone armature and three
# clips: "walk" (one full stride, loops), "idle" (4 s, loops) and "sit" (4 s, loops; on a 0.47 m seat).
# Sizes are metres (Blender units); the game shows them at 1.6 world units a metre (LA_U).
# Body proportions are fractions of standing height H, from the standard anthropometric segment table
# (Drillis & Contini 1966, as given in Winter, "Biomechanics and Motor Control of Human Movement"):
# shoulder 0.818H, chin 0.870H, hip joint 0.530H, knee 0.285H, ankle 0.039H, upper arm 0.186H,
# forearm 0.146H, hand 0.108H, shoulder width 0.259H, hip width 0.191H, foot length 0.152H.
# The walk follows a normal adult gait: ~1.8 steps a second, stance 60 % of the cycle, thigh swing about
# 22 deg forward / 13 deg back, knee up to ~60 deg in swing (Winter; Perry, "Gait Analysis").
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Quaternion, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models', 'people')
FPS = 30
SEAT_H = 0.47           # the LA chairs' seat top (js/lamotors.js intChairLA: 0.75 u above the floor = 0.47 m)

def srgb(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (lin[0], lin[1], lin[2], 1.0)

# The people. H = standing height in metres (all inside 1.55-1.90 m, the adult range Jeremiah asked for).
PEOPLE = [
    dict(name='woman-a', H=1.64, sex='f', skin=0xc68863, top=0xe76f51, bottom=0x2f4b7c, shoes=0xf1f1f1,
         hair=0x2b1b12, hairStyle='ponytail', legs='pants'),
    dict(name='man-a', H=1.78, sex='m', skin=0xe0b394, top=0x1d3557, bottom=0xb59b6d, shoes=0x5a3b22,
         hair=0x5b3a1e, hairStyle='short', legs='pants'),
    dict(name='woman-b', H=1.70, sex='f', skin=0x7a4b2e, top=0xf4c542, bottom=0x1c1c1c, shoes=0x3a2a20,
         hair=0x111111, hairStyle='curly', legs='skirt'),
    dict(name='man-b', H=1.86, sex='m', skin=0x5c3a24, top=0xf3f3f0, bottom=0x3c4048, shoes=0x151515,
         hair=0x121212, hairStyle='short', legs='pants'),
    dict(name='worker', H=1.75, sex='m', skin=0xb5835a, top=0x6b7280, bottom=0x34495e, shoes=0x4a3426,
         hair=0x2a1d14, hairStyle='short', legs='pants', vest=0xff7a1a, hat=0xf2c230),
    dict(name='woman-c', H=1.58, sex='f', skin=0xeac3a6, top=0x9b8ac4, bottom=0x55606e, shoes=0x2b2b2b,
         hair=0xbdbdbd, hairStyle='bun', legs='pants'),
    dict(name='man-c', H=1.69, sex='m', skin=0xa86f48, top=0x2a9d8f, bottom=0x3b5a85, shoes=0xe8e8e8,
         hair=0x1a120c, hairStyle='cap', capColor=0xc0392b, legs='pants'),
    dict(name='woman-d', H=1.67, sex='f', skin=0xd9a07a, top=0x2e7d32, bottom=0xd6c7a1, shoes=0xf5f5f5,
         hair=0x7a4a24, hairStyle='long', legs='shorts'),
    dict(name='man-d', H=1.82, sex='m', skin=0x8d5a3b, top=0x6d3a8c, bottom=0x2c3e50, shoes=0x333333,
         hair=0x000000, hairStyle='bald', legs='pants', sleeves='long'),
    dict(name='woman-e', H=1.61, sex='f', skin=0xf1d0b5, top=0xe11d48, bottom=0x1e293b, shoes=0x7f1d1d,
         hair=0xc89b3c, hairStyle='long', legs='skirt'),
    dict(name='man-e', H=1.73, sex='m', skin=0xe8b898, top=0xf59e0b, bottom=0x1e3a8a, shoes=0xdc2626,
         hair=0x3b2314, hairStyle='short', legs='shorts'),
    dict(name='man-f', H=1.90, sex='m', skin=0x4a2c1a, top=0x1f2937, bottom=0x6b7280, shoes=0x111111,
         hair=0x0b0b0b, hairStyle='curly', legs='pants', sleeves='long'),
]

# ---------------------------------------------------------------------------------------------------------
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.actions, bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.objects):
        for d in list(c):
            c.remove(d)

def skeleton(P):
    """Joint positions (metres, Blender: Z up, the person faces -Y, their left is +X)."""
    H = P['H']; f = P['sex'] == 'f'
    sh = 0.259 * H / 2 * (0.93 if f else 1.0)     # shoulder joint from the middle
    hx = 0.191 * H / 2 * (0.52 if f else 0.48)     # hip joint from the middle
    J = {}
    J['hips'] = Vector((0, 0, 0.500 * H)); J['spine'] = Vector((0, 0, 0.585 * H))
    J['chest'] = Vector((0, 0, 0.690 * H)); J['neck'] = Vector((0, 0, 0.835 * H))
    J['head'] = Vector((0, 0, 0.870 * H)); J['top'] = Vector((0, 0, 1.000 * H))
    ab = math.radians(9)                           # the arms hang a little out from the body at rest
    for s, side in ((1, 'L'), (-1, 'R')):
        S = Vector((s * sh, 0.0, 0.818 * H))
        E = S + Vector((s * math.sin(ab), 0.012 * H, -math.cos(ab))) * 0.186 * H
        W = E + Vector((s * math.sin(ab * 0.6), -0.01 * H, -1)).normalized() * 0.146 * H
        T = W + Vector((s * math.sin(ab * 0.4), -0.005 * H, -1)).normalized() * 0.100 * H
        J['shoulder' + side] = S; J['elbow' + side] = E; J['wrist' + side] = W; J['fingers' + side] = T
        Hp = Vector((s * hx, 0.0, 0.530 * H)); K = Vector((s * hx, -0.006 * H, 0.285 * H))
        A = Vector((s * hx, 0.0, 0.039 * H + 0.006)); To = Vector((s * hx * 1.05, -0.112 * H, 0.012 * H))
        J['hip' + side] = Hp; J['knee' + side] = K; J['ankle' + side] = A; J['toe' + side] = To
    return J

BONES = [  # name, head joint, tail joint, parent
    ('hips', 'hips', 'spine', None), ('spine', 'spine', 'chest', 'hips'), ('chest', 'chest', 'neck', 'spine'),
    ('neck', 'neck', 'head', 'chest'), ('head', 'head', 'top', 'neck'),
]
for sd in 'LR':
    BONES += [('upperarm' + sd, 'shoulder' + sd, 'elbow' + sd, 'chest'), ('forearm' + sd, 'elbow' + sd, 'wrist' + sd, 'upperarm' + sd),
              ('hand' + sd, 'wrist' + sd, 'fingers' + sd, 'forearm' + sd), ('thigh' + sd, 'hip' + sd, 'knee' + sd, 'hips'),
              ('shin' + sd, 'knee' + sd, 'ankle' + sd, 'thigh' + sd), ('foot' + sd, 'ankle' + sd, 'toe' + sd, 'shin' + sd)]

def make_armature(P, J):
    arm = bpy.data.armatures.new(P['name'] + '-rig')
    ob = bpy.data.objects.new(P['name'] + '-rig', arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for n, h, t, par in BONES:
        b = arm.edit_bones.new(n); b.head = J[h]; b.tail = J[t]
        # (rolls do not matter: set_rot turns world-axis angles into each bone's own frame)
        if par: b.parent = eb[par]; b.use_connect = False
        eb[n] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob

# --- the mesh ----------------------------------------------------------------------------------------------
def loft(name, rings, seg=10, cap0=True, cap1=True):
    """A tube through rings: each ring is (centre, half width, half depth[, y offset of the ring]).
    Ring frames follow the chain; the ring's width is along the person's left-right axis."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); loops = []
    n = len(rings)
    for i, r in enumerate(rings):
        c = r[0]
        t = (rings[min(n - 1, i + 1)][0] - rings[max(0, i - 1)][0]).normalized()
        u = Vector((1, 0, 0)); u = (u - t * u.dot(t)).normalized()
        v = t.cross(u).normalized()
        if v.y > 0: v = -v                       # v points to the front (-Y) whichever way the chain runs
        loops.append([bm.verts.new(c + u * math.cos(a) * r[1] + v * math.sin(a) * r[2])
                      for a in [k / seg * 2 * math.pi for k in range(seg)]])
    for i in range(n - 1):
        for k in range(seg):
            j = (k + 1) % seg
            bm.faces.new((loops[i][k], loops[i][j], loops[i + 1][j], loops[i + 1][k]))
    if cap0:
        f = bm.faces.new(list(reversed(loops[0]))); bmesh.ops.poke(bm, faces=[f])
    if cap1:
        f = bm.faces.new(loops[-1]); bmesh.ops.poke(bm, faces=[f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects: o.select_set(o == ob)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

def ellipsoid(name, c, r, seg=12, rings=8):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    for v in bm.verts: v.co = Vector((c.x + v.co.x * r[0], c.y + v.co.y * r[1], c.z + v.co.z * r[2]))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def box(name, c, size, bevel=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((c.x + v.co.x * size[0], c.y + v.co.y * size[1], c.z + v.co.z * size[2]))
    if bevel > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

def frustum(name, c0, r0, c1, r1, seg=12):
    """A tapered tube from c0 (radii r0) to c1 (radii r1), open at both ends (a skirt)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for c, r in ((c0, r0), (c1, r1)):
        rings.append([bm.verts.new((c.x + math.cos(a) * r[0], c.y + math.sin(a) * r[1], c.z)) for a in [i / seg * 2 * math.pi for i in range(seg)]])
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def paint(ob, fn):
    """Vertex colours (linear): each face takes fn(its centre) -> rgba, so clothes have clean edges."""
    me = ob.data
    if 'Col' not in me.color_attributes: me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    ca = me.color_attributes['Col']
    for poly in me.polygons:
        col = fn(poly.center)
        for li in poly.loop_indices:
            ca.data[li].color = col

def seg_dist(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
    return (p - (a + ab * t)).length

def weigh(ob, rig, names, fixed=None):
    """Skin weights: each vertex to its two nearest bones of this part (inverse 4th power of distance)."""
    bones = {n: (rig.data.bones[n].head_local.copy(), rig.data.bones[n].tail_local.copy()) for n in names}
    groups = {n: ob.vertex_groups.new(name=n) for n in names}
    for v in ob.data.vertices:
        if fixed:
            groups[fixed].add([v.index], 1.0, 'REPLACE'); continue
        ds = sorted(((seg_dist(v.co, *bones[n]), n) for n in names))[:2]
        ws = [1.0 / (d ** 4 + 1e-9) for d, _ in ds]; s = sum(ws)
        for (d, n), w in zip(ds, ws):
            groups[n].add([v.index], w / s, 'REPLACE')

def build_body(P, J, rig):
    H = P['H']; f = P['sex'] == 'f'
    skin, top, bottom, shoes, hair = (srgb(P[k]) for k in ('skin', 'top', 'bottom', 'shoes', 'hair'))
    parts = []
    # torso, crotch to the base of the skull: (height, half width, half depth, forward shift) as fractions of H
    # (hip breadth 0.191H, waist ~0.15H, chest breadth ~0.175H, chest depth ~0.12H; women a little wider
    # at the hips and narrower at the waist and shoulders)
    T = [(0.470, 0.070, 0.050, 0.000), (0.500, 0.092, 0.060, 0.000), (0.530, 0.097, 0.062, 0.000),
         (0.575, 0.090, 0.058, -0.002), (0.620, 0.078, 0.054, -0.004), (0.670, 0.084, 0.058, -0.006),
         (0.720, 0.092, 0.064, -0.008), (0.765, 0.099, 0.060, -0.006), (0.792, 0.113, 0.050, -0.003),
         (0.812, 0.117, 0.040, -0.001),   # the shoulders, out into the arms (the chest ended at 0.095, the arm began at 0.106: a clear gap)
         (0.826, 0.088, 0.036, 0.000), (0.842, 0.034, 0.032, -0.002), (0.875, 0.028, 0.030, -0.004)]
    fw = {0.500: 1.06, 0.530: 1.08, 0.575: 1.06, 0.620: 0.92, 0.670: 0.94, 0.720: 0.95, 0.765: 0.94, 0.792: 0.94, 0.812: 0.94, 0.826: 0.92}
    rings = []
    for z, hw, hd, dy in T:
        k = fw.get(z, 1.0) if f else 1.0
        dd = 1.06 if (f and z == 0.720) else 1.0
        rings.append((Vector((0, dy * H, z * H)), hw * H * k, hd * H * dd))
    torso = loft('torso', rings, seg=12)
    neck_z = 0.832 * H
    vest = P.get('vest')
    def torso_col(v):
        if v.z > neck_z: return skin
        if v.z < (0.580 if P['legs'] == 'skirt' else 0.540) * H: return bottom
        if vest and 0.56 * H < v.z < 0.81 * H and (v.y < -0.015 * H or v.y > 0.01 * H): return srgb(vest)
        return top
    paint(torso, torso_col); weigh(torso, rig, ['hips', 'spine', 'chest', 'neck', 'head'])
    parts.append(torso)
    # arms: shoulder ball to the fingertips; the hand flat (palm to the thigh)
    for sd in 'LR':
        s = 1 if sd == 'L' else -1
        S, E, Wr, Tp = J['shoulder' + sd], J['elbow' + sd], J['wrist' + sd], J['fingers' + sd]
        u, fo, h = (E - S), (Wr - E), (Tp - Wr)
        ar = [(S + Vector((-s * 0.010 * H, 0, 0.016 * H)), 0.014 * H, 0.016 * H), (S + Vector((-s * 0.003 * H, 0, 0.006 * H)), 0.029 * H, 0.031 * H),
              (S + u * 0.25, 0.032 * H, 0.031 * H), (S + u * 0.6, 0.028 * H, 0.028 * H), (E, 0.023 * H, 0.024 * H),
              (E + fo * 0.3, 0.024 * H, 0.025 * H), (E + fo * 0.75, 0.019 * H, 0.018 * H), (Wr, 0.015 * H, 0.012 * H),
              (Wr + h * 0.15, 0.010 * H, 0.022 * H), (Wr + h * 0.55, 0.010 * H, 0.024 * H), (Wr + h * 0.85, 0.008 * H, 0.016 * H),
              (Tp, 0.004 * H, 0.006 * H)]
        a = loft('arm' + sd, ar, seg=10)
        sl = P.get('sleeves') or ('long' if P['name'] == 'man-b' else 'cap' if (P['sex'] == 'f' or P['name'] == 'man-c') else 'tee')
        if sl == 'long': sleeve = Wr.z + 0.01 * H                    # long sleeves (a dress shirt, a hoodie)
        elif sl == 'cap': sleeve = S.z - 0.07 * H
        else: sleeve = S.z - 0.11 * H
        tcol = srgb(vest) if (vest and False) else top
        paint(a, lambda v, sz=sleeve: tcol if v.z > sz else skin)
        weigh(a, rig, ['chest', 'upperarm' + sd, 'forearm' + sd, 'hand' + sd])
        parts.append(a)
    # legs: from inside the pelvis to the ankle (inside the shoe); trousers, or bare legs below a skirt
    for sd in 'LR':
        s = 1 if sd == 'L' else -1
        Hp, K, A = J['hip' + sd], J['knee' + sd], J['ankle' + sd]
        th, sh = (Hp - K), (K - A)
        k = 1.05 if f else 1.0
        lr = [(Hp + Vector((-s * 0.012 * H, 0, 0.035 * H)), 0.040 * H * k, 0.040 * H), (Hp + Vector((0, 0, -0.03 * H)), 0.057 * H * k, 0.056 * H),
              (K + th * 0.6, 0.051 * H * k, 0.052 * H), (K + th * 0.25, 0.042 * H * k, 0.042 * H), (K, 0.034 * H, 0.035 * H),
              (A + sh * 0.7, 0.036 * H, 0.040 * H), (A + sh * 0.4, 0.028 * H, 0.030 * H), (A + sh * 0.12, 0.020 * H, 0.022 * H),
              (A + Vector((0, 0, -0.004 * H)), 0.018 * H, 0.020 * H)]
        if P['legs'] == 'pants':  # trouser legs are a little looser than the leg and stop on the shoe
            lr = [(c, w * 1.06, d * 1.06) if c.z < K.z else (c, w, d) for c, w, d in lr]
        l = loft('leg' + sd, lr, seg=10)
        if P['legs'] == 'skirt': paint(l, lambda v: bottom if v.z > 0.42 * H else skin)
        elif P['legs'] == 'shorts': paint(l, lambda v: bottom if v.z > 0.36 * H else skin)   # shorts to just above the knee
        else: paint(l, lambda v: bottom)
        weigh(l, rig, ['hips', 'thigh' + sd, 'shin' + sd, 'foot' + sd])
        parts.append(l)
        # the shoe: heel under the ankle, toe forward (foot length 0.152H)
        Lf = 0.152 * H
        sh_ = box('shoe' + sd, Vector((A.x, A.y - Lf * 0.27, 0.024 * H)), (0.060 * H, Lf, 0.048 * H), bevel=0.010)
        paint(sh_, lambda v: shoes if v.z > 0.010 else srgb(0x2a2a2a))
        weigh(sh_, rig, ['foot' + sd], fixed='foot' + sd)
        parts.append(sh_)
    if P['legs'] == 'skirt':
        sk = loft('skirt', [(Vector((0, 0, 0.585 * H)), 0.098 * H, 0.064 * H), (Vector((0, 0, 0.53 * H)), 0.107 * H, 0.070 * H),
                            (Vector((0, -0.004 * H, 0.45 * H)), 0.118 * H, 0.084 * H), (Vector((0, -0.008 * H, 0.38 * H)), 0.128 * H, 0.098 * H)],
                  seg=14, cap0=False, cap1=False)
        paint(sk, lambda v: bottom)
        weigh(sk, rig, ['hips', 'thighL', 'thighR'])
        parts.append(sk)
    # head: skull, face, nose, ears, eyes
    hc = Vector((0, -0.004 * H, 0.935 * H))
    hd = ellipsoid('head', hc, (0.044 * H, 0.055 * H, 0.064 * H), 14, 10)
    paint(hd, lambda v: skin); weigh(hd, rig, ['head'], fixed='head'); parts.append(hd)
    nose = ellipsoid('nose', hc + Vector((0, -0.054 * H, -0.012 * H)), (0.007 * H, 0.009 * H, 0.012 * H), 6, 4)
    paint(nose, lambda v: skin); weigh(nose, rig, ['head'], fixed='head'); parts.append(nose)
    # (a face to be read from ten metres on every skin: whites round the eyes, brows, a mouth. A dark dot on a dark face was the back of a head)
    lips, rose = [0.55 * a + 0.45 * b for a, b in zip(skin, srgb(0xa8504c))], srgb(0xe6e1d6)
    mouth = ellipsoid('mouth', hc + Vector((0, -0.0460 * H, -0.030 * H)), (0.0135 * H, 0.0050 * H, 0.0042 * H), 8, 4)
    paint(mouth, lambda v: tuple(lips)); weigh(mouth, rig, ['head'], fixed='head'); parts.append(mouth)
    for s in (1, -1):
        w = ellipsoid('white', hc + Vector((s * 0.0175 * H, -0.0475 * H, 0.001 * H)), (0.0098 * H, 0.0048 * H, 0.0062 * H), 8, 5)
        paint(w, lambda v: rose); weigh(w, rig, ['head'], fixed='head'); parts.append(w)
        e = ellipsoid('eye', hc + Vector((s * 0.0170 * H, -0.0512 * H, 0.001 * H)), (0.0050 * H, 0.0028 * H, 0.0052 * H), 6, 4)
        # (eyes darker than any outfit colour: js/lacrowd.js recolours clothes by their colour)
        paint(e, lambda v: srgb(0x0a0a0a)); weigh(e, rig, ['head'], fixed='head'); parts.append(e)
        br = ellipsoid('brow', hc + Vector((s * 0.0180 * H, -0.0485 * H, 0.0120 * H)), (0.0110 * H, 0.0050 * H, 0.0022 * H), 6, 4)
        paint(br, lambda v: hair); weigh(br, rig, ['head'], fixed='head'); parts.append(br)
        ear = ellipsoid('ear', hc + Vector((s * 0.044 * H, 0.002 * H, 0.0)), (0.005 * H, 0.010 * H, 0.016 * H), 6, 4)
        paint(ear, lambda v: skin); weigh(ear, rig, ['head'], fixed='head'); parts.append(ear)
    # hair
    st = P['hairStyle']
    if st in ('short', 'cap', 'bun', 'ponytail', 'curly', 'long'):
        grow = {'short': 1.06, 'cap': 1.05, 'bun': 1.07, 'ponytail': 1.07, 'curly': 1.22, 'long': 1.08}[st]
        hr = ellipsoid('hair', hc + Vector((0, 0.006 * H, 0.010 * H)), (0.046 * H * grow, 0.057 * H * grow, 0.062 * H * (1.08 if st == 'curly' else 1.0)), 14, 9)
        # only the top and back: drop the face side below the brow
        bm = bmesh.new(); bm.from_mesh(hr.data)
        cut = [v for v in bm.verts if (v.co.z < hc.z + 0.012 * H and v.co.y < hc.y - 0.01 * H) or v.co.z < hc.z - (0.045 if st != 'short' else 0.030) * H]
        bmesh.ops.delete(bm, geom=cut, context='VERTS'); bm.to_mesh(hr.data); bm.free()
        paint(hr, lambda v: hair); weigh(hr, rig, ['head'], fixed='head'); parts.append(hr)
        if st == 'bun':
            b = ellipsoid('bun', hc + Vector((0, 0.050 * H, 0.040 * H)), (0.024 * H, 0.022 * H, 0.022 * H), 8, 6)
            paint(b, lambda v: hair); weigh(b, rig, ['head'], fixed='head'); parts.append(b)
        if st == 'long':  # hair down the back to the shoulders
            b = ellipsoid('long', hc + Vector((0, 0.030 * H, -0.050 * H)), (0.046 * H, 0.030 * H, 0.070 * H), 10, 7)
            paint(b, lambda v: hair); weigh(b, rig, ['head'], fixed='head'); parts.append(b)
        if st == 'ponytail':
            b = ellipsoid('tail', hc + Vector((0, 0.064 * H, -0.030 * H)), (0.016 * H, 0.016 * H, 0.050 * H), 8, 6)
            paint(b, lambda v: hair); weigh(b, rig, ['head'], fixed='head'); parts.append(b)
    if st == 'cap' or P.get('hat'):
        col = srgb(P.get('hat') or P.get('capColor'))
        r = 1.13 if P.get('hat') else 1.09
        cp = ellipsoid('cap', hc + Vector((0, 0.002 * H, 0.016 * H)), (0.046 * H * r, 0.057 * H * r, 0.058 * H * r), 14, 8)
        bm = bmesh.new(); bm.from_mesh(cp.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < hc.z + 0.012 * H], context='VERTS'); bm.to_mesh(cp.data); bm.free()
        paint(cp, lambda v: col); weigh(cp, rig, ['head'], fixed='head'); parts.append(cp)
        brim = box('brim', hc + Vector((0, -0.055 * H if not P.get('hat') else 0, 0.016 * H)),
                   (0.08 * H, 0.06 * H, 0.004 * H) if not P.get('hat') else (0.12 * H, 0.14 * H, 0.004 * H))
        paint(brim, lambda v: col); weigh(brim, rig, ['head'], fixed='head'); parts.append(brim)
    # join into one mesh, one material
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    body = torso; body.name = P['name']; body.data.name = P['name']
    mat = bpy.data.materials.new(P['name'] + '-mat'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.82
    body.data.materials.clear(); body.data.materials.append(mat)
    mod = body.modifiers.new('rig', 'ARMATURE'); mod.object = rig
    body.parent = rig
    return body

# --- the clips ---------------------------------------------------------------------------------------------
def rest_rot(rig, n):
    return rig.data.bones[n].matrix_local.to_3x3().to_quaternion()

def set_rot(rig, n, ex=0.0, ey=0.0, ez=0.0):
    """Rotate bone n by world-axis angles (X: left-right, + bends a leg back; Y; Z: turn), carried by its parent."""
    q = Euler((ex, ey, ez), 'XYZ').to_quaternion()
    r = rest_rot(rig, n)
    pb = rig.pose.bones[n]; pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = r.inverted() @ q @ r

def set_loc(rig, n, d):
    r = rig.data.bones[n].matrix_local.to_3x3()
    rig.pose.bones[n].location = r.inverted() @ d

def leg_fk(J, sd, a, k):
    """Ankle (y, z) relative to the hip joint for thigh angle a and knee bend k (sagittal plane)."""
    Lt = (J['knee' + sd] - J['hip' + sd]).length; Ls = (J['ankle' + sd] - J['knee' + sd]).length
    y = Lt * math.sin(a) + Ls * math.sin(a + k); z = -(Lt * math.cos(a) + Ls * math.cos(a + k))
    return y, z

def smooth(t):
    return t * t * (3 - 2 * t)

def gait(ph):
    """(thigh angle, knee bend, ankle) for one leg at gait phase ph (0 = heel strike), radians."""
    A, B = math.radians(22), math.radians(13)
    ph %= 1.0
    if ph < 0.6:  # stance: the thigh sweeps back at an even rate (the foot stays planted)
        t = ph / 0.6
        a = -A + (A + B) * t
        k = math.radians(4 + 14 * math.sin(math.pi * min(1, t / 0.5)) * (1 if t < 0.5 else 0) + (10 * smooth((t - 0.8) / 0.2) if t > 0.8 else 0))
        ank = 0.0
    else:         # swing: the thigh comes forward, the knee folds and straightens
        t = (ph - 0.6) / 0.4
        a = B - (A + B) * smooth(t)
        k = math.radians(14 + 48 * math.sin(math.pi * min(1, t / 0.85)) if t < 0.85 else 4 + 10 * (1 - (t - 0.85) / 0.15))
        ank = math.radians(-8 * math.sin(math.pi * t))
    return a, k, ank

def key_all(rig, frame):
    for pb in rig.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        pb.keyframe_insert('location', frame=frame)

def reset_pose(rig):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Quaternion(); pb.location = Vector(); pb.scale = Vector((1, 1, 1))

def new_action(rig, name):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    rig.animation_data_create(); rig.animation_data.action = act
    return act

ARM_DOWN = math.radians(6)   # arms come in a little from the rest pose when hanging

def make_walk(P, J, rig, T=1.1):
    act = new_action(rig, 'walk'); n = int(round(T * FPS)); H = P['H']
    hipz0 = J['hipL'].z; ha = J['ankleL'].z
    stance_y = []
    for f in range(n + 1):
        ph = f / n
        reset_pose(rig)
        legs = {}
        for sd, off in (('L', 0.0), ('R', 0.5)):
            a, k, ank = gait(ph + off); legs[sd] = (a, k, ank)
            s = 1 if sd == 'L' else -1
            set_rot(rig, 'thigh' + sd, a, 0, 0); set_rot(rig, 'shin' + sd, k, 0, 0)
            # the foot stays flat on the ground in stance (counter the leg), toes up a little in swing
            set_rot(rig, 'foot' + sd, -(a + k) + ank if (ph + off) % 1 < 0.6 else -(a + k) * 0.6 + ank, 0, 0)
            # arms swing opposite the leg on the same side
            set_rot(rig, 'upperarm' + sd, -a * 0.75, s * ARM_DOWN, 0)
            set_rot(rig, 'forearm' + sd, -math.radians(14 + 10 * max(0, -a / math.radians(22))), 0, 0)
        # the pelvis rides at the height the longer (planted) leg allows; it sways over the planted foot
        reach = max(-leg_fk(J, sd, legs[sd][0], legs[sd][1])[1] for sd in 'LR')
        dz = reach + ha - hipz0
        sway = 0.010 * H * math.sin(2 * math.pi * ph + math.pi / 2)
        set_loc(rig, 'hips', Vector((sway, 0, dz)))
        tw = math.radians(5) * math.sin(2 * math.pi * ph)
        set_rot(rig, 'hips', 0, 0, tw)
        set_rot(rig, 'chest', math.radians(-3), 0, -tw * 1.6)
        set_rot(rig, 'head', math.radians(2), 0, tw * 0.6)
        key_all(rig, f)
        al, kl, _ = legs['L']
        if f < n and ph < 0.6: stance_y.append((ph, leg_fk(J, 'L', al, kl)[0]))
    act.frame_range = (0, n)
    # ground speed of the planted foot: how far it travels back under the hip during stance
    (p0, y0), (p1, y1) = stance_y[0], stance_y[-1]
    return (y1 - y0) / ((p1 - p0) * T)

def make_idle(P, J, rig, T=4.0):
    act = new_action(rig, 'idle'); n = int(round(T * FPS)); H = P['H']
    for f in range(0, n + 1, 3):
        ph = f / n; w = 2 * math.pi * ph
        reset_pose(rig)
        set_loc(rig, 'hips', Vector((0.006 * H * math.sin(w), 0, -0.002 * H * (1 - math.cos(2 * w)) / 2)))
        set_rot(rig, 'hips', 0, math.radians(1.5) * math.sin(w), 0)
        for sd in 'LR':
            s = 1 if sd == 'L' else -1
            # the leg away from the weight bends a little at the knee
            bend = math.radians(3 + 3 * (1 + s * math.sin(w)))
            set_rot(rig, 'thigh' + sd, -bend * 0.5, -math.radians(1.5) * math.sin(w), 0)
            set_rot(rig, 'shin' + sd, bend, 0, 0); set_rot(rig, 'foot' + sd, -bend * 0.5, 0, 0)
            set_rot(rig, 'upperarm' + sd, math.radians(2) * math.sin(w + s), s * ARM_DOWN, 0)
            set_rot(rig, 'forearm' + sd, -math.radians(10 + 2 * math.sin(2 * w)), 0, 0)
        set_rot(rig, 'chest', math.radians(1.2) * math.sin(4 * w), 0, 0)       # breathing
        set_rot(rig, 'head', math.radians(3) * math.sin(w * 2 + 1), 0, math.radians(14) * math.sin(w))
        key_all(rig, f)
    act.frame_range = (0, n)

def make_sit(P, J, rig, T=4.0):
    """Seated on a SEAT_H chair (0.41 m deep, back 0.21 m behind its middle): the origin is under the middle of the seat."""
    act = new_action(rig, 'sit'); n = int(round(T * FPS)); H = P['H']
    Lt = (J['kneeL'] - J['hipL']).length; Ls = (J['ankleL'] - J['kneeL']).length; ha = J['ankleL'].z
    hz = SEAT_H + 0.085 * H / 1.75        # hip joint about 9 cm above the seat
    a = math.radians(-86)
    kz = hz - Lt * math.cos(a)
    drop = max(0.0, min(Ls * 0.999, kz - ha))
    shin = -math.acos(drop / Ls)          # the shin leans forward if the knee is low
    k = shin - a
    for f in range(0, n + 1, 4):
        ph = f / n; w = 2 * math.pi * ph
        reset_pose(rig)
        set_loc(rig, 'hips', Vector((0, 0.09, hz - J['hipL'].z)))   # pelvis 9 cm behind the seat's middle, near the back
        set_rot(rig, 'hips', math.radians(-4), 0, 0)
        for sd in 'LR':
            s = 1 if sd == 'L' else -1
            set_rot(rig, 'thigh' + sd, a - math.radians(-4), 0, -s * math.radians(4))
            set_rot(rig, 'shin' + sd, k, 0, 0); set_rot(rig, 'foot' + sd, -(a + k), 0, 0)
            set_rot(rig, 'upperarm' + sd, math.radians(-24), s * ARM_DOWN, -s * math.radians(4))
            set_rot(rig, 'forearm' + sd, math.radians(-52 - 4 * math.sin(w + s)), 0, s * math.radians(10))
        set_rot(rig, 'spine', math.radians(4), 0, 0)
        set_rot(rig, 'chest', math.radians(1.0) * math.sin(4 * w), 0, 0)
        set_rot(rig, 'head', math.radians(2) * math.sin(w), 0, math.radians(10) * math.sin(w + 0.5))
        key_all(rig, f)
    act.frame_range = (0, n)

DRIVE_H = 0.28   # car seat: hip point 0.28 m above the heel/floor (SAE J1100 H30 for sedans is ~0.25-0.30 m)

def make_drive(P, J, rig, T=4.0):
    """At a car's wheel: the origin is on the car floor right under the hip point; legs reach forward to the pedals,
    the back reclined ~20 deg, both hands up on the wheel ahead."""
    act = new_action(rig, 'drive'); n = int(round(T * FPS)); H = P['H']
    Lt = (J['kneeL'] - J['hipL']).length; Ls = (J['ankleL'] - J['kneeL']).length; ha = J['ankleL'].z
    a = math.radians(-100)                # the thigh rises a little toward the knee
    kz = DRIVE_H - Lt * math.cos(a)
    drop = max(0.0, min(Ls * 0.999, kz - ha))
    k = -math.acos(drop / Ls) - a
    def pose(ph, arms):
        w = 2 * math.pi * ph
        reset_pose(rig)
        set_loc(rig, 'hips', Vector((0, 0, DRIVE_H - J['hipL'].z)))
        for sd in 'LR':
            s = 1 if sd == 'L' else -1
            set_rot(rig, 'thigh' + sd, a, 0, -s * math.radians(5))
            set_rot(rig, 'shin' + sd, k, 0, 0); set_rot(rig, 'foot' + sd, -(a + k) - math.radians(15), 0, 0)
            f1, ad, f2 = arms[:3]
            set_rot(rig, 'upperarm' + sd, f1, s * ad, 0)
            set_rot(rig, 'forearm' + sd, f2 - math.radians(1.5) * math.sin(w + s), 0, s * math.radians(14))
        set_rot(rig, 'spine', arms[3], 0, 0)
        set_rot(rig, 'neck', -arms[3] * 0.7, 0, 0)
        set_rot(rig, 'head', math.radians(4), 0, math.radians(6) * math.sin(w))
    # hands on the wheel of LA's coupe (js/lalife.js laKuberCar, measured in the game: its centre 0.53 m ahead of and
    # 0.32 m above the hip joint): each wrist at the rim's 9 / 3 o'clock, 0.12 m out from the middle, found by
    # searching the arm angles and the back's recline (kept between 8 and 25 degrees back)
    target = Vector((0.12, -0.51, DRIVE_H + 0.32))
    def err(arms):
        pose(0, arms); bpy.context.view_layer.update()
        wr = rig.matrix_world @ rig.pose.bones['handL'].head
        return (wr - target).length
    arms = [math.radians(-38), ARM_DOWN, math.radians(-40), math.radians(-20)]
    step = math.radians(8); best = err(arms)
    while step > math.radians(0.25):
        moved = False
        for i in range(4):
            for d in (step, -step):
                t = list(arms); t[i] += d
                if not (math.radians(-25) <= t[3] <= math.radians(-8)) or t[2] > 0: continue
                e = err(t)
                if e < best: best, arms, moved = e, t, True
        if not moved: step /= 2
    print('DRIVE %s wrist off target %.3f m, arms %s' % (P['name'], best, [round(math.degrees(x), 1) for x in arms]))
    for f in range(0, n + 1, 4):
        pose(f / n, arms)
        key_all(rig, f)
    act.frame_range = (0, n)

# --- export ------------------------------------------------------------------------------------------------
def build(P):
    clear()
    bpy.context.scene.render.fps = FPS
    J = skeleton(P)
    rig = make_armature(P, J)
    body = build_body(P, J, rig)
    walk_mps = make_walk(P, J, rig)
    make_idle(P, J, rig); make_sit(P, J, rig); make_drive(P, J, rig)
    rig.animation_data.action = None; reset_pose(rig)
    rig['walkMps'] = round(walk_mps, 4)       # the walk clip's ground speed at normal playback, m/s
    rig['heightM'] = P['H']
    # the clothes' colours as stored in the vertices (linear), so the game can dress each copy differently
    rig['topLin'] = [round(x, 4) for x in srgb(P['top'])[:3]]
    rig['bottomLin'] = [round(x, 4) for x in srgb(P['bottom'])[:3]]
    rig['seatM'] = SEAT_H
    rig['driveHipM'] = DRIVE_H           # the drive clip's hip point above the origin (the car floor)
    tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, P['name'] + '.glb')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_extras=True, export_colors=True,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1,
                              export_optimize_animation_size=True, export_skins=True, export_def_bones=False,
                              export_materials='EXPORT', export_texcoords=False, export_normals=True,
                              export_apply=False, export_yup=True, export_reset_pose_bones=True)
    print('PEOPLE %s H=%.2f tris=%d walkMps=%.3f bytes=%d' % (P['name'], P['H'], tris, walk_mps, os.path.getsize(path)))
    return path

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    done = os.path.join(OUT, 'close')      # (those with a close model have their light one from make_close.py: not drawn over here unless named)
    for P in PEOPLE:
        if P['name'] in argv or (not argv and not os.path.exists(os.path.join(done, P['name'] + '.glb'))):
            build(P)
