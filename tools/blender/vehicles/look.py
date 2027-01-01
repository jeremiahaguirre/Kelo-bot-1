# The detail kit of the vehicles (CC0, own work), on top of vkit.py: what the skins and the Workshop machines are made with, for vehicles.
# Metres in the GAME frame (x forward, y up, z right). Everything is drawn into the part that is open (`with on(empty):`, the body at first) in a
# material named from PAL (js/vehiclesurfaces.js gives those names their real surface); finish() makes one mesh per part and material, its edges
# rounded by weighted normals, so a bevel costs one row of faces. `decal_*` materials are signs and lettering, 3 mm off their wall.
import bpy, bmesh, math, os, re, subprocess, sys
from collections import Counter
from contextlib import contextmanager
from mathutils import Matrix, Vector
import vkit
from vkit import mat, empty, reset, export, render, share_meshes, bbox

PAL = {  # name: colour, metal, rough
  'paint_yellow': (0xf2b705, .12, .38), 'paint_white': (0xe8e8e4, .1, .35), 'paint_grey': (0x565b61, .2, .5), 'frame_dark': (0x23272d, .3, .6), 'black': (0x15171a, 0, .75),
  'steel': (0x7b828b, .7, .4), 'exhaust_steel': (0x9aa0a6, .8, .35), 'auger_steel': (0x9ca3af, .8, .35), 'wear_steel': (0x8b8f94, .7, .5), 'chain': (0x4b4e52, .7, .5), 'alu': (0xb9bdc2, .8, .35), 'chrome': (0xe6e8ea, 1, .12), 'iron': (0x33373c, .5, .6),
  'belt': (0x18191b, 0, .9), 'track_rubber': (0x202226, 0, .95), 'rubber': (0x17181a, 0, .9), 'tyre': (0x1c1c1e, 0, .92),
  'seat': (0x26292e, 0, .85), 'seat_passenger': (0x26292e, 0, .85), 'screen': (0x0b1220, 0, .2), 'console_grey': (0x3a4048, 0, .6),
  'lamp_white': (0xf4f1e2, 0, .2), 'lamp_amber': (0xf59e0b, 0, .3), 'lamp_red': (0xc81e1e, 0, .3), 'mirror': (0xdfe6ea, 1, .05), 'knob_red': (0xc62121, 0, .45), 'lever_yellow': (0xf2c200, 0, .4),
  'bit_black': (0x15171a, 0, .7), 'bit_steel': (0x7b828b, 0, .4), 'bit_green': (0x2f9e44, 0, .4), 'bit_tread': (0xb4bac1, 0, .4), 'decal_black': (0x111214, 0, .6), 'decal_yellow': (0xf5c400, 0, .5), 'decal_white': (0xf1f1ee, 0, .5), 'decal_red': (0xc62121, 0, .5) }
# (small coloured things, signs, knobs, lamps, screens, go into one mesh per part, `bits`, coloured at its corners: one draw for all of them)
BITS = re.compile('^(decal_|knob_|lever_|lamp_|bit_|screen)')
COLOURED = {'bits': .45}      # materials coloured at their corners, and how rough each is; INTO: names that go into another one than `bits` (carkit.py)
INTO = []
SAME = {'wear_steel': 'steel', 'chain': 'steel', 'alu': 'steel', 'exhaust_steel': 'steel', 'auger_steel': 'steel', 'track_rubber': 'rubber', 'belt': 'rubber', 'mirror': 'chrome'}   # a script may take one out
def M(name):
    if name in COLOURED: return vkit._mats.get(name) or mat(name, 0xffffff, metal=0, rough=COLOURED[name])
    if name in vkit._mats: return vkit._mats[name]
    c, m, r = PAL[name]; e = c if name.startswith('lamp') else None
    return mat(name, c, metal=m, rough=r, emit=e, emit_strength=.35)
def colour(name, rgb, metal=0, rough=.5): PAL[name] = (rgb, metal, rough)
def glass(rgb=0xa9c3cf, alpha=.28): return mat('glass', rgb, metal=0, rough=.06, alpha=alpha)

_bm, _part, _stack, _tags, _tag, _count = {}, [None], [Matrix()], {}, [None], Counter()
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def begin():
    reset(); vkit._mats.clear(); b = empty('body'); _part[0] = b; return b
@contextmanager
def on(e):
    """What follows belongs to this Empty and is drawn in its frame."""
    _part.append(e); _stack.append(Matrix())
    try: yield e
    finally: _part.pop(); _stack.pop()
@contextmanager
def at(x=0, y=0, z=0, rx=0, ry=0, rz=0, mirror=False):
    """Drawn in a turned frame (degrees), its origin at x, y, z; mirror: z turned over (the left hand side)."""
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X')
    if mirror: m = m @ Matrix.Diagonal((1, 1, -1, 1))
    _stack.append(_stack[-1] @ m)
    try: yield
    finally: _stack.pop()
def both(): 
    """for _ in both(): drawn for the right side (+z), and turned over for the left."""
    for s in (1, -1):
        with at(mirror=s < 0): yield s
@contextmanager
def tag(name):
    _tag.append(name)
    try: yield
    finally: _tag.pop()
def _calls():
    f = sys._getframe(2)
    while f.f_back and f.f_code.co_filename.endswith(('look.py', 'truckkit.py', 'rollerkit.py', 'farmkit.py', 'carkit.py')): f = f.f_back
    return [f]
_alias = [{}]
@contextmanager
def same(**k):
    """Here these materials are drawn as others (fewer draws on a small part): same(steel='frame_dark')."""
    _alias.append(k)
    try: yield
    finally: _alias.pop()
def put(bm, name, uv=False):
    m = C @ _stack[-1]; bm.transform(m); _count[' '.join('%s:%d' % (f.f_code.co_name, f.f_lineno) for f in _calls())] += sum(len(f.verts) - 2 for f in bm.faces)
    if m.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    to = next((g for r, g in INTO if r.match(name)), 'bits' if BITS.match(name) else None)
    if to:
        c = PAL[name][0]; lin = lambda q: q/12.92 if q <= .04045 else ((q + .055)/1.055)**2.4; L = bm.verts.layers.float_color.new('Color'); rgb = [lin(((c >> k) & 255)/255) for k in (16, 8, 0)] + [1]
        for v in bm.verts: v[L] = rgb
        name = to
    name = SAME.get(name, name); name = _alias[-1].get(name, name)
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    if name in COLOURED and (_part[-1].name, name) not in _bm: t = _bm.setdefault((_part[-1].name, name), bmesh.new()); t.verts.layers.float_color.new('Color')
    _bm.setdefault((_part[-1].name, name), bmesh.new()).from_mesh(me)
    if _tag[-1]: _tags.setdefault(_tag[-1], []).append((_part[-1].name, me))
    else: bpy.data.meshes.remove(me)

# --- shapes -------------------------------------------------------------------------------------------------------------------------------
def _bevel(bm, b, seg=1, ang=.6):
    if b > .0004:
        bm.normal_update(); es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > ang]
        bmesh.ops.bevel(bm, geom=es, offset=b, segments=seg, affect='EDGES', profile=.5, clamp_overlap=True)
