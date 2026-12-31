# Beds as they are slept in, for rooms with baked light: cloth laid over them by Blender's own cloth, pillows sewn (real.py). Each lies out along +z
# from its headboard. Original work, CC0. Sizes: a king mattress 1.93 x 2.03, its top 0.58 over the floor, the duvet's 0.63 to 0.67 (est. from common beds).
from real import *
SIM = None
def _body(boxes):
    """What cloth falls on: boxes with round edges."""
    out = []
    for x0, x1, y0, y1, z0, z1, r in boxes:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), -(z0 + z1) / 2 + v.co.y * (z1 - z0), (y0 + y1) / 2 + v.co.z * (y1 - y0)))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=5, profile=.5, affect='EDGES'); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); out.append(o)
    return out
def _fall(on, V, F, gap, stiff, heavy, loose, frames, held=()):
    """The points of a cloth when it has come to rest (kept in RAW=<folder>: the same cloth falls only once)."""
    global SIM; import time, hashlib; t0 = time.time(); key = hashlib.md5(repr(([[round(c, 4) for c in v] for v in V], [[round(c, 4) for c in v.co] for b in on for v in b.data.vertices], gap, stiff, heavy, loose, frames, held)).encode()).hexdigest()[:16]; kept = os.path.join(os.environ.get('RAW', '/nowhere'), f'cloth-{key}.npy')
    if os.path.exists(kept): return np.load(kept)
    SIM = SIM or bpy.data.scenes.new('sim'); sc = SIM   # (a scene of its own: in the house's every step worked out all of the house)
    me = bpy.data.meshes.new('c'); me.from_pydata(V, [], F); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); [sc.collection.objects.link(b) for b in on]; vl = sc.view_layers[0]; vl.update()
    for b in on: q = b.modifiers.new('hit', 'COLLISION'); b.collision.thickness_outer = gap; b.collision.cloth_friction = 12; b.collision.damping = .6
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = heavy; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 8; s.bending_stiffness = stiff; s.air_damping = 2; s.shrink_min = -loose; q = c.collision_settings; q.collision_quality = 3; q.distance_min = .006; q.use_self_collision = True; q.self_distance_min = .008
    if held: g = o.vertex_groups.new(name='held'); g.add(list(held), 1, 'REPLACE'); s.vertex_group_mass = 'held'
    c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    d = bpy.data.meshes.new_from_object(o.evaluated_get(vl.depsgraph)); co = np.empty(len(d.vertices) * 3, 'f'); d.vertices.foreach_get('co', co)
    for b in on: b.modifiers.remove(b.modifiers['hit'])
    [sc.collection.objects.unlink(b) for b in on]; bpy.data.objects.remove(o); print('T cloth', round(time.time() - t0, 1)); np.save(kept, co) if os.environ.get('RAW') else None; return co
