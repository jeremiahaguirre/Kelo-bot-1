# One room's light (Cycles) and its one model: ROOM=<name in bakedrooms.py, great> RAW=<folder, plib.py out()> OIDN=<lib> [SIZE=2048 SPP=96 LOOK=<dir>] blender -b --python bake.py
# Out: assets/models/la-penthouse/<room>.glb, -day.webp, -night.webp, -round-day.webp, -round-night.webp. Steps: .claude/plans/la-realism.md
import os, sys, math, json, re, glob
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'bake')]
import bpy, bmesh
from mathutils import Matrix, Vector
from roombake import *
RAW = os.environ['RAW']; SIZE = int(os.environ.get('SIZE', 2048)); SPP = int(os.environ.get('SPP', 96)); OUT = os.path.join(ROOT, 'assets/models/la-penthouse'); LOOKDIR = os.environ.get('LOOK'); ROOM = os.environ.get('ROOM', 'great')
from bakedrooms import ROOMS, beside
R_ = ROOMS[ROOM]
LOOKS = json.loads(re.search(r'/\*looks\*/(.*?)/\*end\*/', open(os.path.join(ROOT, 'js/lapenthousebaked.js')).read(), re.S).group(1))
from plib import COL   # (resets the scene)
lin1 = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
rgb = lambda h: [lin1((int(h[1:], 16) >> s & 255) / 255) for s in (16, 8, 0)] if isinstance(h, str) else [lin1((h >> s & 255) / 255) for s in (16, 8, 0)]
sc = bpy.context.scene
GLOW, NOLIGHT = ('led', 'shade', 'bulb', 'opal', 'striplight', 'downlight'), ('glass', 'lava', 'screen', 'screentwo', 'water', 'crystal')
def paints(k): return k not in LOOKS and k not in NOLIGHT and not k.startswith('art')

# --- gather the pieces ---
P = []
for f in R_['models']:
    if not os.path.exists(os.path.join(RAW, f'{f}.{ROOM}.blend')): say('nothing of it in', f); continue
    with bpy.data.libraries.load(os.path.join(RAW, f'{f}.{ROOM}.blend')) as (src, dst): dst.objects = src.objects
    for o in dst.objects: sc.collection.objects.link(o); P.append(o)
bpy.context.view_layer.update(); say('pieces', len(P))
def what(o): return o.data.materials[0].name.split('.')[0][3:]
PART, OTHER = R_['part'], R_['other']
for o in P: o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)

