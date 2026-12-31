# What stands before LA's cafes and beach shops, one kit (js/lapatio.js puts the pieces where they go): market parasol, bistro chair, fabric awning.
#   blender -b --python tools/blender/buildings/la_patio_kit.py      -> assets/models/la-kit/patio.glb
# Original work, CC0. In metres. Sizes (est. = from how they look in use):
#   parasol  market umbrella 2.6 m across, eight gores, rim at 2.2 m, valance 0.14 m, pole 38 mm; its foot is the table's (est., usual catalogue size 8.5 ft)
#   chair    slatted steel bistro chair: seat 0.43 m high, 0.42 x 0.40 m, back to 0.82 m (est.); it looks along +z
#   awning   one stripe of a shop awning, 0.3 m wide: 1.0 m out and 1.0 m down (the game stretches it), cloth a little slack, scalloped valance 0.22 m; wall at z = 0, top at y = 0
#   rafter   the awning's side frame, the same measure: rafter, foot rail back to the wall, and the closed cheek of cloth
# Materials: patio:cloth, patio:metal, patio:slat (the game gives each piece its colour)
import os, sys, math, bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
kb.reset(1.0)
cloth = kb.mat('patio:cloth', 0xe9e4d8, 0.9)
metal = kb.mat('patio:metal', 0x4a5057, 0.5, 0.5)
slat = kb.mat('patio:slat', 0xe6e6e2, 0.55, 0.2)

