# The horses of the pier's carousel (js/lacoast.js): one carved, painted jumper, its twisted brass pole and its mounting block (CC0, own work).
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/la-vehicles/carousel_horse.py   ->  assets/models/la-vehicles/carousel-horse.glb
#
# After the outside-row jumpers of the old wooden carousels (Philadelphia Toboggan, Looff; shapes est. from pictures): neck arched, mane and tail in carved locks,
# all four feet off the ground, saddle with cantle and pommel on a scalloped cloth, bridle, breast strap and crupper with brass bosses. 1.9 m nose to tail.
# Drawn in the game's units round the middle of the body (x to its left, y up, z its nose; LA_HORSE in js/lacoast.js), stored in metres (1 m = 1.6 u).
# What he sits on, holds and steps on stands where LA_HORSE says: seat y 0.4, treads x 0.46 y -0.5 z 0.02, pole z 0.46, block x 0.62..1.24 z -0.52..0.38, 0.32 high.
# One mesh a surface, each drawn ten times over: Coat, Hair and Cloth white with their shading at the corners (each horse gives them its colour), Trim in its own
# colours, Brass; Still: the block and the rod under the pole, which stay down on the platform. From further off it is drawn with fewer faces (scripts/vehicle-budget.mjs, at the end).
import bpy, bmesh, math, os, random, subprocess, sys
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'vehicles'))
from look import pack
U, PI = 1.6, math.pi
sin, cos = math.sin, math.cos
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(4)
B = lambda p: V((p[0], -p[2], p[1])) / U       # the game's frame -> Blender's
lin = lambda h: tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (((h >> k) & 255)/255 for k in (16, 8, 0)))
WHITE = (1, 1, 1)
parts = {}
def part(name):
    if name not in parts: parts[name] = bmesh.new(); parts[name].verts.layers.float_color.new('Color')
    return parts[name]
def add(name, P, F, c=WHITE):
    """Points in the game's frame, faces, one colour or one for each point."""
    bm = part(name); L = bm.verts.layers.float_color['Color']; vs = []
    for i, p in enumerate(P):
        v = bm.verts.new(p); q = c[i] if isinstance(c, list) else c; v[L] = (*q, 1); vs.append(v)
    for f in F:
        if len(set(f)) > 2:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
def spline(P, n):
    P = [V(p) for p in P]; out = []
    for i in range(n+1):
        t = i/n*(len(P)-1); k = min(int(t), len(P)-2); u = t-k; a, b, c, d = P[max(k-1, 0)], P[k], P[k+1], P[min(k+2, len(P)-1)]
        out.append(.5*((2*b) + (c-a)*u + (2*a-5*b+4*c-d)*u*u + (3*b-a-3*c+d)*u**3))
    return out
def lerps(vals, t): t = t*(len(vals)-1); k = min(int(t), len(vals)-2); return vals[k] + (vals[k+1]-vals[k])*(t-k)
def rings(R, closed=False, caps=True):
    n, m = len(R), len(R[0]); P = [p for r in R for p in r]; F = [(i*m+j, i*m+(j+1) % m, ((i+1) % n)*m+(j+1) % m, ((i+1) % n)*m+j) for i in range(n if closed else n-1) for j in range(m)]
    if caps and not closed: F += [tuple(range(m))[::-1], tuple(range((n-1)*m, n*m))]
    return P, F
def tube(P, wide, high, side=(1, 0, 0), seg=10, n=None, turn=None):
    """Along a curve: wide(t) across (along `side`), high(t) the other way."""
    C = spline(P, n or (len(P)-1)*3); R = []
    f = lambda q, t: q(t) if callable(q) else lerps(q, t) if isinstance(q, (list, tuple)) else q
    for i, p in enumerate(C):
        t = i/(len(C)-1); d = (C[min(i+1, len(C)-1)] - C[max(i-1, 0)]).normalized(); s = V(turn(t) if turn else side); s = (s - d*s.dot(d)).normalized(); u = d.cross(s)
        R.append([p + s*cos(a)*f(wide, t) + u*sin(a)*f(high, t) for a in (2*PI*j/seg for j in range(seg))])
    return rings(R)
def ball(c, r, seg=12, n=8, M=None):
    r = (r, r, r) if isinstance(r, (int, float)) else r; M = M or Matrix()
    return rings([[V(c) + M @ V((r[0]*sin(PI*i/n)*cos(a), r[1]*cos(PI*i/n), r[2]*sin(PI*i/n)*sin(a))) for a in (2*PI*j/seg for j in range(seg))] for i in range(n+1)])
