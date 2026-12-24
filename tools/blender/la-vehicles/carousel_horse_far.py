# The pier carousel's horse from further off (js/lacoast.js laCarouselCarved): the carved one of carousel_horse.py as ONE skin of few faces, its carving, straps,
# colours and shading baked on to pictures (CC0, own work). Run it after that script:
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/la-vehicles/carousel_horse_far.py   ->  assets/models/la-vehicles/carousel-horse-far.glb
#
# Mid (from about 6 u of the camera), Far (from about 11 u) and Shade, the plain shape that throws the shadow; Block: the step and the rod that stand still, for both. Same frame and size as carousel-horse.glb (metres).
# The pictures, one set each for Mid and Far: colour (brass and trim in their own, coat, hair and cloth white with their shading); mask: red coat, green hair,
# blue cloth (each horse gives them its colour there); normal: red and green the way the surface faces, blue how much of it is brass.
import bpy, bmesh, math, os, sys, json, struct
import numpy as np
from mathutils import Vector as V
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.abspath(os.path.join(HERE, '../../../assets/models/la-vehicles'))
U, PI = 1.6, math.pi; sin, cos = math.sin, math.cos
SIZE = {'Mid': 1024, 'Far': 512, 'Block': 256}; FACES = {'Mid': 2500, 'Far': 820, 'Shade': 200}; SIDES = {'Mid': 8, 'Far': 6, 'Shade': 4}
POLE = (0, -.46/U)                                       # its axis in Blender's frame (x, y); from -.56 to 4.85 u, .061 thick with its twist
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, 'carousel-horse.glb'))
sc = bpy.context.scene
def only(*L):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[-1]
def new(name, me): o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

# --- the carved one, joined, without what stands still ----------------------------------------------------------------------------------------------------
ALL = [o for o in bpy.data.objects if o.type == 'MESH']; high, stands = [[o for o in ALL if (o.data.materials[0].name == 'Still') == k] for k in (False, True)]
for o in ALL: only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def skin_of(voxel, slim):
    """All of it but the pole's shaft as one closed skin."""
    bm = bmesh.new()
    for o in high:
        b = bmesh.new(); b.from_mesh(o.data)
        if o.data.materials[0].name == 'Brass': bmesh.ops.delete(b, geom=[f for f in b.faces if all(math.hypot(v.co.x-POLE[0], v.co.y-POLE[1]) < .066/U for v in f.verts)], context='FACES')
        me = bpy.data.meshes.new('t'); b.to_mesh(me); bm.from_mesh(me); b.free()
    me = bpy.data.meshes.new('skin'); bm.to_mesh(me); o = new('skin', me); only(o)
    # (the file left out what nobody sees, so its locks are open inside: fattened first, made one skin again, then thinned by as much, the gaps are closed)
    for grow in (.010, -.010 - slim):
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True; d = o.modifiers.new('d', 'DISPLACE'); d.strength = grow; d.mid_level = 0
    bpy.ops.object.convert(target='MESH'); return bpy.context.object
