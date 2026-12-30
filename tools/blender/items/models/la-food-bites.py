# What he eats in LA, whole and after every bite, out of the finished models beside it (their own shapes, sizes and materials): node "dish" (what is left: tray,
# plate, bowl, stick), bite0 (whole) to bite5, and "piece", what he has in his fingers on the way to his mouth (or the wooden fork with a leaf on it).
# Foods on a dish go piece by piece from his side; foods in his fist lose a mouthful at a time from the end he bites.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
from mathutils import Vector
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'assets', 'models', 'items')
def sel(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
def load(name):
    reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, name + '.glb')); o = [o for o in bpy.data.objects if o.type == 'MESH']; sel(o)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for e in [e for e in bpy.data.objects if e.type != 'MESH']: bpy.data.objects.remove(e)
    sel(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    return [o for o in bpy.data.objects if o.type == 'MESH']
nm = lambda o: o.data.materials[0].name.split('.')[0]
def loose(objs):
    if not objs: return []
    keep = set(bpy.data.objects) - set(objs); sel(objs); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    return [o for o in bpy.data.objects if o not in keep and o.type == 'MESH']
def mid(o): return sum((v.co for v in o.data.vertices), o.data.vertices[0].co * 0) / len(o.data.vertices)
def dup(o): c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); return c
def put(objs, name): return join(objs, name) if objs else None
def cut(o, n, e, keep=1):   # o without what lies beyond e along n (keep -1: only that), its end closed and hollowed a little, as teeth leave it
    import bmesh; c = dup(o); b = bmesh.new(); b.from_mesh(c.data); n = Vector(n).normalized()
    r = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], dist=1e-6, plane_co=n * e, plane_no=n * keep, clear_outer=True)
    ed = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge) and x.is_boundary]
    if ed:
        caps = [f for f in bmesh.ops.holes_fill(b, edges=ed, sides=0)['faces'] if f.calc_area() > 4e-5]
        if caps:
            for v in bmesh.ops.poke(b, faces=caps)['verts']: v.co -= n * 0.004 * keep
    b.to_mesh(c.data); b.free()
    if not c.data.polygons: bpy.data.objects.remove(c); return None
    return c
# --- on a dish: whole pieces go, those on his side first ---
def dished(name, dish, order, piece, N=6):
    P = load(name); D = [o for o in P if nm(o) == dish]; F = loose([o for o in P if o not in D]); F.sort(key=order); st = [[dup(o) for o in F[int(len(F) * i / N):]] for i in range(N)]
    pc = piece(F); [bpy.data.objects.remove(o) for o in F if o not in pc]
    c = sum((mid(o) for o in pc), mid(pc[0]) * 0) / len(pc)
    for o in pc:
        for v in o.data.vertices: v.co -= c
    put(D, 'dish'); [put(s, 'bite%d' % i) for i, s in enumerate(st)]; put(pc, 'piece'); export_states(name + '-bites')
which = os.environ.get('ONLY', '').split()   # (ONLY='corn-dog': that one alone)
def want(n): return not which or n in which
if want('salad-bowl'):
    fork = lambda: [box((0.013, 0.0016, 0.095), loc=(0, 0, -0.075), m=mat('fork-wood', (0.80, 0.62, 0.40), rough=0.8)), box((0.024, 0.0016, 0.026), loc=(0, 0, -0.018), m=mat('fork-wood2', (0.80, 0.62, 0.40), rough=0.8))] + [box((0.0036, 0.0016, 0.026), loc=(x, 0, 0.006), m=mat('fork-wood3', (0.80, 0.62, 0.40), rough=0.8)) for x in (-0.0100, -0.0034, 0.0034, 0.0100)]
    def bite(F):
        L = [dup([o for o in F if nm(o) == n][0]) for n in ('leaf_light', 'tomato')]
        for i, o in enumerate(L):
            m = mid(o)
            for v in o.data.vertices: v.co = (v.co - m) * (0.7 if i == 0 else 1); v.co.z += 0.012 + 0.004 * i; v.co.y -= 0.006 * i
        return L + fork()
    dished('salad-bowl', 'kraft', lambda o: (-round(mid(o).z, 2), mid(o).y), bite)
# --- cut from one end: n the way to it, ends how far along it each bite leaves him (step: how much further off a part of it lies: the second taco) ---
def ended(name, dish, n, ends, piece=False, step=lambda o: 0.0):
    P = load(name); D = [o for o in P if nm(o) in dish]; F = [o for o in P if o not in D]
    if step(None): F = loose(F)
    off = {o.name: step(o) for o in F}; got = lambda e, k: [c for c in (cut(o, n, e + off[o.name], k) for o in F) if c]
    st = [[dup(o) for o in F]] + [got(e, 1) for e in ends]; pc = got(ends[0], -1) if piece else []
    [bpy.data.objects.remove(o) for o in F]
    if pc:
        c = sum((mid(o) for o in pc), mid(pc[0]) * 0) / len(pc)
        for o in pc:
            for v in o.data.vertices: v.co = (v.co - c) * 0.75
        put(pc, 'piece')
    if D: put(D, 'dish')
    [put(q, 'bite%d' % i) for i, q in enumerate(st) if q]; export_states(name + '-bites')
two = lambda o: 1.0 if o is None else (0.0 if mid(o).y > 0 else 0.2)   # (the far taco first, the near one after it)
if want('fish-tacos'): ended('fish-tacos', ['paper'], (1, 0, 0), [0.045, 0.005, -0.09, -0.155, -0.195], piece=True, step=two)
if want('funnel-cake'): ended('funnel-cake', ['plate'], (0.45, -0.9, 0), [0.062, 0.03, -0.002, -0.035, -0.066], piece=True)
if want('corn-dog'): ended('corn-dog', ['stick'], (1, 0, 0), [0.085, 0.06, 0.035, 0.01, -0.012])
if want('soft-pretzel'): ended('soft-pretzel', [], (0.25, 1, 0), [0.034, 0.014, -0.006, -0.024, -0.042])
if want('crepe-cone'): ended('crepe-cone', [], (0.2, 0, 1), [0.178, 0.158, 0.135, 0.11, 0.085])
if want('ice-cream-cone-strawberry'): ended('ice-cream-cone-strawberry', [], (0.2, 0, 1), [0.125, 0.108, 0.09, 0.07, 0.05])
