# Light baked in Blender for a room of the game (Cycles, with bounces): .claude/plans/la-realism.md is the recipe.
# Everything of the room is one object while it is baked; each of its materials is named '<part>|<what>'. Layers of texture coordinates:
#   UVMap    real metres on the piece itself, v along its grain (uv0): the game divides by the surface's own size
#   UVLight  the room's one light picture (atlas), no place used twice
# Two pictures: day (sky through the glass and what sun and sky give back; NOT the sun itself, the game's own stays live) and night (its lamps).
# Light is kept as sqrt(light / range) in 8 bits. Original work, CC0.
import bpy, bmesh, math, os, random, subprocess, tempfile, time
import numpy as np
from mathutils import Vector

T0 = time.time()
def say(*a): print('[bake %5.1fs]' % (time.time() - T0), *a, flush=True)

def uv0(o, seed=None):
    """Lay a piece out in metres: the grain (v) runs along its longest side, every piece from another place of the picture."""
    me = o.data
    if 'UVMap' in me.uv_layers or not me.polygons: return
    n = len(me.vertices); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) * np.array(o.scale)
    d = co.max(0) - co.min(0); g = int(np.argmax(d)); rn = random.Random(f'{seed} {float(co.sum()):.3f}')
    off = np.array([rn.uniform(0, 7), rn.uniform(0, 7)])
    m = len(me.polygons); no = np.empty(m * 3, 'f'); me.polygons.foreach_get('normal', no); ax = np.abs(no.reshape(-1, 3)).argmax(1)
    tot = np.empty(m, 'i'); me.polygons.foreach_get('loop_total', tot); la = np.repeat(ax, tot); vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi)
    P = co[vi]; uv = np.empty((len(vi), 2), 'f'); P = P - np.floor(P.min(0)) if np.abs(P).max() > 24 else P   # (places over 32 m do not fit into the game's file)
    for a in range(3):
        s = la == a; r = [i for i in range(3) if i != a]; v = g if g in r else r[1]; u = r[0] if r[0] != v else r[1]
        uv[s, 0] = P[s, u]; uv[s, 1] = P[s, v]
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', (uv + off).ravel().astype('f'))

