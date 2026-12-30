# What stands along LA's sidewalks and before its bank, one kit (js/lapatio.js puts the pieces where they go).
#   blender -b --python tools/blender/buildings/la_street_kit.py      -> assets/models/la-kit/street.glb
# Original work, CC0. In metres. Sizes (est. = from how they look in use):
#   atm       a walk-up cash machine in its own surround: 0.70 m wide, 0.74 m deep, 2.02 m to the top of its sign; keys at 0.92 m, screen's middle at
#             1.30 m (reach range of the ADA: 0.38 to 1.22 m for what is pressed), card, receipt and cash slots, a hood with cheeks; it looks along +z, its shelf's edge at z = 0
#   post*     the steel post of the string lights: 60.3 mm tube (NPS 2 pipe), base plate 230 x 230 x 13 mm on four anchor bolts, cap and eye bolt
#   bulb      S14 string light, 45 mm across, 89 mm with its socket; its top at y = 0
#   lamp      the boulevard's post: 3.40 m, 114 mm at the foot to 76 mm, cast base; the globe is 0.41 m across (est.)
#   bench     cast ends, hardwood slats: 1.83 m (6 ft), seat 0.45 m, back 0.84 m; it looks along +z
#   bin       ribbed steel litter bin, 0.58 m across, 1.02 m to its hood's top
#   hoop      inverted-U bicycle stand, 48 mm tube, 0.91 m high, 0.61 m wide (as the city sets them), the hoop in the plane x = 0
#   column    Tuscan with 20 flutes: 6.00 m, 0.70 m across at the foot, 0.58 m at the neck, plinth 0.94 m
#   cornice   1 m of it: bed mould, dentils, corona, cyma; 0.62 m high, 0.55 m out; wall at z = 0, its foot at y = 0
#   bankwin   bronze window 2.10 x 4.20 m in a stone surround, its sill at y = 0, the wall's face at z = 0; the glass is the game's
#   doorcase  the stone surround of an opening 2.12 x 2.63 m, with a small cornice
#   claw      crane machine, 0.86 x 0.92 m, 2.00 m high; hockey: air hockey table 2.44 x 1.22 m, 0.80 m high, its score arch 1.75 m; skee: a rolling lane 0.76 m wide, 3.05 m long,
#             2.10 m high at its back (all three est. from the usual coin-operated ones); they look along +z, hockey's long side along x
#   towel     a beach towel 0.86 x 1.70 m, lying a little uneven, three stripes at each end
import os, sys, math, bpy, bmesh, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
kb.reset(1.0)
S = lambda n, c, r=.5, k=0: kb.mat('street:' + n, c, r, k)
galv, bronze, black, green = S('galv', 0x9aa0a2), S('bronze', 0x5c4a38), S('black', 0x24282b), S('green', 0x2d3f38)
wood, stone, face, trim = S('wood', 0x7d573b, .8), S('stone', 0xe7dfd1, .8), S('face', 0xc9ccce), S('trim', 0x3b4046)
key, keyR, keyG, keyY, glass, socket, dark = S('key', 0xd8dadb), S('keyr', 0xb8322c), S('keyg', 0x2f8f4e), S('keyy', 0xd8b13a), S('glass', 0xfff1c2, .3), S('socket', 0x26241f), S('dark', 0x101214)
screen, cloth, cloth2 = S('screen', 0xffffff), S('cloth', 0xe9e4d8, .9), S('stripe', 0xffffff, .9)

def mesh(part, verts, faces, m, smooth=False, uv=None):
    me = bpy.data.meshes.new('s'); me.from_pydata([kb._g2b(*v) for v in verts], [], faces); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv:
        L = me.uv_layers.new(name='UVMap').data
        for p in me.polygons:
            for li in p.loop_indices: L[li].uv = uv[me.loops[li].vertex_index]
    o = bpy.data.objects.new('s', me); o.data.materials.append(m); return kb._link(o, part)

