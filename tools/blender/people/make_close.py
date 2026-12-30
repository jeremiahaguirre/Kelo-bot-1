# Kelo-bot-1 — tools/blender/people/make_close.py
# LA's people as seen from near (js/lacrowd.js LA_PEOPLE_CLOSE): a real body, face and hands, hung with cloth that lies in folds. Two files a person:
#   assets/models/people/close/<name>.glb   one skinned mesh, one material (a 1024 picture and relief, colours of shirt, trousers and hair in the points)
#   assets/models/people/<name>.glb         the light one seen from far: the same body in 1700 triangles, coloured in its points, with the clips
# Both hang on the same 17 bones; walk, idle, sit and drive are make_people.py's, over joints measured in this body.
# The body, faces, hair, clothes, shoes and their pictures are MakeHuman's (CC0, assets/LICENSES.md), read by mh_data.py from the npm package
# ara3d-data 1.4.0; the shapes, the pose, the cloth, the pictures' joining and the light model are made here:
#   npm pack ara3d-data@1.4.0 && tar xzf ara3d-data-1.4.0.tgz
#   blender -b --python tools/blender/people/make_close.py -- package/assets <out dir> [woman-a]      (needs python3-numpy; about 1 to 2 minutes each)
import bpy, bmesh, sys, os, math, json, numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import mh_data as mh, make_people as MP
argv = sys.argv[sys.argv.index('--') + 1:]; DATA, OUT = os.path.abspath(argv[0]), os.path.abspath(argv[1]); ONLY = argv[2:]
TEX = os.path.join(DATA, 'textures')
srgb = MP.srgb
# who: H, sex, the shapes that make the face and body, what is worn; colours as in make_people.PEOPLE
WHO = {
 'woman-a': dict(sex='female', race='caucasian', skin='skin_young_caucasian_female', outfit='outfit_female_casualsuit01', hair='hair_ponytail01', shoes='shoes_shoes06', shoeTex='outfit_shoes06.jpg', brow='eyebrows_eyebrow006', eye='brown', tint=(0.80, 0.62, 0.52), flare=0.014, growLegs=0.05, growTop=0.09, arm=0.17, armIn=1.0,
    split=lambda u, v: v > 0.5, prop=0.7, shapes={'macrodetails/asian-female-young': 0.3, 'mouth/mouth-angles-up': 0.35, 'nose/nose-volume-decr': 0.3, 'torso/torso-scale-horiz-decr': 0.35}, hairDye='hair_ponytail01_dye.png'),
 'man-a': dict(sex='male', race='caucasian', skin='skin_young_caucasian_male', outfit='outfit_male_casualsuit04', hair='hair_short02', shoes='shoes_shoes01', shoeTex='outfit_shoes01.jpg', brow='eyebrows_eyebrow001', eye='blue', tint=(1.0, 0.93, 0.88),
    split=lambda u, v: v > 0.5, prop=0.6, shapes={'mouth/mouth-angles-up': 0.25, 'torso/torso-scale-horiz-decr': 0.25}, hairDye='hair_short02_dye.png'),
}
MAP = lambda n: ('hips' if n.startswith(('root', 'pelvis', 'spine05', 'spine04')) else 'spine' if n == 'spine03' else 'neck' if n.startswith('neck') else
  'chest' if n.startswith(('spine0', 'breast', 'clavicle', 'shoulder')) else (lambda b, s: {'upperarm': 'upperarm', 'lowerarm': 'forearm', 'wrist': 'hand', 'metacarp': 'hand', 'finger': 'hand', 'upperleg': 'thigh', 'lowerleg': 'shin', 'foot': 'foot', 'toe': 'foot'}[b] + s)(
  next(b for b in ('upperarm', 'lowerarm', 'wrist', 'metacarp', 'finger', 'upperleg', 'lowerleg', 'foot', 'toe') if n.startswith(b)), n[-1]) if n.startswith(('upperarm', 'lowerarm', 'wrist', 'metacarp', 'finger', 'upperleg', 'lowerleg', 'foot', 'toe')) else 'head')

def rot_to(a, b):
    a = Vector(a).normalized(); b = Vector(b).normalized(); return np.array(a.rotation_difference(b).to_matrix())
def about(axis, ang): return np.array(Matrix.Rotation(ang, 3, Vector(axis)))