def box(x0, x1, y0, y1, z0, z1, m, b=.008, seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = ((x0+x1)/2 + v.co.x*(x1-x0), (y0+y1)/2 + v.co.y*(y1-y0), (z0+z1)/2 + v.co.z*(z1-z0))
    _bevel(bm, min(b, *(abs(a)*.45 for a in (x1-x0, y1-y0, z1-z0))), seg); put(bm, m)
def cb(x, y, z, w, h, d, m, b=.008, seg=1): box(x-w/2, x+w/2, y-h/2, y+h/2, z-d/2, z+d/2, m, b, seg)
def prism(pts, a0, a1, m, axis='z', b=.008, seg=1):
    """An outline [(u, v)] drawn out from a0 to a1: axis z: (x, y); y: (x, z); x: (z, y)."""
    P = {'x': lambda u, v, a: (a, v, u), 'y': lambda u, v, a: (u, a, v), 'z': lambda u, v, a: (u, v, a)}[axis]
    loft([[P(u, v, a) for u, v in pts] for a in (a0, a1)], m, b=b, seg=seg)
def loft(rings, m, cap=True, closed=True, b=0, seg=1):
    """Skin over rings of points (all as many points)."""
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in r] for r in rings]; n = len(R[0])
    for a, c in zip(R, R[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; q = [a[i], a[j], c[j], c[i]]
            if (a[i].co - a[j].co).length < 1e-6: q = [a[i], c[j], c[i]]
            elif (c[i].co - c[j].co).length < 1e-6: q = [a[i], a[j], c[i]]
            bm.faces.new(q)
    if cap and closed: bm.faces.new(R[0]); bm.faces.new(R[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _bevel(bm, b, seg); put(bm, m)
def cells(G, kind, out):
    """A skin over a grid of points G[i][j], every cell in the material kind(i, j) names (None: open): body panels with their joints and windows in one shape.
    out(q): which way is outside at the point q."""
    by = {}
    for i in range(len(G)-1):
        for j in range(len(G[0])-1):
            m = kind(i, j)
            if m: by.setdefault(m, []).append((i, j))
    for m, L in by.items():
        bm = bmesh.new(); V = {}
        def v(i, j):
            if (i, j) not in V: V[(i, j)] = bm.verts.new(G[i][j])
            return V[(i, j)]
        for i, j in L: bm.faces.new((v(i, j), v(i, j+1), v(i+1, j+1), v(i+1, j)))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
        for f in bm.faces:
            f.normal_update()
            if f.normal.dot(Vector(out(f.calc_center_median()))) < 0: f.normal_flip()
        put(bm, m)
def plate(pts, t, m, b=0):
    """A flat plate from its outline in space, t thick, half to each side."""
    P = [Vector(p) for p in pts]; n = sum(((P[i]-P[0]).cross(P[i+1]-P[0]) for i in range(1, len(P)-1)), Vector()).normalized() * t / 2
    loft([[p - n for p in P], [p + n for p in P]], m, b=b)
def cyl(p0, p1, r, m, r1=None, seg=None, cap=True, b=0):
    a, c = Vector(p0), Vector(p1); d = c - a; r1 = r if r1 is None else r1; R = max(r, r1)
    seg = seg or (6 if R < .012 else 8 if R < .025 else 12 if R < .07 else 18 if R < .2 else 28)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r, radius2=r1, depth=d.length)
    if b and cap: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and max(len(f.verts) for f in e.link_faces) > 4], offset=b, segments=1, affect='EDGES')
    bm.transform(Matrix.Translation((a + c) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()); put(bm, m)
def lathe(prof, m, axis='z', x=0, y=0, z=0, seg=24, cap=True, ring=False):
    """Turned about the axis through x, y, z: [(radius, along)]; ring: the outline closes on itself (a tyre)."""
    A = {'z': lambda r, c, s, h: (x + r*c, y + r*s, z + h), 'y': lambda r, c, s, h: (x + r*c, y + h, z + r*s), 'x': lambda r, c, s, h: (x + h, y + r*c, z + r*s)}[axis]
    bm = bmesh.new(); rows = [[bm.verts.new(A(r, math.cos(2*math.pi*s/seg), math.sin(2*math.pi*s/seg), h)) for s in range(seg)] if r > 1e-5 else [bm.verts.new(A(0, 0, 0, h))] * seg for r, h in prof]
    for a, c in list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if ring else []):
        for s in range(seg):
            q = list(dict.fromkeys((a[s], c[s], c[(s+1) % seg], a[(s+1) % seg])))
            if len(q) > 2: bm.faces.new(q)
    if cap and not ring:
        for row in (rows[0], rows[-1]):
            if row[0] is not row[1]: bm.faces.new(row)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(bm, m)
def ball(x, y, z, r, m, seg=10, sy=1): lathe([(r*math.sin(math.pi*i/5), -r*sy*math.cos(math.pi*i/5)) for i in range(6)], m, 'y', x, y, z, seg)
def _sweep(Q, r, m, seg):
    bm = bmesh.new(); rows = []; side = None
    for i, q in enumerate(Q):
        d = (Q[min(i+1, len(Q)-1)] - Q[max(i-1, 0)]).normalized(); side = (side - d * side.dot(d)).normalized() if side else d.orthogonal().normalized(); up = d.cross(side)
        rows.append([bm.verts.new(q + (side * math.cos(2*math.pi*s/seg) + up * math.sin(2*math.pi*s/seg)) * r) for s in range(seg)])
    for a, c in zip(rows, rows[1:]):
        for s in range(seg): bm.faces.new((a[s], a[(s+1) % seg], c[(s+1) % seg], c[s]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(bm, m)
def flat(pts, m):
    """One face, seen from the side its points go round against the clock: signs, slats, treads."""
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); put(bm, m)
def quad(x0, x1, y0, y1, z, m): flat([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], m)
def nut(u, v, z, r, h, m):
    """A bolt head on the open wall (no underside)."""
    P = [(u + r*math.cos(math.pi*k/2.5), v + r*math.sin(math.pi*k/2.5)) for k in range(5)]; bm = bmesh.new(); A = [bm.verts.new((x, y, z - .004)) for x, y in P]; B = [bm.verts.new((x, y, z + h)) for x, y in P]
    bm.faces.new(B)
    for k in range(5): bm.faces.new((A[k], A[(k+1) % 5], B[(k+1) % 5], B[k]))
    put(bm, m)
look_sweep = lambda Q, r, m, seg=6: _sweep(Q, r, m, seg)      # a tube through these very points
def hose(pts, r, m='rubber', seg=5, n=4):
    """A hose that hangs through the points."""
    P = [Vector(p) for p in pts]; Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i-1)], P[i], P[i+1], P[min(len(P)-1, i+2)]
        for k in range(n): t = k / n; Q.append(.5 * ((2*b) + (c-a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t**3))
    _sweep(Q + [P[-1]], r, m, seg)
def rail(pts, r=.017, m='black', bend=.06, seg=6, arc=2):
    """A bent tube: straight from point to point, each corner rounded."""
    P = [Vector(p) for p in pts]; Q = [P[0]]
    for i in range(1, len(P) - 1):
        a, c = P[i-1] - P[i], P[i+1] - P[i]; t = min(bend, a.length * .45, c.length * .45); p, q = P[i] + a.normalized() * t, P[i] + c.normalized() * t
        Q += [p.lerp(P[i], k/arc).lerp(P[i].lerp(q, k/arc), k/arc) for k in range(arc + 1)]
    _sweep(Q + [P[-1]], r, m, seg)

# --- what every machine has. Walls: face 'z' looks right, '-z' left, 'x' forward, '-x' back, 'y' up ------------------------------------------
_F = {'z': (0, 0), '-z': (180, 0), 'x': (90, 0), '-x': (-90, 0), 'y': (0, -90)}
def wall(x, y, z, face='z', rz=0): return at(x, y, z, ry=_F[face][0], rx=_F[face][1]) if not rz else at(x, y, z, ry=_F[face][0], rx=_F[face][1], rz=rz)
def bolts(pts, r=.011, m='steel', h=.008):
    """Heads on the open wall (its z looks out): [(u, v)]."""
    for u, v in pts: nut(u, v, 0, r, h, m)
def ring(R, n, r=.011, m='steel', z=0, h=.008, a0=0):
    for i in range(n): a = a0 + 2*math.pi*i/n; nut(R*math.cos(a), R*math.sin(a), z, r, h, m)
def louvre(w, h, n=6, m='frame_dark', back='black', b=.012):
    """A vent on the open wall, w by h about its middle: frame, dark hole, slanted slats."""
    quad(-w/2, w/2, -h/2, h/2, .002, back)
    for y0, y1, x0, x1 in ((-h/2-b, -h/2, -w/2-b, w/2+b), (h/2, h/2+b, -w/2-b, w/2+b), (-h/2, h/2, -w/2-b, -w/2), (-h/2, h/2, w/2, w/2+b)): box(x0, x1, y0, y1, -.004, .010, m, 0)
    for i in range(n):
        y = -h/2 + (i+.5)*h/n; k = h/n*.42; flat([(-w/2, y-k, .010), (w/2, y-k, .010), (w/2, y+k, .001), (-w/2, y+k, .001)], m)
def mesh_grille(w, h, nx, ny, m='black', back='black', b=.014):
    quad(-w/2, w/2, -h/2, h/2, .002, back)
    for y0, y1, x0, x1 in ((-h/2-b, -h/2, -w/2-b, w/2+b), (h/2, h/2+b, -w/2-b, w/2+b), (-h/2, h/2, -w/2-b, -w/2), (-h/2, h/2, w/2, w/2+b)): box(x0, x1, y0, y1, -.004, .016, m, 0)
    for i in range(nx): u = -w/2 + (i+.5)*w/nx; quad(u-.005, u+.005, -h/2, h/2, .012, m)
    for i in range(ny): v = -h/2 + (i+.5)*h/ny; quad(-w/2, w/2, v-.005, v+.005, .010, m)
def door(w, h, m, gap=.006, t=.014, hinge=-1, latch=True, b=.004, core='black'):
    """A service panel on the open wall: a dark joint round it, two hinges, a latch."""
    quad(-w/2-gap, w/2+gap, -h/2-gap, h/2+gap, .002, core); box(-w/2, w/2, -h/2, h/2, -.004, t, m, b)
    if hinge:
        for v in (-.32, .32): cyl((hinge*(w/2+gap), v*h-.03, t*.7), (hinge*(w/2+gap), v*h+.03, t*.7), .008, 'steel', seg=4)
    if latch: s = -hinge or 1; box(s*w/2 - s*.05 - .022, s*w/2 - s*.05 + .022, -.035, .035, t-.002, t+.006, 'black', 0); box(s*w/2 - s*.05 - .007, s*w/2 - s*.05 + .007, -.022, .022, t+.004, t+.014, 'steel', 0)
HYD_OUT = {'-z': (0, -1, 0), 'z': (0, 1, 180), '-x': (-1, 0, 90)}      # x and z of the way out, how far its moving parts are turned about y
def hyd_tank(face, gauge, fill, parent=None):
    """A hydraulic tank's level gauge and its filler on an upright side of it (the dump truck's gauge, dumptruck.py: 254 mm between its two hollow bolts, 36 mm wide, est.), places on that side.
    The filler is a side neck, 45 degrees up, its cap on a hinge. js/trackservice.js: ctl_hydoil (the oil in the glass), ctl_hydcap, mark_hydglass, mark_hydfill, mark_hydout (a metre out from the glass)."""
    X, Z, turn = HYD_OUT[face]; turn = math.radians(turn); S, N = 'steel', math.sqrt(.5); out = lambda p, o, u=0: (p[0]+X*o, p[1]+u, p[2]+Z*o)
    if 'bit_oil' not in PAL: colour('bit_oil', 0xd08a12)
    with wall(*gauge, face):
        box(-.018, .018, -.150, .150, -.002, .010, 'alu', .004); box(-.0145, .0145, -.100, .100, .009, .0115, 'decal_white', 0)
        for s in (-1, 1): cb(0, s*.127, .014, .036, .046, .026, 'black', .005); lathe([(.0125, .027), (.0125, .034), (.009, .036), (0, .036)], S, 'z', 0, s*.127, 0, 6, cap=False); box(s*.0165-.0015, s*.0165+.0015, -.104, .104, .008, .027, 'alu', 0)
        for i in range(9): y = -.08 + i*.02; quad(-.0135, -.0135+(.008 if i % 2 == 0 else .005), y-.0008, y+.0008, .0236, 'decal_black')
        quad(.0070, .0100, -.090, .088, .0232, 'decal_white'); quad(.0076, .0094, -.090, .010, .0236, 'decal_red'); quad(.0062, .0108, -.096, -.088, .0238, 'decal_red')      # (its thermometer)
        box(-.015, .015, -.104, .104, .0125, .0265, 'glass', .002)
    empty('mark_hydglass', out(gauge, .0265), parent=parent); empty('mark_hydout', out(gauge, 1), parent=parent)
    # (the oil in it, from its foot up, 0.20 m when the glass is full)
    with on(empty('ctl_hydoil', out(gauge, 0, -.100), parent=parent, ry=turn)): box(-.0143, .0143, 0, .200, -.0222, -.0118, 'bit_oil', 0)
    tip = out(fill, .085*N, .085*N); cyl(out(fill, -.03, -.03), tip, .042, S, seg=16); cyl(out(fill, .050*N, .050*N), out(fill, .060*N, .060*N), .054, S, seg=16)
    with wall(*fill, face): lathe([(.066, 0), (.066, .006), (.050, .010)], S, 'z', 0, 0, 0, 16, cap=False)
    empty('mark_hydfill', tip, parent=parent)
    with on(empty('ctl_hydcap', out(tip, -.052*N, .052*N), parent=parent, ry=turn)):
        with at(0, -.052*N, -.052*N, rx=-135): lathe([(0, 0), (.048, 0), (.050, .006), (.050, .030), (.044, .036), (0, .037)], 'chrome', 'z', seg=18, cap=False); [box(.049*math.cos(math.radians(q))-.004, .049*math.cos(math.radians(q))+.004, .049*math.sin(math.radians(q))-.004, .049*math.sin(math.radians(q))+.004, .006, .030, 'chrome', 0) for q in range(0, 360, 45)]
        cyl((-.02, 0, 0), (.02, 0, 0), .006, S, seg=6)
def lamp(w, h, d=.06, m='lamp_white', body='black', b=.004):
    """A work lamp whose glass looks out of the open wall; its back is the wall."""
    box(-w/2-.008, w/2+.008, -h/2-.008, h/2+.008, -.004, d, body, .008); box(-w/2+.004, w/2-.004, -h/2+.004, h/2-.004, d-.004, d+.005, m, b)
def sign(s=.07):
    """The yellow warning triangle on the open wall."""
    k = s*.866
    def tri(q, m, z): flat([(-s/2*q, -k/3*q, z), (s/2*q, -k/3*q, z), (0, k*2/3*q, z)], m)
    tri(1.12, 'decal_black', .0025); tri(.9, 'decal_yellow', .0040); quad(-s*.05, s*.05, -s*.06, s*.28, .0052, 'decal_black'); quad(-s*.05, s*.05, -s*.2, -s*.1, .0052, 'decal_black')
def info(w=.12, h=.07, m='decal_white'):
    """A small plate of print."""
    quad(-w/2, w/2, -h/2, h/2, .003, m)
    for i in range(3): quad(-w*.42, w*(.4 - .22*(i == 2)), h*(.24-i*.24)-.004, h*(.24-i*.24)+.004, .0042, 'decal_black')
def _letters():
    """The one letter shape of all vehicles, as on number plates: every stroke .16 of the height wide, round letters truly round. Each: its width, its
    strokes [(x, y) or (x, y, radius of the corner)] (closed when the last point is the first), its slanting strokes (x0, y0, x1, y1), cut level."""
    l, b, c, u = .08, .08, .5, .92; r = .52; q = .22; O = [(l, b, q), (r, b, q), (r, u, q), (l, u, q), (l, b, q)]
    return {
        'A': (.68, [[(.2, .3), (.48, .3)]], [(.1, 0, .34, 1), (.58, 0, .34, 1)]), 'B': (.6, [[(l, c), (l, u), (r-.02, u, .21), (r-.02, c, .21), (l, c)], [(l, c), (r, c, .21), (r, b, .21), (l, b), (l, c)]], []),
        'C': (.6, [[(r, .69), (r, u, q), (l, u, q), (l, b, q), (r, b, q), (r, .31)]], []), 'D': (.6, [[(l, b), (r, b, .26), (r, u, .26), (l, u), (l, b)]], []), 'E': (.54, [[(.54, u), (l, u), (l, b), (.54, b)], [(l, c), (.48, c)]], []),
        'F': (.54, [[(.54, u), (l, u), (l, 0)], [(l, c-.02), (.48, c-.02)]], []), 'G': (.6, [[(r, .69), (r, u, q), (l, u, q), (l, b, q), (r, b, q), (r, .47), (.32, .47)]], []), 'H': (.6, [[(l, 0), (l, 1)], [(r, 0), (r, 1)], [(l, c), (r, c)]], []),
        'I': (.16, [[(l, 0), (l, 1)]], []), 'J': (.52, [[(.44, 1), (.44, b, q), (l, b, q), (l, .3)]], []), 'K': (.64, [[(l, 0), (l, 1)]], [(.16, .38, .53, 1), (.27, .55, .54, 0)]), 'L': (.52, [[(l, 1), (l, b), (.52, b)]], []),
        'M': (.76, [[(l, 0), (l, 1)], [(.68, 0), (.68, 1)]], [(.10, 1, .38, .22), (.66, 1, .38, .22)]), 'N': (.62, [[(l, 0), (l, 1)], [(.54, 0), (.54, 1)]], [(.09, 1, .53, 0)]), 'O': (.6, [O], []), 'P': (.6, [[(l, 0), (l, u), (r, u, .23), (r, .44, .23), (l, .44)]], []),
        'Q': (.6, [O], [(.34, .3, .56, 0)]), 'R': (.62, [[(l, 0), (l, u), (r, u, .23), (r, .46, .23), (l, .46)]], [(.32, .46, .54, 0)]), 'S': (.6, [[(r, .71), (r, u, .21), (l, u, .21), (l, c, .21), (r, c, .21), (r, b, .21), (l, b, .21), (l, .29)]], []),
        'T': (.6, [[(0, u), (.6, u)], [(.3, 0), (.3, u)]], []), 'U': (.6, [[(l, 1), (l, b, q), (r, b, q), (r, 1)]], []), 'V': (.66, [], [(.09, 1, .33, 0), (.57, 1, .33, 0)]), 'W': (.92, [], [(.09, 1, .27, 0), (.46, 1, .27, 0), (.46, 1, .65, 0), (.83, 1, .65, 0)]),
        'X': (.64, [], [(.1, 0, .54, 1), (.54, 0, .1, 1)]), 'Y': (.64, [[(.32, 0), (.32, .45)]], [(.09, 1, .32, .4), (.55, 1, .32, .4)]), 'Z': (.58, [[(.02, u), (.56, u)], [(.02, b), (.56, b)]], [(.12, .1, .46, .9)]),
        '0': (.6, [O], []), '1': (.36, [[(.28, 0), (.28, 1)]], [(.06, .74, .24, 1)]), '2': (.58, [[(l, .70), (l, u, .21), (.5, u, .21), (.5, .62, .14), (.42, .5)], [(.02, b), (.58, b)]], [(.12, .1, .43, .54)]),
        '3': (.58, [[(l, .72), (l, u, .2), (.49, u, .2), (.49, c, .2), (.24, c)], [(.24, c), (.5, c, .21), (.5, b, .21), (l, b, .2), (l, .28)]], []), '4': (.62, [[(.44, 0), (.44, 1)], [(.03, .28), (.62, .28)]], [(.12, .28, .41, 1)]), '5': (.58, [[(.52, u), (.1, u), (.1, .56), (.5, .56, .22), (.5, b, .22), (l, b, .2), (l, .27)]], []),
        '6': (.6, [[(r, .72), (r, u, .2), (l, u, q), (l, b, q), (r, b, q), (r, .55, q), (l, .55, .1)]], []), '7': (.56, [[(0, u), (.54, u)]], [(.18, 0, .45, .9)]), '8': (.6, [[(.1, c, .2), (.5, c, .2), (.5, u, .2), (.1, u, .2), (.1, c, .2)], [(l, b, .2), (r, b, .2), (r, c, .2), (l, c, .2), (l, b, .2)]], []),
        '9': (.6, [[(l, .28), (l, b, .2), (r, b, q), (r, u, q), (l, u, q), (l, .45, q), (r, .45, .1)]], []), '.': (.16, [[(l, 0), (l, .16)]], []), '-': (.36, [[(0, c), (.36, c)]], []), ' ': (.26, [], []) }
_abc = _letters()
def _way(P, arc):
    """The middle line of a stroke with its corners rounded, and whether it closes."""
    ring_ = len(P) > 2 and P[0][:2] == P[-1][:2]; P = P[:-1] if ring_ else P; n = len(P); Q = []
    for i, p in enumerate(P):
        v = Vector(p[:2]); r = p[2] if len(p) > 2 else 0
        if r and (ring_ or 0 < i < n-1):
            a, c = Vector(P[i-1][:2]) - v, Vector(P[(i+1) % n][:2]) - v; r = min([r] + [e.length/(2 if len(P[j]) > 2 and (ring_ or 0 < j < n-1) else 1) for e, j in ((a, (i-1) % n), (c, (i+1) % n))]); a, c = a.normalized(), c.normalized()
            o = v + (a + c)*r; Q += [o - c*r*math.cos(t) - a*r*math.sin(t) for t in (math.pi/2*k/arc for k in range(arc+1))]      # (corners are square)
        else: Q.append(v)
    R = []
    for q in Q:
        if not R or (q - R[-1]).length > 1e-4: R.append(q)
    if ring_ and (R[0] - R[-1]).length < 1e-4: R.pop()
    return R, ring_
def text(t, h, m='decal_black', z=.003, r=0):
    """Plain lettering on the open wall, h high, about its middle; r: the wall is a round tube of that radius lying along the words, and they follow it."""
    bm = bmesh.new(); x = -(sum(_abc[c][0] for c in t) + .16*(len(t)-1))/2; w = .08; k = -1 if _stack[-1].determinant() < 0 else 1      # (on a side that is drawn turned over it still reads from left to right)
    def face(q):
        f = bm.faces.new([bm.verts.new((k*h*(x+u), h*(v-.5), z)) for u, v in q]); f.normal_update()
        if f.normal.z < 0: f.normal_flip()
    for c in t:
        wide, strokes, slants = _abc[c]
        for P in strokes:
            Q, closed = _way(P, 3 if h < .16 else 4); n = len(Q); E = []
            for i, q in enumerate(Q):
                a = (q - Q[i-1]).normalized() if closed or i else None; b = (Q[(i+1) % n] - q).normalized() if closed or i < n-1 else None; a = a or b; b = b or a; s = (a + b).normalized(); o = Vector((-s.y, s.x))*w/max(.5, s.dot(a)); E.append((q+o, q-o))
            for i in range(n if closed else n-1): A, B = E[i], E[(i+1) % n]; face((A[0], A[1], B[1], B[0]))
        for x0, y0, x1, y1 in slants: d = w*math.hypot(x1-x0, y1-y0)/abs(y1-y0)*.96; face(((x0-d, y0), (x0+d, y0), (x1+d, y1), (x1-d, y1)))
        x += wide + .16
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=h*1e-4)
    if r:
        for y in (-.3, -.1, .1, .3): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, h*y, 0), plane_no=(0, 1, 0))
        for v in bm.verts: a = v.co.y/r; v.co = (v.co.x, (r+z)*math.sin(a), (r+z)*math.cos(a) - r)
    put(bm, m)
