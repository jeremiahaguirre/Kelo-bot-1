# Kelo-1, the robot main character, built in Blender for the game.
#
#   blender -b --python tools/blender/kelo/build_kelo.py -- [out.glb]
#
# Writes assets/models/kelo/kelo.glb (default). The design and every size come from js/kelo-body.js
# (KELO_SHAPE_CLASSIC and buildKelo1Character3D): the same lathe profiles, joint positions and bone
# lengths, so every pose, clip, IK target, seat and held item lines up exactly as before. This file
# adds detail on top of that design (smoother curves, panel seams, screws, vents, speaker grilles,
# knee guards, sole treads) without changing his proportions.
#
# Units: the game's Kelo is built in game units (1.6 units = 1 m). The GLB is written in metres, as glTF
# expects (every game unit / 1.6), and js/kelo-model.js scales it back by 1.6. His head top is
# 2.385 units = 1.49 m above his soles (KELO_HIP_Y 1.06 + neck joint 0.71 + head profile 0.615).
#
# The file has one empty per joint, named as js/skins.js keloRigJoints() names them (body, pack, head,
# lArm, lElbow, lHand, lLeg, lKnee, lFoot and the right side), placed at the joint pivots of
# js/kelo-body.js. Each mesh hangs on its joint with its vertices in that joint's own space, carries
# one material, and has extras { kelo_part, kelo_mat }: the part it replaces (torso, neck, pack, head,
# face, ears, arm, palm, leg, boot) and the material slot the game fills from the skin's palette.
#
# Built in three.js coordinates (x right, y up, z forward, game units) and converted once at the end.

import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
# --adult builds kelo-adult.glb: the adult proportions (KELO_ADULT in js/kelo-body.js)
ADULT = '--adult' in argv
argv = [a for a in argv if a != '--adult']
OUT = argv[0] if argv else os.path.join(ROOT, 'assets', 'models', 'kelo', 'kelo-adult.glb' if ADULT else 'kelo.glb')
U = 1 / 1.6        # game units -> metres
PI = math.pi
AUTO_SMOOTH = os.environ.get('KELO_AUTOSMOOTH', '0') == '1'   # off: smooth everywhere, crisp edges come from split vertices

# --- The skeleton (js/kelo-body.js) ------------------------------------------------------------------
KELO_HIP_Y = 1.492 if ADULT else 1.06
KELO_LEG_Y = 1.472 if ADULT else 1.04
SHOULDER = (0.34, 2.288) if ADULT else (0.33, 1.66)
UPPER_ARM, FOREARM, THIGH, SHIN = (0.56, 0.52, 0.672, 0.65) if ADULT else (0.36, 0.32, 0.44, 0.45)
# KELO_PROPS: the game stretches the drawn parts on his bones the same way, before these are put on.
# Parts on the body bone are stretched here (across, up); the pack, head and hands keep the classic size
# because the game scales those groups themselves.
# the torso reshaping of js/kelo-body.js keloTorsoY / keloTorsoK (keep the numbers the same as KELO_PROPS.torso)
TW = dict(kt=(2.288 - 1.492) / 0.6, kup=0.8, pelvis=1.22, waist=1.0, chest=1.3, depth=0.5) if ADULT else None
def torso_y(y):
    if not TW: return y
    return y * TW['kt'] if y <= 0.6 else 0.6 * TW['kt'] + (y - 0.6) * TW['kup']
def torso_k(y):
    if not TW: return 1
    if y <= 0: return TW['pelvis']
    if y <= 0.1: return TW['pelvis'] + (TW['waist'] - TW['pelvis']) * (y / 0.1)
    u = max(0, min(1, (y - 0.1) / 0.35))
    return TW['waist'] + (TW['chest'] - TW['waist']) * u * u * (3 - 2 * u)
LIMB_K = 1.1 if ADULT else 1
FOOT_K = (1.1, 1.2) if ADULT else (1, 1)
HIP_X = 0.134 if ADULT else 0.12
NECK_Y = torso_y(0.71)
ANKLE_Y = KELO_LEG_Y - THIGH - SHIN   # 0.15

