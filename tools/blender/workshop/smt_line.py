# Floor 2's board line and its side row at real size (original work, CC0). Metres, y up, +z toward him, feet at y 0, the
# middle of the footprint at x 0, z 0. Sizes W x D x H in mm. "maker" / "reseller" as in
# .claude/handoffs/fix-electronics-floor2-plan.md: all from web search summaries, no datasheet was opened.
#   smt-printer.glb   DEK Horizon 03iX, 2060 x 1500 x 1570 (RESELLER; others say 1314 x 1601 x 1486)
#   smt-placer.glb    Juki RS-1R, 1500 x 1810 x 1440 (maker)
#   smt-oven.glb      Heller 1505 MK5, 2000 x 1400 x 1600 (length maker, depth and height RESELLER); five heated zones
#   smt-conveyor.glb  belt conveyors between them: nodes c500 (0.5 m), c280 (the 0.28 m link), feed (0.36 m, where he lays the
#                     boards on), exit (0.34 m, where he takes them off). Sizes est. from the room there is.
#   smt-mill.glb      LPKF ProtoMat S104, 680 x 800 x 560 (maker) on a stand, top at 1.30 m (stand est.)
#   smt-laser.glb     Trotec Speedy 100, 973 x 765 x 457 (maker catalogue) on a stand, top at 1.20 m (stand est.)
#   smt-aoi.glb       Mirtec MV-3L, 975 x 1200 x 595 (RESELLER) on a stand, top at 1.395 m (stand est.)
# Light towers and screens on arms are over the stated heights, as on the real ones (their height is not in the sheets).
# The insides, the doors' hinges and the boards' way through (RAIL_Y 0.95 m, RAIL_Z from the front) are est.
# A material's name is its key in js/machinemodels.js MM_MAT_DEFS (js/surfaces.js behind it); g_* glows (MM_GLOW_DEFS),
# the game puts its own shared materials on.
# Outsides (2026-12-23) after the real ones as known, no picture or data sheet could be opened here: panels, hinges, quarter-turn locks, louvres,
# the screens' arms, plates, leads and hoses are est.; masses on the plates: DEK 800, Juki 1700, oven 1300, Mirtec 160, LPKF 95 kg. The
# laser's 45 mm hose is Trotec's Atmos Nano (NW 45); the mill takes 6 bar air (LPKF). Air on DEK, Juki: 5 to 8 bar (reseller).
# Labels and screens are one picture, js/electronicsline.js SMT_PICS (its places are read from there), material label_smt.
#   blender -b --python tools/blender/workshop/smt_line.py [-- assets/models/workshop --only mill]
import os, sys, math, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv.append('--no-build')
from workshop_lib import *
from electronics_benches import join_by_material

# Thin round parts need few sides and slivers no bevel: nobody sees them, but they were a third of the triangles (frame time, floor 2)
_tube, _box = tube, box
def tube(name, p0, p1, r0, r1=None, m=None, parent=None, seg=20, cap=True):
    r = max(r0, r0 if r1 is None else r1)
    return _tube(name, p0, p1, r0, r1, m, parent, min(seg, 6 if r < .008 else 8 if r < .015 else 10 if r < .022 else 12 if r < .040 else seg), cap)
def box(name, cx, cy, cz, sx, sy, sz, m, parent=None, bevel=0.0): return _box(name, cx, cy, cz, sx, sy, sz, m, parent, bevel if min(sx, sy, sz) >= .012 else 0)

PICS = json.loads(re.search(r'SMT_PICS = (\{.*?\});', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'js', 'electronicsline.js')).read(), re.S).group(1))
PIC_W, PIC_H = 1024, 512
RAIL_Y, RAIL_BACK = 0.95, 0.406       # the belts' top; how far the boards' middle line is behind the machines' fronts
COL = dict(offWhite=(.89, .885, .86), lightGrey=(.78, .79, .78), anthracite=(.2, .22, .25), plasticDark=(.15, .16, .18), black=(.06, .07, .08),
           steel=(.6, .64, .68), alu=(.79, .81, .83), blackAnod=(.1, .11, .13), smoked=(.11, .125, .15), amberGlass=(1, .54, .12), screen=(.04, .07, .14),
           red=(.78, .15, .15), yellow=(.96, .7, 0), teal=(.06, .46, .43), blue=(.11, .3, .85), navy=(.12, .23, .37), rubber=(.09, .09, .1), white=(.93, .94, .95),
           chrome=(.9, .9, .92), copper=(.78, .48, .23), green=(.08, .5, .24), lampRed=(.94, .27, .27), lampAmber=(.96, .62, .04), lampGreen=(.13, .77, .37), g_hot=(.49, .18, .07), g_laser=(1, 1, 1),
           orange=(.95, .42, .11), plateAlu=(.84, .85, .86), brass=(.79, .64, .15), label_smt=(.9, .9, .9))
def M(k): return mat(k, COL[k], 0.6 if k in ('steel', 'alu', 'chrome', 'blackAnod') else 0.1, 0.45)

# --- What every machine has on it. A wall is 'z' (his side), '-z' (the back), 'x' or '-x'; u runs along it (world x or z), y up, o out of it
def W(wall, at, u, y, o):
    s = -1 if wall[0] == '-' else 1
    return (u, y, at + s * o) if wall[-1] == 'z' else (at + s * o, y, u)
def wbox(g, wall, at, u, y, o0, o1, w, h, key, bevel=0.0, name='p'):
    c = W(wall, at, u, y, (o0 + o1) / 2); d = o1 - o0
    box(name, *c, *((w, h, d) if wall[-1] == 'z' else (d, h, w)), M(key), g, bevel=bevel)
