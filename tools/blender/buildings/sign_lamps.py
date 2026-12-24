# The lamps at the signs (js/signlamps.js): a gooseneck over a sign on a wall, a bar light for one right under an eave, and the flood
# lamp on the ground before a sign on posts. Original work, CC0.
# Run: blender -b --python tools/blender/buildings/sign_lamps.py
#
# Real size, in metres.
# sign-gooseneck.glb  a 14 in (0.356 m) angled steel shade on a 3/4 in pipe arm; Millennium Lighting RWHS14-RGN15: 14 in wide, 14 1/4 in high,
#                     extension 21 1/2 in (0.546 m). Origin: the middle of the wall plate's back; out +z.
# sign-bar.glb        a linear LED sign light, housing 40 x 50 mm (est.), on a flat arm at each end, 0.28 m out (est.). Part 'bar': 1 m long along x,
#                     about its middle (the game stretches it to the sign); part 'arm': one arm. Origin: on the board's face, at its top edge.
# sign-flood.glb      a 50 W flood lamp 250 x 185 mm (Thomann/Stairville LED Power Flood 50 W: 250 x 185 x 190 mm with its yoke), tilted 55 degrees up,
#                     on a yoke on a concrete foot 0.36 m across that stands 60 mm out of the ground (est.). Origin: the ground under it; it shines toward -z.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, mathutils
import kb

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings')
def mats():
    return (kb.mat('sign_lamp_metal', 0x3d444b, 0.5, 0.3), kb.mat('sign_lamp_lens', 0xfff1d0, 0.3, emit=0xffd9a0, emit_k=0.05), kb.mat('sign_lamp_foot', 0x9a9a94, 0.9))
def mesh(part, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new('m'); me.from_pydata([kb._g2b(*v) for v in verts], [], faces); me.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = smooth and len(f.vertices) < 6
    kb._link(bpy.data.objects.new('m', me), part)
def tube(part, pts, r, m, n=8):
    """A pipe along points in the plane x = 0 (y, z)."""
    v, f = [], []
    for i, (y, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1]); ny, nz = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
        for k in range(n):
            t = 2 * math.pi * k / n; v.append((r * math.cos(t), y + ny * r * math.sin(t), z + nz * r * math.sin(t)))
    for i in range(len(pts) - 1):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    f += [tuple(range(n)), tuple(range((len(pts) - 1) * n, len(pts) * n))]
    mesh(part, v, f, m)
def turned(part, prof, y, z, tilt, m, n=20):
    """A shape turned about its own axis: prof (radius, along), its axis tilted `tilt` from the upright toward the wall."""
    v, f = [], []
    for r, a in prof:
        for k in range(n):
            t = 2 * math.pi * k / n; px, pz, py = r * math.cos(t), r * math.sin(t), a
            v.append((px, y + py * math.cos(tilt) - pz * math.sin(tilt), z + pz * math.cos(tilt) + py * math.sin(tilt)))
    for i in range(len(prof) - 1):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if prof[0][0] > 0.02 and prof[0] == prof[-1]: pass
    elif len(prof) == 2 and prof[1][0] < 1e-4: pass
    mesh(part, v, f, m)

# --- gooseneck
kb.reset(1.0); metal, lens, foot = mats()
kb.cyl('lamp', 0.057, 0.018, 0, 0, 0.009, metal, verts=16, axis='z')
kb.cyl('lamp', 0.022, 0.03, 0, 0, 0.032, metal, verts=12, axis='z')
arc = [(0.0, 0.02), (0.012, 0.07)]
for i in range(9):                                     # up and over in one bend
    t = math.pi * (1.0 - i / 8 * 0.86); arc.append((0.03 + 0.10 * math.sin(t), 0.255 + 0.145 * math.cos(t)))
tube('lamp', arc, 0.0133, metal)
y, z = arc[-1]; TILT = math.radians(24)
turned('lamp', [(0.018, 0.02), (0.034, 0.0), (0.036, -0.055), (0.06, -0.075), (0.115, -0.105), (0.178, -0.155), (0.178, -0.163), (0.110, -0.112), (0.055, -0.082), (0.001, -0.078)], y, z, TILT, metal)
turned('lamp', [(0.085, -0.104), (0.05, -0.125), (0.0005, -0.132)], y, z, TILT, lens, 14)
kb.finish(os.path.abspath(os.path.join(OUT, 'sign-gooseneck.glb')), meta={'prop': 'sign_gooseneck', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))

# --- bar light
kb.reset(1.0); metal, lens, foot = mats()
kb.box('bar', 1.0, 0.04, 0.05, 0, 0.0, 0.28, metal)
kb.box('bar', 0.98, 0.006, 0.034, 0, -0.022, 0.274, lens)
kb.box('arm', 0.006, 0.03, 0.31, 0, 0.0, 0.145, metal)
kb.box('arm', 0.006, 0.11, 0.045, 0, -0.04, -0.005, metal)
kb.box('arm', 0.012, 0.052, 0.062, 0, 0.0, 0.28, metal)
kb.finish(os.path.abspath(os.path.join(OUT, 'sign-bar.glb')), meta={'prop': 'sign_bar', 'units_per_model': 1.0})

# --- flood lamp
kb.reset(1.0); metal, lens, foot = mats()
kb.cyl('lamp', 0.18, 0.16, 0, -0.02, 0, foot, verts=20)          # 60 mm out of the ground, 100 mm in it
kb.box('lamp', 0.05, 0.008, 0.12, 0, 0.064, 0, metal)
A = math.radians(55)                                   # up from the level
cy, cz = 0.19, 0.0
def head(w, h, d, off, up, m, x=0.0):
    """A box in the lamp head's own frame: off along the beam, up across it."""
    bx = -math.cos(A) * off + math.sin(A) * up; by = math.sin(A) * off + math.cos(A) * up
    v = []
    for sx in (-1, 1):
        for sh in (-1, 1):
            for sd in (-1, 1):
                o, u = off + sd * d / 2, up + sh * h / 2
                v.append((x + sx * w / 2, cy + math.sin(A) * o + math.cos(A) * u, cz - math.cos(A) * o + math.sin(A) * u))
    mesh('lamp', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False)
head(0.25, 0.185, 0.045, 0.0, 0.0, metal)
head(0.225, 0.16, 0.006, 0.0235, 0.0, lens)
for k in range(5): head(0.006, 0.15, 0.03, -0.036, 0.0, metal, -0.08 + 0.04 * k)      # cooling fins
for s in (-1, 1):                                      # the yoke
    kb.box('lamp', 0.005, 0.15, 0.03, s * 0.131, 0.135, 0, metal)
    kb.cyl('lamp', 0.012, 0.016, s * 0.136, cy, 0, metal, verts=8, axis='x')
kb.box('lamp', 0.267, 0.005, 0.03, 0, 0.0655, 0, metal)
kb.finish(os.path.abspath(os.path.join(OUT, 'sign-flood.glb')), meta={'prop': 'sign_flood', 'units_per_model': 1.0})