def lathe(prof, c, ax=(0, 1, 0), seg=16, caps=True):
    q = V((0, 1, 0)).rotation_difference(V(ax)); return rings([[V(c) + q @ V((r*cos(a), h, r*sin(a))) for a in (2*PI*j/seg for j in range(seg))] for r, h in prof], caps=caps)

# --- the carved body: rough shapes melted into one skin -----------------------------------------------------------------------------------------------------
SK = []
def sk(pf): SK.append(pf)
BODY = [(-1.04, .04, .07, .10), (-.97, .035, .18, .22), (-.82, .035, .262, .315), (-.62, .025, .268, .340), (-.42, .01, .226, .352), (-.22, 0, .180, .368), (0, 0, .170, .374), (.22, 0, .176, .378), (.42, .0, .205, .385), (.62, .0, .245, .385), (.80, .02, .245, .345), (.93, .05, .19, .26), (1.0, .07, .08, .12)]
sk(rings([[V((w*cos(a), cy + h*sin(a), z)) for a in (2*PI*j/20 for j in range(20))] for z, cy, w, h in BODY]))
sk(tube([(0, .04, .60), (0, .36, .80), (0, .68, .905), (0, .96, .975), (0, 1.12, 1.085)], [.225, .180, .130, .104, .092], [.37, .30, .225, .180, .130], seg=16))        # the neck
sk(tube([(0, 1.13, 1.05), (0, 1.075, 1.17), (0, .955, 1.31), (0, .83, 1.43), (0, .74, 1.52)], [.088, .098, .074, .060, .064], [.105, .135, .098, .070, .062], seg=16))  # the skull
sk(ball((0, .715, 1.535), (.062, .055, .058)))
sk(tube([(0, .985, 1.20), (0, .86, 1.31), (0, .735, 1.41), (0, .655, 1.475)], [.070, .052, .044, .042], [.085, .040, .030, .026], seg=12))                              # the lower jaw, the mouth a little open
for s in (1, -1):
    sk(ball((s*.055, 1.02, 1.17), (.048, .115, .095))); sk(ball((s*.072, 1.105, 1.225), (.026, .022, .052), M=Matrix.Rotation(.75, 3, 'X')))      # jowl and brow
    sk(ball((s*.043, .745, 1.545), (.026, .030, .032)))                                                                                          # nostril
    sk(ball((s*.150, .03, .78), (.105, .23, .17))); sk(ball((s*.145, .0, -.72), (.135, .27, .23)))                                               # shoulder and thigh
LEGS = {   # shoulder or hip, elbow or stifle, knee or hock, fetlock, the hoof's middle
    'fl': [(.150, -.02, .76), (.150, -.30, .82), (.145, -.46, 1.16), (.145, -.80, 1.21), (.145, -.93, 1.32)],
    'fr': [(-.150, -.02, .74), (-.150, -.32, .76), (-.145, -.62, 1.00), (-.145, -.80, .72), (-.145, -.75, .57)],
    'hl': [(.150, .0, -.72), (.165, -.30, -.60), (.145, -.60, -.93), (.145, -.93, -1.13), (.145, -1.06, -1.16)],
    'hr': [(-.150, .0, -.70), (-.165, -.32, -.50), (-.145, -.66, -.72), (-.145, -1.00, -.60), (-.145, -1.11, -.50)] }
for k, L in LEGS.items():
    f = k[0] == 'f'; a, b, c, d, e = map(V, L)
    sk(tube([a, a.lerp(b, .55), b, b.lerp(c, .5), c], [.115, .108, .085, .062, .050] if f else [.13, .13, .105, .072, .050], [.14, .13, .098, .068, .054] if f else [.19, .17, .13, .080, .058], seg=12))
    sk(ball(c, (.052, .060, .060))); sk(tube([c, c.lerp(d, .35), c.lerp(d, .8), d, d.lerp(e, .75)], [.050, .036, .036, .047, .045], [.056, .040, .041, .052, .046], seg=10, n=12))
def skin(L):
    bm = bmesh.new()
    for P, F in L:
        t = bmesh.new(); vs = [t.verts.new(p) for p in P]; [t.faces.new([vs[i] for i in f]) for f in F]; bmesh.ops.recalc_face_normals(t, faces=t.faces); me = bpy.data.meshes.new('t'); t.to_mesh(me); bm.from_mesh(me)
    me = bpy.data.meshes.new('skin'); bm.to_mesh(me); o = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(o); return o
def mod(o, kind, **k):
    m = o.modifiers.new('m', kind); [setattr(m, a, b) for a, b in k.items()]; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name); return o