def lathe(part, runs, m, n=16, x=0, y=0, z=0, flute=0.0):
    """runs: profiles [(r, y), ...] from below up; smooth inside a run, an edge between two."""
    for prof in runs:
        k = n * (3 if flute else 1); V, F = [], []
        for r, h in prof:
            for i in range(k):
                a = i / k * 2 * math.pi; q = r * (1 - (flute if flute and i % 3 else 0)); V.append((x + q * math.cos(a), y + h, z + q * math.sin(a)))
        for j in range(len(prof) - 1):
            for i in range(k):
                a, b = j * k + i, j * k + (i + 1) % k; F.append((a, a + k, b + k, b))
        if prof[-1][0] < 1e-3: pass
        mesh(part, V, F, m, True)

def disc(part, r, h, m, n=16, x=0, z=0, up=1):
    V = [(x + r * math.cos(i / n * 2 * math.pi), h, z + r * math.sin(i / n * 2 * math.pi)) for i in range(n)]
    mesh(part, V, [tuple(range(n))[::-1 if up > 0 else 1]], m)

def tube(part, pts, r, m, n=8, closed=False):
    """a round tube through the points, smooth, its ends open"""
    P = [mathutils.Vector(p) for p in pts]; V, F = [], []; side = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if side is None: side = d.orthogonal().normalized()
        side = (side - d * side.dot(d)).normalized(); o = d.cross(side)
        V += [tuple(p + (side * math.cos(k / n * 2 * math.pi) + o * math.sin(k / n * 2 * math.pi)) * r) for k in range(n)]
    for i in range(len(P) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; F.append((a, b, b + n, a + n))
    mesh(part, V, F, m, True)

def run(part, prof, w, m, ends=True):
    """a profile [(z, y)] drawn along x from -w/2 to w/2 (from the wall's foot out and up to the wall)"""
    n = len(prof)
    V = [(-w / 2, y, z) for z, y in prof] + [(w / 2, y, z) for z, y in prof]
    mesh(part, V, [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)] + ([tuple(range(n)), tuple(range(n, 2 * n))[::-1]] if ends else []), m)

# --- the cash machine
A, W, D = 'atm', .70, .74
kb.box(A, W, .10, D - .10, 0, .05, -D / 2 - .03, dark)                                          # a recessed foot
kb.box(A, W, .72, D - .02, 0, .46, -D / 2 - .01, face)                                          # the cabinet
kb.box(A, W - .10, .56, .012, 0, .45, -.016, trim); kb.box(A, W - .112, .548, .014, 0, .45, -.014, face)   # its service door, a dark line round it
kb.cyl(A, .012, .012, W / 2 - .09, .47, -.004, trim, axis='z', verts=10)
sh = [(0, .82), (0, .875), (-.20, .965), (-.20, .82)]                                            # the shelf, sloped to him
V = [(s * W / 2, y, z) for s in (-1, 1) for z, y in sh]; mesh(A, V, [(0, 1, 2, 3)[::-1], (4, 5, 6, 7), (0, 1, 5, 4)[::-1], (1, 2, 6, 5)[::-1]], trim)
tilt = math.atan2(.09, .20)
for r in range(4):
    for c in range(4):
        f = .045 + r * .032; m = key if c < 3 else (keyR, keyY, keyG, key)[3 - r]
        kb.box(A, .029, .010, .025, -.065 + c * .036 + (.008 if c == 3 else 0), .965 - (.20 - f) * .45 + .004, -f, m, rx=tilt)
kb.box(A, W, .82, .50, 0, 1.23, -D + .25, trim)                                                # the body behind the fascia
yz = lambda t: (.965 + t * .62, -.20 - t * .045)                                                 # the fascia leans back a little
def on(cx, t, w, h, m, out=.006, part=A):
    y, z = yz(t); kb.box(part, w, h, .012, cx, y, z + out, m, rx=-math.atan2(.045, .62))