def wtube(g, wall, at, u, y, o0, o1, r, key, r1=None, seg=14): tube('t', W(wall, at, u, y, o0), W(wall, at, u, y, o1), r, r1, M(key), g, seg)
def pic(g, wall, at, u, y, w, h, kind, o=0.0015):
    # a flat picture on a wall: its cell of SMT_PICS
    X, Y, PW, PH = PICS[kind]; s = -1 if wall in ('-z', 'x') else 1      # (so that it reads from left to right from outside)
    me = bpy.data.meshes.new('pic'); bm = bmesh.new(); L = bm.loops.layers.uv.new('UVMap')
    f = bm.faces.new([bm.verts.new(B(*W(wall, at, u + s * a * w / 2, y + b * h / 2, o))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); e = 1.0
    for l, (a, b) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[L].uv = ((X + e + a * (PW - 2 * e)) / PIC_W, 1 - (Y + PH - e - b * (PH - 2 * e)) / PIC_H)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    from workshop_lib import _obj
    _obj('pic', me, M('label_smt'), g)
def hose(g, pts, r, key='rubber', seg=10, ribs=0, step=0.04):
    # one piece through the points, rounded; ribs: metres from ring to ring of a corrugated one
    if r < .010: seg, step = min(seg, 6), max(step, .06)
    P = [B(*p) for p in pts]; Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; n = max(2, int((c - b).length / (ribs / 2 if ribs else step)))
        for k in range(n):
            t = k / n; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(P[-1]); me = bpy.data.meshes.new('hose'); bm = bmesh.new(); rows = []; side = None
    for i, q in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized()
        side = (side - d * side.dot(d)).normalized() if side else d.orthogonal().normalized(); up = d.cross(side); R = r * (.87 if ribs and i % 2 else 1)
        rows.append([bm.verts.new(q + (side * math.cos(2 * math.pi * k / seg) + up * math.sin(2 * math.pi * k / seg)) * R) for k in range(seg)])
    for a, b in zip(rows, rows[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    from workshop_lib import _obj
    o = _obj('hose', me, M(key), g)
    for f in o.data.polygons: f.use_smooth = True
def louvre(g, wall, at, u, y, w, h, n=8, key='anthracite'):
    wbox(g, wall, at, u, y, -0.002, 0.002, w, h, 'black')
    for s in (-1, 1): wbox(g, wall, at, u, y + s * (h / 2 + 0.006), -0.002, 0.007, w + 0.024, 0.012, key); wbox(g, wall, at, u + s * (w / 2 + 0.006), y, -0.002, 0.007, 0.012, h, key)
    for i in range(n): wbox(g, wall, at, u, y - h / 2 + (i + .5) * h / n, 0.001, 0.0065, w, h / n * .5, key)
def hinge(g, wall, at, u, y, h=0.07): wtube_up(g, wall, at, u, y, h); wbox(g, wall, at, u + 0.016, y, -0.001, 0.004, 0.034, h * .8, 'steel')
def wtube_up(g, wall, at, u, y, h): tube('pin', W(wall, at, u, y - h / 2, 0.006), W(wall, at, u, y + h / 2, 0.006), 0.007, m=M('steel'), parent=g, seg=8)
def lock(g, wall, at, u, y):
    # a quarter-turn lock: a round of steel with its slot
    wtube(g, wall, at, u, y, -0.001, 0.005, 0.012, 'steel', seg=12); wbox(g, wall, at, u, y, 0.004, 0.0065, 0.014, 0.004, 'black')
def panel(g, wall, at, u0, u1, y0, y1, key='offWhite', hinges=0, locks=0, t=0.010, bevel=0.004):
    # a sheet panel lying on a wall, 4 mm short of its neighbours; hinges: -1 or 1 the side they are on; locks on the other
    a, b = min(u0, u1), max(u0, u1); wbox(g, wall, at, (a + b) / 2, (y0 + y1) / 2, -0.004, t, b - a - 0.008, y1 - y0 - 0.008, key, bevel)
    at2 = at + (t if wall[0] != '-' else -t); h = y1 - y0
    if hinges:
        e = a if hinges < 0 else b
        for k in (.16, .84): tube('pin', W(wall, at2, e, y0 + h * k - 0.035, 0.002), W(wall, at2, e, y0 + h * k + 0.035, 0.002), 0.007, m=M('steel'), parent=g, seg=8)
    if locks:
        e = (b - 0.035) if hinges < 0 else (a + 0.035)
        for k in ((.5,) if locks == 1 else (.18, .82)): lock(g, wall, at2, e, y0 + h * k)
def mains(g, wall, at, u, y, socket, drop=None):
    # the inlet box with its main switch, the lead out of a gland, down to a socket on the floor
    wbox(g, wall, at, u, y, -0.002, 0.045, 0.15, 0.19, 'lightGrey', 0.005); wbox(g, wall, at, u, y + 0.035, 0.044, 0.049, 0.075, 0.075, 'yellow', 0.002)
    wtube(g, wall, at, u, y + 0.035, 0.048, 0.060, 0.022, 'red', seg=16); wbox(g, wall, at, u, y + 0.035, 0.058, 0.072, 0.012, 0.042, 'red', 0.002)
    a, b = W(wall, at, u, y - 0.085, 0.024), W(wall, at, u, y - 0.125, 0.024); tube('gland', a, b, 0.013, m=M('plasticDark'), parent=g, seg=10)
    lead(hookup(g), b, socket)
def lead(g, a, socket, r=0.0075, key='rubber'):
    sx, sz = socket; mid = (a[0] * .6 + sx * .4, 0.09, a[2] * .6 + sz * .4)
    hose(g, [(a[0], a[1] + 0.012, a[2]), (a[0], (a[1] + 0.09) / 2 + 0.03, a[2]), mid, (sx, 0.085, sz)], r, key, seg=8)
    box('fsock', sx, 0.026, sz, 0.12, 0.052, 0.09, M('plasticDark'), g, bevel=0.006); tube('plug', (sx, 0.045, sz), (sx, 0.092, sz), 0.021, 0.017, M('blue' if key == 'rubber' else 'steel'), g, 12)
def airsock(g, x, z):
    # the compressed air's box standing on the floor, its brass coupling up out of the top: the line ends in it at 7 cm
    box('fsock', x, 0.026, z, 0.10, 0.052, 0.09, M('lightGrey'), g, bevel=0.006); tube('coupling', (x, 0.048, z), (x, 0.066, z), 0.017, m=M('steel'), parent=g, seg=12); tube('coupling', (x, 0.064, z), (x, 0.098, z), 0.012, m=M('brass'), parent=g, seg=12)
def airline(g, wall, at, u, y, to):
    # the filter regulator with its gauge and bowl, a blue line to a coupling on the floor
    wbox(g, wall, at, u, y, -0.002, 0.018, 0.09, 0.05, 'steel', 0.003); wbox(g, wall, at, u, y, 0.016, 0.060, 0.045, 0.045, 'anthracite', 0.004)
    c = lambda dy, o=0.038: W(wall, at, u, y + dy, o)
    tube('bowl', c(-0.020), c(-0.085), 0.019, 0.016, M('smoked'), g, 14); tube('bowl_end', c(-0.082), c(-0.094), 0.017, 0.012, M('anthracite'), g, 14); tube('knob', c(0.020), c(0.052), 0.017, m=M('plasticDark'), parent=g, seg=14)
    wtube(g, wall, at, u, y, 0.058, 0.072, 0.018, 'steel', seg=16); pic(g, wall, at, u, y, 0.032, 0.032, 'dial', 0.0735)
    a = W(wall, at, u + 0.022, y, 0.038); e = W(wall, at, u + 0.055, y - 0.03, 0.038); sx, sz = to
    hose(hookup(g), [a, e, (e[0], y / 2, e[2]), (sx, 0.17, sz), (sx, 0.08, sz)], 0.006, 'blue', seg=8); airsock(hookup(g), sx, sz)
def nameplate(g, wall, at, u, y, kind, w=0.30): pic(g, wall, at, u, y, w, w / 6, kind)

def hookup(g):
    # what stays in the room: the lead, the floor boxes, the air, one node a machine. Off while the machine travels (js/electronicsroll.js, js/electronicsheavy.js)
    return next((c for c in g.children if c.name.startswith('hookup')), None) or empty('hookup', 0, 0, 0, g)

def feet(g, w, d, y=0.09, inset=0.12):
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 - inset), sz * (d / 2 - inset)
            tube('foot', (x, 0, z), (x, 0.018, z), 0.05, m=M('rubber'), parent=g, seg=18)
            tube('stud', (x, 0.018, z), (x, y + 0.01, z), 0.014, m=M('steel'), parent=g, seg=12)
def doors(g, w, z, y0, y1, n=2):
    # a run of flush service doors with pulls and a seam between
    p = w / n
    for i in range(n):
        x = -w / 2 + p * (i + 0.5)
        box('door', x, (y0 + y1) / 2, z - 0.006, p - 0.012, y1 - y0, 0.02, M('lightGrey'), g, bevel=0.004)
        s = 1 if i % 2 == 0 else -1; f = z + 0.004
        for y in ((y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05): wtube(g, 'z', f, x + s * (p / 2 - 0.05), y, -0.002, 0.026, 0.006, 'plasticDark', seg=8)
        box('pull', x + s * (p / 2 - 0.05), (y0 + y1) / 2, f + 0.028, 0.016, 0.14, 0.012, M('plasticDark'), g, bevel=0.003)
        lock(g, 'z', f, x + s * (p / 2 - 0.05), y1 - 0.06)
        for k in (.15, .85): tube('pin', (x - s * (p / 2 - 0.006), y0 + (y1 - y0) * k - 0.035, f + 0.001), (x - s * (p / 2 - 0.006), y0 + (y1 - y0) * k + 0.035, f + 0.001), 0.007, m=M('steel'), parent=g, seg=8)
def vents(g, x, y, z, w, n, side=0):
    h = n * 0.028; louvre(g, ('x' if x > 0 else '-x') if side else 'z', x if side else z, z if side else x, y + h / 2 - 0.014, w, h, n)
def estop(g, x, y, z):
    box('estop_plate', x, y, z, 0.06, 0.06, 0.012, M('yellow'), g, bevel=0.003)
    tube('estop', (x, y, z + 0.006), (x, y, z + 0.034), 0.019, m=M('red'), parent=g, seg=18)
def tower(root, x, y, z):
    t = empty('tower', x, y, z, root)
    tube('flange', (x, y - 0.002, z), (x, y + 0.008, z), 0.030, m=M('steel'), parent=t, seg=16); tube('mast', (x, y, z), (x, y + 0.10, z), 0.010, m=M('steel'), parent=t, seg=12)
    for i, k in enumerate(('lampGreen', 'lampAmber', 'lampRed')):
        o = empty('lamp_' + k[4:].lower(), x, y + 0.10 + i * 0.045, z, t)
        tube('l', (x, y + 0.10 + i * 0.045, z), (x, y + 0.1455 + i * 0.045, z), 0.028, m=M(k), parent=o, seg=18)
    return t
def console(g, x, y, z, w=0.36, h=0.27, post=None, kind='scr-paste'):
    # a screen on an arm from the machine's corner (post: x, y of its plate on the front), its picture, a shelf under it with the keys
    f, zc = z - 0.045, z + 0.03; px, py = post; ym = y + h / 2; a = f + 0.036; sg = 1 if px > x else -1
    box('arm_plate', px, py, f + 0.005, 0.045, 0.11, 0.014, M('anthracite'), g, bevel=0.002)
    for d in (-0.04, 0.04): wtube(g, 'z', f + 0.012, px, py + d, -0.002, 0.004, 0.005, 'steel', seg=6)
    box('arm_foot', px, py, f + 0.020, 0.03, 0.05, 0.022, M('anthracite'), g); tube('arm_post', (px, min(py, ym) - 0.03, a), (px, max(py, ym) + 0.03, a), 0.013, m=M('steel'), parent=g, seg=12)
    box('arm', (x + px) / 2, ym, a, abs(px - x), 0.030, 0.018, M('anthracite'), g, bevel=0.003); box('vesa', x, ym, zc - 0.0195, 0.10, 0.10, 0.010, M('anthracite'), g, bevel=0.002)
    hose(g, [(x - sg * 0.02, ym - 0.05, zc - 0.014), (x + sg * 0.05, ym - 0.085, a), ((x + px) / 2, ym - 0.040, a), (px - sg * 0.02, ym - 0.03, a), (px - sg * 0.012, py, a - 0.004)], 0.004, seg=6)
    box('scr_case', x, ym, zc, w, h, 0.035, M('plasticDark'), g, bevel=0.006); pic(g, 'z', zc + 0.0175, x, ym, w - 0.036, h - 0.036, kind)
    for s in (-1, 1): box('shelf_arm', x + s * 0.12, y - 0.018, zc + 0.002, 0.03, 0.045, 0.012, M('plasticDark'), g)
    box('kbd', x, y - 0.034, z + 0.085, w, 0.010, 0.13, M('plasticDark'), g, bevel=0.003); box('keys', x - 0.035, y - 0.026, z + 0.085, w - 0.12, 0.010, 0.105, M('anthracite'), g, bevel=0.002)
    for r in range(4): box('keyrow', x - 0.035, y - 0.0205, z + 0.050 + r * 0.0225, w - 0.135, 0.004, 0.017, M('lightGrey'), g)
    box('mouse', x + w / 2 - 0.045, y - 0.022, z + 0.09, 0.045, 0.018, 0.07, M('anthracite'), g, bevel=0.006)
    empty('mark_console', x, y - 0.018, z + 0.10, g)
def rails(g, x0, x1, z, base=None, gap=0.066):
    # two belt rails: the board's edges lie on the belts, RAIL_Y is the belts' top
    L, c = x1 - x0, (x0 + x1) / 2
    for s in (-1, 1):
        zz = z + s * (gap / 2 + 0.006)
        box('rail', c, RAIL_Y - 0.016, zz, L, 0.05, 0.014, M('alu'), g)
        box('belt', c, RAIL_Y - 0.0015, zz - s * 0.0105, L, 0.003, 0.007, M('rubber'), g)
        for x in (x0 + 0.03, x1 - 0.03): tube('wheel', (x, RAIL_Y - 0.014, zz - s * 0.014), (x, RAIL_Y - 0.014, zz - s * 0.006), 0.011, m=M('steel'), parent=g, seg=14)
    if base:                         # (its feet on the machine's deck, `base` high)
        for k in (.12, .38, .62, .88):
            for s in (-1, 1): box('rail_foot', x0 + L * k, (base + RAIL_Y - 0.035) / 2, z + s * (gap / 2 + 0.006), 0.03, RAIL_Y - 0.035 - base, 0.014, M('alu'), g)
    for x in (x0 + 0.05, x1 - 0.05): tube('tie', (x, RAIL_Y - 0.032, z - gap / 2), (x, RAIL_Y - 0.032, z + gap / 2), 0.006, m=M('steel'), parent=g, seg=10)
def cabinet(root, W, D, y0, y1, slot_z, key='offWhite', recess=None):
    # the lower body, and the end walls above it with the boards' slot through them
    if recess:                       # (y, depth): above y the front stands back, for the reels
        yr, dr = recess
        box('plinth', 0, (0.09 + yr) / 2, 0, W, yr - 0.09, D, M(key), root, bevel=0.012)
        box('plinth_up', 0, (yr + y0) / 2, -dr / 2, W, y0 - yr, D - dr, M(key), root)
        for s in (-1, 1): box('cheek', s * (W / 2 - 0.03), (yr + y0) / 2, D / 2 - dr / 2, 0.06, y0 - yr, dr, M(key), root)
    else: box('plinth', 0, (0.09 + y0) / 2, 0, W, y0 - 0.09, D, M(key), root, bevel=0.012)
    feet(root, W, D)
    for s in (-1, 1):
        x = s * (W / 2 - 0.02)
        f, b = slot_z + 0.16, slot_z - 0.16
        box('end_f', x, (y0 + y1) / 2, (f + D / 2) / 2, 0.04, y1 - y0, D / 2 - f, M(key), root)
        box('end_b', x, (y0 + y1) / 2, (b - D / 2) / 2, 0.04, y1 - y0, b + D / 2, M(key), root)
        box('end_lo', x, (y0 + RAIL_Y - 0.06) / 2, slot_z, 0.04, RAIL_Y - 0.06 - y0, 0.32, M(key), root)
        box('end_hi', x, (RAIL_Y + 0.07 + y1) / 2, slot_z, 0.04, y1 - RAIL_Y - 0.07, 0.32, M(key), root)
        box('slot_trim', x + s * 0.021, RAIL_Y + 0.075, slot_z, 0.006, 0.012, 0.34, M('black'), root)
def hood(root, W, y0, y1, z0, z1, win, key='offWhite', lean=0.10):
    # the front cover: a curved top and a window in the front, on a hinge along its back edge at the top. win: (width, y0, y1)
    h = empty('hood', 0, y1, z0, root)
    t, w = 0.022, W - 0.09
    box('top', 0, y1 - t / 2, (z0 + z1 - lean) / 2, w, t, z1 - lean - z0, M(key), h, bevel=0.004)
    # (a chamfer from the top to the front)
    n = 5
    for i in range(n):
        a0, a1 = math.pi / 2 * i / n, math.pi / 2 * (i + 1) / n
        p = lambda a: (y1 - lean + lean * math.cos(a), z1 - lean + lean * math.sin(a))
        (ya, za), (yb, zb) = p(a0), p(a1)
        me = bpy.data.meshes.new('curve'); bm = bmesh.new()
        k = 1 - t / lean
        cy, cz = y1 - lean, z1 - lean
        q = [(ya, za), (yb, zb), (cy + (yb - cy) * k, cz + (zb - cz) * k), (cy + (ya - cy) * k, cz + (za - cz) * k)]
        va = [bm.verts.new(B(-w / 2, y, z)) for y, z in q]; vb = [bm.verts.new(B(w / 2, y, z)) for y, z in q]
        for j in range(4): bm.faces.new((va[j], va[(j + 1) % 4], vb[(j + 1) % 4], vb[j]))
        bm.faces.new(va[::-1]); bm.faces.new(vb)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        from workshop_lib import _obj
        _obj('curve', me, M(key), h)
    fz, ftop = z1 - t / 2, y1 - lean
    ww, wy0, wy1 = win
    if wy1 < ftop: box('front_hi', 0, (wy1 + ftop) / 2, fz, w, ftop - wy1, t, M(key), h)
    box('front_lo', 0, (y0 + wy0) / 2, fz, w, wy0 - y0, t, M(key), h)
    for s in (-1, 1): box('front_s', s * (w / 2 + ww / 2) / 2, (wy0 + min(wy1, ftop)) / 2, fz, (w - ww) / 2, min(wy1, ftop) - wy0, t, M(key), h)
    box('window', 0, (wy0 + min(wy1, ftop)) / 2, fz, ww, min(wy1, ftop) - wy0, 0.008, M('smoked'), h)
    gw = min(0.5, w * 0.4)
    box('grip', 0, y0 + 0.045, z1 + 0.022, gw, 0.022, 0.018, M('plasticDark'), h, bevel=0.005)
    for s in (-1, 1): box('gripfoot', s * (gw / 2 - 0.03), y0 + 0.045, z1 + 0.008, 0.02, 0.018, 0.018, M('plasticDark'), h)
    empty('mark_handle', 0, y0 + 0.045, z1 + 0.028, h)
    return h
def shutter(root, W, y0, y1, H, D, ww):
    # a fixed upper front with a window, and before it the shutter over the opening y0..y1: he pushes it straight up by its
    # grip (nothing swings out at his head). Its origin is where it is shut.
    z, w = D / 2, W - 0.09
    box('front_hi', 0, H - 0.045, z - 0.036, w, 0.09, 0.022, M('offWhite'), root)
    for s in (-1, 1): box('front_s', s * (w / 2 + ww / 2) / 2, (y1 + H - 0.09) / 2, z - 0.036, (w - ww) / 2, H - 0.09 - y1, 0.022, M('offWhite'), root)
    box('window_hi', 0, (y1 + H - 0.09) / 2, z - 0.036, ww, H - 0.09 - y1, 0.008, M('smoked'), root)
    h = empty('hood', 0, y0, z, root); yy = y1 + 0.01
    for s in (-1, 1): box('sh_s', s * (w / 2 - 0.05), (y0 + yy) / 2, z - 0.013, 0.10, yy - y0, 0.020, M('offWhite'), h, bevel=0.003)
    for a, b in ((y0, y0 + 0.05), (yy - 0.025, yy)): box('sh_h', 0, (a + b) / 2, z - 0.013, w - 0.20, b - a, 0.020, M('offWhite'), h)
    box('sh_win', 0, (y0 + 0.05 + yy - 0.025) / 2, z - 0.013, w - 0.20, yy - y0 - 0.075, 0.008, M('smoked'), h)
    box('grip', 0, y0 + 0.028, z + 0.018, 0.5, 0.022, 0.018, M('plasticDark'), h, bevel=0.005)
    for s in (-1, 1): box('gripfoot', s * 0.2, y0 + 0.028, z + 0.003, 0.02, 0.018, 0.014, M('plasticDark'), h)
    empty('mark_handle', 0, y0 + 0.028, z + 0.024, h)
def join_all():
    for o in [o for o in bpy.data.objects if o.type == 'EMPTY']: join_by_material(o)
def begin():
    reset(); return empty('machine', 0, 0, 0)

def printer():
    g = begin(); W, D, H = 2.06, 1.50, 1.57; z = D / 2 - RAIL_BACK
    cabinet(g, W, D, 0.72, H - 0.004, z)
    doors(g, W - 0.04, D / 2, 0.16, 0.70, 4)
    box('top', 0, H - 0.013, -0.02, W - 0.08, 0.022, D - 0.04, M('offWhite'), g)
    box('back', 0, (0.72 + H) / 2 - 0.01, -D / 2 + 0.012, W - 0.08, H - 0.74, 0.024, M('offWhite'), g)
    box('deck', 0, 0.73, 0, W - 0.08, 0.02, D - 0.05, M('anthracite'), g)
    for s in (-1, 1): box('band', s * (W / 2 + 0.001), H - 0.10, 0, 0.004, 0.05, D * 0.9, M('teal'), g)
    vents(g, W / 2 + 0.001, 0.25, -0.35, 0.4, 6, side=1); vents(g, -W / 2 - 0.001, 0.25, -0.35, 0.4, 6, side=1)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z, 0.738)
    # the lift table under the board, the vision gantry behind
    tube('ram', (0, 0.74, z), (0, RAIL_Y - 0.06, z), 0.05, m=M('chrome'), parent=g, seg=20); tube('ram_foot', (0, 0.74, z), (0, 0.80, z), 0.075, m=M('steel'), parent=g, seg=20)
    box('table', 0, RAIL_Y - 0.055, z, 0.12, 0.022, 0.044, M('blackAnod'), g)
    box('gantry', 0, RAIL_Y + 0.30, z - 0.40, W - 0.078, 0.10, 0.08, M('alu'), g)
    box('camera', -0.45, RAIL_Y + 0.20, z - 0.34, 0.09, 0.16, 0.07, M('blackAnod'), g, bevel=0.005)
    # the squeegees' two rails on the gantry and on posts, the stencil's clamps between them
    for s in (-1, 1):
        box('zrail', s * 0.72, RAIL_Y + 0.265, z - 0.10, 0.04, 0.03, 0.60, M('steel'), g); box('post', s * 0.72, (0.73 + RAIL_Y + 0.25) / 2, z + 0.17, 0.05, RAIL_Y + 0.25 - 0.73, 0.05, M('alu'), g)
        box('clamp', s * 0.379, RAIL_Y + 0.0425, z - 0.12, 0.024, 0.034, 0.60, M('blackAnod'), g); box('clamp_arm', s * 0.545, RAIL_Y + 0.0425, z + 0.165, 0.32, 0.03, 0.03, M('blackAnod'), g)
        box('hanger', s * 0.379, RAIL_Y + 0.15, z - 0.405, 0.03, 0.22, 0.03, M('blackAnod'), g)
    # the stencil: a 736 x 736 mm (29 in) frame is the machines' standard; the foil over the board
    st = empty('stencil', 0, RAIL_Y + 0.030, z - 0.12, g)
    fw = 0.736
    for s in (-1, 1):
        box('fr', 0, RAIL_Y + 0.042, z - 0.12 + s * (0.50 / 2 - 0.0125), fw, 0.025, 0.025, M('alu'), st)
        box('fr', s * (fw / 2 - 0.0125), RAIL_Y + 0.042, z - 0.12, 0.025, 0.025, 0.45, M('alu'), st)
    for s in (-1, 1): box('foil', s * 0.21, RAIL_Y + 0.0305, z - 0.12, 0.30, 0.001, 0.45, M('steel'), st)
    box('foil', 0, RAIL_Y + 0.0305, z - 0.21, 0.12, 0.001, 0.27, M('steel'), st)
    box('foil', 0, RAIL_Y + 0.0305, z + 0.08, 0.12, 0.001, 0.05, M('steel'), st)
    # two squeegee blades on their head, driven front to back
    sq = empty('squeegee', 0, RAIL_Y + 0.032, z, g)
    box('head', 0, RAIL_Y + 0.17, z, 0.42, 0.06, 0.09, M('blackAnod'), sq, bevel=0.004)
    box('cross', 0, RAIL_Y + 0.225, z, 1.50, 0.05, 0.06, M('alu'), sq, bevel=0.003)
    for s in (-1, 1): box('truck', s * 0.72, RAIL_Y + 0.290, z, 0.08, 0.03, 0.10, M('blackAnod'), sq); box('truck_side', s * 0.77, RAIL_Y + 0.262, z, 0.02, 0.08, 0.10, M('blackAnod'), sq); tube('cylinder', (s * 0.12, RAIL_Y + 0.20, z), (s * 0.12, RAIL_Y + 0.33, z), 0.02, m=M('chrome'), parent=sq, seg=14)
    for s in (-1, 1):
        box('blade_h', 0, RAIL_Y + 0.11, z + s * 0.028, 0.36, 0.07, 0.016, M('alu'), sq)
        box('blade', 0, RAIL_Y + 0.057, z + s * 0.020, 0.34, 0.048, 0.002, M('steel'), sq)
    # the bead of paste rolls before the blades
    pb = empty('paste', 0, RAIL_Y + 0.036, z + 0.045, sq)
    tube('bead', (-0.12, RAIL_Y + 0.038, z + 0.045), (0.12, RAIL_Y + 0.038, z + 0.045), 0.007, m=M('alu'), parent=pb, seg=12)
    shutter(g, W, 0.86, 1.20, H, D, 1.2)
    empty('mark_paste', 0, RAIL_Y + 0.06, z + 0.07, g)
    box('fascia', 0, 0.79, D / 2 - 0.012, W - 0.08, 0.13, 0.024, M('offWhite'), g)
    console(g, 0.78, 1.10, D / 2 + 0.045, post=(1.005, 1.17), kind='scr-paste'); estop(g, -0.88, 0.79, D / 2 + 0.006)
    tower(g, 0.92, H - 0.004, -0.60); empty('mark_rail', 0, RAIL_Y, z, g)
    # the smoked cowl's dark band and the name, the maker's plate, warnings; end walls and back in panels
    nameplate(g, 'z', D / 2 - 0.025, -0.70, H - 0.045, 'n-dek', 0.36); pic(g, 'z', D / 2, -0.76, 0.79, 0.09, 0.0675, 'p-dek'); pic(g, 'z', D / 2, 0.66, 0.79, 0.05, 0.05, 'w-crush'); pic(g, 'z', D / 2, 0.72, 0.79, 0.05, 0.05, 'w-volt')
    for i, k in enumerate(('green', 'white', 'blue')): wtube(g, 'z', D / 2, -0.62 + i * 0.05, 0.79, -0.002, 0.012, 0.012, k)
    for s, w in ((-1, '-x'), (1, 'x')):
        panel(g, w, s * W / 2, -0.70, -0.02, 0.44, 0.70, t=0.004); panel(g, w, s * W / 2, 0.02, 0.70, 0.14, 0.70, 'lightGrey', t=0.004)
    b = -D / 2
    for i in range(3): panel(g, '-z', b, -0.99 + i * 0.66, -0.33 + i * 0.66, 0.80, 1.52, locks=2, hinges=-1)
    for i in range(3): panel(g, '-z', b, -0.99 + i * 0.66, -0.33 + i * 0.66, 0.14, 0.78, 'lightGrey', locks=2, hinges=-1)
    louvre(g, '-z', b - 0.010, 0.66, 0.30, 0.42, 0.20); louvre(g, '-z', b - 0.010, 0.0, 1.36, 0.42, 0.14); pic(g, '-z', b - 0.010, 0.0, 0.62, 0.06, 0.06, 'w-volt'); pic(g, '-z', b - 0.010, 0.18, 0.62, 0.12, 0.09, 'p-dek')
    mains(g, '-z', b - 0.010, -0.72, 0.48, (-0.86, b - 0.09)); airline(g, '-z', b - 0.010, -0.45, 0.50, (-0.34, b - 0.07)); pic(g, '-z', b - 0.010, -0.45, 0.60, 0.07, 0.0525, 'air')
    join_all(); export('smt-printer')

def placer():
    g = begin(); W, D, H = 1.50, 1.81, 1.44; z = D / 2 - RAIL_BACK
    cabinet(g, W, D, 0.70, H - 0.004, z, recess=(0.50, 0.30))
    doors(g, W - 0.04, D / 2, 0.14, 0.47, 2)
    zb = -0.25
    box('back_top', 0, H - 0.013, (zb - D / 2) / 2, W - 0.08, 0.022, zb + D / 2, M('offWhite'), g)
    box('back', 0, (0.70 + H) / 2 - 0.01, -D / 2 + 0.012, W - 0.08, H - 0.72, 0.024, M('offWhite'), g)
    box('deck', 0, 0.71, -0.05, W - 0.08, 0.02, D - 0.12, M('anthracite'), g)
    for s in (-1, 1): box('band', s * (W / 2 + 0.001), H - 0.10, 0, 0.004, 0.05, D * 0.9, M('blue'), g)
    vents(g, W / 2 + 0.001, 0.22, -0.4, 0.5, 7, side=1); vents(g, -W / 2 - 0.001, 0.22, -0.4, 0.5, 7, side=1)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z, 0.718)
    # the two fixed side beams (y), the cross beam (moves in z), the head (moves in x on it): its middle at the node
    for s in (-1, 1): box('ybeam', s * (W / 2 - 0.09), RAIL_Y + 0.27, z - 0.12, 0.102, 0.09, 0.95, M('alu'), g, bevel=0.004)
    b = empty('beam', 0, RAIL_Y + 0.24, z, g)
    box('xbeam', 0, RAIL_Y + 0.24, z - 0.09, W - 0.14, 0.08, 0.07, M('alu'), b, bevel=0.004)
    h = empty('head', 0, RAIL_Y + 0.24, z, b)
    box('case', 0, RAIL_Y + 0.225, z - 0.005, 0.17, 0.17, 0.10, M('blackAnod'), h, bevel=0.008)
    for i in range(8): tube('nozzle', (-0.063 + i * 0.018, RAIL_Y + 0.14, z), (-0.063 + i * 0.018, RAIL_Y + 0.055, z), 0.005, 0.0025, M('chrome'), h, seg=10)
    box('cam', 0.105, RAIL_Y + 0.17, z, 0.04, 0.10, 0.05, M('plasticDark'), h)
    for i in range(3): box('camlight', 0.105, RAIL_Y + 0.116 - i * 0.004, z, 0.044 - i * 0.006, 0.006, 0.054 - i * 0.006, M('white' if i == 1 else 'plasticDark'), h)
    # (the head's cables in their chain, along the beam)
    box('chain', 0, RAIL_Y + 0.292, z - 0.09, W - 0.24, 0.025, 0.05, M('black'), b); box('chain_foot', 0, RAIL_Y + 0.30, z - 0.045, 0.06, 0.03, 0.10, M('black'), h)
    # the feeder bank at the front: 20 tape feeders, their reels under them
    f = empty('feeders', 0, 0.85, D / 2 - 0.12, g)
    box('bank', 0, 0.80, D / 2 - 0.16, 1.20, 0.05, 0.28, M('anthracite'), f)
    for i in range(20):
        x = -0.532 + i * 0.056
        box('feeder', x, 0.875, D / 2 - 0.155, 0.018, 0.10, 0.27, M('lightGrey' if i % 5 else 'navy'), f)
        box('tape', x, 0.927, D / 2 - 0.20, 0.010, 0.002, 0.16, M('black'), f)
        if i == 10: continue      # (this one's reel is used up: he hangs a full one there, js/electronics.js elLoadReel)
        r = f
        tube('reel', (x - 0.007, 0.64, D / 2 - 0.085), (x + 0.007, 0.64, D / 2 - 0.085), 0.0875, m=M('white' if i % 3 else 'blue'), parent=r, seg=28)
        tube('hub', (x - 0.0085, 0.64, D / 2 - 0.085), (x + 0.0085, 0.64, D / 2 - 0.085), 0.030, m=M('plasticDark'), parent=r, seg=18)
    tube('axle', (-0.63, 0.64, D / 2 - 0.085), (0.63, 0.64, D / 2 - 0.085), 0.006, m=M('steel'), parent=f, seg=10)
    for s in (-1, 1): box('bank_foot', s * 0.61, 0.80, D / 2 - 0.16, 0.03, 0.05, 0.10, M('anthracite'), f)
    for s in (-1, 1): box('bankend', s * 0.64, 0.70, D / 2 - 0.13, 0.04, 0.42, 0.26, M('offWhite'), g, bevel=0.006)
    empty('mark_reel', -0.532 + 10 * 0.056, 0.72, D / 2 - 0.02, g)
    lid = hood(g, W, 0.965, H, zb, D / 2, (0.95, 1.06, 1.33))
    console(g, 0.55, 1.12, D / 2 + 0.045, post=(0.727, 1.19), kind='scr-pnp'); estop(g, -0.66, 0.90, D / 2 + 0.006)
    box('estop_post', -0.66, 0.90, D / 2 - 0.03, 0.05, 0.10, 0.06, M('offWhite'), g)
    tower(g, 0.62, H - 0.004, -0.75); empty('mark_rail', 0, RAIL_Y, z, g)
    b = -D / 2; nameplate(lid, 'z', D / 2, -0.45, 1.013, 'n-juki', 0.30); pic(g, 'z', D / 2 + 0.004, 0.0, 0.445, 0.04, 0.04, 'w-crush')
    for s, w in ((-1, '-x'), (1, 'x')): panel(g, w, s * W / 2, -0.86, 0.02, 0.46, 0.68, t=0.004); panel(g, w, s * W / 2, 0.06, 0.58, 0.14, 0.48, 'lightGrey', t=0.004)
    for i in range(2):
        panel(g, '-z', b, -0.72 + i * 0.72, i * 0.72, 0.74, 1.40, locks=2, hinges=-1); panel(g, '-z', b, -0.72 + i * 0.72, i * 0.72, 0.14, 0.72, 'lightGrey', locks=2, hinges=-1)
    louvre(g, '-z', b - 0.010, 0.36, 0.30, 0.42, 0.20); louvre(g, '-z', b - 0.010, -0.36, 1.26, 0.42, 0.14); louvre(g, '-z', b - 0.010, 0.36, 1.26, 0.42, 0.14); pic(g, '-z', b - 0.010, 0.30, 0.58, 0.12, 0.09, 'p-juki'); pic(g, '-z', b - 0.010, 0.42, 0.58, 0.06, 0.06, 'w-volt')
    mains(g, '-z', b - 0.010, -0.46, 0.46, (-0.60, b - 0.09)); airline(g, '-z', b - 0.010, -0.20, 0.48, (-0.08, b - 0.07)); pic(g, '-z', b - 0.010, -0.20, 0.58, 0.07, 0.0525, 'air')
    # the lid's hinges on the fixed top, its two gas struts' feet
    for s in (-1, 1): box('hinge', s * 0.45, H + 0.001, zb, 0.09, 0.006, 0.07, M('steel'), g, bevel=0.001); tube('hinge_pin', (s * 0.45 - 0.045, H + 0.005, zb), (s * 0.45 + 0.045, H + 0.005, zb), 0.007, m=M('steel'), parent=g, seg=8)
    join_all(); export('smt-placer')

def oven():
    g = begin(); W, D, H = 2.00, 1.40, 1.60; z = D / 2 - RAIL_BACK
    # the tunnel stands over the belt, the clamshell top lifts at the front
    cabinet(g, W, D, 0.80, 1.12, z)
    doors(g, W - 0.04, D / 2, 0.16, 0.76, 4)
    box('back', 0, 0.98, -D / 2 + 0.03, W - 0.08, 0.36, 0.06, M('offWhite'), g)
    box('front', 0, 0.955, D / 2 - 0.012, W - 0.08, 0.31, 0.024, M('offWhite'), g)
    box('lower', 0, 0.83, 0, W - 0.08, 0.05, D - 0.08, M('steel'), g)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z, 0.853)
    # five heated zones and one that cools: heater plates under the belt, blowers in the top; a slit of a window shows the glow
    for i in range(6):
        x = -0.80 + i * 0.32
        n = empty('zone_%d' % i, x, 0.89, z, g)
        box('plate', x, 0.89, z, 0.27, 0.02, 0.34, M('g_hot'), n)
        for s in (-1, 1): tube('heater_foot', (x + s * 0.10, 0.852, z + s * 0.12), (x + s * 0.10, 0.884, z + s * 0.12), 0.008, m=M('steel'), parent=g, seg=8)
        box('glass', x, 1.045, D / 2 + 0.0005, 0.20, 0.035, 0.004, M('g_hot'), n)
        pic(g, 'z', D / 2, x, 0.985, 0.10, 0.033, 'z%d' % (i + 1)); frame_ = [box('glass_rim', x, 1.045 + s * 0.022, D / 2 + 0.002, 0.216, 0.008, 0.006, M('anthracite'), g) for s in (-1, 1)]
    # the lid: closed on a black seal all round; behind it the fixed hood the exhaust leaves from
    fz, ys, zs = D / 2 - 0.004, 1.128, -0.30
    for s in (-1, 1): box('seal', s * (W / 2 - 0.03), 1.124, (zs + fz) / 2, 0.05, 0.016, fz - zs, M('rubber'), g)
    box('seal', 0, 1.120, fz - 0.02, W - 0.02, 0.024, 0.03, M('rubber'), g)
    def shell(o, x0, x1, prof, key):
        me = bpy.data.meshes.new('shell'); bm = bmesh.new(); A = [bm.verts.new(B(x0, y, zz)) for zz, y in prof]; C = [bm.verts.new(B(x1, y, zz)) for zz, y in prof]; n = len(prof)
        bm.faces.new(A); bm.faces.new(C)
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], C[(k + 1) % n], C[k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.006, segments=1, affect='EDGES'); bm.to_mesh(me); bm.free()
        from workshop_lib import _obj
        _obj('shell', me, M(key), o)
    shell(g, -W / 2, W / 2, [(-D / 2, 1.115), (zs - 0.003, 1.115), (zs - 0.003, 1.42), (-D / 2 + 0.10, 1.42), (-D / 2, 1.32)], 'offWhite')
    l = empty('hood', 0, 1.42, zs, g)
    shell(l, -W / 2, W / 2, [(zs + 0.003, ys), (fz, ys), (fz, 1.24), (fz - 0.20, 1.42), (zs + 0.003, 1.42)], 'offWhite')
    box('band', 0, 1.215, fz + 0.002, W - 0.06, 0.022, 0.006, M('red'), l)
    for i in range(6):
        x = -0.80 + i * 0.32
        tube('blower', (x, 1.415, 0.05), (x, 1.455, 0.05), 0.075, m=M('anthracite'), parent=l, seg=20); tube('motor', (x, 1.45, 0.05), (x, 1.53, 0.05), 0.045, m=M('steel'), parent=l, seg=16); tube('cap', (x, 1.525, 0.05), (x, 1.54, 0.05), 0.048, 0.036, M('plasticDark'), l, 16); box('jbox', x + 0.05, 1.485, 0.05, 0.03, 0.04, 0.04, M('plasticDark'), l)
    box('conduit', 0, 1.428, -0.06, 1.72, 0.018, 0.03, M('plasticDark'), l)
    for i in range(6): hose(l, [(-0.735 + i * 0.32, 1.485, 0.05), (-0.70 + i * 0.32, 1.47, 0.02), (-0.70 + i * 0.32, 1.43, -0.055)], 0.006, seg=6)
    for s in (-1, 1): box('gripfoot', s * 0.21, 1.16, D / 2 + 0.000, 0.022, 0.018, 0.022, M('plasticDark'), l)
    box('grip', 0, 1.16, D / 2 + 0.012, 0.5, 0.022, 0.018, M('plasticDark'), l, bevel=0.005)
    empty('mark_handle', 0, 1.16, D / 2 + 0.02, l)
    for x in (-0.72, 0, 0.72): box('hinge', x, 1.421, zs, 0.10, 0.006, 0.07, M('steel'), g, bevel=0.001); tube('hinge_pin', (x - 0.05, 1.426, zs), (x + 0.05, 1.426, zs), 0.008, m=M('steel'), parent=g, seg=8)
    for x in (-0.86, 0.86): box('latch', x, 1.115, D / 2 + 0.004, 0.035, 0.07, 0.014, M('steel'), g, bevel=0.002); box('latch_lever', x, 1.13, D / 2 + 0.014, 0.018, 0.06, 0.010, M('red'), g, bevel=0.002)
    # its two exhausts up into one duct over head height and out through the north wall (1.61 m behind its middle)
    e = empty('exhaust', 0, 1.42, -0.50, g); yd, zw = 2.56, -1.6125
    for x in (-0.75, 0.75):
        tube('stack', (x, 1.415, -0.50), (x, yd, -0.50), 0.065, m=M('lightGrey'), parent=e, seg=20); tube('collar', (x, 1.415, -0.50), (x, 1.45, -0.50), 0.082, m=M('steel'), parent=e, seg=20)
        for y in (1.60, 2.10): tube('band', (x, y, -0.50), (x, y + 0.03, -0.50), 0.070, m=M('steel'), parent=e, seg=20)
        tube('damper', (x, 1.78, -0.50), (x, 1.78, -0.41), 0.007, m=M('steel'), parent=e, seg=8); box('damper_lever', x, 1.80, -0.408, 0.016, 0.075, 0.010, M('red'), e)
    tube('main', (-0.87, yd, -0.50), (0.87, yd, -0.50), 0.10, m=M('lightGrey'), parent=e, seg=24)
    for x in (-0.87, -0.45, 0.45, 0.87): tube('ring', (x - 0.012, yd, -0.50), (x + 0.012, yd, -0.50), 0.108, m=M('steel'), parent=e, seg=24)
    tube('out', (0, yd, -0.50), (0, yd, zw - 0.22), 0.10, m=M('lightGrey'), parent=e, seg=24)
    for zz in (-0.62, -1.10): tube('ring', (0, yd, zz - 0.012), (0, yd, zz + 0.012), 0.108, m=M('steel'), parent=e, seg=24)
    tube('wall', (0, yd, zw - 0.004), (0, yd, zw + 0.014), 0.155, m=M('steel'), parent=e, seg=28)
    tube('cap', (0, yd + 0.10, zw - 0.27), (0, yd - 0.16, zw - 0.27), 0.115, m=M('lightGrey'), parent=e, seg=24)      # (outside: a cowl that looks down)
    for x in (-0.80, 0.80): box('strut', x, yd + 0.105, (zw - 0.50) / 2, 0.03, 0.03, -0.42 - zw, M('steel'), e); box('strut_foot', x, yd + 0.06, zw + 0.006, 0.07, 0.16, 0.012, M('steel'), e)
    vents(g, W / 2 + 0.001, 0.25, -0.2, 0.5, 6, side=1); vents(g, -W / 2 - 0.001, 0.25, -0.2, 0.5, 6, side=1)
    console(g, -0.70, 1.12, D / 2 + 0.045, post=(-0.975, 1.045), kind='scr-reflow'); estop(g, 0.92, 0.90, D / 2 + 0.006)
    tower(g, 0.90, 1.42, -0.60); empty('mark_rail', 0, RAIL_Y, z, g)
    b = -D / 2; nameplate(g, 'z', D / 2, 0.62, 0.88, 'n-heller', 0.33); pic(g, 'z', D / 2, 0.30, 0.88, 0.05, 0.05, 'w-hot'); pic(g, 'z', D / 2, 0.24, 0.88, 0.05, 0.05, 'w-volt')
    for s, w in ((-1, '-x'), (1, 'x')): pic(g, w, s * W / 2, z + 0.24, 0.98, 0.06, 0.06, 'w-hot'); panel(g, w, s * W / 2, -0.62, 0.62, 0.46, 0.76, t=0.004)
    for i in range(3):
        panel(g, '-z', b, -0.96 + i * 0.64, -0.32 + i * 0.64, 0.14, 0.78, 'lightGrey', locks=2, hinges=-1); panel(g, '-z', b, -0.96 + i * 0.64, -0.32 + i * 0.64, 0.80, 1.10, locks=1, hinges=-1)
    louvre(g, '-z', b - 0.010, 0.64, 0.32, 0.42, 0.22); louvre(g, '-z', b - 0.010, 0.0, 0.32, 0.42, 0.22); pic(g, '-z', b - 0.010, 0.0, 0.58, 0.12, 0.09, 'p-heller'); pic(g, '-z', b - 0.010, 0.13, 0.58, 0.06, 0.06, 'w-volt')
    mains(g, '-z', b - 0.010, -0.62, 0.50, (-0.76, b - 0.09))
    join_all(); export('smt-oven')