# --- materials: one for each part and surface ---
SCANS = os.path.join(ROOT, 'assets/textures/scans'); mats = {}
def look_nodes(m, k):
    """The surface as the light sees it: its picture's colour, its tint, its roughness."""
    m.use_nodes = True; N = m.node_tree; p = N.nodes['Principled BSDF']; L = LOOKS.get(k)
    if k in ('glass', 'crystal'): N.nodes.remove(p); t = N.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.86, .89, .88, 1); N.links.new(t.outputs[0], N.nodes['Material Output'].inputs[0]); return
    if not L or k == 'paint': p.inputs['Base Color'].default_value = (*rgb(COL.get(k, 0xc8bfae)), 1); p.inputs['Roughness'].default_value = .55; return
    tint = rgb(L.get('tint', '#ffffff')); p.inputs['Roughness'].default_value = L.get('rough', .6); p.inputs['Metallic'].default_value = L.get('metal', 0); p.inputs['Base Color'].default_value = (*tint, 1)
    if 'scan' in L:
        uv, mp, mx = N.nodes.new('ShaderNodeUVMap'), N.nodes.new('ShaderNodeMapping'), N.nodes.new('ShaderNodeMix'); uv.uv_map = 'UVMap'; w = 16 if L.get('whole') else L.get('wide', 1); w = w if isinstance(w, list) else [w, w]; mp.inputs['Scale'].default_value = (1 / w[0], 1 / w[1], 1); N.links.new(uv.outputs[0], mp.inputs[0])
        def img(s, data):
            q = N.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(f"{SCANS}/{L.get('blend', L['scan'])}_{s}.webp", check_existing=True); N.links.new(mp.outputs[0], q.inputs[0])
            if data: q.image.colorspace_settings.name = 'Non-Color'
            return q
        c, n = img('c', False), img('n', True); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*tint, 1); N.links.new(c.outputs[0], mx.inputs[6]); N.links.new(mx.outputs[2], p.inputs['Base Color'])
        s = N.nodes.new('ShaderNodeSeparateColor'); N.links.new(n.outputs[0], s.inputs[0]); N.links.new(s.outputs[2], p.inputs['Roughness'])
        if os.environ.get('LOOK'): b, q = N.nodes.new('ShaderNodeCombineColor'), N.nodes.new('ShaderNodeNormalMap'); N.links.new(s.outputs[0], b.inputs[0]); N.links.new(s.outputs[1], b.inputs[1]); b.inputs[2].default_value = 1; q.uv_map = 'UVMap'; q.inputs[0].default_value = L.get('bump', 1); N.links.new(b.outputs[0], q.inputs['Color']); N.links.new(q.outputs[0], p.inputs['Normal'])
    if k == 'curtain':   # (linen before a window: some of the day comes through it, or its side to the room was brown)
        q, h = N.nodes.new('ShaderNodeBsdfTranslucent'), N.nodes.new('ShaderNodeMixShader'); h.inputs[0].default_value = .35; c_ = p.inputs['Base Color'].links; N.links.new(c_[0].from_socket, q.inputs[0]) if c_ else None; N.links.new(p.outputs[0], h.inputs[1]); N.links.new(q.outputs[0], h.inputs[2]); N.links.new(h.outputs[0], N.nodes['Material Output'].inputs[0])
    if k == 'sheer': p.inputs['Alpha'].default_value = L['opacity']
    if 'night' in L: p.inputs['Emission Color'].default_value = (*rgb(L['night']), 1); p.inputs['Emission Strength'].default_value = 0
def mat(part, k):
    n = f'{part}|{k}'
    if n not in mats: mats[n] = bpy.data.materials.new(n); look_nodes(mats[n], k)
    return mats[n]
lamps = []; J = {}
for o in P:
    k = what(o); part = o.get('part', OTHER); part = PART.get(part, part); me = o.data
    if k == 'downlight': v = [q.co for q in me.vertices]; lamps.append(sum(v, Vector()) / len(v))
    if k == 'cushion': k = 'linen'
    if paints(k):   # (things of one even colour: one surface, their colours on their points)
        c = rgb(COL.get(k, 0xc8bfae)); a = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER') if 0 else me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', [*c, 1] * len(me.loops)); o['own'] = k; part2 = part
        m = mat(part, 'paint'); N = m.node_tree
        if 'Col' not in N.nodes: q = N.nodes.new('ShaderNodeVertexColor'); q.name = 'Col'; q.layer_name = 'Col'; N.links.new(q.outputs[0], N.nodes['Principled BSDF'].inputs['Base Color'])
        k = 'paint'
    if k == 'viola' and 'UVMap' in me.uv_layers: me.uv_layers.remove(me.uv_layers['UVMap'])
    if k == 'viola':   # (the chimney is one large slab as on sheet A-401, its vein falling across it, nowhere the same twice: mirrored it was a kaleidoscope; tables take theirs from where they stand)
        L = me.uv_layers.new(name='UVMap').data
        high = R_.get('chimney') and min(w.co.z for w in me.vertices) > 1.6 and max(w.co.y for w in me.vertices) > -.8   # (the chimney over its mantel)
        for f in me.polygons:
            a = max(range(3), key=lambda i: abs(f.normal[i]))
            for i in f.loop_indices: x, y, z = me.vertices[me.loops[i].vertex_index].co; u, v = ((x, z) if a == 1 else (-y + .9, z) if a == 0 else (x, -y)); u = u - 4.55; L[i].uv = ((u * .62 + 2.5, z * .62 - .93) if high else (u - 3.1, v))   # (three pictures of 3.6 m less than 7.7: over 32 m does not fit into the file)
    elif not (k.startswith('art')): uv0(o)
    me.materials.clear(); me.materials.append(mat(part, k)); o['k'] = k; J.setdefault(part, []).append(o)