o = skin(SK); mod(o, 'REMESH', mode='VOXEL', voxel_size=.013); mod(o, 'SMOOTH', factor=.5, iterations=9)
KD = KDTree(len(o.data.vertices)); FN = [v.normal.copy() for v in o.data.vertices]; [KD.insert(v.co, v.index) for v in o.data.vertices]; KD.balance()
def round_n(p): n = V(); [n.__iadd__(FN[i]*max(.05, 1 - d/.045)) for _, i, d in KD.find_n(p, 28)]; return n.normalized()      # how the smooth skin faces there: the thinned-out one keeps its light
mod(o, 'DECIMATE', ratio=3000/max(1, sum(len(p.vertices)-2 for p in o.data.polygons)))
bpy.context.view_layer.update(); HIDE = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a))))
mix = lambda a, b, t: tuple(p + (q-p)*t for p, q in zip(a, b))
SPOTS = [(V((s*random.uniform(.05, .27), random.uniform(-.1, .36), z)), random.uniform(.030, .055)) for s in (1, -1) for z in [random.uniform(-1.0, -.52) for _ in range(22)] + [random.uniform(.56, .95) for _ in range(10)]]
def coat(p):
    k = .80 - .08*smooth(0, -.36, p.y)*(1 if abs(p.z) < 1.0 else 0); c = (k, k, k)
    for q, r in SPOTS: c = mix(c, (1, 1, 1), .9*(1 - smooth(r*.5, r*1.2, (p-q).length)))
    c = mix(c, (.62, .42, .40), smooth(1.47, 1.56, p.z)*(p.y < .85)); low = max(smooth(-.62, -.90, p.y), smooth(-.70, -.78, p.y)*(p.z < .9 and p.z > .5)); c = mix(c, (1, 1, 1), low)
    return mix(c, (1, 1, 1), (1 - smooth(.022, .042, abs(p.x)))*smooth(1.20, 1.27, p.z)*(p.y > .80))           # a blaze down the face
SKIN = [round_n(v.co) for v in o.data.vertices]; add('Coat', [v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons], [coat(v.co) for v in o.data.vertices]); bpy.data.objects.remove(o)

# --- what lies on it, laid on the skin itself ---------------------------------------------------------------------------------------------------------------
def hit(a, d):
    r = HIDE.ray_cast(V(a), V(d).normalized()); assert r[0] is not None, (a, d); return r[0], r[1]
def lay(z, ang, off):
    """The point over the barrel at z, `ang` degrees round from its top (+: +x)."""
    a = math.radians(ang); d = V((sin(a), cos(a), 0)); p, n = hit(d*1.2 + V((0, 0, z)), -d); return p + d*off
def near(p, off): q, n, *_ = HIDE.find_nearest(V(p)); return q + n*off, n
def sheet(name, nu, nv, f, c=WHITE, t=.012):
    """A cloth or a skirt of leather: f(u, v, lift) its outside, its edges turned down on to the skin."""
    P = []; q = lambda i, n: 0 if i == 0 else 1 if i == n+2 else (i-1)/n
    for i in range(nu+3):
        for j in range(nv+3): P.append(f(q(i, nu), q(j, nv), -.006 if i in (0, nu+2) or j in (0, nv+2) else t))
    m = nv+3; add(name, P, [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(nu+2) for j in range(nv+2)], c)
def strap(name, P, w, t=.010, c=WHITE, n=None, closed=False):
    """A strap on the skin along a line near it."""
    C = spline(P + ([P[0]] if closed else []), n or len(P)*3); C = C[:-1] if closed else C; N = [near(p, 0) for p in C]; R = []; k = len(C)
    for i, (p, nn) in enumerate(N):
        d = (N[(i+1) % k if closed else min(i+1, k-1)][0] - N[(i-1) % k if closed else max(i-1, 0)][0]).normalized(); s = d.cross(nn).normalized(); R.append([p + s*w/2 - nn*.012, p + s*w/2 + nn*t*.7, p + nn*t*1.15, p - s*w/2 + nn*t*.7, p - s*w/2 - nn*.012])
    add(name, *rings(R, closed), c); return N
def boss(p, n, r=.026, name='Brass', c=WHITE): add(name, *lathe([(r, -.012), (r, .007), (r*.45, .012), (0, .026)], p, n, 8), c)
LEATHER, DARK, HOOF, IVORY = lin(0x7a3b1c), lin(0x35180d), lin(0x2a2320), lin(0xf3e7cf)
# the cloth: down both sides to a scalloped edge, a brass cord along it, tassels at the points
CZ, CL = (-.60, .385), 5
end = lambda u: 86 + 14*abs(sin(PI*CL*u))
def clothp(u, v, t): z = CZ[0] + (CZ[1]-CZ[0])*u; return lay(z, (v*2-1)*end(u), t)
sheet('Cloth', 20, 14, clothp, t=.013)
for s in (0, 1):
    E = [clothp(i/20, s, .012) for i in range(21)]; add('Brass', *tube(E, .010, .010, side=(0, 1, 0), seg=4, n=20))
    for i in range(1, CL):
        p = clothp(i/CL, s, .010); add('Brass', *ball(p, .017, 5, 3)); add('Brass', *lathe([(.007, 0), (.019, -.065), (0, -.065)], p, seg=5))