def conveyors():
    reset()
    for name, L in (('c500', 0.49), ('c280', 0.27), ('feed', 0.36), ('exit', 0.34)):
        g = empty(name, 0, 0, 0); n = L / 2
        rails(g, -n, n, 0)
        for s in (-1, 1):
            box('stay', 0, RAIL_Y - 0.045, s * 0.062, 0.05, 0.012, 0.040, M('alu'), g)
            box('side', 0, RAIL_Y - 0.075, s * 0.085, L, 0.07, 0.012, M('lightGrey'), g, bevel=0.002)
            box('post', 0, 0.45, s * 0.085, 0.04, 0.84, 0.03, M('alu'), g)
        box('foot', 0, 0.03, 0, min(0.26, L), 0.03, 0.24, M('anthracite'), g, bevel=0.004)
        for sx in (-1, 1):
            for sz in (-1, 1): tube('glide', (sx * 0.10, 0, sz * 0.10), (sx * 0.10, 0.02, sz * 0.10), 0.018, m=M('rubber'), parent=g, seg=12)
        box('motor', 0, 0.80, 0, 0.09, 0.08, 0.145, M('blackAnod'), g, bevel=0.004)
        if L > 0.4: hose(g, [(0.03, 0.80, 0.07), (0.05, 0.78, 0.105), (0.04, 0.70, 0.118), (0.03, 0.635, 0.118)], 0.005, seg=6); box('boxfoot', 0, 0.58, 0.096, 0.05, 0.06, 0.03, M('alu'), g); box('box', 0, 0.58, 0.115, 0.14, 0.12, 0.05, M('plasticDark'), g, bevel=0.004)
        empty('mark_' + name, 0, RAIL_Y, 0, g)
    join_all(); export('smt-conveyor')