# --- The classic shapes (KELO_SHAPE_CLASSIC) -----------------------------------------------------------
PELVIS = dict(profile=[[0, -0.14], [0.09, -0.135], [0.16, -0.1], [0.2, -0.04], [0.21, 0.03], [0.2, 0.09], [0, 0.1]], sx=1.05, sz=0.82)
TORSO = dict(profile=[[0, 0.0], [0.17, 0.02], [0.215, 0.08], [0.24, 0.18], [0.245, 0.3], [0.237, 0.42], [0.21, 0.52], [0.16, 0.6], [0.09, 0.645], [0, 0.66]], sx=1.0, sz=0.82)
BELLY = dict(yc=0.26, hy=0.19, phi=0.78)
PACK = dict(w=0.28, h=0.3, d=0.1)
HEAD = dict(profile=[[0, 0.0], [0.12, 0.01], [0.215, 0.05], [0.278, 0.12], [0.303, 0.21], [0.31, 0.3], [0.302, 0.39], [0.272, 0.47], [0.215, 0.545], [0.125, 0.598], [0, 0.615]], sx=1.1, sz=0.98)
FACE = dict(yc=0.275, hy=0.215, phi=1.12)
EYES = dict(y=0.3, phi=0.37, r=0.058)
ARM = dict(shoulder=0.088, upper=(0.07, 0.058), elbow=0.056, fore=(0.064, 0.05))
LEG = dict(hip=0.095, thigh=(0.1, 0.082), knee=0.075, shin=(0.085, 0.07))
BOOT = dict(w=0.115, h=0.13, l=0.19, toe=0.05, sole=0.025)

def profile_r(profile, y):
    for i in range(1, len(profile)):
        r0, y0 = profile[i - 1]; r1, y1 = profile[i]
        if y <= y1:
            d = (y1 - y0) or 1
            return r0 + (r1 - r0) * max(0, min(1, (y - y0) / d))
    return profile[-1][0]

def smooth_profile(profile, sub=3):
    """Catmull-Rom through the same points, so the turned shapes are round instead of faceted.
    It passes through every original point, so his outline and sizes stay the same."""
    p = [Vector((r, y)) for r, y in profile]
    out = []
    for i in range(len(p) - 1):
        a = p[max(0, i - 1)]; b = p[i]; c = p[i + 1]; d = p[min(len(p) - 1, i + 2)]
        for k in range(sub):
            t = k / sub
            t2, t3 = t * t, t * t * t
            v = 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
            out.append([max(0.0, v.x), v.y])
    out.append(list(profile[-1]))
    out[0][0] = profile[0][0]; out[-1][0] = profile[-1][0]
    return out

def capsule_profile(rTop, rBot, length, bulge=0.0):
    p = []
    for i in range(4):
        a = i / 3 * PI / 2
        p.append([rBot * math.sin(a), -length - rBot * math.cos(a) + rBot])
    for f in (0.35, 0.55, 0.75):
        r = rBot + (rTop - rBot) * f + bulge * math.sin(PI * f)
        p.append([r, -length + rBot + (length - rBot - rTop) * f])
    for i in range(4):
        a = i / 3 * PI / 2
        p.append([rTop * math.cos(a), -rTop + rTop * math.sin(a)])
    return p

# --- Geometry in three.js coordinates ------------------------------------------------------------------
class Geo:
    def __init__(self):
        self.v = []; self.f = []
    def add(self, verts, faces, M=None):
        o = len(self.v)
        for x in verts:
            p = Vector(x)
            if M is not None: p = M @ p
            self.v.append(p)
        for f in faces: self.f.append([i + o for i in f])

def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')

def facing(p, n):
    """A matrix that puts a part at p with its +z along n (three.js Object3D.lookAt for an object)."""
    z = Vector(n).normalized()
    up = Vector((0, 1, 0)) if abs(z.y) < 0.99 else Vector((1, 0, 0))
    x = up.cross(z).normalized(); y = z.cross(x)
    m = Matrix(((x.x, y.x, z.x, p[0]), (x.y, y.y, z.y, p[1]), (x.z, y.z, z.z, p[2]), (0, 0, 0, 1)))
    return m

def lathe(profile, seg=24, phi0=0.0, phi_len=2 * PI):
    """three.js LatheGeometry: x = r sin(phi), z = r cos(phi). Poles are welded later."""
    full = abs(phi_len - 2 * PI) < 1e-6
    cols = seg if full else seg + 1
    verts, faces = [], []
    for i in range(cols):
        phi = phi0 + phi_len * i / seg
        s, c = math.sin(phi), math.cos(phi)
        for r, y in profile:
            verts.append((max(0.0, r) * s, y, max(0.0, r) * c))
    n = len(profile)
    for i in range(seg):
        i2 = (i + 1) % cols if full else i + 1
        for j in range(n - 1):
            a = i * n + j; b = i2 * n + j
            faces.append([a, b, b + 1, a + 1])
    return verts, faces

def sphere(r, seg=20, rings=12, theta0=0.0, theta1=PI):
    """theta from the top (+y) down, like three.js SphereGeometry."""
    prof = []
    for k in range(rings + 1):
        th = theta1 - (theta1 - theta0) * k / rings
        prof.append([r * math.sin(th), r * math.cos(th)])
    return lathe(prof, seg)