on(0, .5, W - .06, .60, face, 0); on(0, .56, .40, .32, dark)
y0, z0 = yz(.56); hh, hw = .14, .175; dz = hh * .045 / .62
mesh('atmscreen', [(-hw, y0 - hh, z0 + .0135 + dz), (hw, y0 - hh, z0 + .0135 + dz), (hw, y0 + hh, z0 + .0135 - dz), (-hw, y0 + hh, z0 + .0135 - dz)], [(0, 1, 2, 3)], screen, uv=[(0, .3), (1, .3), (1, 1), (0, 1)])
for s in (-1, 1):
    for k in range(4): on(s * .222, .40 + k * .105, .026, .022, key, .009)                       # the four keys either side of the screen
on(.262, .62, .062, .11, dark); on(.262, .62, .046, .012, keyG, .012); on(.262, .30, .062, .05, dark); on(.262, .30, .05, .008, key, .012)   # card slot, receipt slot
on(-.02, .13, .34, .07, dark); on(-.02, .13, .30, .030, galv, .012)                              # the cash slot and its shutter
for s in (-1, 1):                                                                               # cheeks from the shelf up to the hood
    p = [(-.03, .87), (-.10, 1.20), (-.02, 1.62), (-.26, 1.62), (-.26, .90)]
    for x, fl in ((s * W / 2, s > 0), (s * (W / 2 - .025), s < 0)):
        mesh(A, [(x, y, z) for z, y in p], [tuple(range(5)) if fl else tuple(range(5))[::-1]], face)
    q = [(x, y, z) for x in (s * W / 2, s * (W / 2 - .025)) for z, y in p[:3]]; mesh(A, q, [(0, 1, 4, 3), (1, 2, 5, 4)] if s < 0 else [(3, 4, 1, 0), (4, 5, 2, 1)], face)
kb.box(A, W + .04, .07, D + .03, 0, 1.655, -D / 2 + .015, face); kb.box(A, W - .14, .012, .05, 0, 1.614, -.10, key)   # the hood and its light
kb.box(A, W, .33, .42, 0, 1.855, -.36, trim)
mesh('atmscreen', [(-.33, 1.705, -.146), (.33, 1.705, -.146), (.33, 2.005, -.146), (-.33, 2.005, -.146)], [(0, 1, 2, 3)], screen, uv=[(0, 0), (1, 0), (1, .28), (0, .28)])

# --- the post of the string lights
kb.box('postbase', .23, .013, .23, 0, .0065, 0, galv)
lathe('postbase', [[(.045, .013), (.0315, .028)]], galv, 12)
for x in (-1, 1):
    for z in (-1, 1): kb.cyl('postbase', .013, .012, x * .085, .019, z * .085, galv, verts=6); kb.cyl('postbase', .008, .02, x * .085, .033, z * .085, galv, verts=6)
lathe('postshaft', [[(.03015, 0), (.03015, 1)]], galv, 14)
lathe('cable', [[(.03, 0), (.03, 1)]], socket, 5)                                                # (a unit of cable: the game stretches it and makes it thin)
lathe('postcap', [[(.033, -.03), (.033, .004)], [(.033, .004), (.020, .014), (.0, .018)]], galv, 12)
tube('postcap', [(.03 + .022 * math.sin(t), -.20 + .022 * math.cos(t), 0) for t in [k / 8 * 2 * math.pi for k in range(9)]], .005, galv, 5)

# --- the bulb
lathe('bulb', [[(.0125, -.030), (.016, -.038), (.0215, -.050), (.0225, -.060), (.0195, -.074), (.0115, -.085), (.0, -.089)][::-1]], glass, 12)
lathe('socket', [[(.0165, -.034), (.0165, -.004)], [(.0165, -.004), (.006, .004), (0, .005)]], socket, 8)