def pose(H, parts, w):
    """The arms down at his sides, the feet under the hips, the fingers a little bent; everything worn goes with it."""
    B = H.meta['bones']; idx = {b['name']: i for i, b in enumerate(B)}; kids = {}
    for b in B: kids.setdefault(b['parent'], []).append(b['name'])
    J = {b['name']: (H.joint(b['head']), H.joint(b['tail'])) for b in B}
    want = {}
    for s, k in (('L', 1), ('R', -1)):
        want['clavicle.' + s] = ('turn', (0, 0, 1), -k * math.radians(7)); want['shoulder01.' + s] = ('turn', (0, 0, 1), -k * math.radians(9))
        want['upperarm01.' + s] = ('to', 'lowerarm01.' + s, (k * w.get('arm', 0.13), -1, -0.03))
        want['lowerarm01.' + s] = ('to', 'wrist.' + s, (k * 0.06, -1, 0.13))
        want['wrist.' + s] = ('to', 'finger3-1.' + s, (k * 0.02, -1, 0.10))
        want['upperleg01.' + s] = ('to', 'foot.' + s, (k * 0.004, -1, 0.0))
        for f in '2345':
            for seg, a in (('1', 14), ('2', 24), ('3', 16)): want['finger%s-%s.%s' % (f, seg, s)] = ('turn', (0, 0, 1), -k * math.radians(a + (int(f) - 2) * 3))
        want['finger1-1.' + s] = ('turn', (1, 0, 0), math.radians(24)); want['finger1-2.' + s] = ('turn', (0, 0, 1), -k * math.radians(10))
    M = {}
    def go(n, R, T):      # (R, T: where the parent takes a point)
        h = J[n][0]; d = want.get(n)
        if d:
            if d[0] == 'to': q = rot_to(R @ (J[d[1]][0] - h), d[2])
            else: q = about(d[1], d[2])
            hp = R @ h + T; R = q @ R; T = hp - R @ h
        M[n] = (R, T)
        for c in kids.get(n, []): go(c, R, T)
    go('root', np.eye(3), np.zeros(3))
    RR = np.stack([M[b['name']][0] for b in B]); TT = np.stack([M[b['name']][1] for b in B])
    move = lambda V, W: np.einsum('vb,vbi->vi', W, np.einsum('bij,vj->vbi', RR, V) + TT)
    W = H.W / H.W.sum(1, keepdims=True); joints = {n: M[n][0] @ J[n][0] + M[n][1] for n in J}
    tails = {n: M[n][0] @ J[n][1] + M[n][1] for n in J}
    H.P = move(H.V, W)
    for p in parts: p['P'] = move(p['V'], p['W'])
    return joints, tails

def image(name, nc=False):
    im = bpy.data.images.load(os.path.join(TEX, name), check_existing=True)
    if nc: im.colorspace_settings.name = 'Non-Color'
    return im