say('turned the right way out', sum(outward(o) for o in P if o['k'] == 'books' or (o.get('sheet') and not o.get('open') and o['k'] not in ('curtain', 'sheer'))), 'faces')
# --- the floors: the game lays their boards itself; here one sheet of each takes the light ---
FLOORS = [o for o in P if o['k'] == 'oak']; P = [o for o in P if o['k'] != 'oak']; floors = []
RECTS = R_['floors']
for part, (top, L) in RECTS.items():
    for r in L:
        me = bpy.data.meshes.new('floor'); me.from_pydata([(r[0], -r[3], top), (r[1], -r[3], top), (r[1], -r[2], top), (r[0], -r[2], top)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('floor', me); me.materials.append(mat(part, 'oak')); sc.collection.objects.link(o); o['k'] = 'oak'; uv0(o); floors.append((part, top, [round(q, 4) for q in r], o)); P.append(o)
for o in FLOORS: bpy.data.objects.remove(o)
# --- the light's picture ---
def bury(objs):
    """Faces nobody can see (backs on walls, undersides on floors) are cut away: they would take a third of the picture."""
    from mathutils.bvhtree import BVHTree
    V, F, n = [], [], 0
    OAK = []
    for o in objs: V += [v.co.copy() for v in o.data.vertices]; F += [[i + n for i in f.vertices] for f in o.data.polygons]; n = len(V); OAK += [o['k'] == 'oak'] * len(o.data.polygons)
    B = BVHTree.FromPolygons(V, F); cut = 0; rn = random.Random(1); D = [Vector((math.cos(a) * math.sqrt(1 - h * h), math.sin(a) * math.sqrt(1 - h * h), h)) for a, h in [(i * 2.4, (i + .5) / 14) for i in range(14)]]
    for o in objs:
        me = o.data; bad = []
        if o.get('keep'): continue
        if o['k'] in ('books', 'props', 'glass', 'curtain', 'sheer', 'oak', 'linen', 'bedlinen', 'cognac', 'rustpillow', 'sagepillow', 'linenpillow', 'blackhide', 'boucle', 'sage', 'rustwool', 'sagewool', 'towel', 'navywool', 'charcoal', 'feltwool', 'tobacco', 'cushion'): continue
        slab_ = ROOM != 'great' and o['k'] == 'plaster' and o.get('part') in ('upper', 'roof', 'base')   # (ceilings and what carries the boards: their upper sides are never seen)
        for f in me.polygons:
            if (slab_ and f.normal.z > .9) or f.area < 1e-6: bad.append(f.index); continue
            nn = f.normal; s = nn.orthogonal().normalized(); t = nn.cross(s); pts = [f.center] + ([f.center.lerp(me.vertices[i].co, .8) for i in f.vertices] if f.area > .004 else [])
            if all((h := B.ray_cast(q + nn * .0006, s * d.x + t * d.y + nn * d.z, .06))[0] is not None for q in pts for d in D) or (nn.z > .99 and f.area > .2 and any(o['k'] == 'oak' for o in objs) and all((h := B.ray_cast(q + nn * .0006, nn, .045))[0] is not None and OAK[h[2]] for q in pts)): bad.append(f.index)   # (... or it is the slab right under the boards)
        if bad:
            bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in bad], context='FACES'); bm.to_mesh(me); bm.free(); cut += len(bad)
    say('unseen faces cut', cut, 'of', len(F))