def low_of(name):
    o = skin_of(*{'Mid': (.007, 0), 'Far': (.010, 0), 'Shade': (.012, .006)}[name]); q = o.data
    # (a skin over straps and saddle has crumbs inside: only the outer piece is kept, and what is big)
    b = bmesh.new(); b.from_mesh(q); seen, isles = set(), []
    for f in b.faces:
        if f in seen: continue
        st, isle = [f], []; seen.add(f)
        while st:
            g = st.pop(); isle.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in seen: seen.add(h); st.append(h)
        isles.append(isle)
    inside = [i for i in isles if sum(f.calc_area()*f.normal.dot(f.calc_center_median()) for f in i) < 0 or sum(f.calc_area() for f in i) < .002]
    bmesh.ops.delete(b, geom=[f for i in inside for f in i], context='FACES'); b.to_mesh(q); b.free()
    print('SKIN', name, len(q.polygons), 'pieces', len(isles), 'gone', len(inside))
    # (what makes the outline goes last: ears, hoofs, the thin of the legs, bit and stirrups)
    k = o.vertex_groups.new(name='k'); g = lambda c: (c.z*U > 1.12 and -c.y*U < 1.12) or c.z*U < -.52 or (abs(c.x) > .24 and abs(c.y) < .08); [k.add([v.index], .4 if g(v.co) else 1, 'REPLACE') for v in o.data.vertices]
    for _ in range(6):
        o = bpy.context.object; t = sum(len(f.vertices)-2 for f in o.data.polygons)
        if t > FACES[name]*1.03: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = FACES[name]/t; m.use_collapse_triangulate = True; m.vertex_group = 'k'; m.vertex_group_factor = {'Mid': .002, 'Far': .004, 'Shade': 0}[name]; only(o); bpy.ops.object.convert(target='MESH')
    o = bpy.context.object; o.name = name; n = SIDES[name]; b = bmesh.new(); b.from_mesh(o.data); r = (.054 if name == 'Shade' else .061)/U/math.cos(PI/n)**.5
    if name != 'Shade': only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.006, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT'); b.free(); b = bmesh.new(); b.from_mesh(o.data)
    uv = b.loops.layers.uv.verify(); wide = .945
    for f in b.faces:
        f.smooth = True
        for l in f.loops: l[uv].uv = (l[uv].uv.x*wide, l[uv].uv.y)
    lo, hi = -.56/U, 4.85/U; R = [[b.verts.new((POLE[0] + r*math.cos(2*PI*j/n), POLE[1] + r*math.sin(2*PI*j/n), z)) for j in range(n)] for z in (lo, hi)]
    for j in range(n):
        f = b.faces.new((R[0][j], R[0][(j+1) % n], R[1][(j+1) % n], R[1][j])); f.smooth = True
        for l, (a, h) in zip(f.loops, ((j, 0), (j+1, 0), (j+1, 1), (j, 1))): l[uv].uv = (wide + .006 + (1-wide-.010)*a/n, .004 + .992*h)
    bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); b.free(); print('LOW', name, len(o.data.polygons)); return o
low = {n: low_of(n) for n in FACES}
def block():
    b = bmesh.new(); uv = b.loops.layers.uv.new('UV'); g = lambda x, y, z: V((x, -z, y))/U
    def face(P, R): f = b.faces.new([b.verts.new(g(*p)) for p in P]); [setattr(l[uv], 'uv', q) for l, q in zip(f.loops, ((R[0], R[1]), (R[2], R[1]), (R[2], R[3]), (R[0], R[3])))]
    X0, X1, Z0, Z1, H = .62, 1.24, -.52, .38, .3175; row = 0          # LA_HORSE.step; its sides stand back .035 under the lid and over the foot
    a, c, e, h = X0+.035, X1-.035, Z0+.035, Z1-.035
    face([(X0, H, Z1), (X1, H, Z1), (X1, H, Z0), (X0, H, Z0)], (.01, .60, .40, .99))
    for i, (p, q, P, Q) in enumerate((((a, h), (c, h), (X0, Z1), (X1, Z1)), ((c, h), (c, e), (X1, Z1), (X1, Z0)), ((c, e), (a, e), (X1, Z0), (X0, Z0)), ((a, e), (a, h), (X0, Z0), (X0, Z1)))):
        u0, u1 = (.01, .48) if i % 2 == 0 else (.52, .99); v = .01 if i < 2 else .30
        face([(P[0], .255, P[1]), (Q[0], .255, Q[1]), (Q[0], H, Q[1]), (P[0], H, P[1])], (u0, v+.20, u1, v+.26)); face([(p[0], .05, p[1]), (q[0], .05, q[1]), (q[0], .255, q[1]), (p[0], .255, p[1])], (u0, v+.055, u1, v+.19)); face([(P[0], 0, P[1]), (Q[0], 0, Q[1]), (Q[0], .05, Q[1]), (P[0], .05, P[1])], (u0, v, u1, v+.045))
    face([(X0, .05, Z1), (X1, .05, Z1), (X1, .05, Z0), (X0, .05, Z0)], (.42, .60, .60, .99))
    face([(X0, .255, Z0), (X1, .255, Z0), (X1, .255, Z1), (X0, .255, Z1)], (.01, .568, .48, .592))
    for j in range(5):
        (p, q), (P, Q) = [[(.038*cos(t), .46 - .038*sin(t)) for t in (2*PI*(j+k)/5 for k in (0, 1))]]*2; face([(p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], 1.95, q[1]), (p[0], 1.95, p[1])], (.64+.07*j, .60, .70+.07*j, .99))
    D = [(.13*cos(2*PI*j/7), .46 - .13*sin(2*PI*j/7)) for j in range(7)]
    for j in range(7): p, q = D[j], D[(j+1) % 7]; f = b.faces.new([b.verts.new(g(*c)) for c in ((p[0], .012, p[1]), (q[0], .012, q[1]), (0, .075, .46))]); [setattr(l[uv], 'uv', c) for l, c in zip(f.loops, ((.64+.05*j, .572), (.69+.05*j, .572), (.665+.05*j, .592)))]
    bmesh.ops.triangulate(b, faces=b.faces); me = bpy.data.meshes.new('Block'); b.to_mesh(me); print('LOW Block', len(me.polygons)); return new('Block', me)