# --- the boulevard's lamp post
lathe('lamp', [[(.150, 0), (.150, .05)], [(.150, .05), (.118, .07), (.112, .16), (.098, .30), (.076, .36)], [(.084, .36), (.090, .38), (.084, .40)], [(.057, .40), (.038, 3.24)], [(.050, 3.24), (.056, 3.26), (.050, 3.28)], [(.038, 3.28), (.044, 3.32), (.090, 3.36), (.098, 3.395)]], black, 14)
lathe('globe', [[(.09, 3.39)] + [(.205 * math.sin(a), 3.575 - .205 * math.cos(a)) for a in [(.46 + k * .334) for k in range(9)]]], glass, 20)

# --- the bench
B, L = 'bench', 1.83
for i in range(5): kb.box(B, L, .034, .072, 0, .433 - .010 * abs(i - 1.2) * (1 if i < 1.2 else -.35), .20 - i * .086, wood, rx=-.04)
for i in range(3): kb.box(B, L, .080, .030, 0, .565 + i * .105, -.205 - i * .032, wood, rx=-.29)
for x in (-.72, .72):
    arc = [(x, .012, .235), (x, .20, .195), (x, .385, .205), (x, .408, .12), (x, .404, -.10), (x, .42, -.195), (x, .60, -.245), (x, .82, -.315)]
    for a, b in zip(arc, arc[1:]):
        c = [(a[k] + b[k]) / 2 for k in range(3)]; dy, dz = b[1] - a[1], b[2] - a[2]; kb.box(B, .045, math.hypot(dy, dz) + .02, .032, *c, black, rx=math.atan2(dz, dy))
    for a, b in (((x, .012, -.26), (x, .41, -.13)),): c = [(a[k] + b[k]) / 2 for k in range(3)]; dy, dz = b[1] - a[1], b[2] - a[2]; kb.box(B, .045, math.hypot(dy, dz) + .02, .032, *c, black, rx=math.atan2(dz, dy))
    for z in (.235, -.26): kb.box(B, .07, .014, .085, x, .007, z, black)
    kb.box(B, .05, .024, .40, x, .655, -.03, black); kb.box(B, .040, .24, .030, x, .54, .15, black)

# --- the bin
C = 'bin'; k = 22
for rr, m in ((0, black),):
    V, F = [], []
    for r, h in ((.235, .06), (.262, .40), (.275, .80)):
        for i in range(2 * k): a = i / (2 * k) * 2 * math.pi; q = r - (.020 if i % 2 else 0); V.append((q * math.cos(a), h, q * math.sin(a)))
    for j in range(2):
        for i in range(2 * k): a, b = j * 2 * k + i, j * 2 * k + (i + 1) % (2 * k); F.append((a, a + 2 * k, b + 2 * k, b))
    mesh(C, V, F, m)
lathe(C, [[(.21, 0), (.21, .07)], [(.21, .06), (.25, .06)], [(.25, .04), (.25, .085)]], black, 16)
lathe(C, [[(.288, .775), (.288, .825)], [(.288, .825), (.262, .825)]], black, 18)
lathe(C, [[(.245, .81), (.245, .865)], [(.288, .865), (.288, .900)], [(.288, .900), (.262, .950), (.19, .995), (.10, 1.015), (0, 1.02)]], black, 18)

# --- bench and bin for the eye that is 30 m and more away: the same outline in few faces
F = 'bench_far'
kb.box(F, L, .03, .42, 0, .43, .03, wood); kb.box(F, L, .29, .03, 0, .67, -.235, wood, rx=-.29)
for x in (-.72, .72): kb.box(F, .045, .42, .05, x, .21, .20, black); kb.box(F, .045, .80, .05, x, .40, -.25, black, rx=-.12); kb.box(F, .045, .025, .42, x, .655, -.03, black)
lathe('bin_far', [[(.24, 0), (.275, .80)], [(.288, .80), (.288, .90)], [(.288, .90), (.19, .995), (0, 1.02)]], black, 9)