FINE = {'oak': .022, 'plaster': .034, 'viola': .03, 'arabescato': .02, 'curtain': .035, 'sheer': .05, 'zinc': .045, 'walnut': .028, 'oakfront': .028, 'linen': .016, 'bedlinen': .014, 'cognac': .018, 'tobacco': .018, 'cedar': .02, 'towel': .009, 'navywool': .02, 'sagewool': .02, 'rustwool': .02, 'charcoal': .02, 'feltwool': .03, 'mirror': .2, 'rug': .016, 'rugleaf': .016, 'piano': .02, 'props': .025}
NL = [o for o in P if o['k'] in NOLIGHT]; lit = [o for o in P if o['k'] not in NOLIGHT]; bury(lit); lit = [o for o in lit if len(o.data.polygons)]
fine = float(os.environ.get('FINE', 1)) * 2048 / SIZE
while True:
    own, small, A, need = [], [], Atlas(SIZE, 3), {}
    for o in lit:
        k = o['k']; me = o.data; P_ = np.array([v.co for v in me.vertices]); d = np.sort(np.ptp(P_, axis=0)); r = FINE.get(k, .022) * fine; r = min(r, .017 * fine) if k == 'plaster' and d[1] < .85 else r   # (the gallery's edge, the piers, the stair's cheeks: lamps close by; at the walls' coarseness they were blotched)
        if k in ('led', 'bulb', 'striplight', 'downlight', 'opal', 'castgold', 'sheet', 'glazed') or (k == 'brass' and d[2] < .6) or (o.get('own') != 'ivory' and (d[2] < .09 or d[1] < .022 or (d[0] < .008 and k in ('champagne', 'black')) or (d[1] < .05 and d[2] < .5))): small.append(o); continue
        if me.name.startswith('cord'): small.append(o); continue   # (the piping of a cushion)
        own.append(o); A.add(o, r, 'front' if k == 'books' and not o.get('turned') else 'leaves' if o.get('leaves') else 'sheet' if o.get('sheet') and k not in ('lava', 'viola') else 'box')
    for r in A.R: need[r[2]['k']] = need.get(r[2]['k'], 0) + (r[0] + 6) * (r[1] + 6) / SIZE / SIZE
    q = A.pack(); say('fine %.2f' % fine, 'own light', len(own), 'borrowed', len(small), 'sides', len(A.R), 'needs %.2f' % sum(need.values()), 'used', q, sorted(((round(v, 3), k) for k, v in need.items()), reverse=True)[:9])
    if q: break
    fine *= 1.04
if os.environ.get('BIG'):   # (what takes the most of the light picture)
    for r in sorted(A.R, key=lambda r: -r[0] * r[1])[:9]: c = np.array([v.co for v in r[2].data.vertices]); say('BIG', round(r[0]), round(r[1]), r[2]['k'], r[2].get('part'), [round(float(q), 2) for a in range(3) for q in (c[:, a].min(), c[:, a].max())])
    sys.exit(0)
for o in own:   # (a key's front stands right before the black rail, no light reaches it there: it takes its top's)
    if o.get('own') != 'ivory': continue
    me = o.data; U = me.uv_layers['UVLight'].data; top = [f for f in me.polygons if f.normal.z > .9]; t = max(top, key=lambda f: f.area); c = sum((U[i].uv.copy() for i in t.loop_indices), Vector((0, 0))) / len(t.loop_indices)
    for f in me.polygons:
        if f.normal.z <= .9:
            for i in f.loop_indices: U[i].uv = c
THIN = []   # (sheer cloth, each its place in the picture: light goes through it, so its folds have no dark side; the bake knows one side only)
for o in own:
    if o['k'] == 'sheer' and o.get('sheet'): q = np.empty(len(o.data.loops) * 2, 'f'); o.data.uv_layers['UVLight'].data.foreach_get('uv', q); q = q.reshape(-1, 2); THIN.append((q.min(0), q.max(0)))