def join(objs, name='BAKE'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o

class Atlas:
    """The room's light picture, laid out by us: every piece has up to six flat sides, each a rectangle of its own at the fineness asked for (metres a point);
    what is a sheet (a curtain, a shell, a turned body: o['sheet']) lies flat as its own texture does. (Blender's unwrapping broke it into 60000 scraps.)"""
    def __init__(s, size, pad=2): s.size, s.pad, s.R = size, pad, []
    def _loops(s, me): vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); return vi, co.reshape(-1, 3)
    def rect(s, o, loops, uv, fine, least=2):
        lo, hi = uv.min(0), uv.max(0); w, h = np.maximum(np.ceil((hi - lo) / fine), least).astype(int); s.R.append([int(w), int(h), o, loops, (uv - lo) / np.maximum(hi - lo, 1e-6)])
    def add(s, o, fine, how='box'):
        me = o.data; vi, co = s._loops(me); n = len(vi); tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); face = np.repeat(np.arange(len(tot)), tot)
        if 'UVLight' not in me.uv_layers: me.uv_layers.new(name='UVLight', do_init=False)
        if how == 'front':   # (seen from -x; what looks elsewhere takes one point each, or the dark backs are painted over the spines)
            uv = np.stack([-co[vi, 1], co[vi, 2]], 1); no = np.empty(len(tot) * 3, 'f'); me.polygons.foreach_get('normal', no); mean = np.stack([np.bincount(face, uv[:, i]) / tot for i in (0, 1)], 1); back = (no.reshape(-1, 3)[:, 0] > -.3)[face]; uv[back] = mean[face][back]; s.rect(o, np.arange(n), uv, fine); return
        if how == 'sheet': uv = np.empty(n * 2, 'f'); me.uv_layers['UVMap'].data.foreach_get('uv', uv); s.rect(o, np.arange(n), uv.reshape(-1, 2) * (o.get('across', 1), 1), fine, 3); return   # (across: how much finer over its folds than along them)
        if how == 'leaves':
            lab, lo, hi = pieces(me); ax = np.argsort(hi - lo, 1); l = lab[face]; uv = np.stack([co[vi, ax[l, 2]], co[vi, ax[l, 1]]], 1); order = np.argsort(l, kind='stable'); cut = np.flatnonzero(np.diff(l[order])) + 1
            for g in np.split(order, cut): s.rect(o, g, uv[g], fine, 2)
            return
        no = np.empty(len(tot) * 3, 'f'); me.polygons.foreach_get('normal', no); no = no.reshape(-1, 3); side = np.abs(no).argmax(1); sg = (no[np.arange(len(no)), side] > 0).astype(int); lab = pieces(me)[0] if how == 'parts' else np.zeros(len(tot), 'i'); key = (lab * 6 + side * 2 + sg)[face]
        order = np.argsort(key, kind='stable'); cut = np.flatnonzero(np.diff(key[order])) + 1
        for g in np.split(order, cut): a = [i for i in range(3) if i != side[face[g[0]]]]; s.rect(o, g, co[vi[g]][:, a], fine)
    def pack(s):
        """Tallest first, each row filled from the left; gives back how much of the picture is used."""
        S, p, R = s.size, s.pad, s.R
        for r in R:
            if r[1] > r[0]: r[0], r[1] = r[1], r[0]; r[4] = r[4][:, ::-1]
        R.sort(key=lambda r: (-r[1], -r[0])); free = [(0, 0, S, S)]; area = 0; best = None   # (guillotine cuts, best short side)
        import bisect
        for r in R:
            w, h = r[0] + 2 * p, r[1] + 2 * p; pick = None
            for i, (x, y, fw, fh) in enumerate(free):
                for turn in (0, 1):
                    a, b = (h, w) if turn else (w, h)
                    if a <= fw and b <= fh:
                        q = min(fw - a, fh - b)
                        if pick is None or q < pick[0]: pick = (q, i, turn)
                if pick and pick[0] == 0: break
            if pick is None: return None
            _, i, turn = pick; x, y, fw, fh = free.pop(i)
            if turn: r[0], r[1] = r[1], r[0]; r[4] = r[4][:, ::-1]; w, h = h, w
            r.append((x + p, y + p)); area += w * h
            if fw - w < fh - h: q = ((x + w, y, fw - w, h), (x, y + h, fw, fh - h))
            else: q = ((x + w, y, fw - w, fh), (x, y + h, w, fh - h))
            free += [f for f in q if f[2] > 2 * p and f[3] > 2 * p]
        done = {}
        for w, h, o, loops, uv, (x, y) in R:
            if o.name not in done: done[o.name] = (o, np.zeros((len(o.data.loops), 2), 'f'))
            done[o.name][1][loops] = (np.array([x, y]) + .5 + uv * (np.array([w, h]) - 1)) / S
        for o, uv in done.values(): o.data.uv_layers['UVLight'].data.foreach_set('uv', uv.ravel())
        return area / S / S

def pieces(me):
    """Which piece that hangs together each face belongs to, and each piece's size: (label of every face, {label: (low, high)})."""
    n = len(me.vertices); e = np.empty(len(me.edges) * 2, 'i'); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); L = np.arange(n)
    while True:
        m = np.minimum(L[e[:, 0]], L[e[:, 1]]); K = L.copy(); np.minimum.at(K, L[e[:, 0]], m); np.minimum.at(K, L[e[:, 1]], m); K = K[K]
        if (K == L).all(): break
        L = K
    co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); u, inv = np.unique(L, return_inverse=True); lo = np.full((len(u), 3), 1e9); hi = -lo; np.minimum.at(lo, inv, co); np.maximum.at(hi, inv, co)
    first = np.empty(len(me.polygons), 'i'); st = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_start', st); vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi); return inv[vi[st]], lo, hi
def outward(o):
    """Bodies that came out inside out are turned: they would be black in the light picture. Flat sheets stay as they are."""
    me = o.data; lab, lo, hi = pieces(me); mid = (lo + hi) / 2; vol = np.zeros(len(lo))
    for f in me.polygons: vol[lab[f.index]] += f.area * float(np.dot(np.array(f.normal), np.array(f.center) - mid[lab[f.index]]))
    d = np.sort(hi - lo, 1); bad = (vol < 0) & (d[:, 0] > .001); idx = [f.index for f in me.polygons if bad[lab[f.index]]]
    if idx: bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm, faces=[bm.faces[i] for i in idx]); bm.to_mesh(me); bm.free()
    return len(idx)
