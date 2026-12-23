# Kelo-1 - tools/blender/workshop/machines/machinelib.py
# The looks of the Workshop's machines (CC0, own work): one script per machine, metres, x right, y up, z toward him, the origin its spot on
# the floor. Everything drawn goes to a working part (part('door'): the names js/machinemodels.js gives in userData; 'body' stands still) in a
# material of js/machinemodels.js (MM_MAT_DEFS: 'white', 'steel'...; also 'hmi' the screen, 'label:<kind>' js/machinelooks.js ML_CELLS, 'glow'
# the part's own light). Per part and material one mesh comes out, small things (screws, louvres) in a second one: <part>__<material>__<0|1>.
#   blender -b -P tools/blender/workshop/machines/<key>.py
import bpy, bmesh, json, math, os, sys
from contextlib import contextmanager
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', '..', 'assets', 'models', 'workshop', 'machines')
MARKS = json.load(open(os.path.join(HERE, 'marks.json')))
FINE_R, FINE_THIN = 0.030, 0.014      # metres: a part smaller than this round, or thinner in its middle size, is a small one
_parts, _cur, _stack = {}, ['body'], [Matrix()]
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))      # three.js -> Blender

@contextmanager
def part(name):
    _cur.append(name)
    try: yield
    finally: _cur.pop()
@contextmanager
def at(x=0, y=0, z=0, rx=0, ry=0, rz=0):
    """Drawn in a turned frame (degrees), its origin at x, y, z."""
    _stack.append(_stack[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(rz), 4, 'Z'))
    try: yield
    finally: _stack.pop()

def _put(bm, mat, fine=None, uv=False):
    vs = [v.co for v in bm.verts]
    if fine is None:
        s = sorted(max(v[i] for v in vs) - min(v[i] for v in vs) for i in range(3))
        fine = math.sqrt(sum(a * a for a in s)) / 2 < FINE_R or s[1] < FINE_THIN
    bm.transform(C @ _stack[-1]); bm.normal_update()
    k = (_cur[-1], mat, 1 if fine else 0)
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    t = _parts.setdefault(k, bmesh.new())
    if uv and not t.loops.layers.uv: t.loops.layers.uv.new('UVMap')
    t.from_mesh(me); bpy.data.meshes.remove(me)

def box(x0, x1, y0, y1, z0, z1, mat, bev=0.006, seg=1, fine=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = ((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0))
    b = min(bev, *(abs(a) * .45 for a in (x1 - x0, y1 - y0, z1 - z0)))
    if b > 0.0004: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, affect='EDGES', profile=0.5)
    _put(bm, mat, fine)
def cbox(x, y, z, w, h, d, mat, bev=0.006, seg=1, fine=None): box(x - w/2, x + w/2, y - h/2, y + h/2, z - d/2, z + d/2, mat, bev, seg, fine)

def prism(pts, a0, a1, mat, axis='x', bev=0.006, seg=1, fine=None):
    """An outline [(u, v)] drawn out from a0 to a1: axis x: (z, y); y: (x, z); z: (x, y)."""
    P = {'x': lambda u, v, a: (a, v, u), 'y': lambda u, v, a: (u, a, v), 'z': lambda u, v, a: (u, v, a)}[axis]
    bm = bmesh.new(); A = [bm.verts.new(P(u, v, a0)) for u, v in pts]; B = [bm.verts.new(P(u, v, a1)) for u, v in pts]; n = len(pts)
    bm.faces.new(A); bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev > 0:
        bm.normal_update(); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .6], offset=bev, segments=seg, affect='EDGES', profile=0.5)
    _put(bm, mat, fine)