def lay(on, x0, x1, z0, z1, y, k, n, m, loose=.03, stiff=1.5, heavy=.5, frames=70, hem=.022, puff=0, wave=.006, seed=0, turn=0, gap=.008, held=None):
    """A cloth x0 to x1, z0 to z1 let fall from y on the bodies `on`: n x m fields. loose: how much larger it is than its place (its folds); puff: how full it is;
    hem: its edge turned under; held(x, z): what of it cannot slip; turn: laid a little crooked (degrees). Gives back its shape as a body the next cloth can fall on."""
    rn = random.Random(seed); ph = [rn.uniform(0, 6.3) for _ in range(6)]; V = []; F = [(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j) for i in range(n) for j in range(m)]; a = math.radians(turn); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for i in range(n + 1):
        for j in range(m + 1): u, v = (x0 - cx) + (x1 - x0) * i / n, (z0 - cz) + (z1 - z0) * j / m; V.append(kb._g2b(cx + u * math.cos(a) - v * math.sin(a), y + wave * (math.sin(u * 7 + v * 3 + ph[0]) + math.sin(v * 9 - u * 4 + ph[1]) + .6 * math.sin(u * 17 + v * 11 + ph[2])), cz + u * math.sin(a) + v * math.cos(a)))
    A = _fall(on, V, F, gap, stiff, heavy, loose, frames, [i * (m + 1) + j for i in range(n + 1) for j in range(m + 1) if held(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * j / m)] if held else ()).reshape(n + 1, m + 1, 3).copy()
    # (its points along their own normals: full where it lies free, thin at its edge; the hem goes under)
    du, dv = np.gradient(A, axis=0), np.gradient(A, axis=1); N = np.cross(du, -dv); N /= np.linalg.norm(N, axis=2)[..., None] + 1e-9; N = N if N[n // 2, m // 2, 2] > 0 else -N
    I, J = np.meshgrid(np.arange(n + 1), np.arange(m + 1), indexing='ij'); e = np.minimum(np.minimum(I, n - I) * (x1 - x0) / n, np.minimum(J, m - J) * (z1 - z0) / m); f = 1 - np.exp(-e / .05); A = A + N * ((.004 + puff * f * (.8 + .2 * np.sin(I * .55 + ph[3]) * np.sin(J * .5 + ph[4])))[..., None])
    G = np.empty((n + 3, m + 3, 3)); G[1:-1, 1:-1] = A; Ng = np.empty_like(G); Ng[1:-1, 1:-1] = N
    for g in (G, Ng): g[0], g[-1] = g[1], g[-2]; g[:, 0], g[:, -1] = g[:, 1], g[:, -2]
    IN = np.zeros_like(G); IN[0, 1:-1] = G[2, 1:-1] - G[1, 1:-1]; IN[-1, 1:-1] = G[-3, 1:-1] - G[-2, 1:-1]; IN[1:-1, 0] = G[1:-1, 2] - G[1:-1, 1]; IN[1:-1, -1] = G[1:-1, -3] - G[1:-1, -2]
    IN[0, 0] = IN[0, 1]; IN[0, -1] = IN[0, -2]; IN[-1, 0] = IN[-1, 1]; IN[-1, -1] = IN[-1, -2]; L_ = np.linalg.norm(IN, axis=2); w = L_ > 1e-6; IN[w] /= L_[w][:, None]; G[w] += IN[w] * hem * .35 - Ng[w] * hem
    U = [(q[0], q[2], -q[1]) for q in G.reshape(-1, 3)]; M_ = m + 3; out = grid([U[i * M_:(i + 1) * M_] for i in range(n + 3)], k)
    if out.data.polygons[(n // 2) * (m + 2) + m // 2].normal.z < 0: out.data.flip_normals()
    b = out.copy(); b.data = out.data.copy(); return b
def bed(x, z, yaw, w=1.93, l=2.03, throw='rustwool', head='boucle', seed=0, wide=None, up=0):
    """A walnut platform with a stuffed headboard in five panels, a mattress, a duvet folded back, a wool throw over its foot, six pillows. wide: the headboard's own width."""
    H = wide or w + .5
    with Put(x, 0, z, yaw):
        h = w / 2
        rbox(-h - .05, h + .05, .17, .30, .07, l + .11, 'walnut', .01, 2); rbox(-h + .12, h - .12, 0, .17, .3, l - .2, 'black', .004)
        rbox(-H / 2, H / 2, .17, 1.18, 0, .035, 'walnut', .005); n = 5; q = (H - .03) / n
        for i in range(n): padded(-H / 2 + .015 + i * q + .003, -H / 2 + .015 + (i + 1) * q - .003, .32, 1.165, .036, .105, head, .03, .012, seed=seed + i, res=.14)
        padded(-h, h, .30, .575, .12, l + .06, 'bedlinen', .055, .004, seed=seed, res=.3)
        base = _body([(-h, h, .2, .575, .12, l + .06, .05), (-h - .05, h + .05, .1, .30, .07, l + .11, .01)])
        d = lay(base, -h - .34, h + .34, .66, l + .31, .592, 'bedlinen', 62, 46, loose=.035, stiff=2.5, heavy=.45, puff=.030, hem=.03, wave=.009, seed=seed + 1, held=lambda u, v: abs(u) < h - .08 and v < .72)
        t = lay([d], -h - .36, h + .36, .62, .98, .665, 'bedlinen', 58, 10, loose=.02, stiff=2, heavy=.4, puff=.012, hem=.034, wave=.004, seed=seed + 2, gap=.010, held=lambda u, v: abs(u) < h - .08 and v < .67)
        r = lay([d], -h - .30, h + .30, l - .66, l - .10, .672, throw, 60, 18, loose=.03, stiff=.8, heavy=.4, puff=.004 + up, hem=.008, wave=.008, seed=seed + 3, turn=2.5, gap=.022, held=lambda u, v: abs(u) < .1)
        for a in (-1, 1):
            u = a * w / 4; cushion((u, .81, .235), .68, .52, .25, 'bedlinen', 17, yaw=-2 * a, roll=1.5 * a, seed=seed + 2 + a, fill=5, keep=.3); cushion((u + .02 * a, .755, .44), .72, .48, .25, 'bedlinen', 38, yaw=3 * a, roll=-2 * a, seed=seed + 4 + a, fill=5, keep=.3)
        cushion((.03, .77, .64), .62, .34, .17, head if head != 'boucle' else 'linenpillow', 36, yaw=3, seed=seed + 7, fill=4.6, keep=.2)
        for o in (*base, d, t, r): bpy.data.objects.remove(o)
def nightstand(x, z, yaw, seed=0, side=1):
    """Hung on the wall: walnut, two drawers with a shadow line, a marble top; a carafe, books, a small vase."""
    with Put(x, 0, z, yaw):
        rbox(-.29, .29, .24, .52, .005, .42, 'walnut', .004); rbox(-.295, .295, .52, .54, .002, .43, 'arabescato', .004, 2)
        for a, b in ((.247, .373), (.381, .513)): rbox(-.284, .284, a, b, .42, .438, 'walnut', .003); rbox(-.07, .07, b - .016, b - .010, .438, .452, 'bronze', .002)
        pile(-.12 * side, .54, .2, math.pi / 2 + .1 * side, (22, 47, 5)[seed % 2:], .15, .21); prop('ceramic_vase_04', .15 * side, .54, .15, .4, .42, 340); turnedr(((.001, .54), (.03, .54), (.032, .55), (.032, .63), (.0305, .63), (.030, .552), (.001, .551)), .1 * side, .31, 'glass', 20)
def bench(x, z, yaw, l=1.4, k='cognac', seed=0):
    """A bench at the foot of a bed: one long leather cushion on a frame of bronze bars."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            b = a * (l / 2 - .1); _t = smoothpts([(b, .33, -.17), (b, .02, -.19), (b, .011, -.17), (b, .011, .17), (b, .02, .19), (b, .33, .17)], 40); real_tube(_t, .011)
        rbox(-l / 2 + .02, l / 2 - .02, .325, .35, -.19, .19, 'walnut', .005); n = 3; w = (l - .02) / n
        for i in range(n): cushion((-l / 2 + .01 + (i + .5) * w, .405, 0), w - .004, .42, .105, k, 90, seed=seed + i, side=.06, fill=4, piping=k, res=.05, dent=(0, 0, .16, .008), soft=1.6)
def real_tube(p, r, k='bronze', n=10): return _t(p, r, k, n)
def _t(p, r, k, n):
    import real; return real._tubeg(p, r, k, n)
def rod(x, y0, y1, z, top, r=.013, watts=14):
    """A slim rod of clear light on a wire beside a bed."""
    turnedr(((.001, y0), (r * .9, y0), (r, y0 + .006), (r, y1), (.001, y1)), x, z, 'led', 14); turnedr(((r + .0025, y1 - .002), (r + .0025, y1 + .075), (r * .5, y1 + .082), (.001, y1 + .082)), x, z, 'champagne', 20); turnedr(((.001, y0 - .012), (r + .0025, y0 - .012), (r + .0025, y0 + .002)), x, z, 'champagne', 20)
    taper((x, y1 + .08, z), (x, top - .02, z), .003, .003, 'black', .0002); turnedr(((.001, top - .02), (.045, top - .02), (.048, top - .014), (.048, top - .001)), x, z, 'champagne', 28)
    for i in range(3): glow(x, y0 + (y1 - y0) * (i + .5) / 3, z, watts / 3, .03)
def picture(x, y, w, h, k, lamp=True):
    """Stretched canvas in a thin walnut tray frame on the wall at z 0, facing +z, its slim lamp over it."""
    for a in ((-w / 2, -w / 2 + .014, -h / 2, h / 2), (w / 2 - .014, w / 2, -h / 2, h / 2), (-w / 2 + .014, w / 2 - .014, -h / 2, -h / 2 + .014), (-w / 2 + .014, w / 2 - .014, h / 2 - .014, h / 2)): rbox(x + a[0], x + a[1], y + a[2], y + a[3], .001, .046, 'walnut', .002)
    slab(S(), x - w / 2 + .014, x + w / 2 - .014, y - h / 2 + .014, y + h / 2 - .014, .001, .012, 'black'); rbox(x - w / 2 + .021, x + w / 2 - .021, y - h / 2 + .021, y + h / 2 - .021, .012, .036, 'canvas', .002); furn.canvas(x - w / 2 + .023, x + w / 2 - .023, y - h / 2 + .023, y + h / 2 - .023, .0365, k); kb._parts[S()][-1]['laid'] = 1
    if lamp:
        q = min(.42, w * .45); _t([(x, y + h / 2 + .03, .001), (x, y + h / 2 + .09, .03), (x, y + h / 2 + .10, .15)], .005, 'champagne', 8); rbox(x - q, x + q, y + h / 2 + .095, y + h / 2 + .107, .14, .164, 'champagne', .002); slab(S(), x - q + .004, x + q - .004, y + h / 2 + .093, y + h / 2 + .0948, .143, .161, 'led')
        for u in (-.5, .5): glow(x + u * q, y + h / 2 + .08, .152, 2.6, .03, 'SPOT', 120)
def cabinet(w=.8, h=2.25, deep=.34, seed=0):
    """A tall open case against the wall at z 0, facing +z: black steel posts, walnut shelves and back, a line of light under each shelf, books and a few things. Between -w/2 and w/2."""
    rn = random.Random(seed); THINGS.clear(); B = ([], [], [])
    with Put(0, 0, 0, math.pi / 2):   # (made facing -x)
        x = -deep; rbox(-.02, -.002, .06, h, -w / 2 + .01, w / 2 - .01, 'walnut', .002)
        for a in (-1, 1):
            for u in (x + .01, -.012): rbox(u - .01, u + .01, 0, h + .01, a * (w / 2) - .01, a * (w / 2) + .01, 'black', .002)
        n = 6; g = (h - .12) / n
        for i in range(n + 1):
            y = .09 + i * g; rbox(x, -.02, y, y + .026, -w / 2 + .012, w / 2 - .012, 'walnut', .003)
            if i: slab(S(), x + .03, x + .042, y - .004, y, -w / 2 + .03, w / 2 - .03, 'striplight'); glow(x + .06, y - .03, 0, 1.1, .05, 'SPOT', 150)
            if i < n: shelf_of_books(B, x + .05, y + .026, -w / 2 + .02, w / 2 - .02, g - .05, rn, .7) if i % 3 != 1 else THINGS.extend([(x + .15, y + .026, -.16, g), (x + .15, y + .026, .14, g)])
        bookmesh(*B)['turned'] = 1   # (their light: bake.py Atlas 'front' is for spines that look to -x)
        for i, (tx, ty, tz, room) in enumerate(THINGS):
            s = min(.24, room * .72); q = i % 4
            if q == 0: prop('ceramic_vase_01', tx, ty, tz, i, s / .4, 420)
            elif q == 1: prop('brass_vase_02', tx, ty, tz, i, s / .53, 420, k='brass')
            elif q == 2: prop('ceramic_vase_04', tx, ty, tz, i, s / .34, 420)
            else: turnedr(((.001, ty), (.035, ty), (.035, ty + .012), (.006, ty + .016), (.006, ty + .03)), tx, tz, 'black', 20); ball(tx, ty + .08, tz, .05, 'viola', 24)
def sidetable(x, z, h=.5, r=.2): turnedr(((.001, 0), (.14, 0), (.15, .01), (.02, .03), (.016, h - .06), (.03, h - .04), (r - .005, h - .03), (r, h - .02), (r - .005, h - .001), (.001, h)), x, z, 'bronze', 40)
def flatwall(z0, z1, y0, y1, w=.64, deep=.03):
    """Walnut boards on a wall at x 0, facing -x: eased edges, a black shadow line between them."""
    n = max(1, round((z1 - z0) / w)); q = (z1 - z0) / n; slab(S(), -.006, -.001, y0, y1, z0, z1, 'black')
    for i in range(n): rbox(-deep, -.006, y0, y1, z0 + i * q + .003, z0 + (i + 1) * q - .003, 'walnut', .002)
def drapes_in(ax, at, a, b, y0, y1, look, k='curtain', seed=0):
    """Curtains whose shown side looks along `look` (+1, -1) of the axis across them."""
    import real; o = real.drapes(ax, at, a, b, y0, y1, k, seed); n = sum((f.normal * f.area for f in o.data.polygons), Vector()); d = -n.y if ax == 'x' else n.x
    if d * look < 0: o.data.flip_normals()
    return o