def mesh(name, P, W, sizes, F, FU, UV, faces, rig, H):
    """One worn thing as an object with its own uvs ('src') and today's 17 bones as weights."""
    st = np.concatenate([[0], np.cumsum(np.asarray(sizes, np.int64))]).astype(int); fs = []; uv = []
    for f in faces:
        c = list(F[st[f]:st[f + 1]]); u = list(FU[st[f]:st[f + 1]])
        if len(c) == 4 and c[3] == c[0]: c.pop(); u.pop()
        if len(set(c)) < 3: continue
        fs.append(c); uv += u
    used = sorted({i for c in fs for i in c}); at = {v: k for k, v in enumerate(used)}
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(P[i]) for i in used], [], [[at[i] for i in c] for c in fs])
    l = me.uv_layers.new(name='src'); l.data.foreach_set('uv', UV[np.array(uv)].astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    names = [b[0] for b in MP.BONES]; S = np.zeros((len(used), len(names))); col = [names.index(MAP(b)) for b in H.bones]
    np.add.at(S.T, np.array(col), W[used].T)
    for k in range(len(names)): ob.vertex_groups.new(name=names[k])
    for i, r in enumerate(S):
        for k in np.argsort(-r)[:4]:
            if r[k] > 0.01: ob.vertex_groups[int(k)].add([i], float(r[k]), 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return ob

def colour(ob, fn):
    MP.paint(ob, fn)

def material(name, tex, ao=0.0, flat=None, alpha=False, normal=None, gain=1.0, nstr=1.0, crisp=0, thick=1.0, bump=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    uv = N('ShaderNodeUVMap'); uv.uv_map = 'src'; out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); em.name = 'em'
    if flat is None: t = N('ShaderNodeTexImage'); t.image = image(tex); L(uv.outputs[0], t.inputs[0]); c = t.outputs[0]
    else: r = N('ShaderNodeRGB'); r.outputs[0].default_value = (flat, flat, flat, 1); c = r.outputs[0]; t = None
    g = N('ShaderNodeVectorMath'); g.operation = 'SCALE'; g.inputs['Scale'].default_value = gain; L(c, g.inputs[0]); c = g.outputs[0]
    if crisp:
        bc = N('ShaderNodeBrightContrast'); bc.inputs['Contrast'].default_value = crisp; bc.inputs['Bright'].default_value = -crisp * 0.12; L(c, bc.inputs[0]); c = bc.outputs[0]
    if ao:
        a = N('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = 0.09; a.samples = 24
        mr = N('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - ao; L(a.outputs['AO'], mr.inputs[0])
        mu = N('ShaderNodeVectorMath'); mu.operation = 'SCALE'; L(c, mu.inputs[0]); L(mr.outputs[0], mu.inputs['Scale']); c = mu.outputs[0]
    L(c, em.inputs[0]); em2 = N('ShaderNodeEmission'); em2.name = 'alpha'
    if alpha:
        mt = N('ShaderNodeMath'); mt.operation = 'MULTIPLY'; mt.use_clamp = True; mt.inputs[1].default_value = thick; L(t.outputs[1], mt.inputs[0]); L(mt.outputs[0], em2.inputs[0])
    else: em2.inputs[0].default_value = (1, 1, 1, 1)
    bs = N('ShaderNodeBsdfPrincipled'); bs.name = 'bs'
    if normal:
        nm = N('ShaderNodeNormalMap'); nm.uv_map = 'src'; nm.inputs[0].default_value = nstr; ni = N('ShaderNodeTexImage'); ni.image = image(normal, True); L(uv.outputs[0], ni.inputs[0]); L(ni.outputs[0], nm.inputs[1]); L(nm.outputs[0], bs.inputs['Normal'])
    if bump:
        bw = N('ShaderNodeRGBToBW'); L(t.outputs[0], bw.inputs[0]); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.004; L(bw.outputs[0], bp.inputs['Height']); L(bp.outputs[0], bs.inputs['Normal'])
    L(em.outputs[0], out.inputs[0]); m['has'] = True
    return m

def use(m, node):
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(nt.nodes[node].outputs[0], out.inputs[0])

def pieces(me):
    par = list(range(len(me.vertices)))
    def root(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for e in me.edges: par[root(e.vertices[0])] = root(e.vertices[1])
    return [root(i) for i in range(len(par))]

def drape(o, body, HH, kind, grow, frames=int(os.environ.get('FR', 24)), stiff=float(os.environ.get('ST', 1))):
    """The garment hung on the body as cloth: gravity pulls it down, the body holds it, and what is too much of it lies in folds.
    Its own points follow; the fine cloth comes back to have its folds baked."""
    me = o.data.copy(); hi = bpy.data.objects.new(o.name + '-cloth', me); bpy.context.scene.collection.objects.link(hi)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2 if len(me.vertices) < 1300 else 1, use_grid_fill=True); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    zs = [v.co.z for v in me.vertices]; top = max(zs); pin = hi.vertex_groups.new(name='pin')
    for v in me.vertices:
        z = v.co.z / HH; h = top / HH - z
        if kind == 'top': w = 1.0 if h < 0.006 else max(0.0, 0.5 - (h - 0.006) * 25)
        else: w = max(0.0, min(1.0, 1.4 - h * 22))
        if w > 0: pin.add([v.index], w, 'REPLACE')
    c = hi.modifiers.new('cloth', 'CLOTH'); q = c.settings; q.vertex_group_mass = 'pin'; q.quality = 6; q.mass = 0.25; q.tension_stiffness = 14 * stiff; q.compression_stiffness = 14 * stiff; q.shear_stiffness = 4 * stiff; q.bending_stiffness = 0.05 if kind == 'top' else 0.3
    q.shrink_min = -grow; q.air_damping = 1.5; k = c.collision_settings; k.collision_quality = 3; k.distance_min = 0.003; k.use_self_collision = False
    c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
    for f in range(1, frames + 1): bpy.context.scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); ev = hi.evaluated_get(dg).to_mesh(); P = [v.co.copy() for v in ev.vertices]
    hi.modifiers.clear()
    for v, p in zip(me.vertices, P): v.co = p
    s = hi.modifiers.new('s', 'SMOOTH'); s.iterations = 1; s.factor = 0.3; MP.apply_all(hi)
    n = len(o.data.vertices); far = max((o.data.vertices[i].co - me.vertices[i].co).length for i in range(n)); print('DRAPE', kind, n, len(me.vertices), 'moved at most %.3f' % far)
    for i in range(n): o.data.vertices[i].co = me.vertices[i].co
    bpy.context.scene.frame_set(1); return hi

def ob_mat(o, p): return o.data.materials[p.material_index].name.split('.')[0]

def split(o):
    """The shirt and the trousers of one outfit, two objects."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    two = [q for q in bpy.context.selected_objects]; return next(q for q in two if q.data.polygons[0].material_index == 0 and q.data.materials[0].name.startswith('tee')), next(q for q in two if q.data.materials[0].name.startswith('jean'))

def fold_map(o, hi, name):
    """The folds of the fine cloth hi (and its weave and seams) as a relief picture over o's own uvs."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = False; sc.cycles.samples = 1; im = bpy.data.images.new(name, 1024, 1024); im.colorspace_settings.name = 'Non-Color'
    m = o.data.materials[0]; own = m.copy(); hi.data.materials.clear(); hi.data.materials.append(own); use(own, 'bs'); use(m, 'bs')
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; o.data.uv_layers.active = o.data.uv_layers['src']
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.03, margin=4); m.node_tree.nodes.remove(t)
    ni = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'normal' in n.image.name); ni.image = im
    next(n for n in m.node_tree.nodes if n.type == 'NORMAL_MAP').inputs[0].default_value = 1.0

def decimate(ob, ratio):
    if ratio >= 1: return
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; MP.apply_all(ob)

def atlas(ob, factor, slot, head=None):
    """A second set of uvs, as in the first but each thing at its own share of the picture."""
    me = ob.data; me.uv_layers.new(name='atlas'); n = len(me.loops); u = np.zeros(n * 2, np.float32); me.uv_layers['src'].data.foreach_get('uv', u); u = u.reshape(-1, 2)
    area = sum(p.area for p in me.polygons); ua = 0
    for p in me.polygons:
        q = u[list(p.loop_indices)]; ua += 0.5 * abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]))
    k = math.sqrt(area / max(ua, 1e-9)) * factor; u = u * k + np.array([slot * 5.0, 0])
    if head:
        for p in me.polygons:
            if p.center.z > head[0]: l = list(p.loop_indices); u[l] = (u[l] - np.array([slot * 5.0, 0])) * head[1] + np.array([slot * 5.0, 6.0])
    me.uv_layers['atlas'].data.foreach_set('uv', u.astype(np.float32).ravel())