def torus(R, r, seg=32, tube=8, arc=2 * PI):
    """A ring round the y axis (three.js TorusGeometry rotated by rotateX(PI/2))."""
    full = abs(arc - 2 * PI) < 1e-6
    cols = seg if full else seg + 1
    verts, faces = [], []
    for i in range(cols):
        u = arc * i / seg
        cu, su = math.cos(u), math.sin(u)
        for j in range(tube):
            v = 2 * PI * j / tube
            rr = R + r * math.cos(v)
            verts.append((rr * cu, r * math.sin(v), rr * su))
    for i in range(seg):
        i2 = (i + 1) % cols if full else i + 1
        for j in range(tube):
            j2 = (j + 1) % tube
            faces.append([i * tube + j, i * tube + j2, i2 * tube + j2, i2 * tube + j])
    return verts, faces

def torus_xy(R, r, seg=32, tube=8, arc=2 * PI):
    """three.js TorusGeometry as it is (ring in the xy plane, arc starting on +x going to +y)."""
    v, f = torus(R, r, seg, tube, arc)
    m = RX(-PI / 2)
    return [tuple(m @ Vector(p)) for p in v], f

def cylinder(rt, rb, h, seg=16, caps=True):
    verts, faces = [], []
    for i in range(seg):
        a = 2 * PI * i / seg
        verts.append((rb * math.sin(a), -h / 2, rb * math.cos(a)))
        verts.append((rt * math.sin(a), h / 2, rt * math.cos(a)))
    for i in range(seg):
        a, b = 2 * i, 2 * ((i + 1) % seg)
        faces.append([a, b, b + 1, a + 1])
    if caps:   # caps on their own vertices, so the rim stays a crisp edge under smooth shading
        o = len(verts)
        k = 0.9995   # a hair inside the rim, so the weld below leaves the edge split
        for i in range(seg):
            a = 2 * PI * i / seg
            verts.append((rb * k * math.sin(a), -h / 2, rb * k * math.cos(a)))
        for i in range(seg):
            a = 2 * PI * i / seg
            verts.append((rt * k * math.sin(a), h / 2, rt * k * math.cos(a)))
        faces.append([o + i for i in range(seg)][::-1])
        faces.append([o + seg + i for i in range(seg)])
    return verts, faces

