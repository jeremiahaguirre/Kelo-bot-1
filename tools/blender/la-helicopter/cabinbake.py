# The cabin's surfaces and its light (Cycles, worked out beforehand), the way of LA penthouse #7: .claude/plans/la-realism.md, tools/blender/bake/roombake.py.
# cabin.py calls run() with everything drawn. OIDN=<pyoidn's lib> [SIZE=1024 SPP=128] ; LOOK=<dir> [VIEWS=aft,aft@n SPP=24]: pictures out of Blender, nothing baked.
# Out: assets/models/la-helicopter/cabin.glb, cabin-day.webp, cabin-night.webp, cabin-round-day.webp, cabin-round-night.webp.
# Day: the sky through its windows and what the sun gives back, from both sides alike, for the machine turns; the sun itself stays the game's. Night: its lamps.
import os, sys, math, json, re, random, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path.insert(0, os.path.join(HERE, '..', 'bake'))
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from roombake import *
import roombake
from look import PAL
OUT = os.path.join(ROOT, 'assets/models/la-helicopter'); SIZE = int(os.environ.get('SIZE', 1024)); LOOK = os.environ.get('LOOK'); SPP = int(os.environ.get('SPP', 24 if LOOK else 128))
LOOKS = json.loads(re.search(r'/\*looks\*/(.*?)/\*end\*/', open(os.path.join(ROOT, 'js/laheli.js')).read(), re.S).group(1))
lin1 = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
def rgb(h): h = int(h[1:], 16) if isinstance(h, str) else h; return [lin1((h >> s & 255)/255) for s in (16, 8, 0)]
PIV = [Matrix.Identity(4)]
NOLIGHT = ('clear', 'wine', 'display', 'starlight', 'glow')
P_ = lambda x, y, z: Vector((x, -z, y))     # (the model's frame -> Blender's)
def cam_picture(at, to, lens, size, spp, pano=False):
    sc = bpy.context.scene; c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    A, B = P_(*at), P_(*to); c.location = A; c.rotation_euler = (B-A).to_track_quat('-Z', 'Y').to_euler(); c.data.type = 'PANO' if pano else 'PERSP'; c.data.lens = lens; c.data.clip_start = .02; sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.resolution_percentage = 100
    if pano: setattr(c.data if hasattr(c.data, 'panorama_type') else c.data.cycles, 'panorama_type', 'EQUIRECTANGULAR'); c.rotation_euler = (math.pi/2, 0, 0)
    cycles(spp, 6); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.view_settings.view_transform = 'Raw'; f = tempfile.mktemp('.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); return denoise(a.reshape(h, w, 4)[..., :3])
def jpg(a, path, ex=1.0):
    v = a[::-1]*ex; v = (v*(2.51*v+.03))/(v*(2.43*v+.59)+.14); b = (np.clip(v, 0, 1)**(1/2.2)*255).astype('u1'); f = tempfile.mktemp('.raw'); b.tofile(f)
    subprocess.run(['python3', '-I', '-c', 'import sys;from PIL import Image;f,w,h,p=sys.argv[1:];Image.frombytes("RGB",(int(w),int(h)),open(f,"rb").read()).save(p,quality=90)', f, str(b.shape[1]), str(b.shape[0]), path], check=True, env=roombake._clean_env()); os.remove(f)
def surface(k):
    """The surface as the light sees it (its scan, its tint on the corners)."""
    L = LOOKS.get(k, {}); m = bpy.data.materials.new(k); m.use_nodes = True; N = m.node_tree; p = N.nodes['Principled BSDF']; ln = N.links.new
    if k in ('clear', 'glasspane'): N.nodes.remove(p); t = N.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.93, .95, .95, 1) if k == 'clear' else (.50, .53, .56, 1); ln(t.outputs[0], N.nodes['Material Output'].inputs[0]); return m
    p.inputs['Roughness'].default_value = L.get('rough', .6); p.inputs['Metallic'].default_value = L.get('metal', 0)
    v = N.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; ln(v.outputs[0], p.inputs['Base Color'])
    if k in ('glow', 'starlight', 'display'): ln(v.outputs[0], p.inputs['Emission Color'])
    if 'scan' in L:
        w = L['wide'] if isinstance(L['wide'], list) else [L['wide']]*2; uv, mp, mx = N.nodes.new('ShaderNodeUVMap'), N.nodes.new('ShaderNodeMapping'), N.nodes.new('ShaderNodeMix'); uv.uv_map = 'UVMap'; mp.inputs['Scale'].default_value = (1/w[0], 1/w[1], 1); ln(uv.outputs[0], mp.inputs[0])
        def img(s, data):
            q = N.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(f"{ROOT}/assets/textures/scans/{L['scan']}_{s}.webp", check_existing=True); ln(mp.outputs[0], q.inputs[0])
            if data: q.image.colorspace_settings.name = 'Non-Color'
            return q
        c, n = img('c', False), img('n', True); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; ln(c.outputs[0], mx.inputs[6]); ln(v.outputs[0], mx.inputs[7]); ln(mx.outputs[2], p.inputs['Base Color'])
        s = N.nodes.new('ShaderNodeSeparateColor'); ln(n.outputs[0], s.inputs[0]); r = N.nodes.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; r.inputs[1].default_value = L.get('rough', 1); ln(s.outputs[2], r.inputs[0]); ln(r.outputs[0], p.inputs['Roughness'])
        if LOOK: b, q = N.nodes.new('ShaderNodeCombineColor'), N.nodes.new('ShaderNodeNormalMap'); ln(s.outputs[0], b.inputs[0]); ln(s.outputs[1], b.inputs[1]); b.inputs[2].default_value = 1; q.uv_map = 'UVMap'; q.inputs[0].default_value = L.get('bump', 1); ln(b.outputs[0], q.inputs['Color']); ln(q.outputs[0], p.inputs['Normal'])
    return m