def stand(g, W, D, top, notch=None):
    for sx in (-1, 1):
        for sz in (-1, 1):
            box('leg', sx * (W / 2 - 0.03), (top - 0.035) / 2 + 0.01, sz * (D / 2 - 0.03), 0.045, top - 0.055, 0.045, M('lightGrey'), g)
            tube('glide', (sx * (W / 2 - 0.03), 0, sz * (D / 2 - 0.03)), (sx * (W / 2 - 0.03), 0.02, sz * (D / 2 - 0.03)), 0.024, m=M('rubber'), parent=g, seg=14)
        box('rail', sx * (W / 2 - 0.03), 0.18, 0, 0.035, 0.035, D - 0.10, M('lightGrey'), g)
    if notch:                        # (x, half width, depth): open at the back, the hose goes up through it
        x, n, d = notch; box('standtop', 0, top - 0.0175, d / 2, W, 0.035, D - d, M('lightGrey'), g)
        for a, b in ((-W / 2, x - n), (x + n, W / 2)): box('standtop', (a + b) / 2, top - 0.0175, -D / 2 + d / 2, b - a, 0.035, d, M('lightGrey'), g)
    else: box('standtop', 0, top - 0.0175, 0, W, 0.035, D, M('lightGrey'), g, bevel=0.003)
    for sx in (-1, 1): box('railx', 0, top - 0.055, sx * (D / 2 - 0.03), W - 0.10, 0.04, 0.03, M('lightGrey'), g) if not (notch and sx < 0) else None
    box('shelf', 0, 0.205, 0, W - 0.09, 0.018, D - 0.06, M('lightGrey'), g)

