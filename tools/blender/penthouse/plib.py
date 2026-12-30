# Shared by the penthouse's rooms (tools/blender/penthouse/*.py): the P-frame and what kb.py lacks.
# (look() draws with Cycles: this machine has no screen for Workbench)
# Metres, game axes: x east, y up, z south; the origin is the north-west corner of the interior at the main floor
# (.claude/plans/la-penthouse-sizes.md). Materials are named ph:<what>; the game gives each its own surface at real size.
import os, sys, math
import bpy, bmesh
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'buildings'))
import kb
kb.reset(1.0)
COL = {'plaster': 0xefebe3, 'concrete': 0xb9b5ac, 'travertine': 0xd9cbb2, 'paving': 0xd8d0c2, 'oak': 0xa87b4d, 'walnut': 0x5b3a24, 'viola': 0xe9e4df,
       'arabescato': 0xe8e8e6, 'zinc': 0x5d666e, 'bronze': 0x7a5a38, 'steel': 0xb8bec4, 'black': 0x1d2024, 'glass': 0x9fc0cc, 'acrylic': 0xa9dcea, 'water': 0x3aa6cf,
       'pooltile': 0x7cc4dc, 'deck': 0x9b7a55, 'sedum': 0x7d8f4e, 'soil': 0x4a3526, 'gravel': 0x9a958c, 'padwhite': 0xe6e3dc, 'padred': 0xc2412d, 'padyellow': 0xd9b23a,
       'net': 0xb9c4c8, 'padlight': 0x8fe0a0, 'downlight': 0xfff4de, 'cushion': 0xe9e3d7, 'cushionrust': 0xc27a3a, 'leather': 0xb5602f, 'fire': 0xffa640, 'log': 0x4b3626,
       'curtain': 0xd9cdb8, 'spandrel': 0x3f4f4a}
CLEAR = {'glass': .25, 'acrylic': .3, 'water': .7, 'net': .4}
def M(k): return kb.mat('ph:' + k, COL[k], .5, 0, alpha=CLEAR.get(k))
def slab(P, x0, x1, y0, y1, z0, z1, k, **o):
    """A box by its sides (metres)."""
    return kb.box(P, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, M(k), **o)
def cyl(P, r, y0, y1, x, z, k, n=20, r2=None): return kb.cyl(P, r, y1 - y0, x, (y0 + y1) / 2, z, M(k), verts=n, r2=r2)
def mesh(P, verts, faces, k):
    me = bpy.data.meshes.new('m'); me.from_pydata([kb._g2b(*v) for v in verts], [], faces); bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('m', me); o.data.materials.append(M(k)); return kb._link(o, P)
def ring(P, r0, r1, y0, y1, cx, cz, k, a0=0, a1=360, n=48, lift=0):
    """A ring (or a piece of one), r0 to r1; lift: how much higher its outer edge stands."""
    whole = a1 - a0 >= 360; c = n if whole else n + 1; V, F = [], []
    for i in range(c):
        a = math.radians(a0 + (a1 - a0) * i / n)
        for r, y in ((r0, y0), (r1, y0 + lift), (r1, y1 + lift), (r0, y1)): V.append((cx + math.cos(a) * r, y, cz + math.sin(a) * r))
    for i in range(n):
        p, q = i * 4, ((i + 1) % c) * 4
        for j in range(4): F.append((p + j, p + (j + 1) % 4, q + (j + 1) % 4, q + j))
    if not whole: F += [(0, 1, 2, 3), (4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3)]
    return mesh(P, V, F, k)
def bar(P, a, b, w, k):
    """A square bar from a to b."""
    d = [q - p for p, q in zip(a, b)]; l = math.sqrt(sum(v * v for v in d)); m = [(p + q) / 2 for p, q in zip(a, b)]
    return kb.box(P, w, w, l, *m, M(k), ry=math.atan2(d[0], d[2]), rx=0) if abs(d[1]) < 1e-6 else mesh(P, *_beam(a, b, w), k)
