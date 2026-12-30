"""The backlot's three street sets as seen from far off: set-coffee.glb, set-saloon.glb, set-palace.glb -> set-<name>-far.glb.
  PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_far.py -- [coffee saloon palace] ; node tools/blender/studio/shrink.mjs assets/models/studio/set-*-far.glb
Run it again whenever one of those files is made anew. Nothing here is drawn by hand: of the full set what cannot be seen from outside goes (rays to a sky of places far off, through the
glass), shapes smaller than SMALL go, the rest is made simpler as long as it stays within FINE of where it was. Two meshes: Far_lit (what has light of its own, or painted on) and Far_matte (all the rest).
js/lastudiolot.js shows it beyond LA_STREET.far: there a metre is about 20 dots of a 1080 picture, FINE under half a dot. Metres, as the sets; KELO_OUT: another folder."""
import bpy, bmesh, math, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'studio'); OUT = os.environ.get('KELO_OUT', DIR)
SMALL, FINE, WIDE, THIN, FLAT = 0.07, 0.03, 0.8, 0.04, 0.004   # (a shape wider than WIDE or thinner than THIN keeps to FLAT: a letter of a sign (leaves are smaller, and may) loses its strokes else, a carpet lies 1 cm over its paving, a board as near before its wall)
LIT, THROUGH, HELD = {'glow', 'baked'}, {'glass', 'pane'}, ('Pot', 'Cup', 'Cheers', 'Jug', 'Toast', 'Watch', 'Wrench', 'Pencil', 'Keys', 'Can')   # (held: what he takes in his hand)
# the sky of places it is seen from: round it and up to steeply above (Blender's z is up, the street in front of it at -y)
SKY = [Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) for e in (0.01, 0.06, 0.15, 0.3, 0.55, 0.9, 1.3) for a in [math.radians(k * 10 + (5 if e == 0.06 else 0)) for k in range(36)]]


def linear(x): return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4   # (a byte colour is handed out as the screen has it)


def load(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, f'set-{name}.glb'))
    out = []
    for o in [q for q in bpy.context.scene.objects if q.type == 'MESH' and not q.name.startswith(HELD)]:
        kind = o.data.materials[0].name.split('.')[0].replace('set_', ''); b = bmesh.new(); b.from_mesh(o.data); b.transform(o.matrix_world); bmesh.ops.triangulate(b, faces=b.faces[:]); out.append((kind, b))
    return out


def seen(parts):
    """takes away the faces no place of the sky can see"""
    vs, fs = [], []
    for kind, b in parts:
        if kind in THROUGH: continue
        n = len(vs); b.verts.index_update(); vs += [v.co.copy() for v in b.verts]; fs += [[n + v.index for v in f.verts] for f in b.faces]
    tree = BVHTree.FromPolygons(vs, fs)
    for kind, b in parts:
        gone = []
        for f in b.faces:
            if f.calc_area() < 1e-9: gone.append(f); continue
            n, c = f.normal, f.calc_center_median(); at = [c] + [c.lerp(v.co, 0.8) for v in f.verts]
            if not any(n.dot(d) > 0.02 and any(tree.ray_cast(p + n * 0.002 + d * 0.002, d, 60)[0] is None for p in at) for d in SKY): gone.append(f)
        bmesh.ops.delete(b, geom=gone, context='FACES')


def shapes(b, layer):
    """the single shapes of a mesh: lists of faces that hang together and have one colour where they meet (an awning's stripes are each their own: made simpler together they ran into one)"""
    left, out = set(b.faces), []
    def hue(f, v): return next(l[layer] for l in f.loops if l.vert is v)
    def alike(f, g, e): return layer is None or all(max(abs(hue(f, v)[i] - hue(g, v)[i]) for i in range(3)) < 0.02 for v in e.verts)
    while left:
        f = left.pop(); one, go = [f], [f]
        while go:
            h = go.pop()
            for e in h.edges:
                for g in e.link_faces:
                    if g in left and alike(h, g, e): left.remove(g); one.append(g); go.append(g)
        out.append(one)
    return out


def off(a, b):
    """how far any corner of the one lies from the other's faces, both ways"""
    ta, tb = BVHTree.FromBMesh(a), BVHTree.FromBMesh(b); m = 0
    for x, t in ((a, tb), (b, ta)):
        for v in x.verts:
            q = t.find_nearest(v.co); m = max(m, q[3] if q[0] is not None else 1)
        for f in x.faces:
            q = t.find_nearest(f.calc_center_median()); m = max(m, q[3] if q[0] is not None else 1)
    return m