for u in (0, 1): add('Brass', *tube([clothp(u, i/12, .012) for i in range(13)], .009, .009, side=(0, 0, 1), seg=4, n=14))
for s in (1, -1):   # a star on each hind corner of it
    p = lay(-.485, s*62, .008); q, n = near(p, .010); a = n.cross(V((0, 0, 1))).normalized(); b = n.cross(a); P = [q + n*.012] + [q + (a*cos(k*PI/5) + b*sin(k*PI/5))*(.052 if k % 2 == 0 else .022) for k in range(10)]; add('Brass', P, [(0, 1+k, 1+(k+1) % 10) for k in range(10)])
# the saddle: flaps, seat with cantle and pommel, girth
for s in (1, -1):
    sheet('Trim', 8, 8, lambda u, v, t, s=s: lay(-.02 + (u-.5)*(.40 - .10*v)*(1 if v < .7 else math.sqrt(max(.12, 1 - ((v-.7)/.3)**2))), s*(24 + 62*v), .008 + t), LEATHER, .009)
    strap('Trim', [lay(.0, s*a, .0) for a in (84, 105, 130, 155, 181)], .085, .012, DARK, 10)
R = []
for i, (z, h, w) in enumerate([(-.375, .435, 24), (-.365, .478, 30), (-.330, .488, 36), (-.285, .450, 40), (-.20, .408, 42), (-.10, .396, 42), (.0, .398, 40), (.10, .412, 36), (.17, .440, 30), (.215, .462, 24), (.245, .455, 20), (.255, .425, 16)]):
    e = lay(z, w, .018); y0 = e.y; R.append([V((e.x*math.sin(a), y0 + (h-y0)*cos(a)**.8 if abs(a) < PI/2-.01 else y0, z)) for a in (-PI/2 + PI*j/10 for j in range(11))] + [V((e.x*.7, .33, z)), V((-e.x*.7, .33, z))])
P, F = rings(R); add('Trim', P, F, LEATHER)
for k, side in ((2, 1), (9, 1)): add('Brass', *tube([p + V((0, .002, 0)) for p in R[k][1:10]], .008, .008, side=(0, 0, 1), seg=5, n=10))   # a brass bead over cantle and pommel
# the stirrups: leathers from the saddle to a brass iron open to the outside, so that his foot comes in from there
for s in (1, -1):
    a, b = V((s*.196, .12, .02)), V((s*.352, -.44, .02)); d = (b-a).normalized(); add('Trim', *tube([a, a.lerp(b, .5), b], .036, .008, side=(0, 0, 1), seg=6, n=2), DARK); boss(a + V((s*.012, -.04, 0)), V((s, .25, 0)), .024)
    add('Brass', *tube([a.lerp(b, .93), b + V((s*.004, -.03, 0)), V((s*.362, -.499, .02)), V((s*.39, -.5, .02))], [.030, .024, .05, .06], .010, side=(0, 0, 1), seg=8, n=6))
    x0, x1 = s*.362, s*.558; add('Brass', *rings([[V((x, -.5+y, .02+z)) for y, z in ((-.0175, -.072), (-.0175, .072), (.006, .080), (.0125, .072), (.0125, -.072), (.006, -.080))] for x in (x0, x1)]))
    for k in range(5): z = .02 + (k-2)*.030; add('Brass', *rings([[V((x, -.5+y, z+q)) for y, q in ((.012, -.007), (.012, .007), (.0175, 0))] for x in (x0 + s*.012, x1 - s*.012)]))
    add('Brass', *tube([(x1, -.507, -.055), (x1 + s*.004, -.503, .02), (x1, -.507, .095)], .012, .016, side=(0, 1, 0), seg=6, n=4))