def rounded_box(w, h, d, r, segs=3):
    """A box centred on the origin with all edges rounded by r."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)
    bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=r, segments=segs, affect='EDGES', profile=0.5)
    verts = [tuple(v.co) for v in bm.verts]
    idx = {v: i for i, v in enumerate(bm.verts)}
    faces = [[idx[v] for v in f.verts] for f in bm.faces]
    bm.free()
    return verts, faces

def patch(profile, sx, sz, v, lift=0.006, narrow=0.2, N=16, Mv=10):
    """keloPatchGeometry: a rounded panel over the front of a lathe surface (face screen, belly)."""
    verts, faces = [], []
    for j in range(Mv + 1):
        for i in range(N + 1):
            u = -1 + 2 * i / N; w = -1 + 2 * j / Mv
            du = u * math.sqrt(1 - w * w / 2); dv = w * math.sqrt(1 - u * u / 2)
            phi = du * v['phi'] * (1 - narrow + narrow * dv)
            y = v['yc'] + dv * v['hy']
            r = profile_r(profile, y) + lift
            verts.append((r * math.sin(phi) * sx, y, r * math.cos(phi) * sz))
    for j in range(Mv):
        for i in range(N):
            a = j * (N + 1) + i; b = a + 1; c = a + N + 1; d = c + 1
            faces.append([a, b, d, c])
    return verts, faces

def patch_point(profile, sx, sz, v, u, w, lift, narrow):
    du = u * math.sqrt(1 - w * w / 2); dv = w * math.sqrt(1 - u * u / 2)
    phi = du * v['phi'] * (1 - narrow + narrow * dv)
    y = v['yc'] + dv * v['hy']
    return on_surface(profile_r(profile, y), y, phi, sx, sz, lift)

def on_surface(r, y, phi, sx, sz, lift=0.0):
    n = Vector((math.sin(phi) / sx, 0, math.cos(phi) / sz)).normalized()
    p = Vector((r * math.sin(phi) * sx, y, r * math.cos(phi) * sz)) + n * lift
    return p, n

def tube_path(points, r, seg=12, sides=6):
    """A thin tube through points (a cable or a seam line)."""
    pts = [Vector(p) for p in points]
    # resample with Catmull-Rom
    path = []
    for i in range(len(pts) - 1):
        a = pts[max(0, i - 1)]; b = pts[i]; c = pts[i + 1]; d = pts[min(len(pts) - 1, i + 2)]
        for k in range(seg):
            t = k / seg; t2 = t * t; t3 = t2 * t
            path.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3))
    path.append(pts[-1])
    verts, faces = [], []
    prev_n = None
    for i, p in enumerate(path):
        tdir = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        n = prev_n if prev_n is not None else (Vector((0, 0, 1)) if abs(tdir.z) < 0.9 else Vector((1, 0, 0)))
        b = tdir.cross(n).normalized(); n = b.cross(tdir).normalized(); prev_n = n
        for j in range(sides):
            a = 2 * PI * j / sides
            verts.append(tuple(p + (n * math.cos(a) + b * math.sin(a)) * r))
    for i in range(len(path) - 1):
        for j in range(sides):
            j2 = (j + 1) % sides
            faces.append([i * sides + j, i * sides + j2, (i + 1) * sides + j2, (i + 1) * sides + j])
    return verts, faces

def screw(r=0.008, h=0.004):
    """A low button-head screw with a cross slot, its axis along +z, sitting on z = 0."""
    v, f = lathe([[0, h], [r * 0.7, h * 0.95], [r, h * 0.5], [r, 0], [0, 0]], 10)
    m = RX(PI / 2)   # lathe axis y -> z
    return [tuple(m @ Vector(p)) for p in v], f

# --- The parts, collected per joint, part and material slot --------------------------------------------
parts = {}   # (joint, part, slot) -> Geo
def put(joint, part, slot, vf, M=None):
    key = (joint, part, slot)
    if key not in parts: parts[key] = Geo()
    parts[key].add(vf[0], vf[1], M)

joints = {}  # name -> (parent, (x, y, z) local, game units)

# ======================================================================================================
# BODY: hung from his hips (KELO_HIP_Y)
# ======================================================================================================
joints['body'] = (None, (0, KELO_HIP_Y, 0))
P = PELVIS
put('body', 'torso', 'pelvis', lathe(smooth_profile(P['profile'], 2), 32), S(P['sx'], 1, P['sz']))
# belt ring with a buckle plate in front
br = profile_r(P['profile'], 0.06)
put('body', 'torso', 'amber', torus(br, 0.012, 36, 5), T(0, 0.06, 0) @ S(P['sx'], 1, P['sz']))
put('body', 'torso', 'frame', rounded_box(0.075, 0.046, 0.016, 0.008, 2), T(0, 0.06, br * P['sz'] + 0.012))
put('body', 'torso', 'seam', rounded_box(0.05, 0.02, 0.006, 0.004, 1), T(0, 0.06, br * P['sz'] + 0.0205))

Tr = TORSO
torso_p = smooth_profile(Tr['profile'], 2)
put('body', 'torso', 'torso', lathe(torso_p, 36), S(Tr['sx'], 1, Tr['sz']))
for y in (0.535, 0.075):
    put('body', 'torso', 'seam', torus(profile_r(Tr['profile'], y) + 0.0015, 0.0042, 36, 3), T(0, y, 0) @ S(Tr['sx'], 1, Tr['sz']))
# the cream belly panel, with a fine seam just inside its edge and four screws at its corners
put('body', 'torso', 'cream', patch(Tr['profile'], Tr['sx'], Tr['sz'], BELLY, 0.004, 0.1, 18, 12))
edge = []
for k in range(41):
    a = 2 * PI * k / 40
    u, w = math.sin(a) * 0.9, math.cos(a) * 0.9
    p, n = patch_point(Tr['profile'], Tr['sx'], Tr['sz'], BELLY, u, w, 0.0058, 0.1)
    edge.append(tuple(p))
put('body', 'torso', 'seam', tube_path(edge, 0.0018, 1, 3))
for u, w in ((-0.66, 0.66), (0.66, 0.66), (-0.66, -0.66), (0.66, -0.66)):
    p, n = patch_point(Tr['profile'], Tr['sx'], Tr['sz'], BELLY, u, w, 0.0045, 0.1)
    put('body', 'torso', 'frame', screw(0.0075, 0.004), facing(p, n))
# a bezel ring round his heart-light (the light itself stays the game's own)
hp, hn = on_surface(profile_r(Tr['profile'], 0.3), 0.3, 0.0, Tr['sx'], Tr['sz'], 0.0045)
put('body', 'torso', 'frame', torus(0.027, 0.0045, 20, 5), facing(hp, hn) @ RX(PI / 2))
# side cooling vents: three slots each side
for s in (-1, 1):
    for k in range(3):
        y = 0.33 + k * 0.035
        p, n = on_surface(profile_r(Tr['profile'], y), y, s * 1.42, Tr['sx'], Tr['sz'], 0.0015)
        put('body', 'torso', 'seam', rounded_box(0.07, 0.012, 0.008, 0.005, 1), facing(p, n))
    # a side seam line from waist to shoulder seam
    line = []
    for k in range(9):
        y = 0.09 + (0.52 - 0.09) * k / 8
        p, n = on_surface(profile_r(Tr['profile'], y), y, s * PI / 2, Tr['sx'], Tr['sz'], 0.0012)
        line.append(tuple(p))
    put('body', 'torso', 'seam', tube_path(line, 0.0022, 3, 4))

# Neck: short and soft, with two bellows ribs
put('body', 'neck', 'rubber', lathe([[0.09, 0.6], [0.078, 0.64], [0.075, 0.73]], 24))
for i in range(2):
    put('body', 'neck', 'joint', torus(0.08, 0.0128, 24, 6), T(0, 0.69 - i * 0.03, 0))

# ======================================================================================================
# PACK: on his back
# ======================================================================================================
backZ = profile_r(Tr['profile'], 0.34) * Tr['sz']
joints['pack'] = ('body', (0, torso_y(0.34), -(backZ + 0.0013) * (1 + (torso_k(0.34) - 1) * (TW['depth'] if TW else 0))))
K = PACK
put('pack', 'pack', 'cover', rounded_box(K['w'], K['h'], K['d'], 0.04, 3))
put('pack', 'pack', 'amber', torus_xy(0.05, 0.012, 16, 6, PI), T(0, K['h'] / 2, -0.02))
put('pack', 'pack', 'led', sphere(0.014, 10, 6), T(0.08, 0.07, -K['d'] / 2 - 0.002))
put('pack', 'pack', 'frame', torus(0.019, 0.004, 14, 4), T(0.08, 0.07, -K['d'] / 2 - 0.001) @ RX(PI / 2))
for y in (0.0, -0.026, -0.052):
    put('pack', 'pack', 'seam', rounded_box(0.11, 0.012, 0.01, 0.005, 1), T(-0.04, y + 0.075, -K['d'] / 2 - 0.001))
# a lid seam round the back face, corner screws, and a latch
lid = []
for k in range(33):
    a = 2 * PI * k / 32
    x = math.copysign(min(1, abs(math.cos(a)) * 1.6), math.cos(a)) * (K['w'] / 2 - 0.03)
    y = math.copysign(min(1, abs(math.sin(a)) * 1.6), math.sin(a)) * (K['h'] / 2 - 0.03)
    lid.append((x, y, -K['d'] / 2 - 0.0008))
put('pack', 'pack', 'seam', tube_path(lid, 0.0018, 1, 3))
for x, y in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
    put('pack', 'pack', 'frame', screw(0.0075, 0.004), T(x * (K['w'] / 2 - 0.05), y * (K['h'] / 2 - 0.05), -K['d'] / 2) @ RY(PI))
put('pack', 'pack', 'frame', rounded_box(0.05, 0.022, 0.012, 0.005, 1), T(0.06, -0.1, -K['d'] / 2 - 0.004))
# ribbed side vents
for s in (-1, 1):
    for k in range(4):
        put('pack', 'pack', 'seam', rounded_box(0.006, 0.012, 0.06, 0.0025, 1), T(s * (K['w'] / 2 + 0.0005), 0.05 - k * 0.03, 0))

# ======================================================================================================
# HEAD: turns at the top of his neck
# ======================================================================================================
joints['head'] = ('body', (0, NECK_Y, 0))
H = HEAD
head_p = smooth_profile(H['profile'], 2)
headTop = H['profile'][-1][1]
put('head', 'head', 'shell', lathe(head_p, 40), S(H['sx'], 1, H['sz']))
for y in (headTop * 0.862, 0.04):
    put('head', 'head', 'seam', torus(profile_r(H['profile'], y) + 0.0015, 0.0042, 40, 3), T(0, y, 0) @ S(H['sx'], 1, H['sz']))
# the socket the antenna springs from (the antenna itself stays the game's own, it bounces)
put('head', 'antenna', 'frame', cylinder(0.019, 0.026, 0.026, 14), T(0.05, headTop - 0.012, -0.02) @ RZ(-0.12))
put('head', 'antenna', 'joint', torus(0.02, 0.005, 14, 5), T(0.05 - 0.0016, headTop + 0.001, -0.02) @ RZ(-0.12))
# a pair of small screws at the back of his head
for s in (-1, 1):
    p, n = on_surface(profile_r(H['profile'], 0.34), 0.34, PI + s * 0.5, H['sx'], H['sz'], 0.001)
    put('head', 'head', 'frame', screw(0.009, 0.0045), facing(p, n))
# the face: a cream frame, the dark glass screen, and the clear visor (the eyes glow between them)
F = FACE
shrink = lambda v, k, dy: dict(yc=v['yc'], hy=v['hy'] - dy, phi=v['phi'] * k)
put('head', 'face', 'faceFrame', patch(H['profile'], H['sx'], H['sz'], F, 0.004, 0.25, 18, 12))
put('head', 'face', 'glass', patch(H['profile'], H['sx'], H['sz'], shrink(F, 0.89, 0.03), 0.008, 0.25, 18, 12))
put('head', 'face', 'visor', patch(H['profile'], H['sx'], H['sz'], shrink(F, 0.92, 0.025), 0.02, 0.25, 18, 12))
# a fine dark line where the screen meets the frame
ring = []
G = shrink(F, 0.895, 0.028)
for k in range(49):
    a = 2 * PI * k / 48
    p, n = patch_point(H['profile'], H['sx'], H['sz'], G, math.sin(a), math.cos(a), 0.0082, 0.25)
    ring.append(tuple(p))
put('head', 'face', 'seam', tube_path(ring, 0.0022, 1, 3))

# Headphone ears joined by a band over the top of his head
earY = 0.3
earX = profile_r(H['profile'], earY) * H['sx']
cup = [[0, -0.045], [0.08, -0.045], [0.1, -0.03], [0.105, 0], [0.1, 0.03], [0.08, 0.045], [0, 0.045]]
for s in (-1, 1):
    put('head', 'ears', 'cover', lathe(smooth_profile(cup, 1), 22), T(s * (earX + 0.004), earY, -0.01) @ RZ(PI / 2))
    put('head', 'ears', 'amber', torus(0.075, 0.012, 22, 5), T(s * (earX + 0.049), earY, -0.01) @ RZ(PI / 2))
    # the speaker cap: a shell disc with a grille of fine rings and a centre button
    put('head', 'ears', 'shell', cylinder(0.062, 0.062, 0.006, 24), T(s * (earX + 0.051), earY, -0.01) @ RZ(PI / 2))
    for k, rr in enumerate((0.022, 0.034, 0.046)):
        put('head', 'ears', 'seam', torus(rr, 0.0028, 18, 3), T(s * (earX + 0.0545), earY, -0.01) @ RZ(PI / 2))
    put('head', 'ears', 'frame', sphere(0.011, 10, 6, 0, PI / 2), T(s * (earX + 0.054), earY, -0.01) @ RZ(-s * PI / 2))
    # band sliders where the band meets each cup
    put('head', 'ears', 'frame', rounded_box(0.02, 0.05, 0.034, 0.006, 1), T(s * (earX + 0.012), earY + 0.085, -0.03))
band_sy = max(0.6, 0.97 * (headTop - earY + 0.03) / (earX + 0.004))
put('head', 'ears', 'cover', torus_xy(earX + 0.004, 0.024, 28, 6, PI), T(0, earY, -0.03) @ S(1, band_sy, 1))

# ======================================================================================================
# ARMS: shoulder, elbow and wrist joints, with the palm (the fingers stay the game's own, they curl)
# ======================================================================================================
A = ARM
for s, side in ((-1, 'l'), (1, 'r')):
    sh, el, ha = side + 'Arm', side + 'Elbow', side + 'Hand'
    joints[sh] = ('body', (s * SHOULDER[0], SHOULDER[1] - KELO_HIP_Y, 0))
    joints[el] = (sh, (0, -UPPER_ARM, 0))
    joints[ha] = (el, (0, -FOREARM, 0))
    put(sh, 'arm', 'shell', sphere(A['shoulder'], 22, 12))
    put(sh, 'arm', 'seam', torus(A['shoulder'] + 0.001, 0.0035, 32, 4), RZ(PI / 2))   # a ring round the ball
    put(sh, 'arm', 'limbUpper', lathe(smooth_profile(capsule_profile(A['upper'][0], A['upper'][1], UPPER_ARM - 0.03, 0.006), 1), 18), T(0, -0.02, 0))
    put(sh, 'arm', 'seam', torus(A['upper'][1] + 0.0065, 0.003, 22, 4), T(0, -0.19, 0))
    put(el, 'arm', 'joint', sphere(A['elbow'], 14, 8))
    for i in range(3):
        put(el, 'arm', 'joint', torus(A['elbow'] * 0.95, A['elbow'] * 0.95 * 0.16, 14, 4), T(0, 0.026 - i * 0.026, 0))
    put(el, 'arm', 'limbFore', lathe(smooth_profile(capsule_profile(A['fore'][0], A['fore'][1], FOREARM - 0.05, 0.008), 1), 18), T(0, -0.025, 0))
    put(el, 'arm', 'amber', torus(A['fore'][1], 0.011, 22, 6), T(0, -FOREARM + 0.04, 0))
    # a small panel seam and two screws along the outside of the forearm
    for y in (-0.1, -0.17):
        put(el, 'arm', 'frame', screw(0.0065, 0.0035), T(s * (profile_r(capsule_profile(A['fore'][0], A['fore'][1], FOREARM - 0.05, 0.008), y + 0.025) + 0.001), y, 0) @ RY(s * PI / 2))
    put(ha, 'arm', 'joint', sphere(0.034, 12, 8))
    put(ha, 'palm', 'cover', rounded_box(0.04, 0.07, 0.078, 0.016, 2), T(0, -0.048, 0))
    put(ha, 'palm', 'seam', rounded_box(0.0035, 0.05, 0.05, 0.0015, 1), T(s * 0.0205, -0.05, 0))   # back-of-hand plate line

# ======================================================================================================
# LEGS: hip, knee and ankle joints, and the boots
# ======================================================================================================
L = LEG
B = BOOT
for s, side in ((-1, 'l'), (1, 'r')):
    hp_, kn, an = side + 'Leg', side + 'Knee', side + 'Foot'
    joints[hp_] = (None, (s * HIP_X, KELO_LEG_Y, 0))
    joints[kn] = (hp_, (0, -THIGH, 0))
    joints[an] = (kn, (0, -SHIN, 0))
    put(hp_, 'leg', 'joint', sphere(L['hip'], 16, 10))
    thigh_p = capsule_profile(L['thigh'][0], L['thigh'][1], THIGH - 0.04, 0.01)
    put(hp_, 'leg', 'limbThigh', lathe(smooth_profile(thigh_p, 1), 20), T(0, -0.02, 0))
    put(hp_, 'leg', 'seam', torus(profile_r(thigh_p, -0.2) + 0.002, 0.0032, 24, 4), T(0, -0.22, 0))
    put(kn, 'leg', 'joint', sphere(L['knee'], 14, 8))
    for i in range(3):
        put(kn, 'leg', 'joint', torus(L['knee'] * 0.96, L['knee'] * 0.96 * 0.16, 14, 4), T(0, 0.034 - i * 0.034, 0))
    shin_p = capsule_profile(L['shin'][0], L['shin'][1], SHIN - 0.08, 0.012)
    put(kn, 'leg', 'limbShin', lathe(smooth_profile(shin_p, 1), 20), T(0, -0.04, 0))
    # a knee guard: a curved plate over the front of the knee, and a seam down the shin front
    kg = []
    put(kn, 'leg', 'cover', lathe(smooth_profile([[0.0, 0.05], [0.05, 0.04], [0.07, 0.0], [0.05, -0.04], [0.0, -0.05]], 2), 12, -0.7, 1.4), T(0, -0.005, 0.03) @ S(1, 1, 0.9))
    for k in range(6):
        y = -0.08 - k * 0.045
        kg.append((0, y, profile_r(shin_p, y + 0.04) + 0.0012))
    put(kn, 'leg', 'seam', tube_path(kg, 0.0022, 3, 4))
    put(an, 'leg', 'joint', sphere(0.05, 14, 8))
    # boot: the dome, a toe-cap seam, the rubber sole with tread grooves round its edge
    put(an, 'boot', 'boot', sphere(1, 24, 8, 0, PI / 2), T(0, -ANKLE_Y + B['sole'], B['toe']) @ S(B['w'], B['h'], B['l']))
    toe_seam = []
    for k in range(17):
        a = -PI / 2 + PI * k / 16          # across the front of the dome
        th = 0.62                           # height of the seam on the dome, as an angle from the top... measured from the base
        x = math.sin(a) * math.cos(0.42) * B['w']; z = math.cos(a) * math.cos(0.42) * B['l']; y = math.sin(0.42) * B['h']
        if z < 0: continue
        toe_seam.append((x * 1.006, -ANKLE_Y + B['sole'] + y * 1.006, B['toe'] + z * 1.006 + 0.0))
    put(an, 'boot', 'seam', tube_path(toe_seam, 0.0028, 1, 4))
    put(an, 'boot', 'rubber', cylinder(1, 1, 1, 24), T(0, -ANKLE_Y + B['sole'] / 2, B['toe']) @ S(B['w'] + 0.005, B['sole'], B['l'] + 0.005))
    put(an, 'boot', 'seam', torus(1, 0.0025 / B['w'], 32, 3), T(0, -ANKLE_Y + B['sole'] * 0.45, B['toe']) @ S(B['w'] + 0.0055, B['w'], B['l'] + 0.0055))
    # a heel counter: a little plate at the back of the boot
    put(an, 'boot', 'cover', rounded_box(0.11, 0.05, 0.02, 0.01, 2), T(0, -ANKLE_Y + B['sole'] + 0.03, B['toe'] - B['l'] + 0.012))

# The adult stretch, as js/kelo-body.js keloProportion does it for the drawn parts
def stretch(joint, k):
    for (j, part, slot), g in parts.items():
        if j == joint:
            g.v = [Vector((v.x * k[0], v.y * k[1], v.z * k[2])) for v in g.v]
if ADULT:
    for (j, part, slot), g in parts.items():
        if j == 'body':
            out = []
            for v in g.v:
                k = torso_k(v.y); kz = 1 + (k - 1) * TW['depth']
                out.append(Vector((v.x * k, torso_y(v.y), v.z * kz)))
            g.v = out
    for sd in 'lr':
        for j in (sd + 'Arm', sd + 'Elbow', sd + 'Leg', sd + 'Knee'): stretch(j, (LIMB_K, 1, LIMB_K))
        stretch(sd + 'Foot', (FOOT_K[0], 1, FOOT_K[1]))

# ======================================================================================================
# Into Blender: one empty per joint, one object per (joint, part, slot)
# ======================================================================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))) @ S(U)   # three (x,y,z) -> blender (x,-z,y), metres

COLORS = {  # only for the check renders and as the file's own fallback colours; the game uses its palette
    'shell': (0.169, 0.722, 0.682), 'torso': (0.169, 0.722, 0.682), 'limbUpper': (0.169, 0.722, 0.682), 'limbFore': (0.169, 0.722, 0.682),
    'limbThigh': (0.169, 0.722, 0.682), 'limbShin': (0.169, 0.722, 0.682), 'boot': (0.169, 0.722, 0.682),
    'cream': (0.953, 0.933, 0.886), 'faceFrame': (0.953, 0.933, 0.886), 'cover': (0.227, 0.29, 0.376), 'pelvis': (0.227, 0.29, 0.376),
    'joint': (0.27, 0.333, 0.42), 'rubber': (0.137, 0.169, 0.22), 'seam': (0.06, 0.1, 0.125), 'frame': (0.604, 0.655, 0.71),
    'amber': (1.0, 0.71, 0.278), 'glass': (0.027, 0.063, 0.11), 'visor': (0.75, 0.91, 1.0), 'led': (0.37, 0.94, 0.69)
}
mats = {}
def material(slot):
    if slot in mats: return mats[slot]
    m = bpy.data.materials.new(slot)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    c = COLORS.get(slot, (0.5, 0.5, 0.5))
    lin = tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
    bsdf.inputs['Base Color'].default_value = (*lin, 1)
    bsdf.inputs['Metallic'].default_value = 0.7 if slot == 'frame' else 0.15
    bsdf.inputs['Roughness'].default_value = {'glass': 0.06, 'visor': 0.04, 'rubber': 0.85, 'joint': 0.68}.get(slot, 0.4)
    if slot == 'visor':
        bsdf.inputs['Alpha'].default_value = 0.16
        m.blend_method = 'BLEND'
    if slot == 'led':
        bsdf.inputs['Emission Color'].default_value = (*lin, 1); bsdf.inputs['Emission Strength'].default_value = 2
    mats[slot] = m
    return m

empties = {}
def world_of(name):
    """A joint's position in three.js coordinates from the root."""
    par, loc = joints[name]
    v = Vector(loc)
    return v + (world_of(par) if par else Vector((0, 0, 0)))