def build(name):
    w = WHO[name]; P0 = next(p for p in MP.PEOPLE if p['name'] == name); MP.clear(); bpy.context.scene.render.fps = MP.FPS
    H = mh.Human(DATA); s = w['sex']; big = 0.0
    lean = w.get('lean', 0.5); H.shape('macrodetails/universal-%s-young-averagemuscle-averageweight' % s, 1 - lean); H.shape('macrodetails/universal-%s-young-minmuscle-averageweight' % s, lean); H.shape('macrodetails/%s-%s-young' % (w['race'], s), 1 - sum(v for k, v in w['shapes'].items() if k.startswith('macro')))
    H.shape('macrodetails/proportions/%s-young-averagemuscle-averageweight-idealproportions' % s, w['prop'])
    for k, v in w['shapes'].items(): H.shape(k, v)
    parts = {k: H.wear(f) for k, f in (('outfit', w['outfit']), ('hair', w['hair']), ('shoes', w['shoes']), ('brow', w['brow']), ('lash', 'eyelashes_eyelashes01'), ('eyes', 'eyes_low-poly'))}
    J0, T0 = pose(H, parts.values(), w)
    body = H.a['regions'] < 255; soles = parts['shoes']['P'][:, 1].min(); top = H.P[body][:, 1].max(); k = P0['H'] / (top - soles)
    conv = lambda V: np.stack([V[:, 0], -V[:, 2], V[:, 1] - soles], 1) * k
    one = lambda v: Vector(conv(np.array(v)[None])[0]); HH = P0['H']
    zmid = one((H.P[H.meta['joints']['upperleg01.L____head']].mean(0))).y      # (his middle over the ground between the feet)
    sh = np.array([0, -zmid, 0]); c2 = lambda V: conv(V) + sh; o2 = lambda v: one(v) + Vector(sh)
    J = {'hips': o2(J0['root']), 'spine': o2(J0['spine03']), 'chest': o2(J0['spine02']), 'neck': o2(J0['neck01']), 'head': o2(J0['head']), 'top': Vector((0, 0, HH))}
    J['hips'].z = 0.5 * HH; J['hips'].x = J['hips'].y = 0
    for q in 'LR':
        J['shoulder' + q] = o2(J0['upperarm01.' + q]); J['elbow' + q] = o2(J0['lowerarm01.' + q]); J['wrist' + q] = o2(J0['wrist.' + q]); J['fingers' + q] = o2(T0['finger3-3.' + q])
        J['hip' + q] = o2(J0['upperleg01.' + q]); J['knee' + q] = o2(J0['lowerleg01.' + q]); J['ankle' + q] = o2(J0['foot.' + q]); J['toe' + q] = o2(T0['toe2-3.' + q])
    rig = MP.make_armature(P0, J)
    print('JOINTS', {k: [round(c / HH, 3) for c in v] for k, v in J.items() if not k.endswith('R')})
    hide = set()
    for p in parts.values(): hide |= set(map(int, p['hide']))
    F = H.F
    for _ in range(3):                             # (three rows of skin stay under every edge: the cloth moves, and through the collar he was hollow)
        seen = {int(v) for q in F if not all(int(v) in hide for v in q) for v in q}; hide -= seen
    keep = [i for i in range(len(F)) if all(H.a['regions'][v] < 255 for v in F[i]) and not all(int(v) in hide for v in F[i])]
    sizes = np.full(len(F), 4)
    obs = {'skin': mesh('skin', c2(H.P), H.W / H.W.sum(1, keepdims=True), sizes, F.ravel(), H.FU.ravel(), H.UV, keep, rig, H)}
    for n, p in parts.items(): obs[n] = mesh(n, c2(p['P']), p['W'], p['sizes'], p['F'], p['FU'], p['UV'], range(len(p['sizes'])), rig, H)
    q = obs['shoes'].data; bm = bmesh.new(); bm.from_mesh(q); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > 0.062 * HH], context='FACES'); bm.to_mesh(q); bm.free()
    q = obs['outfit'].data; q.calc_loop_triangles()                                    # (trouser legs a little wider from the knee down)
    for v in q.vertices:
        t = min(1.0, max(0.0, (0.34 - v.co.z / HH) / 0.22))
        if t > 0: v.co += Vector((v.normal.x, v.normal.y, 0)) * w.get('flare', 0.006) * t
    print('TRIS', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in obs.items()})
    # the shirt told from the trousers by where it lies in its picture
    o = obs['outfit']; u = o.data.uv_layers['src'].data; mt = o['name'] if 'name' in o else 0
    ot = w['outfit']; tee = material('tee', None, ao=0.55, flat=0.92, normal=ot + '_normal.jpg'); jean = material('jean', ot + '_dye.jpg', ao=0.55, normal=ot + '_normal.jpg', gain=1.0)
    o.data.materials.append(tee); o.data.materials.append(jean); istop = {}
    piece = pieces(o.data); low = {}
    for v in o.data.vertices: low[piece[v.index]] = min(low.get(piece[v.index], 9), v.co.z)
    for p in o.data.polygons: p.material_index = 0 if low[piece[p.vertices[0]]] > 0.42 * HH else 1
    for n, m in (('skin', material('skin', w['skin'] + '.jpg', ao=0.35, bump=0.25)), ('hair', material('hair', w['hairDye'], alpha=True, ao=0.3, gain=1.25, crisp=0.55, thick=1.5, bump=0.8)), ('shoes', material('shoes', w['shoeTex'], ao=0.3)),
                 ('brow', material('brow', w['brow'] + '.png', alpha=True, thick=2.4, gain=w.get('browGain', 0.8))), ('lash', material('lash', 'eyelashes_eyelashes01.png', alpha=True, thick=1.6)), ('eyes', material('eyes', 'eyes_%s.png' % w['eye']))): obs[n].data.materials.append(m)
    if w.get('cloth', True):
        full = mesh('body', c2(H.P), H.W / H.W.sum(1, keepdims=True), sizes, F.ravel(), H.FU.ravel(), H.UV, [i for i in range(len(F)) if all(H.a['regions'][v] < 255 for v in F[i])], rig, H)
        co = full.modifiers.new('c', 'COLLISION'); full.collision.thickness_outer = 0.002; full.collision.cloth_friction = 8
        tee_, jean_ = split(o); keep_hi = []
        for q, kd, gr in ((jean_, 'legs', float(os.environ.get('GL', w.get('growLegs', 0.05)))), (tee_, 'top', float(os.environ.get('GT', w.get('growTop', 0.12))))):
            hi = drape(q, full, HH, kd, gr); q = q if os.environ.get('TRY') else (decimate(q, 0.8), fold_map(q, hi, name + kd + '-folds'), q)[2]; keep_hi.append(hi)
            if kd == 'legs': hi.modifiers.new('c', 'COLLISION'); hi.collision.thickness_outer = 0.002
        if os.environ.get('TRY'):
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'try-' + name + '-' + os.environ['TRY'] + '.blend')); return
        for q in keep_hi + [full]: bpy.data.objects.remove(q)
        bpy.ops.object.select_all(action='DESELECT'); jean_.select_set(True); tee_.select_set(True); bpy.context.view_layer.objects.active = tee_; bpy.ops.object.join(); o = obs['outfit'] = tee_
    # decimate before the colours (what is small keeps all of it)
    for n, r in w.get('ratio', dict(skin=0.36, hair=0.6, shoes=0.35)).items(): decimate(obs[n], r)
    white = (1, 1, 1, 1); tc, bc, hc = srgb(P0['top']), srgb(P0['bottom']), srgb(P0['hair'])
    ca = obs['outfit'].data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for p in obs['outfit'].data.polygons:
        for li in p.loop_indices: ca.data[li].color = tc if ob_mat(obs['outfit'], p) == 'tee' else bc
    for n in obs:
        if n != 'outfit': colour(obs[n], lambda v, n=n: hc if n == 'hair' else (*w['tint'], 1) if n == 'skin' else white)
    for i, (n, f) in enumerate(dict(skin=1.0, outfit=0.72, hair=1.3, shoes=0.6, brow=2.6, lash=1.6, eyes=2.6).items()): atlas(obs[n], f, i, (J['neck'].z + 0.02, 2.3) if n == 'skin' else None)
    bpy.ops.object.select_all(action='DESELECT')
    for q in obs.values(): q.select_set(True)
    ob = obs['skin']; bpy.context.view_layer.objects.active = ob; bpy.ops.object.join(); ob.name = ob.data.name = name + '-close'
    me = ob.data; me.uv_layers.active = me.uv_layers['atlas']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, merge_overlap=True, margin_method='FRACTION', margin=0.004); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['atlas'].active_render = True
    tris = sum(len(p.vertices) - 2 for p in me.polygons); print('CLOSE', name, 'tris', tris, 'verts', len(me.vertices))
    q = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers['atlas'].data.foreach_get('uv', q); print('UV', q.min(), q.max(), q.std(), [m.name for m in me.materials], [l.name for l in me.uv_layers])
    # bake: colour, see-through, relief
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.cycles.samples = 8; sc.render.bake.margin = 6; imgs = {}
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for what, node, kind, size in (('col', 'em', 'EMIT', 1024), ('alpha', 'alpha', 'EMIT', 1024), ('nor', 'bs', 'NORMAL', 1024)):
        im = imgs[what] = bpy.data.images.new(name + what, size, size, alpha=False, float_buffer=False)
        if what != 'col': im.colorspace_settings.name = 'Non-Color'
        for m in me.materials:
            nt = m.node_tree; use(m, node); t = nt.nodes.get('bake') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'bake'; t.image = im; nt.nodes.active = t
        sc.cycles.samples = 8 if what == 'col' else 1; bpy.ops.object.bake(type=kind)
    a = np.zeros(1024 * 1024 * 4, np.float32); b = a.copy(); imgs['col'].pixels.foreach_get(a); imgs['alpha'].pixels.foreach_get(b); a[3::4] = b[0::4]
    im = bpy.data.images.new(name + '-close', 1024, 1024, alpha=True); im.pixels.foreach_set(a); im.filepath_raw = os.path.join(OUT, name + '-col.png'); im.file_format = 'PNG'; im.save(); im.pack()
    no = imgs['nor']; no.filepath_raw = os.path.join(OUT, name + '-nor.png'); no.file_format = 'PNG'; no.save(); no.pack()
    fin = bpy.data.materials.new(name + '-close'); fin.use_nodes = True; nt = fin.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.78; bs.inputs['Specular IOR Level'].default_value = 0.5
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    nt.links.new(t.outputs[0], mx.inputs[6]); nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], bs.inputs['Base Color']); nt.links.new(t.outputs[1], bs.inputs['Alpha']); fin.blend_method = 'CLIP'; fin.alpha_threshold = 0.4
    n2 = nt.nodes.new('ShaderNodeTexImage'); n2.image = no; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'atlas'; nt.links.new(n2.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
    for p in me.polygons: p.material_index = 0
    me.materials.clear(); me.materials.append(fin); me.uv_layers.remove(me.uv_layers['src'])
    mod = ob.modifiers.new('rig', 'ARMATURE'); mod.object = rig; ob.parent = rig
    MP.ARM_DOWN = math.radians(w.get('armIn', 2.0))     # (they hang as they are: the drawn ones came in 6 degrees from a wider rest)
    walk = MP.make_walk(P0, J, rig); MP.make_idle(P0, J, rig); MP.make_sit(P0, J, rig); MP.make_drive(P0, J, rig)
    rig.animation_data.action = None; MP.reset_pose(rig)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend')); return ob, rig, a, walk, P0

def give(objs, path, **more):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_extras=True, export_colors=True, export_skins=True, export_def_bones=False, export_materials='EXPORT', export_normals=True,
                              export_apply=False, export_yup=True, export_reset_pose_bones=True, **more)
    print('FILE', os.path.basename(path), os.path.getsize(path))