# breast strap and crupper, with bosses, and jewels between them
for s in (1, -1):
    N = strap('Cloth', [(s*.20, .14, .37), (s*.25, .10, .55), (s*.25, .07, .75), (s*.17, .07, .93), (0, .07, 1.0)], .075, .012, n=14); [boss(N[i][0] + N[i][1]*.010, N[i][1], .030) for i in (3, 6, 9, 12)]
    [add('Brass', *lathe([(.006, 0), (.017, -.05), (0, -.05)], near(N[i][0] + V((0, -.045, 0)), .016)[0], seg=5)) for i in (2, 4, 5, 7, 8, 10, 11)]
    N = strap('Cloth', [(s*.16, .27, -.58), (s*.15, .29, -.70), (s*.11, .28, -.86), (s*.05, .22, -.99)], .050, .010, n=9); [boss(N[i][0] + N[i][1]*.008, N[i][1], .021) for i in (2, 5)]
q, n = near((0, .07, 1.05), .012); boss(q, n, .055); add('Trim', *ball(q + n*.020, .024, 8, 5), lin(0xc81e3c))
# the bridle: straps round the head, bosses where they meet, the bit, the reins to the saddle
def round_(c, ax, up, a0=0, a1=360, k=12, off=.0):
    ax = V(ax).normalized(); u = (V(up) - ax*V(up).dot(ax)).normalized(); w = ax.cross(u); L = []
    for i in range(k + (a1-a0 < 360)):
        a = math.radians(a0 + (a1-a0)*i/k); d = u*cos(a) + w*sin(a); r = HIDE.ray_cast(V(c) + d*.32, -d); L.append(r[0] if r[0] is not None else V(c) + d*.08)
    return L
ax = V((0, -.68, .73)); strap('Trim', round_((0, .845, 1.405), ax, (0, 1, 0)), .032, .010, DARK, 22, True); strap('Trim', round_((0, 1.075, 1.150), V((0, -.25, .97)), (0, 1, 0)), .034, .011, DARK, 24, True)
q, n = near((0, 1.15, 1.30), .012); boss(q, n, .034); add('Trim', *ball(q + n*.018, .015, 8, 5), lin(0x1d6fd6))
for s in (1, -1):
    side = lambda y, z: hit((s, y, z), (-s, 0, 0))
    M_, E_ = side(.800, 1.400), side(1.045, 1.150); strap('Trim', [E_[0], side(.98, 1.225)[0], side(.89, 1.32)[0], M_[0]], .028, .010, DARK, 8); boss(E_[0] + E_[1]*.010, E_[1], .034); boss(M_[0] + M_[1]*.010, M_[1], .026)
    b = V((s*.066, .715, 1.44)); add('Brass', *rings([[b + V((s*.012*sin(a)*.8, (.034 + .008*cos(a))*cos(t), (.034 + .008*cos(a))*sin(t))) for a in (2*PI*j/6 for j in range(5))] for t in (2*PI*i/10 for i in range(10))], True))
    strap('Trim', [M_[0], side(.765, 1.425)[0], b], .020, .008, DARK, 4)
    L = [b, V((s*.115, .70, 1.26)), V((s*.175, .60, 1.02)), V((s*.185, .515, .80)), V((s*.150, .46, .58)), V((s*.095, .44, .40)), V((s*.045, .425, .225))]
    add('Cloth', *tube([p if i in (0, 5, 6) else (lambda r: r[0] + r[1]*.014)(HIDE.find_nearest(p)) for i, p in enumerate(L)], .021, .007, side=(0, 1, 0), seg=6, n=20))
    # the eye under its lid, the nostril, the ear
    p, n = side(1.068, 1.235); c = p - n*.014; m = V((0, 0, 1)); m = (m - n*m.dot(n)).normalized(); v = n.cross(m)*(1 if n.cross(m).y > 0 else -1)
    add('Trim', *ball(c, .031, 12, 8), IVORY); add('Trim', *lathe([(.0205, 0), (.017, .0065), (0, .0085)], c + n*.0262, n, 12), lin(0x5a2d12)); add('Trim', *lathe([(.0125, 0), (.010, .0045), (0, .006)], c + n*.0310, n, 10), lin(0x080606)); add('Trim', *ball(c + n*.0355 + v*.008 + m*.006, .0042, 6, 4), (1, 1, 1))
    for up, k in ((1, 1), (-1, .75)): add('Coat', *tube([c - m*.040 + n*.004, c - m*.024 + v*up*.021*k + n*.020, c + v*up*.029*k + n*.023, c + m*.024 + v*up*.021*k + n*.020, c + m*.040 + n*.004], [.004, .010, .012, .010, .004], [.004, .009, .010, .009, .004], side=tuple(n), seg=6, n=8), (.72, .66, .66))
    p, n = HIDE.find_nearest(V((s*.072, .752, 1.578)))[:2]; add('Trim', *ball(p - n*.001, (.0065, .0165, .0105), 8, 5, Matrix.Rotation(-.5, 3, 'X')), lin(0x3a1518))
    e = V((s*.052, 1.185, 1.075)); t = V((s*.088, 1.400, 1.105)); R, I = [], []
    for i in range(8):
        k = i/7; p = e.lerp(t, k) + V((s*.012*sin(PI*k), 0, .012*sin(PI*k))); w = .012 + .034*sin(PI*min(1, .22 + k*.80))**.9*(1 - k**4); fwd = V((s*.35, 0, .94)); x = V((s*.94, 0, -.35))
        R.append([p + x*w*cos(a) + fwd*(w*.75*sin(a) if sin(a) < 0 else -w*.35*sin(a)) for a in (2*PI*j/10 for j in range(10))]); I.append([p + x*w*.62*q - fwd*(w*.30*(1-q*q) - .0035) for q in (-1, 0, 1)])
    add('Coat', *rings(R), (.95, .92, .92)); add('Trim', [p for r in I[:7] for p in r], [(i*3+j, i*3+j+1, i*3+j+4, i*3+j+3) for i in range(6) for j in range(2)], lin(0xb9705f))