def sheet(part, verts, faces, m):
    me = bpy.data.meshes.new('s'); me.from_pydata([kb._g2b(*v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new('s', me); o.data.materials.append(m); return kb._link(o, part)

def bar(part, a, b, r, m, verts=6):
    d = [b[i] - a[i] for i in range(3)]; ln = math.sqrt(sum(v * v for v in d)) or 1e-6
    me = bpy.data.meshes.new('r'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=ln); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('r', me); o.data.materials.append(m); o.location = kb._g2b(*[(a[i] + b[i]) / 2 for i in range(3)])
    import mathutils
    o.rotation_euler = mathutils.Vector(kb._g2b(*d)).to_track_quat('Z', 'Y').to_euler(); return kb._link(o, part)

# --- parasol
P, N, R, RIM, TOP = 'parasol', 8, 1.30, 2.20, 2.60
ang = lambda k: (k + 0.5) / N * 2 * math.pi
V, F = [], []
rings = [(0.10, TOP), (0.45, 2.475), (0.88, 2.335), (R, RIM)]
for i, (r, y) in enumerate(rings):
    for k in range(N):
        V.append((r * math.cos(ang(k)), y, r * math.sin(ang(k))))
        s = 1.0 - (0.012 if i else 0) ; q = r * math.cos(math.pi / N) * s; a = (k + 1) / N * 2 * math.pi          # between two ribs the cloth hangs a little
        V.append((q * math.cos(a), y - 0.022 * r, q * math.sin(a)))
M = 2 * N
for i in range(len(rings) - 1):
    for k in range(M): j = (k + 1) % M; F.append((i * M + k, i * M + j, (i + 1) * M + j, (i + 1) * M + k))
b = len(V); last = (len(rings) - 1) * M
for k in range(M): x, y, z = V[last + k]; V.append((x * 1.004, y - 0.14, z * 1.004))
for k in range(M): j = (k + 1) % M; F.append((last + k, last + j, b + j, b + k))
sheet(P, V, F, cloth)
V, F = [], []                                                                                   # the vent's little roof on top
for r, y in ((0.0, 2.665), (0.36, 2.565)):
    for k in range(N): V.append((r * math.cos(ang(k)), y, r * math.sin(ang(k))))
for k in range(N): F.append((k, (k + 1) % N, N + (k + 1) % N, N + k))
sheet(P, V, F, cloth)
kb.cyl(P, .019, 2.62, 0, 1.36, 0, metal, verts=10); kb.cyl(P, .028, .06, 0, 2.70, 0, metal, verts=8, r2=.012)
kb.cyl(P, .045, .07, 0, 2.51, 0, metal, verts=10); kb.cyl(P, .042, .08, 0, 1.93, 0, metal, verts=10)
for k in range(N):
    c, s = math.cos(ang(k)), math.sin(ang(k))
    bar(P, (.04 * c, 2.53, .04 * s), (1.28 * c, 2.185, 1.28 * s), .009, metal, 4)
    bar(P, (.04 * c, 1.93, .04 * s), (.66 * c, 2.35, .66 * s), .007, metal, 4)

# --- chair
C = 'chair'; SW, SD, SY, BY = .42, .40, .43, .82
for i in range(6): kb.box(C, SW - .02, .010, .052, 0, SY - .005, -SD / 2 + .035 + i * .066, slat)
for s in (-1, 1):
    x = s * (SW / 2 - .010)
    bar(C, (x, SY - .02, -SD / 2), (x, SY - .02, SD / 2), .011, metal)
    bar(C, (x, SY - .02, SD / 2 - .02), (x + s * .015, .012, SD / 2 + .02), .011, metal)
    bar(C, (x, SY - .02, -SD / 2 + .01), (x + s * .015, .012, -SD / 2 - .05), .011, metal)
    bar(C, (x, SY - .02, -SD / 2 + .01), (x, BY, -SD / 2 - .075), .011, metal)
    bar(C, (x + s * .008, .17, SD / 2 + .005), (x + s * .008, .17, -SD / 2 - .03), .007, metal, 4)
    for z in (SD / 2 + .02, -SD / 2 - .05): kb.cyl(C, .016, .014, x + s * .015, .007, z, metal, verts=8)
for y in (SY - .02,): bar(C, (-SW / 2 + .01, y, SD / 2), (SW / 2 - .01, y, SD / 2), .011, metal)
for i, y in enumerate((.57, .67, .77)):
    z = -SD / 2 + .01 - (y - SY) * .085 / .39; n = 4
    for k in range(n):                                                                           # each back slat bent round his back
        u0, u1 = -1 + 2 * k / n, -1 + 2 * (k + 1) / n; zc = lambda u: z - .022 * (1 - u * u); hx = SW / 2 - .012
        x0, x1 = u0 * hx, u1 * hx; ln = math.hypot(x1 - x0, zc(u1) - zc(u0))
        kb.box(C, ln + .004, .055, .010, (x0 + x1) / 2, y, (zc(u0) + zc(u1)) / 2, slat, ry=-math.atan2(zc(u1) - zc(u0), x1 - x0))

# --- awning: one stripe
A, W2 = 'awning', .15
prof = [(0.0, 0.0), (0.25, -.262), (0.5, -.52), (0.75, -.768), (1.0, -1.0)]
V = [(x, y, z) for z, y in prof for x in (-W2, W2)]; F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(prof) - 1)]
sheet(A, V, F, cloth)
H = .22; pts = [(-W2, 0), (-W2, -H * .62)] + [(-W2 * math.cos(t * math.pi / 6), -H * .62 - H * .38 * math.sin(t * math.pi / 6)) for t in range(1, 6)] + [(W2, -H * .62), (W2, 0)]
val = 'valance'                                                                                  # (by itself: the game does not stretch it)
sheet(val, [(x, y, 0.004) for x, y in pts], [tuple(range(len(pts)))], cloth)
bar(val, (-W2, .0, -.012), (W2, .0, -.012), .014, metal)
# --- its side: at x = 0, the outside to +x
S = 'rafter'
bar(S, (0, -.02, 0), (0, -1.02, 1.0), .012, metal); bar(S, (0, -1.0, 0), (0, -1.0, 1.0), .012, metal)
sheet(S, [(.004, 0, 0), (.004, -1.0, 0), (.004, -1.0, 1.0)], [(0, 1, 2)], cloth)

out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'patio.glb'))
kb.finish(out, meta={'prop': 'la_patio_kit', 'units_per_model': 1.0, 'seat_m': SY, 'rim_m': RIM - .14, 'parasol_m': 2 * R}, render=os.environ.get('KELO_RENDER'))
fp = out.replace('.glb', '.footprint.json')
if os.path.exists(fp): os.remove(fp)