low['Block'] = block()

# --- the pictures: for each dot the point of the carved one straight under it ------------------------------------------------------------------------------
from mathutils.bvhtree import BVHTree
def carved(objs):
    HP, HF, HN, HC, HM = [], [], [], [], []       # its corners, faces, and at each face's corners: the way it faces, its colour; its material
    for o in objs:
        me = o.data; m = me.materials[0]; at = len(HP); me.calc_loop_triangles(); me.calc_normals_split(); HP += [v.co.copy() for v in me.vertices]; ca = me.color_attributes[0]
        k = np.array((.584, .275, .025) if m.name == 'Brass' else (1, 1, 1))
        for t in me.loop_triangles: HF.append([at+i for i in t.vertices]); HN.append([me.loops[l].normal[:] for l in t.loops]); HC.append([np.array(ca.data[v if ca.domain == 'POINT' else l].color[:3])*k for l, v in zip(t.loops, t.vertices)]); HM.append(['Coat', 'Hair', 'Cloth', 'Trim', 'Brass', 'Still'].index(m.name))
    return BVHTree.FromPolygons(HP, HF), np.array([p[:] for p in HP])[np.array(HF)], np.array(HN), np.array(HC), np.array(HM)
unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def bary(P, T):
    a, b, p = T[:, 1]-T[:, 0], T[:, 2]-T[:, 0], P-T[:, 0]; d = lambda x, y: (x*y).sum(-1); aa, ab, bb, pa, pb = d(a, a), d(a, b), d(b, b), d(p, a), d(p, b); q = np.maximum(aa*bb-ab*ab, 1e-18); v, w = (bb*pa-ab*pb)/q, (aa*pb-ab*pa)/q
    r = np.clip(np.stack([1-v-w, v, w], -1), 0, 1); return r/r.sum(-1, keepdims=True)