def stripes(w, h, n=6, a='decal_yellow', b='decal_black'):
    """Slanted warning stripes on the open wall."""
    quad(-w/2, w/2, -h/2, h/2, .0025, a); p = w/n
    for i in range(n): u = -w/2 + i*p; flat([(u, -h/2, .0037), (u+p*.5, -h/2, .0037), (min(u+p, w/2), h/2, .0037), (u+p*.5, h/2, .0037)], b)
def mirror(pts, w, h, rz=0, ry=0):
    """A mirror on its arm: pts from its foot to the back of the head; the glass looks back (-x), turned ry degrees."""
    rail(pts, .010, 'black', .04, 6); x, y, z = pts[-1]
    with at(x, y, z, ry=ry): box(-.05, .012, -h/2, h/2, -w/2, w/2, 'black', .016); box(-.054, -.047, -h/2+.014, h/2-.014, -w/2+.014, w/2-.014, 'mirror', 0)
def seat(x, y, z, m='seat', w=.5, base=None, arms=True, back=.56, belt=True):
    """A work seat: y the top of the cushion, x its middle; bolsters, a stitched middle, suspension bellows down to `base`."""
    with at(x, y, z):
        with tag('seat' + ('' if m == 'seat' else '2')):
            box(-.24, .25, -.115, -.012, -w/2+.02, w/2-.02, m, .03)
            for s in (-1, 1): box(-.23, .245, -.045, .012, s*w*.4-.045, s*w*.4+.045, m, .02)
            box(-.30, -.20, -.095, .09, -.16, .16, m, 0)      # the hinge the back stands on
            with at(-.235, .0, 0, rz=6.9):
                box(-.095, .0, .03, back, -w/2+.03, w/2-.03, m, .035)
                for s in (-1, 1): box(-.03, .022, .08, back-.1, s*w*.39-.04, s*w*.39+.04, m, .018)
        if base is not None:
            box(-.2, .2, base, base+.05, -.17, .17, 'black', .01); n = 3; H = -.115 - (base + .05) if base < 0 else 0
            prof = [(.17 if i % 2 else .135, base + .05 + H*i/(2*n)) for i in range(2*n+1)]; loft([[(sx*r*1.05, h, sz*r) for sx, sz in ((-1,-1),(1,-1),(1,1),(-1,1))] for r, h in prof], 'rubber', cap=False)
            box(-.23, .22, -.14, -.105, -.19, .19, 'frame_dark', .01)
        if belt:
            for s in (-1, 1): box(-.24, -.20, -.06, .06, s*(w/2-.01)-.012, s*(w/2-.01)+.012, m, 0)
            box(-.17, -.12, .012, .018, -w/2+.03, w/2-.03, m, 0); box(-.18, -.11, .010, .028, .02, .075, m, 0)