def _beam(a, b, w):
    from mathutils import Vector
    A, B = Vector(a), Vector(b); t = (B - A).normalized(); s = t.cross(Vector((0, 1, 0))); s = s.normalized() if s.length > 1e-6 else Vector((1, 0, 0)); u = s.cross(t); V = []
    for p in (A, B): V += [tuple(p + s * i * w / 2 + u * j * w / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return V, [(0, 1, 2, 3), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
def wall_glass(P, ax, at, a, b, y0, y1, transoms=(), bay=1.5, door=None, frame='zinc', deep=.18):
    """A curtain wall along ax ('x' or 'z') at `at` from a to b: bars at every bay, transoms, one pane between. door: (from, to, height), left open."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    n = max(1, round((b - a) / bay)); posts = [a + .03 + (b - a - .06) * i / n for i in range(n + 1)]
    if door:
        posts = [p for p in posts if not door[0] - .4 < p < door[1] + .4]
        for e in door[:2]: bx(e - .03, e + .03, y0, y1, deep, frame)
        m = round((door[1] - door[0]) / bay)
        for i in range(1, m): e = door[0] + (door[1] - door[0]) * i / m; bx(e - .03, e + .03, door[2] + .08, y1, deep, frame)
        bx(door[0], door[1], y0 + door[2], y0 + door[2] + .08, deep, frame)
    for p in posts: bx(p - .03, p + .03, y0, y1, deep, frame)
    for t in [y0 + .04, *transoms, y1 - .04]:
        for u0, u1 in ([(a, door[0]), (door[1], b)] if door and t < y0 + door[2] else [(a, b)]): bx(u0, u1, t - .04, t + .04, deep * .8, frame)
    if door: bx(a, door[0], y0, y1, .03, 'glass'); bx(door[1], b, y0, y1, .03, 'glass'); bx(door[0], door[1], y0 + door[2], y1, .03, 'glass')
    else: bx(a, b, y0, y1, .03, 'glass')
def leaf(P, ax, at, a, b, y0, h):
    """One sliding door leaf (its own node, so it moves)."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    for u in (a, b - .06): bx(u, u + .06, y0, y0 + h, .05, 'zinc')
    for v in (y0, y0 + h - .06): bx(a + .06, b - .06, v, v + .06, .05, 'zinc')
    bx(a + .06, b - .06, y0 + .06, y0 + h - .06, .025, 'glass'); bx(b - .14, b - .11, y0 + .9, y0 + 1.2, .11, 'bronze')
def rail(P, ax, at, a, b, y=0, h=1.1):
    """A glass guard: 12 mm panes 1.5 m long, a shoe, a slim cap."""
    def bx(u0, u1, v0, v1, t, k): slab(P, *((u0, u1, v0, v1, at - t / 2, at + t / 2) if ax == 'x' else (at - t / 2, at + t / 2, v0, v1, u0, u1)), k)
    n = max(1, round((b - a) / 1.5)); w = (b - a) / n
    for i in range(n): bx(a + i * w + .012, a + (i + 1) * w - .012, y + .02, y + h, .012, 'glass')
    bx(a, b, y, y + .12, .07, 'steel'); bx(a, b, y + h, y + h + .035, .045, 'steel')
def out(name, **meta):
    p = os.path.join(ROOT, 'assets', 'models', 'la-penthouse', name + '.glb'); r = kb.finish(p, meta={'prop': 'la_penthouse_' + name, 'units_per_model': 1.0, **meta}, render=None)
    f = p.replace('.glb', '.footprint.json')
    if os.path.exists(f): os.remove(f)
    return r
def look(path, cam, at, lens=30, hide=(), size=(1000, 750)):
    """A quick picture (Workbench) from cam to at, both in the P-frame."""
    sc = bpy.context.scene; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.lens = lens; c.data.clip_end = 500; sc.collection.objects.link(c)
    from mathutils import Vector
    A, B = Vector(kb._g2b(*cam)), Vector(kb._g2b(*at)); c.location = A; c.rotation_euler = (B - A).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c
    for o in sc.objects:
        if o.parent and o.type == 'MESH': o.hide_render = o.parent.name in hide
    s = sc.display.shading; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; _sun(sc); s.light = 'STUDIO'; s.color_type = 'MATERIAL'; s.show_shadows = True; s.show_cavity = True
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.render.film_transparent = False
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def _sun(sc):
    if 'sun' in bpy.data.objects: return
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3; o = bpy.data.objects.new('sun', l); o.rotation_euler = (.7, -.5, 0); sc.collection.objects.link(o)
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.75, .85, 1, 1); bg.inputs[1].default_value = .8