# --- the bicycle stand
H = 'hoop'; h, w, r = .91, .56, .20
pts = [(0, 0, -w / 2), (0, h - r - .024, -w / 2)] + [(0, h - r - .024 + r * math.sin(t), -w / 2 + r - r * math.cos(t)) for t in [math.pi / 2 * i / 5 for i in range(1, 6)]] + [(0, h - r - .024 + r * math.cos(t), w / 2 - r + r * math.sin(t)) for t in [math.pi / 2 * i / 5 for i in range(0, 5)]] + [(0, h - r - .024, w / 2), (0, 0, w / 2)]
tube(H, pts, .024, galv, 8)
for z in (-w / 2, w / 2):
    lathe(H, [[(.075, 0), (.075, .010)], [(.075, .010), (0, .010)]], galv, 12, z=z)
    for x in (-.05, .05): kb.cyl(H, .010, .012, x, .015, z, galv, verts=6)

# --- the column
K = 'column'; hC, r0, r1 = 6.0, .35, .29
kb.box(K, .94, .14, .94, 0, .07, 0, stone)
lathe(K, [[(.40, .14)] + [(.40 + .065 * math.sin(a), .205 - .065 * math.cos(a)) for a in [math.pi * i / 6 for i in range(1, 6)]] + [(.40, .27)], [(.385, .27), (.385, .30), (r0 + .008, .335)]], stone, 24)
ent = lambda t: r1 + (r0 - r1) * (1 - t ** 2.2)                                                  # (a little fuller below the middle, as they were cut)
lathe(K, [[(ent(t), .335 + t * (5.42 - .335)) for t in (0, .33, .66, 1)]], stone, 20, flute=.055)
lathe(K, [[(r1 + .002, 5.42), (r1 + .03, 5.44), (r1 + .03, 5.47), (r1 + .002, 5.49)], [(r1, 5.49), (r1, 5.66)], [(r1 + .02, 5.66), (r1 + .02, 5.69)], [(r1 + .025, 5.69), (r1 + .10, 5.75), (r1 + .135, 5.82)]], stone, 24)
kb.box(K, .90, .18, .90, 0, 5.91, 0, stone)

# --- the cornice
Q = 'cornice'
run(Q, [(0, 0), (.05, 0), (.05, .05), (.10, .10), (.10, .12), (.10, .25), (.16, .25), (.20, .30), (.42, .30), (.42, .28), (.45, .28), (.45, .42), (.47, .44), (.49, .50), (.54, .55), (.55, .58), (.55, .62), (0, .62)], 1.0, stone, False)
for i in range(6): kb.box(Q, .096, .115, .09, -.4167 + i / 6, .185, .135, stone)

# --- the bank's window and the door's surround
Z = 'bankwin'; w, h = 2.10, 4.20
for s in (-1, 1): kb.box(Z, .16, h + .02, .10, s * (w / 2 + .08), h / 2, .05, stone); kb.box(Z, .05, h, .13, s * (w / 2 + .135), h / 2, .065, stone); kb.box(Z, .07, h, .10, s * (w / 2 - .035), h / 2, .02, bronze); kb.box(Z, .045, h, .08, s * w / 6, h / 2, .02, bronze)
kb.box(Z, w + .56, .13, .22, 0, -.065, .09, stone); kb.box(Z, w + .42, .24, .12, 0, h + .12, .06, stone); kb.box(Z, w + .60, .09, .22, 0, h + .285, .10, stone)
for y in (.035, h * .28, h * .74, h - .035): kb.box(Z, w, .07, .09, 0, y, .02, bronze)
kb.box(Z, w - .1, h * .28 - .1, .03, 0, h * .14, .005, bronze)                                  # the bronze panel under the glass
G = 'doorcase'; w, h = 2.12, 2.63
for s in (-1, 1): kb.box(G, .22, h, .10, s * (w / 2 + .11), h / 2, .05, stone); kb.box(G, .06, h, .14, s * (w / 2 + .19), h / 2, .07, stone); kb.box(G, .30, .30, .16, s * (w / 2 + .11), .15, .08, stone)
kb.box(G, w + .44, .26, .12, 0, h + .13, .06, stone); kb.box(G, w + .60, .10, .26, 0, h + .31, .13, stone); kb.box(G, w + .74, .06, .32, 0, h + .39, .16, stone)