def steering(R, t=.015, spokes=(90, 210, 330), column=.2, m='black', seg=22):
    """In the frame of ctl_steering: the rim round x, spokes to a dished hub, its column."""
    with tag('wheel'):
        lathe([(R + t*math.cos(2*math.pi*k/6), t*math.sin(2*math.pi*k/6)) for k in range(6)], m, 'x', seg=seg, ring=True)
        for a in spokes: a = math.radians(a); plate([(.012, .03*math.sin(a) + .014*math.cos(a), .03*math.cos(a) - .014*math.sin(a)), (0, R*math.sin(a) + .009*math.cos(a), R*math.cos(a) - .009*math.sin(a)), (0, R*math.sin(a) - .009*math.cos(a), R*math.cos(a) + .009*math.sin(a)), (.012, .03*math.sin(a) - .014*math.cos(a), .03*math.cos(a) + .014*math.sin(a))], .008, m)
        lathe([(.0, -.012), (.032, -.010), (.046, .004), (.046, .025), (.03, .045), (.03, column)], m, 'x', seg=10)
def lever(h=.12, lean=(-.03, 0), m='bit_black', knob='ball'):
    """In the frame of its ctl_: a stalk out of its rubber boot, the knob at the top."""
    lathe([(.034, -.006), (.028, .014), (.018, .020), (.008, .040)], 'bit_black', 'y', seg=8, cap=False); cyl((0, 0, 0), (lean[0], h, lean[1]), .006, 'bit_steel')
    if knob == 'ball': ball(lean[0], h + .02, lean[1], .024, m, 8, 1.15)
    else: box(lean[0]-.026, lean[0]+.026, h-.004, h+.044, lean[1]-.026, lean[1]+.026, m, .01)