def simple(faces, src, layer, scene, fine):
    """one shape as simple as fine lets it be: [(corner places, corner colours)]"""
    b = bmesh.new(); L = b.loops.layers.float_color.new('c') if len(src.loops.layers.float_color) else b.loops.layers.color.new('c'); vs = {}
    for f in faces:
        try: g = b.faces.new([vs.setdefault(v, None) or vs.__setitem__(v, b.verts.new(v.co)) or vs[v] for v in f.verts])
        except ValueError: continue
        if layer is not None:
            for p, q in zip(f.loops, g.loops): p_ = p[layer]; q[L] = p_
    b.normal_update(); best = b
    if len(b.faces) > 2:
        me = bpy.data.meshes.new('t'); b.to_mesh(me); o = bpy.data.objects.new('t', me); scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE')
        for k in (0.01, 0.02, 0.04, 0.07, 0.1, 0.14, 0.19, 0.25, 0.32, 0.4, 0.5, 0.6, 0.72, 0.85):
            m.ratio = k; dg = bpy.context.evaluated_depsgraph_get(); c = bmesh.new(); c.from_mesh(o.evaluated_get(dg).to_mesh()); o.evaluated_get(dg).to_mesh_clear()
            if len(c.faces) and len(c.faces) < len(b.faces) and off(b, c) <= fine: best = c; break
            c.free()
        bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    C = best.loops.layers.float_color.get('c') if len(best.loops.layers.float_color) else best.loops.layers.color.get('c')
    return [([v.co.copy() for v in f.verts], [tuple(l[C]) for l in f.loops], f.normal.copy()) for f in best.faces]


def make(name):
    parts = load(name); was = sum(len(b.faces) for _, b in parts); seen(parts); left = sum(len(b.faces) for _, b in parts); scene = bpy.context.scene
    for o in list(scene.objects): bpy.data.objects.remove(o)
    got, tell = {'lit': [], 'matte': []}, {}
    for kind, b in parts:
        if kind == 'pane': continue   # (nearly nothing to be seen of it from there)
        lay = next(iter(b.loops.layers.float_color.values()), None) or next(iter(b.loops.layers.color.values()), None)
        bmesh.ops.remove_doubles(b, verts=b.verts[:], dist=1e-5)
        byte = lay is not None and not len(b.loops.layers.float_color)
        for one in shapes(b, lay):
            P = [v.co for f in one for v in f.verts]; D = sorted(max(p[i] for p in P) - min(p[i] for p in P) for i in range(3)); size = D[2]
            if size < SMALL: continue
            new = simple(one, b, lay, scene, FLAT if size > WIDE or D[0] < THIN and (kind in ('metal', 'glow') or D[1] > 0.12) else FINE)
            if byte: new = [(v, [tuple(linear(x) for x in c[:3]) + (1,) for c in cs], n) for v, cs, n in new]
            got['lit' if kind in LIT else 'matte'] += new
            if os.environ.get('TELL'): k = (kind, min(5, int(size / 0.1)), len(new)); tell[k] = tell.get(k, 0) + 1
    for k, tris in got.items():
        if not tris: continue
        me = bpy.data.meshes.new('Far_' + k); vs = [p for t in tris for p in t[0]]; fs, n = [], 0
        for t in tris: fs.append(list(range(n, n + len(t[0])))); n += len(t[0])
        me.from_pydata([tuple(v) for v in vs], [], fs); C = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        cols = [c for t in tris for c in t[1]]
        for i, c in enumerate(cols): C.data[i].color = (c[0], c[1], c[2], 1)
        m = bpy.data.materials.new('set_' + ('glow' if k == 'lit' else 'matte')); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = 0.7; p.inputs['Metallic'].default_value = 0
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs[0], p.inputs['Base Color'])
        me.materials.append(m); o = bpy.data.objects.new('Far_' + k, me); scene.collection.objects.link(o)
    f = os.path.join(OUT, f'set-{name}-far.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_yup=True, export_normals=True, export_colors=True, export_texcoords=False, export_animations=False)
    for k, n in sorted(tell.items(), key=lambda e: -e[1] * e[0][2])[:26]: print('TELL', name, *k, 'x', n, '=', n * k[2])
    print('FAR', name, was, '->', left, 'seen ->', {k: len(v) for k, v in got.items()}, os.path.getsize(f) >> 10, 'KB')


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for n in args or ['coffee', 'saloon', 'palace']: make(n)