def bake(o, of_):
    TREE, HX, HN, HC, HM = of_
    me = o.data; me.calc_tangents(); uv = me.uv_layers.active.data; n = 1024; X, W, T = [], [], []       # (worked out at 1024 and made smaller after)
    for t in me.polygons:
        q = np.array([uv[l].uv[:] for l in t.loop_indices])*n - .5; lo, hi = np.floor(q.min(0)).astype(int), np.ceil(q.max(0)).astype(int); x, y = np.meshgrid(np.arange(lo[0], hi[0]+1), np.arange(lo[1], hi[1]+1)); x, y = x.ravel(), y.ravel()
        a, b = q[1]-q[0], q[2]-q[0]; d = a[0]*b[1]-a[1]*b[0]
        if abs(d) < 1e-9: continue
        v = ((x-q[0, 0])*b[1]-(y-q[0, 1])*b[0])/d; w = (a[0]*(y-q[0, 1])-a[1]*(x-q[0, 0]))/d; e = .5*(abs(a).max()+abs(b).max())/abs(d); ok = (v > -e) & (w > -e) & (v+w < 1+e) & (x >= 0) & (x < n) & (y >= 0) & (y < n)
        X.append(np.stack([x[ok], y[ok]], -1)); W.append(np.stack([1-v[ok]-w[ok], v[ok], w[ok]], -1)); T += [t.index]*int(ok.sum())
    X, W, T = np.concatenate(X), np.concatenate(W), np.array(T); L = np.array([list(t.loop_indices) for t in me.polygons])[T]
    of = lambda f: np.array([f(l) for l in me.loops]); P, N, G, S = of(lambda l: me.vertices[l.vertex_index].co[:]), of(lambda l: l.normal[:]), of(lambda l: l.tangent[:]), of(lambda l: l.bitangent_sign); B = np.cross(N, G)*S[:, None]
    mix = lambda A: (A[L]*W[..., None]).sum(1); p, N, G, B = mix(P), unit(mix(N)), unit(mix(G)), unit(mix(B)); H, F = np.empty_like(p), np.empty(len(p), int); miss = 0
    for i, (a, d) in enumerate(zip(p + N*.045, -N)):
        a, d, best = V(a), V(d), None; at = 0
        for _ in range(8):       # (every face on the way: of those that face out the first within 2 cm of the skin, else the nearest to it; what lies further out is the lock beside it)
            c, q, f, t = TREE.ray_cast(a + d*at, d, .085 - at)
            if c is None: break
            at += t + 1e-5
            if q.dot(d) < -.1 and (best is None or abs(at-.045) < best[0]): best = (abs(at-.045), c, f)
            if best and best[0] < .02: break
        if best is None: c, _, f, _ = TREE.find_nearest(V(p[i])); best = (0, c, f); miss += 1
        H[i] = best[1]; F[i] = best[2]
    w = bary(H, HX[F])[..., None]; hn, hc = unit((HN[F]*w).sum(1)), (HC[F]*w).sum(1); hn = np.where((hn*N).sum(1)[:, None] < .05, N, hn); m = np.linalg.solve(np.stack([G, B, N], -1), hn[..., None])[..., 0]; m = unit(m*np.array([1, 1, 1])); m[m[:, 2] < .05, 2] = .05; m = unit(m)
    out = np.zeros((n, n, 9)); has = np.zeros((n, n), bool); y, x = X[:, 1], X[:, 0]; k = HM[F]; out[y, x] = np.concatenate([hc, np.stack([k == 0, k == 1, k == 2], -1), m[:, :2], (k == 4)[:, None]], 1); has[y, x] = True
    while not has.all():       # (its colours out over the edges, to the last dot: smaller pictures are mixed from these)
        s, c = np.zeros_like(out), np.zeros((n, n)); Z = out*has[..., None]
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s += np.roll(Z, (dy, dx), (0, 1)); c += np.roll(has, (dy, dx), (0, 1))
        new_ = ~has & (c > 0); out[new_] = s[new_]/c[new_][:, None]; has |= new_
    k = n//SIZE[o.name]; out = out.reshape(n//k, k, n//k, k, 9).mean((1, 3)); print('BAKE', o.name, len(p), 'dots, missed', miss, 'filled', has.mean())
    c = out[..., :3]; return np.where(c <= .0031308, c*12.92, 1.055*np.power(np.maximum(c, 1e-6), 1/2.4) - .055), out[..., 3:6], np.concatenate([out[..., 6:8]*.5+.5, out[..., 8:]], -1)