def loose(o):
    """Every piece that hangs together as a thing of its own."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=8e-5); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT'); return [q for q in bpy.context.selected_objects if q.type == 'MESH' and q.data.polygons]
def bury(objs):
    """Faces nobody can see (backs on walls, undersides on floors) are cut away: they would take a third of the picture."""
    from mathutils.bvhtree import BVHTree
    V, F, n = [], [], 0
    for o in objs: V += [v.co.copy() for v in o.data.vertices]; F += [[i+n for i in f.vertices] for f in o.data.polygons]; n = len(V)
    B = BVHTree.FromPolygons(V, F); cut = 0; D = [Vector((math.cos(a)*math.sqrt(1-h*h), math.sin(a)*math.sqrt(1-h*h), h)) for a, h in [(i*2.4, (i+.5)/14) for i in range(14)]]
    for o in objs:
        if o['k'] in ('pile', 'quilt') or o['own'] == 'leather' or o['part'].startswith('book'): continue      # (nor from the cushions: between them the eye still looks in)
        me = o.data; bad = []
        for f in me.polygons:
            nn = f.normal; s = nn.orthogonal().normalized(); t = nn.cross(s); pts = [f.center]+([f.center.lerp(me.vertices[i].co, .8) for i in f.vertices] if f.area > .004 else [])
            if all(B.ray_cast(q+nn*.0006, s*d.x+t*d.y+nn*d.z, .06)[0] is not None for q in pts for d in D): bad.append(f.index)
        if bad: bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in bad], context='FACES'); bm.to_mesh(me); bm.free(); cut += len(bad)
    say('unseen faces cut', cut, 'of', len(F))
def lend(small, big):
    """Little things take the light of the surface beside them: corner by corner if one flat side of it serves the whole piece, else a point for each face
    (roombake's borrow() takes each corner's nearest, and a face between two sides then ran across the whole picture)."""
    from mathutils.bvhtree import BVHTree
    V, F, U, I, n = [], [], [], [], 0
    for j, o in enumerate(big):
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['UVLight'].data; V += [v.co.copy() for v in me.vertices]
        for t in me.loop_triangles: F.append([i+n for i in t.vertices]); U.append([uv[i].uv.copy() for i in t.loops]); a = max(range(3), key=lambda i: abs(me.polygons[t.polygon_index].normal[i])); I.append((j, a, me.polygons[t.polygon_index].normal[a] > 0))
        n = len(V)
    B = BVHTree.FromPolygons(V, F)
    def place(q):
        p, _, i, _ = B.find_nearest(q); a, b, c = (V[j] for j in F[i]); e0, e1, e2 = b-a, c-a, p-a; d00, d01, d11, d20, d21 = e0.dot(e0), e0.dot(e1), e1.dot(e1), e2.dot(e0), e2.dot(e1); k = d00*d11-d01*d01
        y, z = ((d11*d20-d01*d21)/k, (d00*d21-d01*d20)/k) if k > 1e-14 else (0, 0); y, z = min(.96, max(.02, y)), min(.96, max(.02, z)); return I[i], U[i][0]*(1-y-z)+U[i][1]*y+U[i][2]*z
    for o in small:
        me = o.data; L = (me.uv_layers.get('UVLight') or me.uv_layers.new(name='UVLight', do_init=False)).data; got = [place(v.co) for v in me.vertices]
        if len({g[0] for g in got}) == 1:
            for l in me.loops: L[l.index].uv = got[l.vertex_index][1]
        else:
            c = Vector((sum(v.co.x for v in me.vertices), sum(v.co.y for v in me.vertices), sum(v.co.z for v in me.vertices)))/len(me.vertices); d = max(o.dimensions); whole = place(c)[1]
            for f in me.polygons:
                u = place(f.center)[1] if d > .25 else whole
                for i in f.loop_indices: L[i].uv = u
def finer(f):
    """The same file with only the finer of its two sets of triangles (lod.mjs): the coarser lay within a millimetre of it and threw black on it."""
    b = open(f, 'rb').read(); n = int.from_bytes(b[12:16], 'little'); G = json.loads(b[20:20+n]); cut = 0
    for m in G['meshes']:
        near = (m.get('extras') or {}).get('near')
        if near: G['accessors'][m['primitives'][0]['indices']]['count'] = near; cut += 1
    j = json.dumps(G).encode(); j += b' '*(-len(j) % 4); rest = b[20+n:]; t = tempfile.mktemp('.glb'); open(t, 'wb').write(b[:8]+(20+len(j)+len(rest)).to_bytes(4, 'little')+len(j).to_bytes(4, 'little')+b[16:20]+j+rest); say('only the finer triangles of', cut, 'of', len(G['meshes'])); return t
def hull(sc):
    """The machine round it: it keeps the sky out but for its windows. Its door's inner lining comes in here too: [(object, its material)]."""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=finer(os.path.join(OUT, 'outside.glb'))); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); lining = []; glass = surface('glasspane'); hullm = bpy.data.materials.new('hull'); hullm.use_nodes = True; hullm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .03, .05, 1)
    def own(k):
        n = 'door '+k; m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*rgb(LOOKS['tints'][k]), 1); q.inputs['Metallic'].default_value = 0 if k == 'dark' else 1; q.inputs['Roughness'].default_value = .35; return m
    for o in new:
        if o.type != 'MESH': continue
        k = o.data.materials[0].name.split('.')[0]; part = o.parent.name.split('.')[0]; W = o.matrix_world.copy(); piv = o.parent.matrix_world.copy(); o.parent = None; o.data.transform(W); o.matrix_world = Matrix.Identity(4)
        if part == 'door' and k in ('navyleather', 'leather', 'lining'): lining.append((o, 'doorquilt' if k == 'leather' else k)); PIV[0] = piv; continue
        if part in ('rotor', 'shade') or part.startswith(('blade', 'tie', 'rings')): bpy.data.objects.remove(o); continue
        o.data.materials.clear(); o.data.materials.append(glass if k == 'smoked' else own(k) if part == 'door' and k in ('gold', 'dark', 'steel') else hullm); o['hull'] = 1
    return lining