def pedal(w=.09, h=.13):
    """In the frame of its ctl_: a ribbed rubber pad that leans back."""
    with at(rz=-30):
        box(-.012, 0, -h/2, h/2, -w/2, w/2, 'steel', .003); box(-.022, -.010, -h/2+.008, h/2-.008, -w/2+.006, w/2-.006, 'rubber', .004)
        for i in range(4): box(-.027, -.02, -h*.36+i*h*.24-.006, -h*.36+i*h*.24+.006, -w*.4, w*.4, 'rubber', 0)
def step(x, y, z, w, d, m='steel'):
    """An open step: a frame with cross bars, its top at y."""
    for a in (-d/2, d/2 - .012): box(x-w/2, x+w/2, y-.035, y, z+a, z+a+.012, m, 0)
    for i in range(5): u = x - w/2 + (i+.5)*w/5; box(u-w/40, u+w/40, y-.024, y-.001, z-d/2+.01, z+d/2-.01, m, 0)
    for s in (-1, 1): box(x+s*w/2-.006, x+s*w/2+.006, y-.035, y, z-d/2, z+d/2, m, 0)
def exhaust(x, y, z, h, r=.05, m='chrome', guard=True):
    """A stack from y up: perforated guard, the end cut and turned back."""
    if guard:
        cyl((x, y, z), (x, y+h*.55, z), r*1.35, 'steel', seg=14)
        for k in range(3): lathe([(r*1.34, y+h*(.10+.17*k)), (r*1.43, y+h*(.11+.17*k)), (r*1.43, y+h*(.14+.17*k)), (r*1.34, y+h*(.15+.17*k))], 'black', 'y', x, 0, z, 14, cap=False)
    _sweep([Vector((x, y, z)), Vector((x, y+h*.86, z)), Vector((x-r*.35, y+h*.95, z)), Vector((x-r*1.1, y+h, z))], r, m, 12); cyl((x-r*1.0, y+h*.992, z), (x-r*1.16, y+h*1.004, z), r*.86, 'black', seg=12)
def ram(p0, p1, r=.035, share=.55):
    """A hydraulic cylinder from eye to eye: barrel, gland, chrome rod, pins."""
    a, c = Vector(p0), Vector(p1); m = a.lerp(c, share); g = a.lerp(c, share + .03); cyl(a, m, r, 'black', seg=10); cyl(m, g, r*1.12, 'steel', seg=10); cyl(g, c, r*.55, 'chrome', seg=8)
    for p in (a, c): cyl(p + Vector((0, 0, -r*1.25)), p + Vector((0, 0, r*1.25)), r*1.15, 'steel', seg=8)
def extinguisher(x, y, z):
    lathe([(.0, 0), (.055, .004), (.055, .30), (.035, .335), (.018, .345), (.018, .37)], 'knob_red', 'y', x, y, z, 12); box(x-.02, x+.05, y+.37, y+.395, z-.012, z+.012, 'black', .003); hose([(x+.02, y+.37, z), (x+.07, y+.33, z), (x+.066, y+.15, z)], .009)
    box(x-.06, x+.06, y+.2, y+.225, z-.06, z+.06, 'black', 0)
def _round(wheels):
    """The way of a chain or belt round its wheels [(x, y, r)], in order round the outside, against the clock: its points and how far each is."""
    P = []; n = len(wheels)
    for i in range(n):   # the outer tangent from each wheel to the next, and the arc round it
        (x0, y0, r0), (x1, y1, r1) = wheels[i], wheels[(i+1) % n]; d = math.hypot(x1-x0, y1-y0); a = math.atan2(y1-y0, x1-x0); q = a - math.pi/2 + math.asin((r0-r1)/d)
        P.append((q, i))
    path = []
    for i in range(n):
        x, y, r = wheels[i]; a0, a1 = P[i-1][0], P[i][0]
        while a1 < a0 - 1e-9: a1 += 2*math.pi
        k = max(1, int((a1-a0)/.32)); path += [(x + r*math.cos(a0+(a1-a0)*j/k), y + r*math.sin(a0+(a1-a0)*j/k)) for j in range(k+1)]
    L = [0]
    for a, c in zip(path, path[1:] + path[:1]): L.append(L[-1] + math.hypot(c[0]-a[0], c[1]-a[1]))
    return path, L