def mill():
    g = begin(); W, D, h = 0.68, 0.80, 0.56; T = 0.74; H = T + h; F = D / 2; b = -F
    stand(g, W, D, T, (0.16, 0.055, 0.11))
    # the chip extraction under it: motor head on the bin with its clamps, castors, the hose up through the notch into its socket
    box('vac', 0.0, 0.330, 0.02, 0.34, 0.17, 0.42, M('anthracite'), g, bevel=0.012); box('vac_head', 0.0, 0.468, 0.02, 0.35, 0.11, 0.43, M('lightGrey'), g, bevel=0.02); box('vac_seam', 0, 0.414, 0.02, 0.346, 0.008, 0.426, M('black'), g)
    for sx in (-1, 1):
        for sz in (-1, 1): tube('vfoot', (sx * 0.13, 0.212, 0.02 + sz * 0.16), (sx * 0.13, 0.248, 0.02 + sz * 0.16), 0.022, m=M('rubber'), parent=g, seg=12)
        box('clamp', sx * 0.176, 0.415, 0.02, 0.008, 0.07, 0.04, M('steel'), g, bevel=0.002)
    louvre(g, 'z', 0.236, 0.0, 0.468, 0.20, 0.055, 4); wtube(g, 'z', 0.233, 0.135, 0.468, -0.002, 0.012, 0.011, 'green'); pic(g, 'z', 0.230, 0, 0.33, 0.045, 0.045, 'w-dust')
    hx = 0.16; tube('vport', (hx, 0.468, -0.18), (hx, 0.468, -0.235), 0.031, m=M('plasticDark'), parent=g, seg=16)
    hose(g, [(hx, 0.468, -0.21), (hx, 0.472, -0.27), (hx, 0.52, -0.325), (hx, 0.60, -0.345), (hx, T + 0.012, -0.345)], 0.024, 'rubber', 12, 0.012)
    tube('socket', (hx, T - 0.05, -0.345), (hx, T + 0.006, -0.345), 0.034, m=M('plasticDark'), parent=g, seg=18)
    # the base: its front with the name, on and off, the light; the bed on it
    box('tub', 0, T + 0.10, 0, W, 0.20, D, M('lightGrey'), g, bevel=0.010)
    box('front_plate', 0, T + 0.115, F + 0.001, W - 0.05, 0.115, 0.006, M('anthracite'), g, bevel=0.002); pic(g, 'z', F + 0.004, -0.15, T + 0.115, 0.30, 0.05, 'n-lpkf')
    wtube(g, 'z', F + 0.004, 0.17, T + 0.115, -0.002, 0.010, 0.013, 'green'); estop(g, 0.245, T + 0.115, F + 0.008); tube('lamp', (0.11, T + 0.115, F + 0.002), (0.11, T + 0.115, F + 0.008), 0.007, m=M('lampGreen'), parent=g, seg=12)
    for s, w in ((-1, '-x'), (1, 'x')):
        wbox(g, w, s * W / 2, 0.0, T + 0.10, -0.002, 0.004, 0.30, 0.10, 'anthracite', 0.001); louvre(g, w, s * (W / 2 + 0.003), 0.0, T + 0.10, 0.26, 0.07, 5)
    box('bed', 0, T + 0.205, 0.08, 0.46, 0.012, 0.42, M('alu'), g); bed = T + 0.211
    for k in range(5):
        for m in range(4): tube('peg', (-0.20 + k * 0.10, bed - 0.001, -0.10 + m * 0.12), (-0.20 + k * 0.10, bed + 0.0008, -0.10 + m * 0.12), 0.004, m=M('black'), parent=g, seg=8)
    # the case at the back: two rails on its face, the arm runs along them (x), the head along the arm (z)
    box('backbox', 0, T + 0.365, b + 0.10, W - 0.034, 0.39, 0.20, M('lightGrey'), g, bevel=0.006)
    for y in (bed + 0.135, bed + 0.215): box('xrail', 0, y, b + 0.208, W - 0.08, 0.018, 0.020, M('steel'), g)
    box('chain', -0.10, bed + 0.262, b + 0.215, 0.36, 0.024, 0.035, M('black'), g)
    ga = empty('gantry', 0, bed, 0.22, g)
    box('truck', 0, bed + 0.175, b + 0.232, 0.13, 0.13, 0.030, M('blackAnod'), ga, bevel=0.004); box('bridge', 0, bed + 0.175, 0.075, 0.065, 0.085, 0.51, M('alu'), ga, bevel=0.004); box('bridge_end', 0, bed + 0.175, 0.332, 0.070, 0.090, 0.012, M('plasticDark'), ga, bevel=0.002)
    for s in (-1, 1): box('zrail', s * 0.036, bed + 0.175, 0.08, 0.010, 0.020, 0.44, M('steel'), ga)
    hd = empty('head', 0, bed, 0.22, ga)
    for s in (-1, 1): box('cheek', s * 0.048, bed + 0.155, 0.22, 0.016, 0.13, 0.09, M('blackAnod'), hd, bevel=0.003)
    box('saddle', 0, bed + 0.108, 0.22, 0.10, 0.040, 0.09, M('blackAnod'), hd, bevel=0.003); box('cap', 0, bed + 0.226, 0.22, 0.112, 0.016, 0.09, M('blackAnod'), hd, bevel=0.003)
    tube('spindle', (0, bed + 0.095, 0.22), (0, bed + 0.040, 0.22), 0.017, m=M('chrome'), parent=hd, seg=16); tube('collet', (0, bed + 0.045, 0.22), (0, bed + 0.030, 0.22), 0.009, m=M('steel'), parent=hd, seg=12)
    tube('bit', (0, bed + 0.035, 0.22), (0, bed + 0.006, 0.22), 0.0016, 0.0005, M('steel'), hd, seg=8)
    box('camera', 0.066, bed + 0.120, 0.22, 0.026, 0.06, 0.035, M('plasticDark'), hd, bevel=0.003)
    # twenty tools in their holder, coloured rings
    box('holder', 0, T + 0.216, -0.155, 0.46, 0.034, 0.030, M('blackAnod'), g, bevel=0.002)
    for i in range(20): tube('toolbit', (-0.209 + i * 0.022, T + 0.230, -0.155), (-0.209 + i * 0.022, T + 0.250, -0.155), 0.0035, m=M('steel'), parent=g, seg=6); tube('ring', (-0.209 + i * 0.022, T + 0.236, -0.155), (-0.209 + i * 0.022, T + 0.243, -0.155), 0.007, m=M(('red', 'blue', 'yellow', 'green')[i % 4]), parent=g, seg=8)
    # the acoustic hood: hinged at the back, its sides go past the case, its foot closes on a seal
    hz, hy = -F + 0.20, H - 0.006
    for s in (-1, 1): box('seal', s * (W / 2 - 0.009), T + 0.2025, (hz + F) / 2, 0.012, 0.007, F - hz - 0.02, M('rubber'), g)
    box('seal', 0, T + 0.2025, F - 0.009, W - 0.02, 0.007, 0.012, M('rubber'), g)
    l = empty('hood', 0, hy, hz, g); w = W; y0 = T + 0.205; zb = hz - 0.035
    box('top', 0, hy - 0.006, (hz + F) / 2, w, 0.024, F - hz, M('lightGrey'), l, bevel=0.003)
    for s in (-1, 1): box('side', s * (w / 2 - 0.006), (hy + y0) / 2, (zb + F) / 2, 0.012, hy - y0, F - zb, M('lightGrey'), l); box('corner', s * (w / 2 - 0.022), (hy - 0.018 + y0) / 2, F - 0.008, 0.022, hy - 0.018 - y0, 0.016, M('lightGrey'), l)
    box('front_lo', 0, T + 0.235, F - 0.006, w - 0.02, 0.06, 0.012, M('lightGrey'), l); box('front_hi', 0, hy - 0.035, F - 0.006, w - 0.02, 0.036, 0.012, M('lightGrey'), l)
    box('window', 0, (T + 0.262 + hy - 0.050) / 2, F - 0.006, w - 0.060, hy - 0.050 - T - 0.262, 0.008, M('smoked'), l)
    box('grip', 0, T + 0.235, F + 0.018, 0.22, 0.018, 0.016, M('plasticDark'), l, bevel=0.004)
    for s in (-1, 1): box('gripfoot', s * 0.09, T + 0.235, F + 0.005, 0.018, 0.016, 0.014, M('plasticDark'), l)
    empty('mark_handle', 0, T + 0.235, F + 0.02, l); pic(l, 'z', F, 0.27, T + 0.235, 0.036, 0.036, 'w-crush')
    for s in (-1, 1): box('hinge', s * 0.22, H - 0.001 + 0.004, hz - 0.012, 0.08, 0.006, 0.060, M('steel'), g, bevel=0.001); tube('hinge_pin', (s * 0.22 - 0.04, H + 0.006, hz), (s * 0.22 + 0.04, H + 0.006, hz), 0.006, m=M('steel'), parent=g, seg=8)
    # behind: the service panel, mains, 6 bar of air, plate
    panel(g, '-z', b, -0.30, 0.30, T + 0.20, T + 0.54, t=0.005, key='lightGrey'); louvre(g, '-z', b - 0.005, 0.0, T + 0.46, 0.30, 0.09, 6); pic(g, '-z', b - 0.005, 0.16, T + 0.31, 0.10, 0.075, 'p-lpkf'); pic(g, '-z', b - 0.005, 0.07, T + 0.31, 0.05, 0.05, 'w-volt')
    wbox(g, '-z', b, -0.22, T + 0.11, -0.002, 0.004, 0.06, 0.05, 'black', 0.001); wtube(g, '-z', b, -0.22, T + 0.10, 0.002, 0.026, 0.012, 'plasticDark'); up = hookup(g); lead(up, (-0.22, T + 0.075, b - 0.016), (-0.20, b + 0.09)); tube('plugdown', (-0.22, T + 0.10, b - 0.016), (-0.22, T + 0.070, b - 0.016), 0.010, m=M('plasticDark'), parent=up, seg=8)
    wtube(g, '-z', b, -0.10, T + 0.11, -0.002, 0.022, 0.009, 'brass'); hose(up, [(-0.10, T + 0.11, b - 0.018), (-0.10, T + 0.06, b - 0.026), (-0.09, 0.42, b - 0.02), (-0.05, 0.16, b + 0.06), (-0.05, 0.08, b + 0.07)], 0.005, 'blue', seg=8); airsock(up, -0.05, b + 0.07)
    empty('mark_bed', 0, bed, 0.22, g)
    join_all(); export('smt-mill')