CLOTH = [(r[5], r[0], r[1]) for r in A.R if r[2]['k'] in ('linen', 'bedlinen', 'cognac', 'tobacco', 'towel', 'navywool', 'sagewool', 'curtain', 'rustpillow', 'sagepillow', 'linenpillow')]
CEIL = [(r[5], r[0], r[1]) for r in A.R if r[2]['k'] == 'plaster' and r[2].data.materials[0].name.startswith('ceiling')]
def lines(a):
    """Bright spots smaller than 35 cm go from the ceiling: every lamp of the line of light touched it and left a bead there. Broad glows stay."""
    k = 4
    for (x, y), w, h in CEIL:
        b = a[y:y + h, x:x + w].copy()
        for f in (np.min, np.max):
            for ax in (0, 1): p = [(0, 0)] * 3; p[ax] = (k, k); q = np.pad(b, p, mode='edge'); b = f(np.stack([q.take(range(i, i + b.shape[ax]), ax) for i in range(2 * k + 1)]), axis=0)
        a[y:y + h, x:x + w] = np.minimum(a[y:y + h, x:x + w], b * 1.02)
    return a
def soft(a):
    """The lamps' light on cushions a little smoothed: what was left of the bake's noise lay on the seats' fronts as patches."""
    for (x, y), w, h in CLOTH:
        b = a[y:y + h, x:x + w].copy()
        for _ in range(3):
            for ax in (0, 1):
                p = [(0, 0)] * 3; p[ax] = (1, 1); q = np.pad(b, p, mode='edge'); n = b.shape[ax]; b = (q.take(range(n), ax) + q.take(range(1, n + 1), ax) * 2 + q.take(range(2, n + 2), ax)) / 4
        a[y:y + h, x:x + w] = b
    return a
BARS = []   # (the frames' bars run through each other: where one lies in another it is dark, and a bar two points wide was black all along its edge)
for o in own:
    if o['k'] == 'zinc':
        q = np.empty(len(o.data.loops) * 2, 'f'); o.data.uv_layers['UVLight'].data.foreach_get('uv', q); q = q.reshape(-1, 2)
        for f in o.data.polygons: t = q[list(f.loop_indices)]; BARS.append((t.min(0), t.max(0)))
def through(a):
    n = len(a)
    for lo, hi in BARS:
        x0, y0 = np.floor(lo * n).astype(int); x1, y1 = np.ceil(hi * n).astype(int); b = a[y0:y1, x0:x1]; l = b.mean(2)
        if l.size < 2: continue
        t = float(np.quantile(l, .8)); low = np.maximum(l, 1e-5); a[y0:y1, x0:x1] = np.where((l < .45 * t)[..., None], np.median(b[l >= t], axis=0) * .6 if (l >= t).any() else b, b)
    for lo, hi in THIN:
        x0, y0 = np.floor(lo * n).astype(int) - 2; x1, y1 = np.ceil(hi * n).astype(int) + 2; b = a[y0:y1, x0:x1]; ax = 1 if y1 - y0 > x1 - x0 else 0; v = np.quantile(b[2:-2, 2:-2], .85, axis=ax, keepdims=True); v = np.concatenate([v.take([0, 0], 1 - ax), v, v.take([-1, -1], 1 - ax)], 1 - ax)
        k = 9; pad = [(0, 0)] * 3; pad[1 - ax] = (k, k); w = np.pad(v, pad, mode='edge'); v = np.stack([w.take(range(i, i + v.shape[1 - ax]), 1 - ax) for i in range(2 * k + 1)]).mean(0); a[y0:y1, x0:x1] = np.broadcast_to(v, b.shape)
    return a
borrow(small, [o for o in own if o['k'] not in ('books', 'props', 'sheer')]); say('borrowed'); P = own + small + NL
def affine(o):
    U = o.data.uv_layers['UVLight'].data; A, b = [], []
    for l in o.data.loops: v = o.data.vertices[l.vertex_index].co; A.append((v.x, -v.y, 1)); b.append(tuple(U[l.index].uv))
    M_, res, *_ = np.linalg.lstsq(np.array(A), np.array(b), rcond=None); assert np.abs(np.array(A) @ M_ - np.array(b)).max() < 1e-4; return [round(float(q), 7) for q in (M_[0][0], M_[1][0], M_[2][0], M_[0][1], M_[1][1], M_[2][1])]