# --- the arcade's bigger games
red, blue, yellow, white, pink, felt = S('red', 0xc8302f), S('blue', 0x2456b8), S('yellow', 0xf0b429), S('white', 0xf2f2ee, .3), S('pink', 0xe2559b), S('lane', 0xc99a5e, .4)
C = 'claw'; w, d = .86, .92
kb.box(C, w, .10, d, 0, .05, 0, dark); kb.box(C, w, .70, d, 0, .45, 0, red); kb.box(C, w + .03, .05, d + .03, 0, .815, 0, white)
for x in (-1, 1):
    for z in (-1, 1): kb.box(C, .045, .90, .045, x * (w / 2 - .022), 1.28, z * (d / 2 - .022), galv)
kb.box(C, w - .05, .90, .02, 0, 1.28, -d / 2 + .02, blue); kb.box(C, w, .27, d, 0, 1.865, 0, red)
kb.box(C, .40, .10, .20, -.10, .80, d / 2 + .08, dark, rx=.2); kb.cyl(C, .008, .10, -.20, .88, d / 2 + .08, galv, verts=6); kb.cyl(C, .022, .03, -.20, .935, d / 2 + .08, dark, verts=8); kb.cyl(C, .024, .02, -.02, .86, d / 2 + .08, yellow, verts=10)
kb.box(C, .30, .26, .012, .22, .36, d / 2, dark); kb.box(C, .22, .10, .012, -.18, .50, d / 2, galv)
R = __import__('random').Random(4)
for i in range(26):                                                                              # what lies in it: soft balls and bears, one on another
    r = R.uniform(.065, .095); x, z = R.uniform(-.30, .30), R.uniform(-.33, .33); m = (pink, yellow, blue, green, white, keyR)[i % 6]; y = .84 + r + (i > 14) * .11
    lathe(C, [[(r * math.sin(a), -r * math.cos(a)) for a in [math.pi * k / 5 for k in range(6)]]], m, 7, x, y, z)
kb.box(C, .03, .03, d - .1, .05, 1.70, 0, galv); kb.cyl(C, .006, .22, .05, 1.58, .05, galv, verts=5); kb.cyl(C, .045, .07, .05, 1.45, .05, galv, verts=8)
for k in range(3): a = k * 2.094; tube(C, [(.05 + .04 * math.cos(a), 1.43, .05 + .04 * math.sin(a)), (.05 + .10 * math.cos(a), 1.36, .05 + .10 * math.sin(a)), (.05 + .045 * math.cos(a), 1.28, .05 + .045 * math.sin(a))], .007, galv, 5)
mesh('clawglow', [(-w / 2 + .05, 1.76, d / 2 + .004), (w / 2 - .05, 1.76, d / 2 + .004), (w / 2 - .05, 1.97, d / 2 + .004), (-w / 2 + .05, 1.97, d / 2 + .004)], [(0, 1, 2, 3)], glass)
H = 'hockey'; L, B = 2.44, 1.22
for x in (-1, 1): kb.box(H, .34, .62, .80, x * .78, .31, 0, dark)
kb.box(H, L, .17, B, 0, .70, 0, blue); kb.box(H, L - .16, .004, B - .16, 0, .787, 0, white)
for z in (-1, 1): kb.box(H, L, .055, .08, 0, .812, z * (B / 2 - .04), dark)
for x in (-1, 1):
    for z in (-1, 1): kb.box(H, .08, .055, .36, x * (L / 2 - .04), .812, z * .39, dark)
    kb.cyl(H, .05, .025, x * .80, .80, x * .12, red, verts=14); kb.cyl(H, .018, .05, x * .80, .835, x * .12, red, verts=10)