root = bpy.data.objects.new('Kelo-1', None)
bpy.context.scene.collection.objects.link(root)
def make_empty(name):
    if name in empties: return empties[name]
    par, loc = joints[name]
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.03
    bpy.context.scene.collection.objects.link(e)
    e.parent = make_empty(par) if par else root
    e.location = CONV.to_3x3() @ Vector(loc)
    empties[name] = e
    return e
for j in joints: make_empty(j)

tris = 0
built = {}   # left-side mesh by (joint without side, part, slot): the right side reuses it when identical
def same_geo(g1, g2):
    return len(g1.v) == len(g2.v) and g1.f == g2.f and all((a - b).length < 1e-7 for a, b in zip(g1.v, g2.v))
for (joint, part, slot), g in sorted(parts.items()):
    twin = ('l' + joint[1:], part, slot) if joint[0] == 'r' and joint[1:2].isupper() else None
    if twin and twin in parts and twin in built and same_geo(parts[twin], g):
        ob = bpy.data.objects.new(f'{joint}.{part}.{slot}', built[twin])
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = empties[joint]
        ob['kelo_part'] = part
        ob['kelo_mat'] = slot
        continue
    me = bpy.data.meshes.new(f'{joint}.{part}.{slot}')
    me.from_pydata([tuple(CONV.to_3x3() @ v) for v in g.v], [], g.f)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.use_auto_smooth = AUTO_SMOOTH
    me.auto_smooth_angle = math.radians(50)
    me.materials.append(material(slot))
    ob = bpy.data.objects.new(f'{joint}.{part}.{slot}', me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = empties[joint]
    ob['kelo_part'] = part
    ob['kelo_mat'] = slot
    built[(joint, part, slot)] = me
    me.calc_loop_triangles()
    tris += len(me.loop_triangles)
    print('KELO_T', joint, part, slot, len(me.loop_triangles), len(me.vertices))

print('KELO parts', len(parts), 'triangles', tris)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_extras=True, export_yup=True,
                          export_texcoords=False, export_normals=True, export_materials='EXPORT',
                          export_apply=False, export_animations=False, export_cameras=False, export_lights=False)
print('KELO wrote', OUT, os.path.getsize(OUT), 'bytes')
blend = os.environ.get('KELO_BLEND')
if blend: bpy.ops.wm.save_as_mainfile(filepath=blend)