FL = [{'part': p, 'y': round(t, 4), 'rect': r, 'light': affine(o)} for p, t, r, o in floors]
# --- one body for each part and surface; normals from the big faces, sharp where it is (piece by piece this took minutes) ---
sort = {}
for o in P: sort.setdefault(o.data.materials[0].name, []).append(o)
P = []
for n, L in sort.items():
    k = L[0]['k']; o = join(L, n); o['k'] = k; P.append(o); me = o.data
    if k in ('books', 'glass', 'oak'): continue
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(48); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if k in ('walnut', 'oakfront', 'tread', 'viola', 'arabescato', 'black', 'brass', 'bronze', 'steel', 'champagne', 'piano', 'paint', 'plaster', 'zinc'): m = o.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 90; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w')
say('surfaces', len(mats), 'bodies', len(P))

tris = {}
for o in P: k = o.data.materials[0].name; tris[k] = tris.get(k, 0) + sum(len(f.vertices) - 2 for f in o.data.polygons)
say('triangles', sum(tris.values()), sorted(((v, k) for k, v in tris.items()), reverse=True)[:14])
# --- the rest of the house and the terrace: they shade it and throw light back ---
def plain(c): m = bpy.data.materials.new('around'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb(c), 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8; return m
around, NEAR = [], {}; wall_, deck_ = plain(0xe9e3d8), plain(0xcabda8)
def bx(x0, x1, y0, y1, z0, z1, m): me = bpy.data.meshes.new('a'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), -(z0 + z1) / 2 + v.co.y * (z1 - z0), (y0 + y1) / 2 + v.co.z * (y1 - y0)))) for v in bm.verts]; bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('a', me); me.materials.append(m); sc.collection.objects.link(o); around.append(o)
for *b, m in R_['around']: bx(*b, deck_ if m == 'deck' else wall_)
for q in R_.get('near', ()):   # (the rooms it looks into, as plain bodies: they shade it and give its light back)
    for f in ROOMS[q]['models']:
        g = os.path.join(RAW, f'{f}.{q}.blend')
        if not os.path.exists(g): continue
        with bpy.data.libraries.load(g) as (src, dst): dst.objects = src.objects
        for o in dst.objects:
            k = what(o)
            if k in ('glass', 'sheer', 'books', 'props', *GLOW) or len(o.data.polygons) > 4000: bpy.data.objects.remove(o); continue
            o.data.materials.clear(); o.data.materials.append(NEAR.setdefault(k, None) or NEAR.update({k: plain(COL.get(k, 0xc8bfae))}) or NEAR[k]); sc.collection.objects.link(o); around.append(o)
wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; N = wd.node_tree; bg = N.nodes['Background']; g, t, r_ = N.nodes.new('ShaderNodeTexCoord'), N.nodes.new('ShaderNodeSeparateXYZ'), N.nodes.new('ShaderNodeValToRGB'); N.links.new(g.outputs['Generated'], t.inputs[0]); mr = N.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; N.links.new(t.outputs[2], mr.inputs[0]); N.links.new(mr.outputs[0], r_.inputs[0]); N.links.new(r_.outputs[0], bg.inputs[0])
E_ = r_.color_ramp.elements; E_[0].position = .47; E_[0].color = (.20, .18, .145, 1); E_[1].position = .515; E_[1].color = (.92, .95, 1.0, 1); q = E_.new(.7); q.color = (.50, .66, .95, 1); q = E_.new(1); q.color = (.32, .50, .86, 1)   # (hazy at the horizon, blue above, the city and the hills below)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.color = (1, .93, .82); sun.data.angle = .5; d = Vector((.62, .38, -.70)); sun.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(sun)
def lamp(n, at, w, c, r=.03, kind='POINT', cone=70, blend=.7): l = bpy.data.lights.new(n, kind); l.energy = w; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new(n, l); o.location = at; o.visible_camera = False; sc.collection.objects.link(o); (setattr(l, 'spot_size', math.radians(cone)), setattr(l, 'spot_blend', blend)) if kind == 'SPOT' else None; LAMPS.append((l, w)); return o
LAMPS = []; WARM = (1, .88, .72)
for v in lamps: high = v.z > 5; lamp('down', (v.x, v.y, v.z - .02), 62 if high else 22, WARM, .045, 'SPOT', 78 if high else 95)
for (x, y, z), w, r, kind, cone in [g for f in sorted(glob.glob(os.path.join(RAW, 'glows-*.json'))) for g in json.load(open(f)) if beside(R_, *g[0]) <= R_.get('reach', .5)]: lamp('glow', (x, -z, y), w, WARM, r, kind, cone, .6)
for x, y, z, w in R_.get('fires', ()): lamp('hearth', (x, -z, y), w, (1, .42, .14), .22)
for x, y, z in R_.get('arts', ()): lamp('art', (x, -z, y), 6, WARM, .03, 'SPOT', 90)
say('lamps', len(LAMPS))
def shine(day=0, sunny=0, night=0, matt=False):   # (matt: metals taken as matt while their light is measured: bare metal gives back none that counts, and all of it was stored black)
    for n, m in mats.items():
        p = m.node_tree.nodes.get('Principled BSDF')
        if p: p.inputs['Metallic'].default_value = 0 if matt else LOOKS.get(n.split('|')[1], {}).get('metal', 0)
    bg.inputs[1].default_value = day; sun.data.energy = sunny
    for l, w in LAMPS: l.energy = w * night
    for n, m in mats.items():
        k = n.split('|')[1]
        if k in GLOW: e = m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; e.default_value = night * {'led': 5 if LOOKDIR else 0, 'striplight': 10, 'shade': .9, 'bulb': 0, 'opal': 2.2, 'downlight': 2}[k]
SKY, SUN = 5.0, 9.0
def camera(at, to, lens=24, size=(1100, 640), pano=False):
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    A, B = Vector((at[0], -at[2], at[1])), Vector((to[0], -to[2], to[1])); c.location = A; c.rotation_euler = (B - A).to_track_quat('-Z', 'Y').to_euler(); c.data.type = 'PANO' if pano else 'PERSP'; c.data.lens = lens; c.data.clip_start = .02; sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.resolution_percentage = 100
    if pano: setattr(c.data if hasattr(c.data, 'panorama_type') else c.data.cycles, 'panorama_type', 'EQUIRECTANGULAR'); c.rotation_euler = (math.pi / 2, 0, 0)