# teeth between the lips
add('Trim', *rings([[V((x, .705 + y, 1.475 + z - .3*x*x/.03)) for y, z in ((-.018, -.02), (-.018, .035), (.018, .035), (.018, -.02))] for x in (-.034, -.017, 0, .017, .034)]), IVORY)
# hooves with a brass shoe
for k, L in LEGS.items():
    d, e = V(L[3]), V(L[4]); a = (e-d).normalized(); p = e; f = V((0, 0, 1)); f = (f - a*f.dot(a)).normalized(); s = V((1, 0, 0))
    R = [[p + a*h + s*r*cos(t)*.94 + f*(r*1.08*sin(t) + g) for t in (2*PI*j/12 for j in range(12))] for r, h, g in ((.040, -.035, 0), (.053, -.030, 0), (.056, -.018, .002), (.072, .058, .014), (.072, .062, .014))]
    if k == 'fr': f = -f; R = [[p + a*h + s*r*cos(t)*.94 + f*(r*1.08*sin(t) + g) for t in (2*PI*j/12 for j in range(12))] for r, h, g in ((.040, -.035, 0), (.053, -.030, 0), (.056, -.018, .002), (.072, .058, .014), (.072, .062, .014))]
    add('Trim', *rings(R), HOOF); add('Brass', *rings([[p + a*h + s*r*cos(t)*.94 + f*(r*1.08*sin(t) + .014) for t in (2*PI*j/12 for j in range(12))] for r, h in ((.060, .058), (.0745, .058), (.0745, .072), (.050, .072))]))

# --- mane, forelock, tail: carved locks -------------------------------------------------------------------------------------------------------------------
def lock(P, w, th, side, n=9, shade=1.0):
    C = spline(P, n); R = []
    for i, p in enumerate(C):
        t = i/n; d = (C[min(i+1, n)] - C[max(i-1, 0)]).normalized(); s = V(side(t) if callable(side) else side); s = (s - d*s.dot(d)).normalized(); u = d.cross(s); q = w*max(.05, sin(PI*min(1, .28 + .72*t))**.8); h = th*max(.10, (1 - t**3))
        R.append([p + s*q, p + s*q*.45 + u*h, p + u*h*.45, p - s*q*.45 + u*h*.85, p - s*q, p - u*h*.7])
    P, F = rings(R); add('Hair', P, F, [mix((shade*.72,)*3, (shade,)*3, (.0, .9, .1, .8, .0, .0)[i % 6]) for i in range(len(P))])
CREST = [(0, 1.245, 1.045), (0, 1.13, .93), (0, .98, .835), (0, .80, .745), (0, .62, .655), (0, .47, .575)]
crest = spline(CREST, 24); add('Hair', *tube([near(p, .010)[0] for p in crest[::3]], [.040, .062, .068, .066, .056, .020], [.034, .036, .036, .032, .028, .012], seg=8, n=14), (.8, .8, .8))
for i in range(11):   # over to its left, each lock rolling up at its end
    p = near(crest[2*i+1], .014)[0]; k = i/10; long = .30 - .09*abs(k-.4); o1 = near(p + V((.12, -.03, .06)), .030)[0]; o2 = near(p + V((.17, -long*.62, .10)), .032 + .012*(i % 2))[0]; o3 = near(p + V((.17, -long, .075)), .040)[0]; o4 = near(p + V((.17, -long*1.12, .02)), .052)[0]
    lock([p + V((-.02, 0, 0)), o1, o2, o3, o4], .052, .024, (0, .35, 1), 7, (1, .9)[i % 2])