def split(o, mask, name):
    """Those faces of o as a thing of their own."""
    out = []
    for keep, nm in ((~mask, o.name), (mask, name)):
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep[f.index]], context='FACES'); me = o.data.copy(); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(q)
        for k in o.keys(): q[k] = o[k]
        out.append(q)
    bpy.data.objects.remove(o); return out
def borrow(small, big):
    """Little things (cords, handles, keys) take the light of the surface nearest to them: no place of their own in the picture."""
    from mathutils.bvhtree import BVHTree
    V, F, U, n = [], [], [], 0
    for o in big:
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['UVLight'].data; V += [v.co.copy() for v in me.vertices]
        for t in me.loop_triangles: F.append([i + n for i in t.vertices]); U.append([uv[i].uv.copy() for i in t.loops])
        n = len(V)
    B = BVHTree.FromPolygons(V, F)
    for o in small:
        me = o.data; L = (me.uv_layers.get('UVLight') or me.uv_layers.new(name='UVLight', do_init=False)).data
        for f in me.polygons:   # (one point for a whole face: corner by corner it stretched over the picture and was painted over everything)
            p, _, i, _ = B.find_nearest(f.center + f.normal * .004); a, b, c = (V[j] for j in F[i]); e0, e1, e2 = b - a, c - a, p - a; d00, d01, d11, d20, d21 = e0.dot(e0), e0.dot(e1), e1.dot(e1), e2.dot(e0), e2.dot(e1); q = d00 * d11 - d01 * d01
            y, z = ((d11 * d20 - d01 * d21) / q, (d00 * d21 - d01 * d20) / q) if q > 1e-14 else (0, 0); y, z = min(.96, max(.02, y)), min(.96, max(.02, z)); t = U[i][0] * (1 - y - z) + U[i][1] * y + U[i][2] * z
            for l in f.loop_indices: L[l].uv = t