def webp(a, q):
    n = a.shape[0]; im = bpy.data.images.new('o', n, n, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; p = np.ones((n, n, 4), 'f'); p[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(p.ravel()); im.update()
    s = sc.render.image_settings; s.file_format = 'WEBP'; s.quality = q; s.color_mode = 'RGB'; f = os.path.join(bpy.app.tempdir or '/tmp', 'o.webp'); im.save_render(f, scene=sc); d = open(f, 'rb').read(); os.remove(f); return d
sc.view_settings.view_transform = 'Raw'; sc.display_settings.display_device = 'sRGB'
pics = {}; HORSE, STILL = carved(high), carved(stands)
for n in SIZE: pics[n] = [webp(a, q) for a, q in zip(bake(low[n], STILL if n == 'Block' else HORSE), (90, 92, 98))]; print('PICS', n, [len(p)//1024 for p in pics[n]], 'KB')

# --- out: written here, for the pictures' own meaning no exporter knows --------------------------------------------------------------------------------------
D, J = bytearray(), {'asset': {'version': '2.0', 'generator': 'carousel_horse_far.py'}, 'scene': 0, 'scenes': [{'nodes': [0, 1, 2, 3]}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'accessors': [], 'bufferViews': [],
    'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp']}
def view(b, target=None):
    while len(D) % 4: D.append(0)
    J['bufferViews'].append({'buffer': 0, 'byteOffset': len(D), 'byteLength': len(b), **({'target': target} if target else {})}); D.extend(b); return len(J['bufferViews'])-1
def acc(L, kind, f, t, target):
    J['accessors'].append({'bufferView': view(b''.join(struct.pack('<%d%s' % (len(x), f), *x) for x in L), target), 'componentType': t, 'count': len(L), 'type': kind, **({'min': [min(x[k] for x in L) for k in range(3)], 'max': [max(x[k] for x in L) for k in range(3)]} if kind == 'VEC3' and f == 'f' else {})}); return len(J['accessors'])-1
turn = lambda v: (v[0], v[2], -v[1])
for i, (n, o) in enumerate(low.items()):
    me = o.data; full = n in SIZE; (me.calc_tangents() if full else me.calc_normals_split()); uv = me.uv_layers.active.data if full else None; ids, I = {}, []
    for t in me.polygons:
        for l in t.loop_indices:
            q = me.loops[l]; r = lambda v, k: tuple(round(c, k) for c in v)
            key = (r(turn(me.vertices[q.vertex_index].co), 5),) + ((r(turn(q.normal), 3), r((*turn(q.tangent), q.bitangent_sign), 3), r((uv[l].uv.x, 1-uv[l].uv.y), 5)) if full else ()); I.append(ids.setdefault(key, len(ids)))
    K = list(ids); at = {'POSITION': acc([k[0] for k in K], 'VEC3', 'f', 5126, 34962)}
    if full: at.update(NORMAL=acc([k[1] for k in K], 'VEC3', 'f', 5126, 34962), TANGENT=acc([k[2] for k in K], 'VEC4', 'f', 5126, 34962), TEXCOORD_0=acc([k[3] for k in K], 'VEC2', 'f', 5126, 34962))
    P = {'attributes': at, 'indices': acc([(x,) for x in I], 'SCALAR', 'H', 5123, 34963), 'material': i}
    M = {'name': 'Horse' + n, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .5 if n == 'Block' else .38}}
    if full:
        t = []
        for b in pics[n]: J['images'].append({'mimeType': 'image/webp', 'bufferView': view(b)}); J['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(J['images'])-1}}}); t.append(len(J['textures'])-1)
        M['pbrMetallicRoughness'].update(baseColorTexture={'index': t[0]}, metallicRoughnessTexture={'index': t[1]}); M['normalTexture'] = {'index': t[2]}
    J['materials'].append(M); J['meshes'].append({'name': n, 'primitives': [P]}); J['nodes'].append({'name': n, 'mesh': i}); print('OUT', n, len(I)//3, 'faces', len(K), 'corners')
while len(D) % 4: D.append(0)
J['buffers'] = [{'byteLength': len(D)}]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
path = os.path.join(DIR, 'carousel-horse-far.glb'); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(D)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(D), b'BIN\0') + D); print('HORSE FAR', os.path.getsize(path)//1024, 'KB')