def laser():
    g = begin(); W, D, h = 0.973, 0.765, 0.457; T = 0.743; H = T + h; F = D / 2
    stand(g, W, D, T, (-0.30, 0.055, 0.12)); b = -F
    # the exhaust filter on the shelf: door, gauge, castors, its 45 mm hose in one piece up through the notch into the machine's socket
    box('filter', -0.12, 0.40, 0.02, 0.46, 0.33, 0.46, M('anthracite'), g, bevel=0.010); panel(g, 'z', 0.25, -0.335, 0.095, 0.25, 0.44, 'lightGrey', hinges=-1, locks=2, t=0.006)
    louvre(g, 'z', 0.256, -0.14, 0.345, 0.26, 0.12, 6); wbox(g, 'z', 0.25, -0.12, 0.50, -0.002, 0.004, 0.42, 0.085, 'plasticDark', 0.001); pic(g, 'z', 0.254, -0.285, 0.50, 0.045, 0.045, 'dial'); pic(g, 'z', 0.254, -0.215, 0.50, 0.045, 0.045, 'w-dust')
    wtube(g, 'z', 0.254, -0.02, 0.50, -0.002, 0.014, 0.015, 'black'); wtube(g, 'z', 0.254, 0.04, 0.50, -0.002, 0.008, 0.009, 'green')
    for sx in (-1, 1):
        for sz in (-1, 1): tube('ffoot', (-0.12 + sx * 0.18, 0.212, 0.02 + sz * 0.18), (-0.12 + sx * 0.18, 0.240, 0.02 + sz * 0.18), 0.022, m=M('rubber'), parent=g, seg=12)
    hx, hz_ = -0.30, b + 0.055; tube('fport', (hx, 0.45, -0.19), (hx, 0.45, -0.235), 0.036, m=M('plasticDark'), parent=g, seg=18); tube('clip', (hx, 0.45, -0.237), (hx, 0.45, -0.249), 0.034, m=M('steel'), parent=g, seg=18)
    hose(g, [(hx, 0.45, -0.21), (hx, 0.455, -0.26), (hx, 0.51, hz_ + 0.02), (hx, 0.60, hz_), (hx, T + 0.012, hz_)], 0.0265, 'steel', 14, 0.012)
    tube('socket', (hx, T - 0.045, hz_), (hx, T + 0.006, hz_), 0.036, m=M('plasticDark'), parent=g, seg=18); tube('clip', (hx, T - 0.056, hz_), (hx, T - 0.044, hz_), 0.033, m=M('steel'), parent=g, seg=18)
    bed = T + 0.225
    for s in (-1, 1): box('cheek', s * (W / 2 - 0.05), T + 0.165, 0, 0.10, 0.33, D, M('lightGrey'), g, bevel=0.012)
    box('front', 0, T + 0.115, F - 0.012, W - 0.18, 0.23, 0.024, M('lightGrey'), g, bevel=0.003)
    box('back', 0, T + 0.22, -F + 0.06, W - 0.02, 0.44, 0.12, M('lightGrey'), g, bevel=0.012)
    # (the look Jeremiah approved on sheet 6 of the machines, on this one of the maker's size: two black doors with pulls and a vent over the stand, sides with
    # louvres, the stop and two buttons, the lid's front amber; the back stays open for the hose)
    z6, x6 = F - 0.0075, W / 2 - 0.0075
    for a, c, k in ((-W / 2 + 0.010, 0, -1), (0, W / 2 - 0.010, 1)):
        panel(g, 'z', z6, a, c, 0.170, T - 0.037, 'black', hinges=k, t=0.005)
        u = (a + c) / 2 - k * 0.06; tube('pull', (u - 0.07, 0.615, z6 + 0.020), (u + 0.07, 0.615, z6 + 0.020), 0.005, m=M('steel'), parent=g, seg=8)
        for e in (-0.065, 0.065): tube('pullfoot', (u + e, 0.615, z6 + 0.003), (u + e, 0.615, z6 + 0.021), 0.004, m=M('steel'), parent=g, seg=6)
    wbox(g, 'z', z6, 0, (T + 0.133) / 2, -0.010, -0.003, 0.04, T - 0.207, 'black')      # the strip the doors shut on
    louvre(g, 'z', z6 + 0.005, -0.24, 0.30, 0.30, 0.14, 7)
    for w in ('-x', 'x'): panel(g, w, x6 if w == 'x' else -x6, -F + 0.010, F - 0.012, 0.170, T - 0.037, 'black', t=0.005); louvre(g, w, (x6 + 0.005) * (1 if w == 'x' else -1), 0.02, 0.52, 0.30, 0.14, 7)
    u = -W / 2 + 0.05; wbox(g, 'z', F, u, T + 0.10, -0.002, 0.004, 0.056, 0.056, 'yellow', 0.001); wtube(g, 'z', F, u, T + 0.10, 0.003, 0.014, 0.010, 'black'); wtube(g, 'z', F, u, T + 0.10, 0.013, 0.022, 0.019, 'red')
    for u, k in ((-0.02, 'green'), (0.04, 'black')): wtube(g, 'z', F, u, T + 0.10, -0.002, 0.004, 0.013, 'steel'); wtube(g, 'z', F, u, T + 0.10, 0.003, 0.009, 0.009, k)
    nameplate(g, 'z', F, -0.22, T + 0.10, 'n-trotec', 0.27); pic(g, 'z', F, 0.20, T + 0.10, 0.055, 0.055, 'w-laser'); pic(g, 'z', F, 0.27, T + 0.10, 0.055, 0.055, 'w-hot')
    for s, w in ((-1, '-x'), (1, 'x')): panel(g, w, s * W / 2, -0.32, 0.32, T + 0.03, T + 0.30, 'lightGrey', locks=2, hinges=-1, t=0.004); louvre(g, w, s * (W / 2 + 0.004), 0.05, T + 0.11, 0.30, 0.08, 6)
    # the two rails the bridge runs on, the belt beside the front one
    for zz in (-0.235, 0.325): box('xrail', 0, bed + 0.040, zz, W - 0.19, 0.018, 0.022, M('steel'), g)
    box('xbelt', 0, bed + 0.053, -0.240, W - 0.19, 0.004, 0.008, M('rubber'), g)
    box('tray', 0, bed - 0.02, 0.04, W - 0.19, 0.02, D - 0.10, M('blackAnod'), g)
    # the honeycomb bed: slats both ways
    for i in range(15): box('slat', -0.35 + i * 0.05, bed - 0.006, 0.05, 0.0015, 0.0125, 0.50, M('alu'), g)
    for i in range(11): box('slat', 0, bed - 0.006, -0.20 + i * 0.05, 0.72, 0.0125, 0.0015, M('alu'), g)
    # the bridge moves in x here, the head along it in z (the game's axes)
    ga = empty('gantry', 0, bed, 0.22, g)
    box('bridge', 0, bed + 0.066, 0.045, 0.045, 0.035, 0.60, M('alu'), ga, bevel=0.003)
    for zz in (-0.235, 0.325): box('truck', 0, bed + 0.062, zz, 0.075, 0.030, 0.038, M('blackAnod'), ga, bevel=0.003)
    box('stripe', 0, bed + 0.0842, 0.045, 0.020, 0.002, 0.50, M('red'), ga)
    hd = empty('head', 0, bed, 0.22, ga)
    box('case', 0, bed + 0.062, 0.22, 0.055, 0.060, 0.050, M('blackAnod'), hd, bevel=0.004)
    tube('air', (0.022, bed + 0.040, 0.235), (0.010, bed + 0.016, 0.224), 0.003, m=M('brass'), parent=hd, seg=6); tube('mirror', (-0.026, bed + 0.066, 0.22), (-0.034, bed + 0.066, 0.22), 0.012, m=M('brass'), parent=hd, seg=12); tube('cone', (0, bed + 0.034, 0.22), (0, bed + 0.012, 0.22), 0.013, 0.004, M('copper'), hd, seg=16)
    bm_ = empty('beam', 0, bed + 0.006, 0.22, hd); tube('dot', (0, bed + 0.004, 0.22), (0, bed + 0.012, 0.22), 0.003, m=M('g_laser'), parent=bm_, seg=10)
    hz, hy = -F + 0.12, H - 0.012
    l = empty('lid', 0, hy, hz, g); w = W - 0.21
    for s in (-1, 1): box('hinge', s * 0.26, hy + 0.012, hz - 0.012, 0.08, 0.006, 0.060, M('steel'), g, bevel=0.001); tube('hinge_pin', (s * 0.26 - 0.04, hy + 0.014, hz), (s * 0.26 + 0.04, hy + 0.014, hz), 0.006, m=M('steel'), parent=g, seg=8)
    for s in (-1, 1): box('frame', s * (w / 2 - 0.02), hy, (hz + F) / 2, 0.04, 0.024, F - hz, M('lightGrey'), l, bevel=0.003)
    for zz in (hz + 0.02, F - 0.02): box('frame', 0, hy, zz, w - 0.08, 0.024, 0.04, M('lightGrey'), l)
    box('window', 0, hy, (hz + F) / 2, w - 0.08, 0.006, F - hz - 0.08, M('amberGlass'), l)
    box('lidseal', 0, T + 0.233, F - 0.008, W - 0.205, 0.008, 0.014, M('rubber'), g)
    box('apron', 0, (hy + T + 0.236) / 2, F - 0.008, w, hy - T - 0.236, 0.012, M('amberGlass'), l)
    for s in (-1, 1): box('gripfoot', s * 0.11, hy - 0.02, F + 0.002, 0.018, 0.016, 0.012, M('plasticDark'), l)
    box('grip', 0, hy - 0.02, F + 0.010, 0.26, 0.018, 0.020, M('plasticDark'), l, bevel=0.004)
    empty('mark_handle', 0, hy - 0.02, F + 0.02, l)
    box('panel', W / 2 - 0.05, T + 0.332, 0.18, 0.075, 0.006, 0.22, M('plasticDark'), g)
    X, Y, PW, PH = PICS['scr-laser']; me = bpy.data.meshes.new('pic'); bm = bmesh.new(); L = bm.loops.layers.uv.new('UVMap'); cx = W / 2 - 0.05
    fc = bm.faces.new([bm.verts.new(B(cx + a * 0.031, T + 0.3365, 0.235 - c * 0.042)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for lp, (a, c) in zip(fc.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[L].uv = ((X + 1 + a * (PW - 2)) / PIC_W, 1 - (Y + PH - 1 - c * (PH - 2)) / PIC_H)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    from workshop_lib import _obj
    _obj('pic', me, M('label_smt'), g)
    for i in range(4): box('key', W / 2 - 0.068 + (i % 2) * 0.036, T + 0.3365, 0.115 - (i // 2) * 0.020, 0.024, 0.005, 0.013, M('lightGrey'), g, bevel=0.001)
    tube('start', (W / 2 - 0.05, T + 0.333, 0.14), (W / 2 - 0.05, T + 0.343, 0.14), 0.011, m=M('green'), parent=g, seg=16)
    empty('mark_panel', W / 2 - 0.05, T + 0.345, 0.16, g); empty('mark_bed', 0, bed, 0.22, g)
    panel(g, '-z', b, -0.44, 0.06, T + 0.03, T + 0.42, 'lightGrey', t=0.004, locks=2, hinges=-1); panel(g, '-z', b, 0.08, 0.46, T + 0.03, T + 0.42, 'lightGrey', t=0.004); louvre(g, '-z', b - 0.004, 0.27, T + 0.33, 0.26, 0.11, 7); louvre(g, '-z', b - 0.004, -0.19, T + 0.33, 0.26, 0.11, 7)
    pic(g, '-z', b - 0.004, 0.20, T + 0.20, 0.10, 0.075, 'p-trotec'); pic(g, '-z', b - 0.004, 0.31, T + 0.20, 0.055, 0.055, 'w-volt'); pic(g, '-z', b - 0.004, -0.19, T + 0.20, 0.055, 0.055, 'w-laser')
    wbox(g, '-z', b - 0.004, 0.33, T + 0.10, -0.002, 0.004, 0.06, 0.05, 'black', 0.001); wtube(g, '-z', b - 0.004, 0.33, T + 0.09, 0.002, 0.026, 0.012, 'plasticDark'); up = hookup(g); tube('plugdown', (0.33, T + 0.09, b - 0.020), (0.33, T + 0.055, b - 0.020), 0.010, m=M('plasticDark'), parent=up, seg=8); lead(up, (0.33, T + 0.06, b - 0.020), (0.33, b + 0.09))
    hose(up, [(0.10, 0.32, -0.205), (0.12, 0.31, -0.24), (0.20, 0.235, -0.26), (0.30, 0.225, -0.30), (0.33, 0.15, b + 0.10), (0.35, 0.04, b + 0.11)], 0.006, seg=8)
    join_all(); export('smt-laser')

def aoi():
    g = begin(); W, D, h = 0.975, 1.20, 0.595; T = 0.80; H = T + h; F = D / 2
    stand(g, W, D, T)
    b = -F
    box('pc', 0.28, 0.42, 0.1, 0.19, 0.415, 0.42, M('black'), g, bevel=0.006); louvre(g, 'z', 0.31, 0.28, 0.34, 0.13, 0.16, 8); wtube(g, 'z', 0.31, 0.28, 0.565, -0.002, 0.005, 0.009, 'steel'); box('drive', 0.28, 0.51, 0.311, 0.14, 0.030, 0.006, M('plasticDark'), g, bevel=0.001); tube('pcled', (0.32, 0.565, 0.309), (0.32, 0.565, 0.3125), 0.003, m=M('lampGreen'), parent=g, seg=8)
    # its cables: two up into the machine, one to the socket
    for k, x in enumerate((0.25, 0.30)): wtube(g, '-z', -0.11, x, 0.50 - k * 0.04, -0.002, 0.012, 0.009, 'plasticDark'); hose(g, [(x, 0.50 - k * 0.04, -0.115), (x, 0.50 - k * 0.04, -0.16), (x + 0.02, 0.60, b + 0.13), (x + 0.02, 0.72, b + 0.030), (x + 0.02, T + 0.02, b - 0.015), (x + 0.02, T + 0.07, b - 0.018), (x + 0.02, T + 0.075, b + 0.004)], 0.006, seg=8)
    up = hookup(g); hose(up, [(0.33, 0.30, -0.105), (0.33, 0.295, -0.16), (0.31, 0.235, -0.24), (0.31, 0.23, b + 0.18), (0.30, 0.16, b + 0.05), (0.27, 0.075, b + 0.09), (0.27, 0.04, b + 0.09)], 0.006, seg=8)
    box('base', 0, T + 0.06, 0, W, 0.12, D, M('offWhite'), g, bevel=0.012)
    for s in (-1, 1): box('side', s * (W / 2 - 0.02), T + 0.34, 0, 0.04, 0.45, D - 0.04, M('offWhite'), g, bevel=0.006)
    box('back', 0, T + 0.34, -F + 0.035, W - 0.07, 0.45, 0.05, M('offWhite'), g)
    box('top', 0, H - 0.0175, 0, W, 0.035, D - 0.02, M('offWhite'), g, bevel=0.01)
    box('brow', 0, T + 0.505, F - 0.045, W - 0.07, 0.11, 0.024, M('offWhite'), g)
    box('band', 0, H - 0.030, F - 0.009, W - 0.10, 0.02, 0.003, M('teal'), g)
    # the front window slides straight up before the brow; the board table inside slides out to him in z
    dy = T + 0.45
    l = empty('door', 0, dy, F - 0.022, g)
    box('pane', 0, (dy + T + 0.145) / 2, F - 0.022, W - 0.10, dy - T - 0.145, 0.010, M('smoked'), l); box('foot', 0, T + 0.135, F - 0.022, W - 0.10, 0.026, 0.014, M('anthracite'), l)
    for s in (-1, 1): box('stile', s * (W / 2 - 0.060), (dy + T + 0.125) / 2, F - 0.022, 0.022, dy - T - 0.125, 0.014, M('anthracite'), l); box('guide', s * (W / 2 - 0.043), T + 0.335, F - 0.022, 0.012, 0.43, 0.024, M('blackAnod'), g)
    box('grip', 0, T + 0.16, F - 0.001, 0.26, 0.020, 0.016, M('plasticDark'), l, bevel=0.004)
    for s in (-1, 1): box('gripfoot', s * 0.10, T + 0.153, F - 0.012, 0.018, 0.022, 0.014, M('plasticDark'), l)
    empty('mark_handle', 0, T + 0.16, F + 0.008, l)
    y = T + 0.19
    for s in (-1, 1): box('slide', s * 0.22, T + 0.135, 0, 0.03, 0.03, D - 0.16, M('steel'), g)
    t = empty('table', 0, y, 0.0, g)
    box('carriage', 0, T + 0.165, 0.0, 0.50, 0.03, 0.34, M('alu'), t, bevel=0.003)
    for s in (-1, 1): box('clamp', 0, y - 0.004, s * 0.038, 0.24, 0.016, 0.018, M('blackAnod'), t)
    empty('mark_board', 0, y + 0.004, 0.0, t)
    # the camera head on its cross beam, a ring of light round the lens and four side cameras
    box('xbeam', 0, T + 0.47, -0.028, W - 0.078, 0.06, 0.078, M('alu'), g)
    c = empty('cam', 0, T + 0.40, 0.03, g); tube('camplate', (0, T + 0.385, 0.045), (0, T + 0.396, 0.045), 0.092, m=M('blackAnod'), parent=c, seg=24)
    box('body', 0, T + 0.46, 0.045, 0.10, 0.13, 0.07, M('blackAnod'), c, bevel=0.005)
    tube('lens', (0, T + 0.395, 0.045), (0, T + 0.336, 0.045), 0.026, m=M('plasticDark'), parent=c, seg=18)
    for a in range(4):
        x, zz = 0.075 * math.cos(math.pi / 4 + a * math.pi / 2), 0.045 + 0.075 * math.sin(math.pi / 4 + a * math.pi / 2)
        tube('sidecam', (x, T + 0.39, zz), (x * 0.8, T + 0.35, 0.045 + (zz - 0.045) * 0.8), 0.011, m=M('plasticDark'), parent=c, seg=10)
    r = empty('ring', 0, T + 0.335, 0.045, c); tube('glow', (0, T + 0.328, 0.045), (0, T + 0.340, 0.045), 0.058, m=M('g_laser'), parent=r, seg=26)
    empty('mark_rail', 0, y + 0.004, 0, g)
    for s in (-1, 1): box('clampscrew', s * 0.10, y - 0.012, 0.0, 0.016, 0.014, 0.10, M('steel'), t)
    nameplate(g, 'z', F - 0.033, -0.25, T + 0.505, 'n-mirtec', 0.30); estop(g, 0.40, T + 0.06, F + 0.006); pic(g, 'z', F, 0.32, T + 0.06, 0.05, 0.05, 'w-crush')
    for i, k in enumerate(('green', 'white')): wtube(g, 'z', F, -0.40 + i * 0.05, T + 0.06, -0.002, 0.012, 0.012, k)
    for s, w in ((-1, '-x'), (1, 'x')): panel(g, w, s * W / 2, -0.52, 0.40, T + 0.16, T + 0.53, t=0.004, locks=2, hinges=-1); louvre(g, w, s * (W / 2 + 0.004), -0.30, T + 0.44, 0.30, 0.09, 6)
    c2 = b + 0.010
    panel(g, '-z', c2, -0.42, 0.42, T + 0.14, T + 0.54, t=0.006, locks=2, hinges=-1); louvre(g, '-z', c2 - 0.006, -0.20, T + 0.42, 0.26, 0.12, 7); louvre(g, '-z', c2 - 0.006, 0.20, T + 0.42, 0.26, 0.12, 7); pic(g, '-z', c2 - 0.006, -0.10, T + 0.25, 0.10, 0.075, 'p-mirtec'); pic(g, '-z', c2 - 0.006, 0.02, T + 0.25, 0.055, 0.055, 'w-volt')
    wbox(g, '-z', b, -0.30, T + 0.07, -0.002, 0.004, 0.06, 0.05, 'black', 0.001); wtube(g, '-z', b, -0.30, T + 0.065, 0.002, 0.026, 0.012, 'plasticDark'); tube('plugdown', (-0.30, T + 0.065, b - 0.016), (-0.30, T + 0.030, b - 0.016), 0.010, m=M('plasticDark'), parent=up, seg=8); lead(up, (-0.30, T + 0.035, b - 0.016), (-0.28, b + 0.09)); box('fsock', 0.27, 0.026, b + 0.09, 0.12, 0.052, 0.09, M('plasticDark'), up, bevel=0.006)
    # its screen on a foot on the top, the picture of the board it looks at
    my = H + 0.21; box('scrfoot', 0.24, H + 0.004, 0.30, 0.20, 0.012, 0.16, M('plasticDark'), g, bevel=0.003); box('scrneck', 0.24, H + 0.10, 0.285, 0.04, 0.20, 0.022, M('plasticDark'), g, bevel=0.003); box('scr_case', 0.24, my, 0.315, 0.40, 0.30, 0.038, M('plasticDark'), g, bevel=0.006); pic(g, 'z', 0.334, 0.24, my, 0.364, 0.264, 'scr-aoi')
    hose(g, [(0.24, H + 0.14, 0.275), (0.24, H + 0.07, 0.235), (0.26, H + 0.012, 0.18), (0.29, H + 0.008, -0.10), (0.30, H + 0.006, b + 0.10), (0.30, H - 0.02, b + 0.004)], 0.005, seg=6)
    join_all(); export('smt-aoi')

if '--only' in sys.argv: globals()[sys.argv[sys.argv.index('--only') + 1]]()
else:
    printer(); placer(); oven(); conveyors(); mill(); laser(); aoi()