for i in range(8):    # and shorter ones on its right
    p = near(crest[3*i+1], .012)[0]; o1 = near(p + V((-.11, -.03, .05)), .024)[0]; o2 = near(p + V((-.14, -.13, .075)), .026)[0]; o3 = near(p + V((-.14, -.20, .04)), .036)[0]; lock([p + V((.02, 0, 0)), o1, o2, o3], .055, .020, (0, .35, 1), 6, (1, .9)[i % 2])
for x, l in ((-.035, .15), (0, .19), (.035, .15)): lock([(x*.5, 1.235, 1.06), (x, 1.235, 1.145), near((x*1.2, 1.17, 1.235), .022)[0], near((x*1.4, 1.17 - l*.5, 1.235 + l*.55), .024)[0], near((x*1.9, 1.17 - l*.8, 1.24 + l*.8), .034)[0]], .030, .018, (1, 0, 0), 8)
T = [(0, .17, -.99), (0, .245, -1.13), (0, .12, -1.29), (0, -.17, -1.335), (0, -.45, -1.26), (0, -.66, -1.31), (0, -.74, -1.42)]
for i in range(9):
    a = 2*PI*i/9; r = .052; L = [V(p) + V((cos(a)*r*q, sin(a)*r*.7*q, sin(a)*r*q)) for p, q in zip(T, (.35, .8, 1.25, 1.5, 1.35, 1.1, 1.5))]; L = L[:7 - (i % 3 == 1)]; L[-1] += V((cos(a)*.05, 0, sin(a)*.03)); lock(L, .058, .034, (cos(a+PI/2), 0, sin(a+PI/2)), 11, (1, .88, .95)[i % 3])
add('Cloth', *lathe([(.045, -.022), (.066, -.015), (.066, .015), (.045, .022)], (0, .222, -1.075), (0, .5, -.86), 12)); boss((0, .285, -1.045), (0, .86, .5), .026)

# --- the pole: twisted brass, up and down with the horse, up into the canopy -------------------------------------------------------------------------------
Y0, Y1 = -.56, 4.85; n = 72; R = []
for i in range(n+1):
    y = Y0 + (Y1-Y0)*i/n; R.append([V(((.0525 + .0085*(1 if j % 2 == 0 else -1))*cos(a), y, .46 + (.0525 + .0085*(1 if j % 2 == 0 else -1))*sin(a))) for j, a in ((j, 2*PI*j/8 + i*PI/5.2) for j in range(8))])
add('Brass', *rings(R))
top = hit((.07, 2, .46), (0, -1, 0))[0].y
add('Brass', *lathe([(.060, .10), (.075, .085), (.075, .055), (.105, .03), (.125, -.03)], (0, top, .46), seg=16)); bot = hit((.0, -2, .46), (0, 1, 0))[0].y
add('Brass', *lathe([(.125, .03), (.105, -.02), (.075, -.045), (.075, -.10), (.062, -.115)], (0, bot, .46), seg=16)); add('Brass', *lathe([(.040, -.02), (.070, -.02), (.076, .0), (.070, .03), (.055, .035)], (0, Y0, .46), seg=12))

# --- what stands still under it: the steel rod the pole slides on, the block in the platform's paint, treads and trim --------------------------------------
CREAM, RED, TREAD, STEEL = lin(0xfde68a), lin(0xb91c1c), lin(0x2b2f36), lin(0xb6bcc4)
add('Still', *lathe([(.036, 0), (.036, 1.95), (0, 1.95)], (0, 0, .46), seg=10), STEEL); add('Still', *lathe([(.13, 0), (.13, .02), (.06, .045), (.045, .07), (.036, .07)], (0, 0, .46), seg=14, caps=False), STEEL)
def box(x0, x1, y0, y1, z0, z1, c, b=.012, name='Still'):
    R = []
    for y, q in ((y0, 0), (y1-b, 0), (y1, b)):
        a, e, f, g = x0+q, x1-q, z0+q, z1-q; k = max(.0, .022-q); R.append([V((a+k, y, f)), V((e-k, y, f)), V((e, y, f+k)), V((e, y, g-k)), V((e-k, y, g)), V((a+k, y, g)), V((a, y, g-k)), V((a, y, f+k))])
    P, F = rings(R); add(name, P, F, c)