def cyl(p0, p1, r, mat, r1=None, seg=None, cap=True, bev=0, fine=None):
    a, b = Vector(p0), Vector(p1); d = b - a; r1 = r if r1 is None else r1; R = max(r, r1)
    seg = seg or (8 if R < .012 else 12 if R < .035 else 18 if R < .09 else 28 if R < .25 else 40)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r, radius2=r1, depth=d.length)
    if bev and cap: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and max(len(f.verts) for f in e.link_faces) > 4], offset=bev, segments=1, affect='EDGES')
    bm.transform(Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    _put(bm, mat, fine)
def ball(x, y, z, r, mat, sy=1, seg=14, fine=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    for v in bm.verts: v.co = (x + v.co.x, y + v.co.z * sy, z - v.co.y)
    _put(bm, mat, fine)
def lathe(prof, x, z, mat, y=0, seg=24, fine=None):
    """Turned about the upright through x, z: [(radius, height)] from the bottom up."""
    bm = bmesh.new(); rows = [[bm.verts.new((x + r * math.cos(2*math.pi*s/seg), y + h, z + r * math.sin(2*math.pi*s/seg))) for s in range(seg)] if r > 1e-5 else [bm.verts.new((x, y + h, z))] * seg for r, h in prof]
    for a, b in zip(rows, rows[1:]):
        for s in range(seg):
            q = list(dict.fromkeys((a[s], b[s], b[(s+1) % seg], a[(s+1) % seg])))
            if len(q) > 2: bm.faces.new(q)
    for row in (rows[0], rows[-1]):
        if row[0] is not row[1]: bm.faces.new(row)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _put(bm, mat, fine)

def tube(pts, r, mat, seg=8, step=0.05, ribs=0, fine=None):
    """A hose or bent rail through the points, rounded; ribs: metres from one ring of a corrugated hose to the next."""
    P = [Vector(p) for p in pts]; Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i-1)], P[i], P[i+1], P[min(len(P)-1, i+2)]; n = max(2, int((c - b).length / (ribs / 2 if ribs else step)))
        for k in range(n):
            t = k / n; Q.append(.5 * ((2*b) + (c-a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t**3))
    Q.append(P[-1]); bm = bmesh.new(); rows = []; side = None
    for i, q in enumerate(Q):
        d = (Q[min(i+1, len(Q)-1)] - Q[max(i-1, 0)]).normalized()
        side = (side - d * side.dot(d)).normalized() if side else d.orthogonal().normalized(); up = d.cross(side); R = r * (.86 if ribs and i % 2 else 1)
        rows.append([bm.verts.new(q + (side * math.cos(2*math.pi*s/seg) + up * math.sin(2*math.pi*s/seg)) * R) for s in range(seg)])
    for a, b in zip(rows, rows[1:]):
        for s in range(seg): bm.faces.new((a[s], a[(s+1) % seg], b[(s+1) % seg], b[s]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _put(bm, mat, r < .012 if fine is None else fine)

def quad(x, y, z, w, h, mat, face='z'):
    """A flat picture on a wall that looks to z (his side), x, -x, -z or y (up): its middle, width and height."""
    R = {'z': Matrix(), 'x': Matrix.Rotation(math.pi/2, 4, 'Y'), '-x': Matrix.Rotation(-math.pi/2, 4, 'Y'), '-z': Matrix.Rotation(math.pi, 4, 'Y'), 'y': Matrix.Rotation(-math.pi/2, 4, 'X')}[face]
    bm = bmesh.new(); L = bm.loops.layers.uv.new('UVMap'); f = bm.faces.new([bm.verts.new((sx*w/2, sy*h/2, 0)) for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))])
    for l, u in zip(f.loops, ((0,0),(1,0),(1,1),(0,1))): l[L].uv = u
    bm.transform(Matrix.Translation((x, y, z)) @ R); _put(bm, mat, False, True)
def label(kind, x, y, z, w, h, face='z'): quad(x, y, z, w, h, 'label:' + kind, face)

# --- the things every machine has ---------------------------------------------------------------------------------------------------------
def screws(pts, z, r=.005, mat='steel'):
    for x, y in pts: cyl((x, y, z - .004), (x, y, z + .0025), r, mat, seg=6)
def frame(x0, x1, y0, y1, z0, z1, t, mat, bev=.004):
    box(x0, x1, y0, y0+t, z0, z1, mat, bev); box(x0, x1, y1-t, y1, z0, z1, mat, bev); box(x0, x0+t, y0+t, y1-t, z0, z1, mat, 0); box(x1-t, x1, y0+t, y1-t, z0, z1, mat, 0)
def louvre(x, y, z, w, h, n=8, face='z', mat='dark', back='black'):
    """Slanted slats in a frame, its back on the wall at z (or x)."""
    ry = {'z': 0, 'x': 90, '-x': -90, '-z': 180}[face]
    with at(x, y, z, ry=ry):
        box(-w/2, w/2, -h/2, h/2, -.004, .003, back, 0); frame(-w/2-.012, w/2+.012, -h/2-.012, h/2+.012, -.002, .008, .012, mat, .002)
        for i in range(n):
            with at(0, -h/2 + (i+.5)*h/n, .005, rx=35): box(-w/2, w/2, -h/n*.42, h/n*.42, -.001, .001, mat, 0, fine=True)
def handle(x, y, z, L, axis='y', out=.045, r=.009, mat='steel'):
    """A bow handle standing out from a wall at z."""
    a, b = ((x, y-L/2), (x, y+L/2)) if axis == 'y' else ((x-L/2, y), (x+L/2, y)); d = (0, 1) if axis == 'y' else (1, 0); k = out * .5
    tube([(*a, z-.004), (*a, z+out-k*.4), (a[0]+d[0]*k*.5, a[1]+d[1]*k*.5, z+out), (b[0]-d[0]*k*.5, b[1]-d[1]*k*.5, z+out), (*b, z+out-k*.4), (*b, z-.004)], r, mat, 8, .06, fine=False)
    for p in (a, b): cyl((*p, z-.003), (*p, z+.004), r*1.9, mat, seg=12)
def hinge(x, y, z, h=.09, mat='steel'):
    cyl((x, y-h/2, z), (x, y+h/2, z), .011, mat, seg=10, fine=False); cbox(x+.022, y, z-.006, .05, h*.8, .008, mat, .002, fine=False)
def foot(x, z, h=.06, r=.03): cyl((x, 0, z), (x, .014, z), r, 'rubber', r*.8, 14); cyl((x, .01, z), (x, h, z), .009, 'steel', seg=8)
def caster(x, z, r=.05, brake=True, ry=0, top=None):
    top = top or r*2 + .03
    with at(x, 0, z, ry=ry):
        cyl((-.016, r, -.015), (.016, r, -.015), r, 'rubber', seg=18, bev=.006); cyl((-.019, r, -.015), (.019, r, -.015), r*.5, 'grey', seg=12)
        for s in (-1, 1): prism([(-.015-.02, r-.02), (-.015+.02, r-.02), (.022, top-.012), (-.03, top-.012)], s*.022-.002, s*.022+.002, 'steel', bev=0)
        cbox(0, top-.008, -.004, .06, .012, .07, 'steel', .002); cyl((0, top-.004, 0), (0, top+.012, 0), .02, 'steel')
        if brake: cbox(0, top-.028, .028, .044, .008, .06, 'red', .002)
def screen(w, h, bez=.016, d=.03, mat='black'):
    """A touch screen, its face toward z at 0, in the frame it is called in."""
    box(-w/2-bez, w/2+bez, -h/2-bez, h/2+bez, -d, 0, mat, .006, 2); quad(0, 0, .0015, w, h, 'hmi'); cyl((w/2-.01, -h/2-bez*.5, 0), (w/2-.01, -h/2-bez*.5, .001), .002, 'lampGreen', fine=True)
def estop(x, y, z, r=.02):
    cbox(x, y, z+.012, r*3.2, r*3.2, .026, 'yellow', .004); cyl((x, y, z+.02), (x, y, z+.036), r*.55, 'black'); cyl((x, y, z+.034), (x, y, z+.05), r, 'red', seg=16, bev=.004)
def button(x, y, z, mat, r=.011): cyl((x, y, z-.002), (x, y, z+.006), r*1.35, 'steel', seg=12); cyl((x, y, z+.004), (x, y, z+.012), r, mat, seg=12)
def keyswitch(x, y, z): cyl((x, y, z-.002), (x, y, z+.01), .014, 'chrome', seg=12); cbox(x, y, z+.016, .005, .024, .016, 'steel', .001)
def gauge(x, y, z, r=.035, face='z', needle=True):
    with at(x, y, z, ry={'z': 0, 'x': 90, '-x': -90}[face]):
        cyl((0, 0, -.012), (0, 0, .01), r, 'steel', seg=20, bev=.002); quad(0, 0, .0115, r*1.75, r*1.75, 'label:dial')
def tower(x, y0, z, y1, r=.024, own=True):
    """The status light: green, amber, red from below; the lights are the machine's own (tower0 red, tower1 amber, tower2 green),
    or, own=False, drawn here with the green one on."""
    n = (y1 - y0); cyl((x, y0-.004, z), (x, y0+.012, z), r*1.5, 'black'); cyl((x, y0, z), (x, y1-n*.62, z), r*.42, 'steel', fine=False); b = y1 - n*.62; k = (y1-.014-b)/3
    cyl((x, b-.012, z), (x, b, z), r, 'black')
    for i, nme in enumerate(('tower2', 'tower1', 'tower0')):
        with part(nme if own else 'body'): cyl((x, b+i*k, z), (x, b+(i+1)*k-.004, z), r, 'glow' if own else ('lampGreen', 'orange', 'red')[i], seg=16, fine=False)
        cyl((x, b+(i+1)*k-.005, z), (x, b+(i+1)*k+.001, z), r*1.04, 'black', seg=16)
    cyl((x, y1-.014, z), (x, y1, z), r, 'black', r*.8, 16)
def bottle(x, z, mat, r=.1, h=1.3, y=.03):
    """A gas cylinder with its valve and cap."""
    lathe([(r*.92, 0), (r, .02), (r, h*.82), (r*.86, h*.89), (r*.5, h*.95), (r*.3, h*.965), (r*.3, h)], x, z, mat, y, 24)
    cyl((x, y+h-.01, z), (x, y+h+.05, z), .016, 'brass', seg=10, fine=False); cyl((x-.03, y+h+.03, z), (x+.055, y+h+.03, z), .011, 'brass', fine=False); cyl((x, y+h+.05, z), (x, y+h+.066, z), .03, 'black', seg=10, fine=False)

def grid(x0, x1, y0, y1, z, cols, rows, mat, gap=.004, th=.016, bev=.004):
    """Sheet panels side by side on a wall at z, dark gaps between: cols, rows are where they are cut (0..1)."""
    X = [x0 + (x1-x0)*c for c in (0, *cols, 1)]; Y = [y0 + (y1-y0)*c for c in (0, *rows, 1)]
    for a, b in zip(X, X[1:]):
        for c, d in zip(Y, Y[1:]): box(a+gap/2, b-gap/2, c+gap/2, d-gap/2, z-th*.5, z+th*.5, mat, bev)

def save(key):
    os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); tris = 0; mats = {}
    lo, hi = Vector((9, 9, 9)), Vector((-9, -9, -9))
    for (p, m, f), bm in sorted(_parts.items(), key=lambda q: q[0]):
        bm.normal_update()
        for fc in bm.faces: fc.smooth = True
        for ed in bm.edges: ed.smooth = len(ed.link_faces) == 2 and ed.calc_face_angle(0) < math.radians(50)
        n = '%s__%s__%d' % (p, m, f); me = bpy.data.meshes.new(n); bm.to_mesh(me); me.use_auto_smooth = True; me.auto_smooth_angle = math.pi
        o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
        if m not in mats: mats[m] = bpy.data.materials.new(m)
        me.materials.append(mats[m]); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 50
        t = sum(len(q.vertices) - 2 for q in me.polygons); tris += t
        for v in me.vertices:
            for i in range(3): lo[i] = min(lo[i], v.co[i]); hi[i] = max(hi[i], v.co[i])
    path = os.path.abspath(os.path.join(OUT, key + '.glb'))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_animations=False, export_cameras=False, export_lights=False)
    print('LOOK', key, 'tris', tris, 'meshes', len(_parts), 'kB', os.path.getsize(path)//1024, 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (lo.x, hi.x, lo.z, hi.z, -hi.y, -lo.y))