def belt(z, w, wheels, t=.035, m='track_rubber', lugs=0, gm=None):
    """A smooth rubber belt round the wheels; lugs: metres between the low bars of its tread."""
    path, L = _round(wheels); q = [p for i, p in enumerate(path) if i == 0 or math.hypot(p[0]-path[i-1][0], p[1]-path[i-1][1]) > .004]; n = len(q); R = []
    for i, p in enumerate(q):
        d = Vector((q[(i+1) % n][0]-q[i-1][0], q[(i+1) % n][1]-q[i-1][1])).normalized(); o = (d.y, -d.x); e = (p[0]+o[0]*t, p[1]+o[1]*t); R.append([(p[0], p[1], z-w/2), (e[0], e[1], z-w/2), (e[0], e[1], z+w/2), (p[0], p[1], z+w/2)])
    loft(R + [R[0]], m, cap=False)
    if lugs: crawler(z, w*.96, [(x, y, r+t-.004) for x, y, r in wheels], lugs, None, t=.013, grouser=0, m=gm or m, gap=.45, chain=0)
def crawler(z, w, wheels, pitch, shoe, t=.04, grouser=.03, m='track', gm=None, gap=.04, chain=.4):
    """A chain of shoes round the wheels [(x, y, r)] (in order round the outside, turning from the front over the top to the back): link plates, a bar on each."""
    path, L = _round(wheels)
    N = round(L[-1]/pitch); path.append(path[0])
    def on_(s):
        s %= L[-1]; i = next(i for i in range(len(L)-1) if L[i+1] >= s); f = (s-L[i])/max(1e-9, L[i+1]-L[i]); return path[i][0]+(path[i+1][0]-path[i][0])*f, path[i][1]+(path[i+1][1]-path[i][1])*f
    p = L[-1]/N
    for k in range(N):
        a, c = on_(k*p), on_((k+1)*p); u = Vector((c[0]-a[0], c[1]-a[1])).normalized(); o = Vector((u.y, -u.x)); a, c = Vector(a) + u*p*gap/2, Vector(c) - u*p*gap/2
        _shoe(a, c, o*t, z, w, m)
        if grouser: g = a.lerp(c, .3) + o*(t-.001); _shoe(g, g + u*p*.16, o*grouser, z, w, gm or m, .72)
    if chain: belt(z, w*chain, [(x, y, r-.028) for x, y, r in wheels], .032, m)      # the links that carry the shoes