def picture(spp):
    """What the camera sees, as light (w x h x 3), denoised."""
    cycles(spp, 6); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.view_settings.view_transform = 'Raw'; f = tempfile.mktemp('.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); return denoise(a.reshape(h, w, 4)[..., :3])
def jpg(a, path, ex=1.0):
    v = a[::-1] * ex; v = (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14); v = np.clip(v, 0, 1) ** (1 / 2.2); b = (v * 255).astype('u1'); f = tempfile.mktemp('.raw'); b.tofile(f); subprocess.run(['python3', '-I', '-c', 'import sys;from PIL import Image;f,w,h,p=sys.argv[1:];Image.frombytes("RGB",(int(w),int(h)),open(f,"rb").read()).save(p,quality=90)', f, str(b.shape[1]), str(b.shape[0]), path], check=True, env=_clean_env()); os.remove(f)
from roombake import _clean_env
if LOOKDIR:
    V = R_['views']
    for n in os.environ.get('VIEWS', ','.join(V)).split(','):
        a, b, l = V[n.split('@')[0]]; night = n.endswith('@n'); shine(0 if night else SKY * .55, 0 if night else SUN * .55, 1 if night else 0); camera(a, b, l); jpg(picture(int(os.environ.get('SPP', 24))), f"{LOOKDIR}/{n.replace('@', '-')}.jpg", .8)
    sys.exit(0) if not os.environ.get('BAKE') else None

# --- bake ---

NL = [o for o in P if o['k'] in NOLIGHT]; B = join([o for o in P if o['k'] not in NOLIGHT]); say('one body', len(B.data.polygons), 'faces'); sound(B, SIZE, .010 * fine)
TOP = 28.0   # (a few points right under a lamp are brighter: they are white either way, and the rest keeps its fineness)
def rng(a): return min(TOP, float(np.quantile(a, .9985)) * 1.05)
def half(a): q = SIZE // 3; t = a.reshape(q, 3, q, 3, 3); k = np.array([[1, .5, 0], [0, .5, 1]]); return (np.einsum('aibjc,pi,qj->apbqc', t, k, k) / 2.25).reshape(q * 2, q * 2, 3)   # (the lamps' light is softer: two points for three)
def half2(a): q = SIZE // 4; t = a.reshape(q, 4, q, 4, 3); k = np.array([[1, 1 / 3, 0, 0], [0, 2 / 3, 2 / 3, 0], [0, 0, 1 / 3, 1]]); return (np.einsum('aibjc,pi,qj->apbqc', t, k, k) / (16 / 9)).reshape(q * 3, q * 3, 3)
NOTE = os.path.join(RAW, ROOM + '-note.json')   # (SKIP=1: the light pictures stay as they are, only the rest is made again; good as long as no piece was moved or changed)
if os.environ.get('SKIP'):
    RD, RN = (min(TOP, q) for q in json.load(open(NOTE)))
    if os.environ.get('SKIP') == '2':   # (what is worked over after the bake, once more on the pictures as they lie there)
        for n, R in (('day', RD), ('night', RN)): a = through(np.load(os.path.join(RAW, f'{ROOM}-{n}.npy')).astype('f')); a = soft(lines(a)) if n == 'night' else a; write(a if n == 'day' else half(a) if SIZE % 3 == 0 else half2(a), f'{OUT}/{ROOM}-{n}.webp', R)
else:
    shine(day=SKY, matt=True); day = bake(B, SIZE, SPP); shine(sunny=SUN, matt=True); day = denoise(day + bake(B, SIZE, SPP, ('INDIRECT',))); RD = rng(day); np.save(os.path.join(RAW, ROOM + '-day.npy'), day.astype('f2')); write(through(day), f'{OUT}/{ROOM}-day.webp', RD)
    shine(night=1, matt=True); night = denoise(bake(B, SIZE, SPP)); RN = rng(night); np.save(os.path.join(RAW, ROOM + '-night.npy'), night.astype('f2')); night = soft(lines(through(night))); write(half(night) if SIZE % 3 == 0 else half2(night), f'{OUT}/{ROOM}-night.webp', RN); json.dump([RD, RN], open(NOTE, 'w'))
EYE = R_['eye']; rounds = []
for n, s in (('day', dict(day=SKY, sunny=0)), ('night', dict(night=1))) if not os.environ.get('SKIP') else ():
    shine(**s); camera(EYE, (EYE[0], EYE[1], 0), size=(1024, 512), pano=True); a = picture(48 if SPP > 40 else 16); R = min(24.0, float(np.quantile(a, .999))); rounds.append(R); write(a, f'{OUT}/{ROOM}-round-{n}.webp', R, 90)
B.data.uv_layers.active = B.data.uv_layers['UVMap']
bm = bmesh.new(); bm.from_mesh(B.data); ids = {i for i, s in enumerate(B.material_slots) if s.material.name.endswith('|oak')}; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in ids], context='FACES'); bm.to_mesh(B.data); bm.free()
for o in NL: o.data.uv_layers.new(name='UVLight') if 'UVLight' not in o.data.uv_layers else None
B = join([B] + NL)
if os.environ.get('SKIP'): rounds = json.load(open(os.path.join(RAW, ROOM + '-rounds.json')))
else: json.dump(rounds, open(os.path.join(RAW, ROOM + '-rounds.json'), 'w'))
parts_out(B, f'{OUT}/{ROOM}.glb', ROOT, {'prop': 'la_penthouse_' + ROOM, 'units_per_model': 1.0, 'floors': FL, 'day': round(RD, 4), 'night': round(RN, 4), 'round': [round(q, 4) for q in rounds], 'eye': EYE, 'box': R_['box']})
say('done')