def sound(o, size, fine):
    """Stops the bake if a face takes more of the light picture than it can (it would paint over others)."""
    me = o.data; n = len(me.loops); uv = np.empty(n * 2, 'f'); me.uv_layers['UVLight'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); vi = np.empty(n, 'i'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
    st = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_start', st); d = lambda a: np.linalg.norm(np.maximum.reduceat(a, st) - np.minimum.reduceat(a, st), axis=1); bad = d(uv) * size > d(co) / fine * 1.6 + 24
    if bad.any(): i = int(np.argmax(bad)); print('BAD', [(o.material_slots[me.polygons[j].material_index].name, [round(v, 2) for v in me.polygons[j].center], round(float(d(uv)[j] * size)), round(float(d(co)[j]), 3)) for j in np.flatnonzero(bad)[:14]]); raise SystemExit(f'{bad.sum()} faces too large in the light picture, first {o.material_slots[me.polygons[i].material_index].name}')
def used(objs):
    a = 0
    for o in objs:
        me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('loops', t); uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers['UVLight'].data.foreach_get('uv', uv); q = uv.reshape(-1, 2)[t].reshape(-1, 3, 2)
        e, f = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; a += np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / 2
    return a

def cycles(samples, bounces=8):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = bounces; c.diffuse_bounces = bounces; c.glossy_bounces = 3; c.transparent_max_bounces = 8
    c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; c.use_denoising = False; sc.render.threads_mode = 'AUTO'; sc.render.use_persistent_data = True; return sc

def bake(o, size, samples, passes=('DIRECT', 'INDIRECT'), bounces=8):
    """The light that falls on o, as numbers (size x size x 3), denoised."""
    sc = cycles(samples, bounces); img = bpy.data.images.new('light', size, size, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
    for s in o.material_slots:
        nt = s.material.node_tree; k = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); k.name = 'BAKE'; k.image = img; nt.nodes.active = k
        for q in nt.nodes: q.select = q is k
    o.data.uv_layers.active = o.data.uv_layers['UVLight']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    b = sc.render.bake; b.margin = 0; b.use_clear = True; b.target = 'IMAGE_TEXTURES'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=set(passes), margin=0, use_clear=True); say('baked', passes, samples)
    a = np.empty(size * size * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(size, size, 4); bpy.data.images.remove(img)
    return spread(a[..., :3], a[..., 3] > .5)

def spread(rgb, on, n=24):
    """Fill what no face uses from its neighbours, so that nothing dark runs in over an edge."""
    rgb = rgb.copy(); on = on.copy(); rgb[~on] = 0
    for _ in range(n):
        s = np.zeros_like(rgb); c = np.zeros(on.shape, 'f')
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): r = np.roll(on, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * r[..., None]; c += r
        new = ~on & (c > 0); rgb[new] = s[new] / c[new][:, None]; on |= new
    rgb[~on] = rgb[on].mean(0) if on.any() else 0; return rgb

def _clean_env(): return {k: v for k, v in os.environ.items() if not k.startswith('PYTHON')}
def denoise(rgb):
    """denoise.py beside this file: this Blender has no OpenImageDenoise built in."""
    f = tempfile.mktemp('.raw'); np.ascontiguousarray(rgb, 'f').tofile(f)
    subprocess.run(['python3', '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'denoise.py'), f, str(rgb.shape[1]), str(rgb.shape[0])], check=True, env=_clean_env())
    b = np.fromfile(f, 'f').reshape(rgb.shape); os.remove(f); say('denoised'); return b

def write(rgb, path, rng, q=94):
    """sqrt(light / rng) as a webp picture, top row first (PIL of the system's python writes it)."""
    v = np.sqrt(np.clip(rgb[::-1] / rng, 0, 1)) * 255; v += (np.random.default_rng(3).random(v.shape[:2])[..., None] - .5) * .9
    a = np.clip(np.rint(v), 0, 255).astype('u1'); f = tempfile.mktemp('.raw'); a.tofile(f); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['python3', '-I', '-c', 'import sys;from PIL import Image;f,w,h,p,q=sys.argv[1:];Image.frombytes("RGB",(int(w),int(h)),open(f,"rb").read()).save(p,"WEBP",quality=int(q),method=5)', f, str(a.shape[1]), str(a.shape[0]), path, str(q)], check=True, env=_clean_env()); os.remove(f)
    say('wrote', os.path.basename(path), a.shape, '%.2f MB' % (os.path.getsize(path) / 1048576), 'range %.3f' % rng, 'over %.3f %%' % ((rgb > rng).mean() * 100))

def parts_out(o, path, root, meta=None):
    """Back into one mesh a part and material ('<part>|<what>' -> '<part>__ph_<what>'), out as .glb, made small by slim.mjs."""
    import json
    o.data.uv_layers.active = o.data.uv_layers['UVMap']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); E = {}; new = {}
    for p in [q for q in bpy.context.selected_objects if q.type == 'MESH' and q.data.polygons]:
        part, what = p.data.materials[0].name.split('|'); p.name = p.data.name = part + '__ph_' + what
        if part not in E: E[part] = bpy.data.objects.new(part, None); bpy.context.scene.collection.objects.link(E[part])
        p.parent = E[part]; C = p.data.color_attributes; i = C.find('Col')
        if i >= 0 and what == 'paint': C.active_color_index = C.render_color_index = i   # (only the one in use is written)
        m = new.get(what) or bpy.data.materials.new('ph:' + what); new[what] = m; p.data.materials[0] = m
    bpy.ops.object.select_all(action='DESELECT')
    for e in E.values():
        e.select_set(True)
        for p in e.children: p.select_set(True)
    if meta: bpy.context.scene['kelo'] = json.dumps(meta)
    os.makedirs(os.path.dirname(path), exist_ok=True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_extras=True, export_cameras=False, export_lights=False, export_materials='EXPORT')
    n = sum(sum(len(f.vertices) - 2 for f in p.data.polygons) for e in E.values() for p in e.children); say('parts', len(E), 'meshes', sum(len(e.children) for e in E.values()), 'triangles', n); subprocess.run(['node', os.path.join(root, 'tools/blender/penthouse/slim.mjs'), path], check=True)