def _shoe(a, c, up, z, w, m, k=1):
    """A bar across the chain from a to c, `up` high, its underside left out."""
    bm = bmesh.new(); d = (c - a)*(1 - k)/2; P = [a, c, c + up - d, a + up + d]; A, B = ([bm.verts.new((v.x, v.y, z + s*w/2)) for v in P] for s in (1, -1))
    bm.faces.new(A); bm.faces.new(B[::-1])
    for i in (1, 2, 3): j = (i+1) % 4; bm.faces.new((A[i], B[i], B[j], A[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); f = bm.faces[:] ; put(bm, m)
def drumwheel(x, y, z, r, w, m='frame_dark', hub='steel', side=1, n=6, seg=14):
    """A sprocket or idler with a dished face to `side` (+1 right), hub, bolts."""
    with at(x, y, z, mirror=side < 0):
        if r < .2: lathe([(r*.5, -w/2), (r, -w/2), (r, w/2), (r*.8, w/2), (r*.72, w/2-.025), (r*.36, w/2-.025), (r*.34, w/2+.02), (0, w/2+.024)], m, seg=min(seg, 10), cap=False)
        else: lathe([(r*.5, -w/2), (r, -w/2), (r, w/2), (r*.84, w/2), (r*.78, w/2-.03), (r*.42, w/2-.05), (r*.36, w/2+.005), (r*.2, w/2+.005)], m, seg=seg, cap=False); lathe([(r*.22, w/2), (r*.22, w/2+.02), (r*.15, w/2+.028), (0, w/2+.028)], hub, seg=12, cap=False); ring(r*.29, min(n, 6), .012, hub, w/2+.004)
def wheel(r, w, rim_r, m_rim='rim', hub='steel', side=1, nuts=8, lug='road', seg=32, dish=.0, tyre='tyre'):
    """A tyre with sidewalls and a cut tread, a dished steel rim with its bead, vent holes, hub and nuts, round the part's origin; its face to `side`."""
    with at(mirror=side < 0):
        k = r - rim_r; hw = w/2
        lathe([(rim_r*.985, -hw*.80), (rim_r + k*.18, -hw*.93), (rim_r + k*.5, -hw), (r - k*.22, -hw*.97), (r - k*.07, -hw*.86), (r - (.010 if lug == 'road' else k*.12), -hw*.74), (r - (.010 if lug == 'road' else k*.12), hw*.74), (r - k*.07, hw*.86), (r - k*.22, hw*.97), (rim_r + k*.5, hw), (rim_r + k*.18, hw*.93), (rim_r*.985, hw*.80)], tyre, seg=seg, ring=True)
        if lug == 'road':    # (blocks in three rows with grooves between)
            for j, (z0, z1) in enumerate(((-.72, -.28), (-.22, .22), (.28, .72))):
                n = seg
                for i in range(n): a = 2*math.pi*(i + .5*(j == 1))/n; d = math.pi/n*.86; prism([((r-.014)*math.cos(a-d), (r-.014)*math.sin(a-d)), ((r-.014)*math.cos(a+d), (r-.014)*math.sin(a+d)), (r*math.cos(a+d*.94), r*math.sin(a+d*.94)), (r*math.cos(a-d*.94), r*math.sin(a-d*.94))], z0*hw, z1*hw, tyre, b=0)
        else:                # (bars slanting from the shoulder to the middle, one side after the other)
            n = seg // 2 + 4; q = k*.13
            for s in (-1, 1):
                for i in range(n):
                    a = 2*math.pi*(i + .5*(s > 0))/n; e = 2*math.pi/n; t = e*.2
                    R0, R1 = r - q*1.2, r; f = lambda R, a, z: (R*math.cos(a), R*math.sin(a), z)
                    loft([[f(R0, a-t, s*hw*.93), f(R0, a+t, s*hw*.93), f(R1-k*.05, a+t*.8, s*hw*.90), f(R1-k*.05, a-t*.8, s*hw*.90)], [f(R0, a+e*.55-t, s*hw*.02), f(R0, a+e*.55+t, s*hw*.02), f(R1, a+e*.55+t*.8, s*hw*.02), f(R1, a+e*.55-t*.8, s*hw*.02)]], tyre)
        R = rim_r; f = hw*(.35 - dish)
        lathe([(R*.99, -hw*.82), (R*1.03, -hw*.86), (R*.93, -hw*.7), (R*.9, f*.2), (R*.86, f-.01), (R*.62, f), (R*.46, f+.03), (R*.30, f+.032), (0, f+.032)], m_rim, seg=seg, cap=False); lathe([(R*.9, f*.2), (R*.92, hw*.7), (R*1.035, hw*.84), (R*1.045, hw*.89), (R*.985, hw*.9), (R*.955, hw*.74), (R*.87, f*.4)], m_rim, seg=seg, cap=False)
        lathe([(R*.30, f+.028), (R*.27, f+.075), (R*.2, f+.09), (0, f+.09)], hub, seg=16); ring(R*.385, nuts, max(.009, R*.045), hub, f+.03, .02); 
        for i in range(8): a = 2*math.pi*(i+.5)/8; cyl((R*.74*math.cos(a), R*.74*math.sin(a), f-.012), (R*.74*math.cos(a), R*.74*math.sin(a), f+.0015), R*.075, 'black', seg=10)

def conveyor(L, w, m='paint_yellow', top=.14, low=-.20, side=None, skirt=.0, head=.17, tail=.12, idle=1.25, trough=.07):
    """A belt conveyor along x from its tail (0, 0) to its head at L, `top` the belt's height: troughed belt on its rollers, the strand that comes back
    under it, drums, frame channels with their cross ties; side: the outside of the frame from the middle, skirt: metres of rubber skirt from the tail."""
    o = side or w/2 + .1; h = w/2; f = h*.5
    loft([[(x, top+trough, -h), (x, top, -f), (x, top, f), (x, top+trough, h), (x, top+trough-.02, h), (x, top-.02, f), (x, top-.02, -f), (x, top+trough-.02, -h)] for x in (.12, L-.2)], 'rubber')
    r = head; loft([[(L-.2, top+trough, -h), (L-.2, top, -f), (L-.2, top, f), (L-.2, top+trough, h), (L-.2, top+trough-.02, h), (L-.2, top-.02, f), (L-.2, top-.02, -f), (L-.2, top+trough-.02, -h)], [(L, top+.005, z) for z in (-h, -f, f, h)] + [(L, top-.015, z) for z in (h, f, -f, -h)]], 'rubber')
    cyl((L, top-r, -h), (L, top-r, h), r, 'rubber', seg=16); cyl((L, top-r, -o-.02), (L, top-r, o+.02), .05, 'steel', seg=10); cyl((.12, top-tail, -h), (.12, top-tail, h), tail, 'rubber', seg=14); cyl((.12, top-tail, -o-.02), (.12, top-tail, o+.02), .035, 'steel', seg=8)
    loft([[(x, y, z) for y, z in ((yy, -h), (yy, h), (yy-.015, h), (yy-.015, -h))] for x, yy in ((.12, top-2*tail+.012), (L, top-2*r+.012))], 'rubber')
    t = .05
    for s in (-1, 1):
        a, b = sorted((s*(o-.012), s*o)); c, d = sorted((s*(o-t), s*o)); box(.0, L-.02, low, top+.02, a, b, m, 0); box(.0, L-.02, top+.008, top+.02, c, d, m, 0); box(.0, L-.02, low, low+.012, c, d, m, 0)
        for x in (.12, L): cb(x, top-(r if x > 1 else tail), s*(o+.012), .13, .13, .03, 'frame_dark', .008)
        if skirt: plate([(.0, top+trough-.02, s*(h*.86)), (skirt, top+trough-.02, s*(h*.86)), (skirt, top+trough+.13, s*(h*.93)), (.0, top+trough+.13, s*(h*.93))], .012, 'rubber'); [box(x-.015, x+.015, top, top+trough+.12, s*(o-.03)-.008, s*(o-.03)+.008, m, 0) for x in (skirt*.15, skirt*.85)]; [cyl((x, top+trough+.07, s*h*.88), (x, top+trough+.07, s*(o-.03)), .010, 'steel', seg=5) for x in (skirt*.15, skirt*.85)]
    n = max(2, round(L/idle))
    for i in range(n):
        x = .3 + (L-.7)*i/(n-1); cyl((x, top-.052, -f), (x, top-.052, f), .032, 'steel', seg=6, cap=False); box(x+.035, x+.075, top-.13, top-.09, -o+.01, o-.01, 'frame_dark', 0)
        for s in (-1, 1): cyl((x, top-.052, s*f), (x, top+trough-.052, s*h), .032, 'steel', seg=6); prism([(s*f*.9, top-.12), (s*f*1.1, top-.12), (s*f*1.1, top-.06), (s*f*.9, top-.06)], x-.006, x+.006, 'frame_dark', 'x', 0); box(x-.008, x+.075, top-.1, top+trough-.03, s*(o-.03)-.006, s*(o-.03)+.006, 'frame_dark', 0)
        if i % 2 == 0: box(x-.03, x+.03, low, low+.05, -o+.01, o-.01, m, 0)
def grating(x0, x1, y, z0, z1, m='steel', n=None):
    """A walkway of open steel grating, its top at y."""
    for a, b in ((z0, z0+.012), (z1-.012, z1)): box(x0, x1, y-.045, y, a, b, m, 0)
    for a, b in ((x0, x0+.012), (x1-.012, x1)): box(a, b, y-.045, y, z0+.012, z1-.012, m, 0)
    quad_y = lambda u0, u1, v0, v1, h: flat([(u0, h, v0), (u0, h, v1), (u1, h, v1), (u1, h, v0)], m)
    k = n or max(3, round((x1-x0)/.09))
    for i in range(k): u = x0 + (i+.5)*(x1-x0)/k; quad_y(u-.022, u+.022, z0+.01, z1-.01, y-.004)
    for i in range(3): v = z0 + (i+.5)*(z1-z0)/3; box(x0, x1, y-.04, y-.012, v-.004, v+.004, m, 0)
def railing(pts, h=1.0, m='paint_yellow', posts=1.5, toe=True, r=.02):
    """A guard rail over a line of floor points: top and knee rail, posts, toe board."""
    P = [Vector(p) for p in pts]; up = Vector((0, 1, 0)); rail([p + up*(h if i not in (0, len(P)-1) or True else h) for i, p in enumerate(P)], r, m); rail([p + up*h*.52 for p in P], r*.8, m)
    for a, c in zip(P, P[1:]):
        n = max(1, round((c-a).length/posts))
        for i in range(n + (c is P[-1])): q = a.lerp(c, i/n); cyl(q - up*.03, q + up*h, r, m, seg=5)
        if toe: d = (c-a).normalized(); plate([a, c, c + up*.1, a + up*.1], .008, m)
def ladder(x, y0, y1, z, w=.4, m='paint_yellow', out=.0, n=None):
    """Two stringers and round rungs, his front to it looking along -x or +x is the same."""
    for s in (-1, 1): box(x+s*w/2-.012, x+s*w/2+.012, y0, y1, z-.03, z+.03, m, .004)
    k = n or max(2, round((y1-y0)/.29))
    for i in range(k): y = y0 + (i+.5)*(y1-y0)/k; cyl((x-w/2, y, z), (x+w/2, y, z), .016, 'steel', seg=6)

def access(x, floor, edge, n, w=.46, m='paint_yellow'):
    """The way up to a service platform on the left (z < 0), as the tracked plants have it: a ladder that leans in to the platform's edge, its two
    stringers going on up as handrails past the floor (est., after ISO 2867: treads at most 0.40 m apart, handrails 1 m over the floor). With his marks."""
    foot, lean, top = .24, .24, floor + 1.0; z = lambda y: -(edge + .015 + lean*(floor-y)/floor)
    for s in (-1, 1): rail([(x+s*w/2, foot, z(foot)), (x+s*w/2, top, z(top)), (x+s*(w/2+.055), top, -edge)], .021, m, .04, 8)
    for i in range(n):
        y = floor*(i+1)/(n+1); box(x-w/2, x+w/2, y-.025, y, z(y)-.03, z(y)+.03, 'steel', .004); empty('mark_step_%d' % (i+1), (x, y, z(y)))
    empty('mark_grab_1', (x+w/2, floor+.55, z(floor+.55)))

def console(x, floor, z):
    """A control stand at the end of a platform, on a post, facing -x: a sloping desk with a screen, keys, the red stop and two levers he holds."""
    y = floor + .92; cyl((x+.08, floor, -z), (x+.08, y-.10, -z), .035, 'frame_dark', seg=8); box(x+.0, x+.16, floor, floor+.012, -z-.09, -z+.09, 'frame_dark', 0)
    prism([(x-.05, y-.11), (x-.05, y-.03), (x+.16, y+.09), (x+.16, y-.11)], -z-.27, -z+.27, 'frame_dark', b=.01)
    with at(x+.055, y+.032, -z, rz=math.degrees(math.atan2(.12, .21))): box(-.05, .07, .0, .006, -.10, .10, 'screen', 0); [cyl((-.085, 0, k*.05), (-.085, .012, k*.05), .014, 'bit_green' if k < 0 else 'bit_black', seg=8) for k in (-1, 0, 1)]
    cyl((x+.11, y+.055, -z+.235), (x+.11, y+.10, -z+.235), .026, 'knob_red', seg=10)
    for s, n in ((-1, 'L'), (1, 'R')):
        cyl((x-.02, y-.02, -z+s*.19), (x-.03, y+.10, -z+s*.19), .009, 'steel', seg=6); cyl((x-.03, y+.08, -z+s*.19), (x-.035, y+.18, -z+s*.19), .018, 'bit_black', seg=8); empty('mark_grip_' + n, (x-.033, y+.13, -z+s*.19))

def pack(path):
    """Smaller on the way to the player: the normals as signed bytes (glTF's KHR_mesh_quantization; js/vehiclesurfaces.js makes them floats again on
    loading), corners that are the same after that written once. Nothing is rounded but the normals (under half a degree)."""
    import json, struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); D = b[28+n:]; A, V = J['accessors'], J['bufferViews']; out, views, accs, done = bytearray(), [], [], {}
    def view(data, target, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data), 'target': target, **({'byteStride': stride} if stride else {})}); out.extend(data); return len(views) - 1
    def raw(i, f, k): a = A[i]; o = V[a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); c = a['count']; return list(zip(*[iter(struct.unpack_from('<%d%s' % (c*k, f), D, o))]*k)) if k > 1 else list(struct.unpack_from('<%d%s' % (c, f), D, o))
    for m in J['meshes']:
        for p in m['primitives']:
            at_ = p['attributes']; ck = at_.get('COLOR_0'); key = (at_['POSITION'], at_['NORMAL'], ck, p['indices'])
            if key not in done:
                P, N = raw(at_['POSITION'], 'f', 3), raw(at_['NORMAL'], 'f', 3); I = raw(p['indices'], {5123: 'H', 5125: 'I', 5121: 'B'}[A[p['indices']]['componentType']], 1); ids, new = {}, []; Q = [()]*len(P)
                if ck is not None: ct = A[ck]['componentType']; f, top = {5126: ('f', 1), 5123: ('H', 65535), 5121: ('B', 255)}[ct]; Q = [tuple(round(c/top*255) for c in q[:3]) for q in raw(ck, f, 4 if A[ck]['type'] == 'VEC4' else 3)]
                for q, w, z in zip(P, N, Q): new.append(ids.setdefault((q, tuple(max(-127, min(127, round(c*127))) for c in w), z), len(ids)))
                K = list(ids); X = [new[i] for i in I]; f = 'H' if len(K) < 65535 else 'I'
                accs.append({'bufferView': view(b''.join(struct.pack('<3f', *k[0]) for k in K), 34962), 'componentType': 5126, 'count': len(K), 'type': 'VEC3', 'min': [min(k[0][c] for k in K) for c in range(3)], 'max': [max(k[0][c] for k in K) for c in range(3)]})
                accs.append({'bufferView': view(b''.join(struct.pack('<4b', *k[1], 0) for k in K), 34962, 4), 'componentType': 5120, 'normalized': True, 'count': len(K), 'type': 'VEC3'})
                accs.append({'bufferView': view(struct.pack('<%d%s' % (len(X), f), *X), 34963), 'componentType': 5123 if f == 'H' else 5125, 'count': len(X), 'type': 'SCALAR'}); done[key] = len(accs) - 3
                if ck is not None: accs.append({'bufferView': view(b''.join(struct.pack('<4B', *k[2], 255) for k in K), 34962, 4), 'componentType': 5121, 'normalized': True, 'count': len(K), 'type': 'VEC4'})
            k = done[key]; p['attributes'] = {'POSITION': k, 'NORMAL': k + 1}; p['indices'] = k + 2
            if ck is not None: p['attributes']['COLOR_0'] = k + 3
    while len(out) % 4: out.append(0)
    J['accessors'], J['bufferViews'], J['buffers'] = accs, views, [{'byteLength': len(out)}]
    for k in ('extensionsUsed', 'extensionsRequired'): J[k] = sorted(set(J.get(k, [])) | {'KHR_mesh_quantization'})
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)); print('VKIT packed %s: %.0f KB, %d corners' % (os.path.basename(path), os.path.getsize(path) / 1024, sum(a['count'] for a in accs if a['componentType'] == 5126)))