def run(cab):
    from helikit import gather, MAST
    sc = bpy.context.scene; bpy.context.view_layer.update(); G = gather(); bpy.context.view_layer.update(); E = {p: bpy.data.objects[p].matrix_world.copy() for p, _, _ in G}; mats, P = {}, []
    door = hull(sc); E['door_in'] = PIV[0]; G += [('door_in', k, o) for o, k in door]; EMIT = []
    for p, k, o in G:
        me = o.data
        if p != 'door_in': me.transform(E[p])
        s = {'doorquilt': 'quilt', 'leather': 'hide', 'navyleather': 'hide', 'case': 'hide', 'lining': 'suede', 'soffit': 'suede', 'carpet': 'pile', 'marble': 'portoro', 'gold': 'metal', 'bronze': 'metal', 'steel': 'metal', 'starline': 'metal', 'warm': 'glow', 'spot': 'glow'}.get(k, k if k in LOOKS or k in NOLIGHT else 'paint')
        if s not in mats: mats[s] = surface(s)
        k = 'leather' if k == 'doorquilt' else k; c = rgb(LOOKS['tints'].get(k) or PAL[k][0]) if k in LOOKS['tints'] or s in ('metal', 'paint', 'glow') else [1, 1, 1]
        me.materials.clear(); me.materials.append(mats[s])
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        for u in list(me.uv_layers): me.uv_layers.remove(u)
        me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER').data.foreach_set('color', [*c, 1]*len(me.loops))
        for q in loose(o): q['k'] = s; q['part'] = p; q['own'] = k; P.append(q); arm = p == 'door_in' and s == 'quilt' and q.dimensions.z < .14; q['k'] = 'hide' if arm else s; q.data.materials[0] = mats[q['k']]      # (the door's armrest is plain hide)
    turned = 0
    for q in P:   # (a closed piece that is inside out is turned: the game draws no backs)
        bm = bmesh.new(); bm.from_mesh(q.data)
        if all(len(e.link_faces) == 2 for e in bm.edges) and bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(q.data); turned += 1
        bm.free()
    say('turned right side out', turned)
    for q in P:   # (flute fronts and stars keep their old way; every other piece is laid out in metres along its grain)
        if q['k'] == 'starlight' or q['k'] == 'display' or q['own'] == 'carpet' or q['k'] == 'portoro' or q['k'] == 'quilt' and False:
            me = q.data; L = me.uv_layers.new(name='UVMap').data
            for f in me.polygons:
                a = max(range(3), key=lambda i: abs(f.normal[i]))
                for l in f.loop_indices: c = me.vertices[me.loops[l].vertex_index].co; L[l].uv = (c[0], -c[1]) if a == 2 else (c[0], c[2]) if a == 1 else (-c[1], c[2])
        else: uv0(q)
    say('pieces', len(P), 'triangles', sum(sum(len(f.vertices)-2 for f in q.data.polygons) for q in P))
    # --- its light ---
    wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; N = wd.node_tree; bg = N.nodes['Background']; g, t, r = N.nodes.new('ShaderNodeTexCoord'), N.nodes.new('ShaderNodeSeparateXYZ'), N.nodes.new('ShaderNodeValToRGB'); mr = N.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; N.links.new(g.outputs['Generated'], t.inputs[0]); N.links.new(t.outputs[2], mr.inputs[0]); N.links.new(mr.outputs[0], r.inputs[0]); N.links.new(r.outputs[0], bg.inputs[0])
    R = r.color_ramp.elements; R[0].position = .40; R[0].color = (.26, .24, .20, 1); R[1].position = .50; R[1].color = (.95, .96, 1, 1); q = R.new(.66); q.color = (.62, .74, .98, 1); q = R.new(1); q.color = (.34, .52, .88, 1)
    suns = []
    for z in (1, -1): s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.color = (1, .94, .84); s.data.angle = .3; s.rotation_euler = P_(.25, -.62, z*.74).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s); suns.append(s)
    lamps = []; WARM = (1, .80, .56)
    def lamp(at, w, kind='SPOT', cone=74, r=.03, c=WARM, to=(0, -1, 0)): l = bpy.data.lights.new('l', kind); l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = P_(*at); o.rotation_euler = P_(*to).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; sc.collection.objects.link(o); lamps.append((l, w)); (setattr(l, 'spot_size', math.radians(cone)), setattr(l, 'spot_blend', .75)) if kind == 'SPOT' else None
    def strip(x0, x1, y, z, w, to, c=WARM, h=.012): l = bpy.data.lights.new('s', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = abs(x1-x0), h; l.color = c; o = bpy.data.objects.new('s', l); o.location = P_((x0+x1)/2, y, z); d = P_(*to).normalized(); X = P_(1, 0, 0); Z = -d; Y = Z.cross(X); o.rotation_euler = Matrix((X, Y, Z)).transposed().to_euler(); o.visible_camera = False; sc.collection.objects.link(o); lamps.append((l, w))
    sp = [q for q in P if q['own'] == 'spot']; seen = []
    for q in sp:
        c = sum((v.co for v in q.data.vertices), Vector())/len(q.data.vertices); at = (c.x, c.z-.015, -c.y)
        if any(math.dist(at, s) < .16 for s in seen): continue
        seen.append(at); lamp(at, 7.5, cone=88, to=(0, -1, -.42*math.copysign(1, at[2])))
    for s in (1, -1): strip(-.95, 2.45, 2.752, s*.50, 9, (0, .28, -s)); strip(-.95, 2.45, 1.552, s*1.005, 3.2, (0, -1, -s*.28)) if s > 0 else (strip(1.58, 2.45, 1.552, -1.005, .9, (0, -1, .28)), strip(-.95, -.12, 1.552, -1.005, .9, (0, -1, .28)))
    for a, b, s in ((-.95, 2.45, 1), (1.33, 2.45, -1), (-.95, -.11, -1)): strip(a, b, 2.612, s*.868, 3.4*abs(b-a)/3.4, (0, -1, s*.42))      # (the lines of light over the walls)
    lamp((.73, 2.70, 0), 5, cone=62); lamp((3.6, 1.62, 0), .5, 'POINT', c=(.45, .66, 1), r=.2); lamp((-1.55, 2.72, .1), 9, 'POINT', r=.10); lamp((-1.12, 2.15, .64), 2.5, 'POINT', r=.12); lamp((-2.6, 2.6, 0), 2, 'POINT', r=.05); lamp((.73, 2.79, 0), 1.0, 'POINT', c=(.40, .52, 1), r=.3)
    def shine(day=0, sunny=0, night=0):
        bg.inputs[1].default_value = day
        for s in suns: s.data.energy = sunny
        for l, w in lamps: l.energy = w*night
        for k, e in (('glow', 6*night+(2.4 if day else 0)), ('starlight', .02 if LOOK else 0), ('display', .8)):
            if k in mats: mats[k].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = e if LOOK else 0
    SKY, SUN = 3.2, 3.0
    if LOOK:
        for q in P: q.hide_render = q['part'] == 'belt'; q.data.use_auto_smooth = True; q.data.auto_smooth_angle = math.radians(48); q.data.polygons.foreach_set('use_smooth', [True]*len(q.data.polygons))
        V = {"chair": ((1.05, 1.95, .1), (-.35, 1.55, -.68), 32), 'aft': ((2.38, 2.12, .02), (-1, 1.45, 0), 17), 'fwd': ((-.62, 2.12, 0), (3, 1.55, 0), 17), 'seat': ((1.55, 2.15, .72), (-.35, 1.5, -.68), 24), 'low': ((1.2, 1.75, -.62), (-.2, 1.25, .72), 28), 'door': ((2.0, 1.95, .75), (-.1, 1.7, -1.0), 20), 'his': ((-.36, 2.10, -.60), (1.7, 1.5, .1), 18), 'gull': ((.9, 1.95, .75), (.62, 1.75, -1.2), 17), 'foot': ((.75, 1.75, -.35), (.9, 1.2, -1.2), 17), 'wash': ((-1.05, 2.45, -.45), (-1.7, 1.55, .75), 15), 'ledge': ((.2, 2.0, .1), (-.1, 1.62, 1.1), 24), 'shelf': ((.35, 2.1, -.45), (-.45, 1.62, -1.1), 26)}
        for n in os.environ.get('VIEWS', 'aft,aft@n').split(','):
            a, b, l = V[n.split('@')[0]]; night = n.endswith('@n'); shine(0 if night else SKY, 0 if night else SUN, 1 if night else .3); jpg(cam_picture(a, b, l, (1000, 580), SPP), f"{LOOK}/{n.replace('@', '-')}.jpg", .9 if night else 1.7); say(n)
        return
    # --- the light's picture ---
    lit = [q for q in P if q['k'] not in NOLIGHT]; NL = [q for q in P if q['k'] in NOLIGHT]; bury(lit); lit = [q for q in lit if len(q.data.polygons)]
    fine = float(os.environ.get('FINE', 1))*1024/SIZE; mx = lambda q: sum(v.co.x for v in q.data.vertices)/len(q.data.vertices)
    while True:
        own, small, A = [], [], Atlas(SIZE)
        for o in lit:
            Q = np.array([v.co for v in o.data.vertices]); d = np.sort(np.ptp(Q, axis=0)); X = Q[:, 0].mean(); r = {'hide': .009, 'quilt': .010, 'pile': .009, 'suede': .014, 'walnut': .012, 'portoro': .010}.get(o['k'], .014)*fine*(1 if -1.02 < X < 2.5 else 2.6)
            cord = o['own'] == 'leather' and len(o.data.vertices)-len(o.data.edges)+len(o.data.polygons) == 0      # (a ring: the cord in a seam)
            if cord or d[2] < .10 or d[1] < .022 or (d[1] < .05 and d[2] < .5) or o['own'] in ('gold', 'starline') or o['part'] in ('belt', 'belt_open', 'flute', 'bezel', 'book', 'book_cover', 'book_leaf'): small.append(o); continue
            own.append(o)
            if o['k'] == 'walnut' and len(o.data.polygons) > 60:      # (staves side by side: laid flat as one sheet, or their flanks would all lie in one place)
                me = o.data; vi, co = A._loops(me); lay = [i for i in range(3) if i != int(np.argmin(np.ptp(co, axis=0)))]
                if 'UVLight' not in me.uv_layers: me.uv_layers.new(name='UVLight', do_init=False)
                A.rect(o, np.arange(len(vi)), co[vi][:, lay], r*.75)
            else: A.add(o, r, 'box')
        q = A.pack(); say('fine %.2f' % fine, 'own light', len(own), 'borrowed', len(small), 'used', q)
        if q: break
        fine *= 1.04
    lend(small, own); keep = own+small
    for o in keep+NL: o['me'] = o.name
    B = join([(lambda q: (sc.collection.objects.link(q), q)[1])(bpy.data.objects.new('b', o.data.copy())) for o in own])
    for o in own+[o for o in small if o['part'] in ('belt', 'belt_open', 'flute', 'bezel', 'book', 'book_cover', 'book_leaf')]: o.hide_render = True      # (the little things stay as they are: they throw their shadows)
    rng = lambda a: float(np.quantile(a, .9985))*1.05
    shine(day=SKY); day = bake(B, SIZE, SPP); shine(sunny=SUN); day = denoise(day+bake(B, SIZE, SPP, ('INDIRECT',))); RD = rng(day); write(day, OUT+'/cabin-day.webp', RD, 88)
    shine(night=1); night = denoise(bake(B, SIZE, SPP)); RN = rng(night); write(night, OUT+'/cabin-night.webp', RN, 88)
    EYE = (.75, 1.95, 0); rounds = []
    for n, s in (('day', dict(day=SKY, sunny=0)), ('night', dict(night=1))):
        shine(**s); e = mats['glow'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'] if 'glow' in mats else None
        if e: e.default_value = 8 if n == 'night' else 2.4
        a = cam_picture(EYE, (5, 1.95, 0), 20, (512, 256), 96, True); Rn = min(16.0, float(np.quantile(a, .999))); rounds.append(Rn); write(a, OUT+f'/cabin-round-{n}.webp', Rn, 86)
    bpy.data.objects.remove(B)
    # --- out: one body for each part and surface, about the part's own middle ---
    for o in NL:
        if 'UVLight' not in o.data.uv_layers: o.data.uv_layers.new(name='UVLight')
    sort = {}
    for o in keep+NL: o.hide_render = False; sort.setdefault((o['part'], o['k']), []).append(o)
    em = {p: bpy.data.objects.get(p) or bpy.data.objects.new(p, None) for p, _ in sort}
    for p, e in em.items():
        if e.name not in sc.collection.objects: sc.collection.objects.link(e)
    if 'door_in' in em: em['door_in'].matrix_world = E['door_in']
    bpy.context.view_layer.update()
    for (p, k), L in sort.items():
        o = join(L, p+'__'+k); me = o.data; me.name = o.name; me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(48); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        if k in ('walnut', 'portoro', 'metal', 'paint', 'suede'): m = o.modifiers.new('w', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 90; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w')
        me.transform(E[p].inverted()); o.parent = em[p]; o.matrix_parent_inverse = Matrix.Identity(4); me.uv_layers.active = me.uv_layers['UVMap']; me.materials.clear(); me.materials.append(bpy.data.materials.get('k:'+k) or bpy.data.materials.new('k:'+k)); me.color_attributes.render_color_index = me.color_attributes.active_color_index = 0
    sc['kelo'] = json.dumps({'day': round(RD, 4), 'night': round(RN, 4), 'round': [round(q, 4) for q in rounds], 'eye': EYE, 'box': [[-.95, .95, -1.14], [2.45, 2.80, 1.14]]})
    bpy.ops.object.select_all(action='DESELECT')
    for e in em.values():
        e.select_set(True)
        for q in e.children: q.select_set(q.type == 'MESH')
    f = OUT+'/cabin.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_extras=True, export_cameras=False, export_lights=False, export_materials='EXPORT')
    for n, a in (('../penthouse/slim.mjs', []), ('lod.mjs', ['.0016', '.005'])): subprocess.run(['node', os.path.join(HERE, n), *a, f], check=True)
    say('done')