kb.box(H, .012, .002, B - .16, 0, .790, 0, red); kb.cyl(H, .038, .008, .22, .793, -.16, yellow, verts=14)
for z in (-1, 1): kb.box(H, .05, .98, .05, 0, 1.27, z * (B / 2 + .02), galv)
kb.box(H, .16, .20, B + .10, 0, 1.70, 0, dark)
for x in (-1, 1): mesh('hockeyglow', [(x * .083, 1.63, x * .45), (x * .083, 1.63, -x * .45), (x * .083, 1.77, -x * .45), (x * .083, 1.77, x * .45)], [(0, 1, 2, 3)], glass)
K = 'skee'; w = .76
kb.box(K, w, .50, 2.05, 0, .25, .50, dark); kb.box(K, w - .10, .012, 1.95, 0, .52, .46, felt, rx=-.02)
for x in (-1, 1): kb.box(K, .05, .20, 2.05, x * (w / 2 - .025), .56, .50, red); kb.box(K, .035, 1.50, 1.02, x * (w / 2 - .018), 1.25, -1.01, blue)
kb.box(K, w - .10, .012, .34, 0, .60, -.62, felt, rx=.52); kb.box(K, w, 1.30, .04, 0, 1.42, -1.50, dark)
kb.box(K, w - .08, .95, .03, 0, 1.02, -1.10, white, rx=-.72)
for r, t in ((.27, -.02), (.16, .06), (.085, .13), (.055, .32)):                   # the rings on the sloping board
    c = (0, 1.02 + t * math.cos(.72), -1.10 - t * math.sin(.72))
    tube(K, [(r * math.cos(a), c[1] + r * math.sin(a) * math.cos(.72) + .035 * math.sin(.72), c[2] - r * math.sin(a) * math.sin(.72) + .035 * math.cos(.72)) for a in [k / 14 * 2 * math.pi for k in range(15)]], .013, red, 5)
kb.box(K, w, .30, .30, 0, 1.95, -1.38, red); kb.box(K, .30, .50, .10, 0, .30, 1.56, blue)
for i in range(4): lathe(K, [[(.038 * math.sin(a), -.038 * math.cos(a)) for a in [math.pi * k / 5 for k in range(6)]]], keyR, 7, -w / 2 + .09, .70, 1.38 - i * .085)
mesh('skeeglow', [(-w / 2 + .06, 1.84, -1.226), (w / 2 - .06, 1.84, -1.226), (w / 2 - .06, 2.06, -1.226), (-w / 2 + .06, 2.06, -1.226)], [(0, 1, 2, 3)], glass)

# --- the towel
T, nx, nz, w, l = 'towel', 4, 12, .86, 1.70
hz = lambda i, j: .012 + .010 * (1 + math.sin(i * 1.9 + j * .8)) * (.4 + .6 * (j % 3 == 1)) if 0 < i < nx and 0 < j < nz else .004 + .006 * ((i * 5 + j * 3) % 4 == 0)
V = [(-w / 2 + w * i / nx + .006 * math.sin(j * 1.3), hz(i, j), -l / 2 + l * j / nz + .012 * math.sin(i * 2.1)) for j in range(nz + 1) for i in range(nx + 1)]
F = [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)]
st = lambda j: j in (1, 3, nz - 2, nz - 4)
for m, pick in ((cloth, lambda j: not st(j)), (cloth2, st)):
    fs = [f for q, f in enumerate(F) if pick(q // nx)]; use = sorted({v for f in fs for v in f}); at = {v: i for i, v in enumerate(use)}
    mesh(T, [V[v] for v in use], [tuple(at[v] for v in f) for f in fs], m, True)

out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'street.glb'))
kb.finish(out, meta={'prop': 'la_street_kit', 'units_per_model': 1.0, 'atm_w_m': .70, 'column_m': hC}, render=os.environ.get('KELO_RENDER'), smooth=True, uvs=('street:screen',))
fp = out.replace('.glb', '.footprint.json')
if os.path.exists(fp): os.remove(fp)