def files(name, ob, rig, pic, walk, P0, light=1700):
    me = ob.data; HH = P0['H']; srgb_ = MP.srgb
    rig['walkMps'] = round(walk, 4); rig['heightM'] = HH; rig['topLin'] = [round(x, 4) for x in srgb_(P0['top'])[:3]]; rig['bottomLin'] = [round(x, 4) for x in srgb_(P0['bottom'])[:3]]; rig['seatM'] = MP.SEAT_H; rig['driveHipM'] = MP.DRIVE_H
    nt = me.materials[0].node_tree; bs = nt.nodes['Principled BSDF']; t = next(n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image.name.endswith('-close')); nt.links.new(t.outputs[0], bs.inputs['Base Color'])
    os.makedirs(os.path.join(OUT, 'close'), exist_ok=True)
    # the shape seen from afar: the same body, few triangles, its colours in its points
    far = ob.copy(); far.data = me.copy(); bpy.context.scene.collection.objects.link(far); far.name = far.data.name = name + '-far'; fm = far.data
    ca = fm.color_attributes['Col'].data; uv = fm.uv_layers['atlas'].data; px = pic.reshape(1024, 1024, 4); flat = [srgb_(P0['top']), srgb_(P0['bottom'])]
    def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    for p in fm.polygons:
        c = np.array(ca[p.loop_indices[0]].color[:3]); 
        if any(np.abs(c - np.array(f[:3])).max() < 1e-3 for f in flat): continue
        q = np.mean([lin(px[min(1023, int(uv[i].uv.y * 1024)), min(1023, int(uv[i].uv.x * 1024)), :3]) for i in p.loop_indices], 0) * c
        for i in p.loop_indices: ca[i].color = (*q, 1)
    fm.uv_layers.remove(fm.uv_layers['atlas']); m = bpy.data.materials.new(name + '-mat'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.82
    vc = m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; m.node_tree.links.new(vc.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); fm.materials.clear(); fm.materials.append(m)
    n = sum(len(p.vertices) - 2 for p in fm.polygons); far.modifiers.remove(far.modifiers['rig']); decimate(far, light / n); md = far.modifiers.new('rig', 'ARMATURE'); md.object = rig
    print('FAR', sum(len(p.vertices) - 2 for p in fm.polygons))
    give([rig, ob], os.path.join(OUT, 'close', name + '.glb'), export_animations=False, export_texcoords=True, export_image_format='WEBP', export_tangents=False)
    mh.pack_glb(os.path.join(OUT, 'close', name + '.glb'))
    give([rig, far], os.path.join(OUT, name + '.glb'), export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True, export_texcoords=False)

for n in WHO:
    if not ONLY or n in ONLY:
        r = build(n)
        if r: files(n, *r)