S = dict(x0=.62, x1=1.24, z0=-.52, z1=.38, h=.32)
box(S['x0'], S['x1'], 0, .05, S['z0'], S['z1'], RED); box(S['x0']+.035, S['x1']-.035, .04, .27, S['z0']+.035, S['z1']-.035, CREAM); box(S['x0'], S['x1'], .255, .315, S['z0'], S['z1'], CREAM, .014)
box(S['x0']+.05, S['x1']-.05, .30, .3175, S['z0']+.05, S['z1']-.05, TREAD, .004)
for i in range(9): x = S['x0'] + .085 + i*(S['x1']-S['x0']-.17)/8; add('Still', *rings([[V((x+q, y, z)) for q, y in ((-.012, .316), (-.007, .32), (.007, .32), (.012, .316))] for z in (S['z0']+.075, S['z1']-.075)]), mix(TREAD, WHITE, .10))
for ax_, lo, hi in ((0, S['z0'], S['z1']), (2, S['x0'], S['x1'])):       # a raised red panel with a brass-coloured diamond on every side
    for s in (0, 1):
        w = (hi-lo)/2 - .11; m = (lo+hi)/2; f = (S['x0']+.035, S['x1']-.035)[s] if ax_ == 0 else (S['z0']+.035, S['z1']-.035)[s]; o = (-1, 1)[s]
        q = lambda a, y, d: V((f + o*d, y, m+a)) if ax_ == 0 else V((m+a, y, f + o*d))
        for shape, d, c in (([(-w, .085), (w, .085), (w, .225), (-w, .225)], .008, RED), ([(-.10, .155), (0, .10), (.10, .155), (0, .21)], .014, lin(0xf2b632))):
            add('Still', *rings([[q(a, y, -.004) for a, y in shape], [q(a, y, d) for a, y in shape]]), c)

# --- shade from what is near, normals, the plainer ones, out -----------------------------------------------------------------------------------------------
MAT = {'Coat': (0xffffff, 0, .32), 'Hair': (0xffffff, 0, .42), 'Cloth': (0xffffff, 0, .55), 'Trim': (0xffffff, 0, .38), 'Brass': (0xc98f2c, .85, .34), 'Still': (0xffffff, .05, .5)}
allb = bmesh.new()
for n_, bm in parts.items():
    if n_ == 'Still': continue
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('t'); bm.to_mesh(me); allb.from_mesh(me)
TREE = BVHTree.FromBMesh(allb)
DIRS = [V((cos(2.39996*i)*math.sqrt(1-((i+.5)/40)**2), sin(2.39996*i)*math.sqrt(1-((i+.5)/40)**2), (i+.5)/40)) for i in range(40)]
NODE = {n: bpy.data.objects.new(n, None) for n in ('Horse', 'Stand')}; [bpy.context.scene.collection.objects.link(o) for o in NODE.values()]
def make(name, bm, matname):
    parent = NODE['Stand' if name == 'Still' else 'Horse']
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.parent = parent
    if matname not in bpy.data.materials:
        rgb, metal, rough = MAT[matname]; m = bpy.data.materials.new(matname); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(rgb), 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; m.diffuse_color = (*lin(rgb), 1)
    me.materials.append(bpy.data.materials[matname]); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    if name == 'Coat': me.use_auto_smooth = True; me.auto_smooth_angle = PI; me.normals_split_custom_set_from_vertices([(n.x, -n.z, n.y) for n in SKIN] + [v.normal[:] for v in me.vertices[len(SKIN):]])
    return o
G = Matrix(((1/U, 0, 0, 0), (0, 0, -1/U, 0), (0, 1/U, 0, 0), (0, 0, 0, 1)))
for name in ('Coat', 'Hair', 'Cloth', 'Trim', 'Brass', 'Still'):
    bm = parts[name]; bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update(); L = bm.verts.layers.float_color['Color']
    if name != 'Still':
        for v in bm.verts:
            q = V((0, 0, 1)).rotation_difference(v.normal); free = sum(1 for d in DIRS if TREE.ray_cast(v.co + v.normal*.004, q @ d, .30)[0] is None)/len(DIRS); k = .42 + .58*min(1, free*1.15); v[L] = (*(min(1, c*k) for c in v[L][:3]), 1)
    bm.transform(G)
    es = [e for e in bm.edges if name != 'Coat' and len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(42)]
    if es: bmesh.ops.split_edges(bm, edges=es)
    make(name, bm, name)
print('HORSE', {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
path = os.path.abspath(os.path.join(HERE, '../../../assets/models/la-vehicles/carousel-horse.glb'))
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_extras=False, export_cameras=False, export_lights=False)
pack(path)
if not os.environ.get('DRAFT'): subprocess.run(['node', os.path.abspath(os.path.join(HERE, '../../../scripts/vehicle-budget.mjs')), path], check=True)
print('HORSE', os.path.getsize(path)//1024, 'KB')