# --- the hulls of the canoe and the kayak ---------------------------------------------------------------------------------------------------
def boat_stem(D, t, h, rake, deep):
    """How far the stem is drawn in at height h (0 the keel, 1 the sheer): a rounded forefoot instead of a straight edge."""
    a = abs(t); return -math.copysign(1, t) * rake * (1 - h)**deep * a**10 if a > .3 else 0
def boat_point(bk, D, t, g, inset, rake, deep):
    st = bk.station(D, t); x, y, z = bk.point(D, st, g, inset); h = (y - D['keel'] - st[3]) / max(1e-6, st[2] - st[3]); return (x + boat_stem(D, t, max(0, min(1, h)), rake, deep), y, z)
def boat_wide(bk, D, x, y):
    """Half the hull's width inside at x and height y."""
    st = bk.station(D, x/(D['len']/2)); f = max(0, min(1, (D['keel'] + st[2] - y)/(st[2] - st[3]))); return st[1]*math.sqrt(max(0, 1 - f**(2/(.6 if 'bowH' in D else .8))))
def boat_ts(n): return [math.sin(math.pi/2 * (i/n*2 - 1)) * .72 + (i/n*2 - 1) * .28 for i in range(n + 1)]      # (closer together toward the ends)
def boat_skin(bk, D, m, inset, inward, rake, deep, nx=40, nu=16):
    bm = bmesh.new(); R = [[bm.verts.new(boat_point(bk, D, t, math.pi*j/nu, inset, rake, deep)) for j in range(nu + 1)] for t in [q*(.975 if inward else 1) for q in boat_ts(nx)]]
    for a, c in zip(R, R[1:]):
        for j in range(nu): q = (a[j], a[j+1], c[j+1], c[j]); bm.faces.new(q if inward else q[::-1])
    put(bm, m)

# --- the end ------------------------------------------------------------------------------------------------------------------------------
def apart(label, a, b):
    """The build fails when anything tagged a touches anything tagged b."""
    bpy.context.view_layer.update(); objs = []
    for t in (a, b):
        L = []
        for p, me in _tags[t]: o = bpy.data.objects.new('_t', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = bpy.data.objects[p].matrix_world; L.append(o)
        objs.append(L)
    vkit.assert_apart(label, *objs)
    for o in objs[0] + objs[1]: bpy.data.objects.remove(o)
def finish(name, angle=50, share=False, folder='vehicles'):
    for (p, m), bm in _bm.items():
        me = bpy.data.meshes.new(p + '_' + m); layer = m in COLOURED; bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free(); me.materials.append(M(m))
        for f in me.polygons: f.use_smooth = True
        me.use_auto_smooth = True
        if layer: me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
        me.auto_smooth_angle = math.radians(angle); o = bpy.data.objects.new(p + '_' + m, me); bpy.context.scene.collection.objects.link(o); o.parent = bpy.data.objects[p]
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
    _bm.clear(); bpy.context.view_layer.update()
    if share: share_meshes()
    print('VKIT triangles', sum(_count.values())); print('VKIT most triangles (script line):', ', '.join('%s %d' % (k.split(':')[1], n) for k, n in _count.most_common(60)))
    path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/' + folder + '/' + name + '.glb')); export(path); pack(path)
    if os.environ.get('DRAFT'): return      # (a quick look while working: never committed)
    subprocess.run(['node', os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../scripts/vehicle-budget.mjs')), path], check=True)      # (what nobody sees left out, plainer lists for further off, the shadow's shapes)
    if os.path.getsize(path) >= 560*1024: raise SystemExit('VKIT TOO BIG %s: %d bytes, at most %d' % (name, os.path.getsize(path), 560*1024 - 1))
