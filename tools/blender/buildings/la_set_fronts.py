# The backlot's street sets on the studio lot (js/lasetfronts.js stands them up): eight false fronts, painted and plastered by a set
# builder after real American street fronts, plywood and braces behind.
#   blender -b --python tools/blender/buildings/la_set_fronts.py        (numpy for Blender's Python on PYTHONPATH)
# Original work, CC0. In metres: x along the street, y up, z = 0 the front's face, +z toward the street. Every front is 22.0 m wide (the
# lot's plan, js/lastudio.js) and 6.56, 7.94 or 9.31 m high. Real sizes (est. = from how such fronts are built): doors 0.9 to 1.0 m a
# leaf and 2.1 m high, sills at 0.6 to 0.9 m, siding boards 0.2 m to the weather, sash windows 1.0 x 1.7 m, canopies from 2.7 m up.
# Materials are named set:<what>:<colour>; the game makes one material of each <what> and paints the colour on the corners:
#   brick, stucco (stone and plaster), paint (painted or raw wood, canvas, iron), glass (panes, and chrome where pale), bulb (glows at night)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
kb.reset(1.0)
W = 22.0; T = 0.16
def m(kind, hexa=0x2c3a41): return kb.mat('set:%s:%06x' % (kind, hexa), hexa, 0.7)
GLASS, CHROME, DARK = m('glass'), m('glass', 0xc4c9cc), m('paint', 0x17181a)
PLY, STUD = m('paint', 0xb99a6c), m('paint', 0xa98a5e)
B = kb.box

def back(P, h, top=None):
    """A set flat from behind: plywood sheets on studs, three raking braces with their stage weights."""
    B(P, W - .06, h - .06, .02, 0, h / 2, -T - .05, PLY)
    for k in range(10): B(P, .045, h - .1, .09, -W / 2 + .3 + k * (W - .6) / 9, h / 2, -T - .10, STUD)
    for y in (.1, h * .5, h - .1): B(P, W - .1, .045, .09, 0, y, -T - .10, STUD)
    for x in (-7.2, 0, 7.2):
        a = math.radians(27); l = h * .8 / math.cos(a)
        B(P, .09, l, .045, x, h * .4, -T - .14 - h * .4 * math.tan(a), STUD, rx=a)
        B(P, .5, .14, .3, x, .07, -T - .14 - h * .8 * math.tan(a), DARK)

def cut(rows, x0, x1, y0, y1):
    """The x stretches of a course from y0 to y1 that no opening breaks."""
    out, cur = [], x0
    for o in sorted(rows, key=lambda o: o['x']):
        if o['y1'] <= y0 + .01 or o['y0'] >= y1 - .01: continue
        a, b = o['x'] - o['w'] / 2, o['x'] + o['w'] / 2
        if b <= x0 or a >= x1: continue
        if a - cur > .02: out.append((cur, a))
        cur = max(cur, b)
    if x1 - cur > .02: out.append((cur, x1))
    return out

def siding(P, x0, x1, y0, y1, ops, mat, h=.2):
    """Lapped boards, each leaning out at its foot over the one below."""
    y = y0
    while y < y1 - .03:
        k = min(h, y1 - y)
        for a, b in cut(ops, x0, x1, y, y + k): B(P, b - a, k + .012, .022, (a + b) / 2, y + k / 2, .014, mat, rx=-.07)
        y += h

def batten(P, x0, x1, y0, y1, ops, mat, step=.42):
    """Upright boards with a batten over every joint."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; y = y0
        for o in sorted(ops, key=lambda o: o['y0']):
            if abs(o['x'] - x) < o['w'] / 2 + .05:
                if o['y0'] - y > .03: B(P, .05, o['y0'] - y, .025, x, (y + o['y0']) / 2, .013, mat)
                y = max(y, o['y1'])
        if y1 - y > .03: B(P, .05, y1 - y, .025, x, (y + y1) / 2, .013, mat)

def shell(P, x0, x1, h, ops, mat):
    """The flat itself, cut round every opening, a dark pane at the back of each."""
    ys = sorted({0, h} | {v for o in ops for v in (o['y0'], o['y1']) if 0 < v < h})
    for y0, y1 in zip(ys, ys[1:]):
        for a, b in cut(ops, x0, x1, y0, y1): B(P, b - a, y1 - y0, T, (a + b) / 2, (y0 + y1) / 2, -T / 2, mat)
    for o in ops: B(P, o['w'], o['y1'] - o['y0'], .012, o['x'], (o['y0'] + o['y1']) / 2, -T + .01, DARK if o.get('dark') else GLASS)

def op(x, y0, w, h, **k): return dict(x=x, w=w, y0=y0, y1=y0 + h, **k)

def trim(P, o, mat, c=.1, d=.05, sill=True, head=None, bars=(1, 1), curtain=None, z=-.09):
    """Casing, sash bars and sill of an opening; curtain: a colour drawn half across behind the pane."""
    x, w, y0, y1 = o['x'], o['w'], o['y0'], o['y1']; h = y1 - y0; my = (y0 + y1) / 2
    for s in (-1, 1): B(P, c, h + (c if y0 > .05 else 0), d, x + s * (w / 2 + c / 2), my + (0 if y0 > .05 else 0), d / 2 + .02, mat)
    B(P, w + 2 * c + .06, c * 1.3, d + .03, x, y1 + c * .65, d / 2 + .03, head or mat)
    if sill and y0 > .05: B(P, w + 2 * c + .12, .07, .15, x, y0 - .035, .06, head or mat)
    f = .055
    for s in (-1, 1): B(P, f, h, .06, x + s * (w / 2 - f / 2), my, z, mat)
    for y in (y0 + f / 2, y1 - f / 2): B(P, w, f, .06, x, y, z, mat)
    for i in range(1, bars[0] + 1): B(P, .035, h, .045, x - w / 2 + w * i / (bars[0] + 1), my, z, mat)
    for i in range(1, bars[1] + 1): B(P, w, .035, .045, x, y0 + h * i / (bars[1] + 1), z, mat)
    if curtain is not None:
        k = m('paint', curtain)
        for s in (-1, 1): B(P, w * .2, h - .1, .01, x + s * w * .38, my, -T + .025, k)
        B(P, w - .1, h * .16, .012, x, y1 - h * .1, -T + .03, k)

def door(P, x, w, h, mat, frame, leaves=2, glass=.5, panel=None, brass=0xb08d3c):
    """Door leaves with a pane over a panel, a casing and a transom. The opening is cut 2.6 m or so high."""
    lw = w / leaves; pm = panel or mat; z = -.07; k = m('glass', brass)
    for i in range(leaves):
        c = x - w / 2 + lw * (i + .5)
        for s in (-1, 1): B(P, .11, h, .05, c + s * (lw / 2 - .06), h / 2, z, mat)
        for y in (.13, h * (1 - glass) - .05, h - .06): B(P, lw - .1, .14 if y > .2 else .26, .05, c, y, z, mat)
        B(P, lw - .2, h * (1 - glass) - .3, .03, c, .1 + h * (1 - glass) / 2, z, pm)
        side = 1 if (leaves == 1 or i == 0) else -1
        kb.cyl(P, .016, .28, c + side * (lw / 2 - .07), 1.05, z + .07, k, verts=6)
        for y in (.93, 1.17): B(P, .02, .02, .06, c + side * (lw / 2 - .07), y, z + .045, k)
    B(P, w, .09, .1, x, h + .045, -.05, frame)

def cornice(P, x0, x1, y, mat, steps=((.10, .10), (.10, .2), (.07, .3)), dentil=None):
    c, w = (x0 + x1) / 2, x1 - x0
    for h, d in steps:
        B(P, w + d * .7, h, d, c, y + h / 2, d / 2, mat); y += h
    if dentil:
        n = int(w / dentil)
        for i in range(n): B(P, dentil * .5, .12, .1, x0 + (i + .5) * w / n, y - sum(s[0] for s in steps) - .06, .05, mat)

def awning(P, x, w, y, d, drop, a, b, n=None, valance=.22):
    """A canvas awning on its frame: stripes side by side, a scalloped edge."""
    n = n or max(3, round(w / .34)); l = math.hypot(d, drop); t = math.atan2(drop, d); s = w / n
    for i in range(n):
        c = x - w / 2 + s * (i + .5); k = a if i % 2 == 0 else b
        B(P, s, .018, l, c, y - drop / 2, d / 2, k, rx=t)
        B(P, s, valance, .012, c, y - drop - valance / 2, d, k); B(P, s * .6, .06, .012, c, y - drop - valance - .03, d, k)
    for e in (-1, 1):
        kb.prism(P, [(0, 0), (d, -drop), (0, -drop)], .012, a, kb.Frame(x + e * w / 2 + (.006 if e > 0 else .006), 0, -math.pi / 2, y))
        kb.cyl(P, .014, d, x + e * w / 2, y - drop, d / 2, DARK, verts=5, axis='z')

def canopy(P, x, w, y, d, roof, post, fascia, rafters=9):
    """A plank roof over the walk on brackets, clear below 2.7 m."""
    B(P, w, .05, d + .1, x, y, d / 2, roof, rx=.09); B(P, w + .04, .16, .05, x, y - .12, d, fascia)
    for i in range(rafters):
        c = x - w / 2 + .15 + i * (w - .3) / (rafters - 1)
        B(P, .06, .09, d, c, y - .08, d / 2, post, rx=.09)
        if i % 2 == 0: B(P, .07, .07, math.hypot(d * .75, .55), c, y - .38, d * .37, post, rx=-math.atan2(.55, d * .75)); B(P, .09, .8, .07, c, y - .42, .04, post)

# ---- SALOON: a false front of weathered boards between a livery stable and an assay office
P, H = 'SALOON', 6.56
boards, dk, cream = m('paint', 0x8d6a47), m('paint', 0x4b3121), m('paint', 0xd8c6a0); grey = m('paint', 0x857a6b); ochre = m('paint', 0xa8763c)
ops = [op(0, 0, 1.9, 2.55, dark=1), op(-3.1, .75, 1.9, 1.7), op(3.1, .75, 1.9, 1.7), op(-2.9, 3.75, 1.0, 1.35), op(0, 3.75, 1.0, 1.35), op(2.9, 3.75, 1.0, 1.35)]
left = [op(-8.1, 0, 2.9, 2.9, dark=1), op(-8.1, 3.6, .9, .9)]; right = [op(6.9, 0, 1.0, 2.5), op(9.0, .8, 1.7, 1.5)]
shell(P, -5.2, 5.2, H - .5, ops, boards); shell(P, -W / 2, -5.2, 4.9, left, grey); shell(P, 5.2, W / 2, 4.2, right, ochre)
B(P, 7.0, .5, T, 0, H - .25, -T / 2, boards); siding(P, -5.2, 5.2, .25, H - .5, ops, boards); siding(P, -3.5, 3.5, H - .5, H - .02, [], boards)
batten(P, -W / 2 + .03, -5.3, .2, 4.9, left, grey); siding(P, 5.3, W / 2, .25, 4.2, right, ochre, h=.17)
B(P, 10.4, .24, .06, 0, .12, .03, dk); B(P, 5.6, .22, .05, 8.1, .11, .03, dk)
for x in (-5.2, 5.2): B(P, .2, H - .5, .08, x, (H - .5) / 2, .04, cream)
cornice(P, -3.55, 3.55, H - .14, cream, ((.06, .14), (.08, .24))); [cornice(P, a, b, H - .62, cream, ((.06, .12), (.08, .2))) for a, b in ((-5.3, -3.5), (3.5, 5.3))]
cornice(P, -W / 2, -5.3, 4.86, dk, ((.1, .12),)); cornice(P, 5.3, W / 2, 4.12, cream, ((.06, .1), (.1, .22)), dentil=.3)
trim(P, ops[0], cream, sill=False, bars=(0, 0))
for o, c in zip(ops[1:], (0x7a2a24, 0x7a2a24, 0xe5dcc6, 0xe5dcc6, 0xe5dcc6)): trim(P, o, cream, bars=(1, 1), curtain=c)
for s in (-1, 1):                                                                 # the two swinging doors, louvred
    for e in (-1, 1): B(P, .08, 1.25, .045, s * .47 + e * .42, 1.15, -.05, dk)
    for y in (.56, 1.15, 1.74): B(P, .8, .09, .045, s * .47, y, -.05, dk)
    for k in range(9): B(P, .76, .045, .02, s * .47, .66 + k * .05 + (.09 if k > 8 else 0), -.05, boards, rx=.6); B(P, .76, .045, .02, s * .47, 1.24 + k * .05, -.05, boards, rx=.6)
canopy(P, 0, 10.0, 3.35, 1.7, boards, dk, cream)
trim(P, left[0], dk, c=.14, sill=False, bars=(0, 0))
for s in (-1, 1):                                                                 # the stable's plank doors with their crossed braces
    B(P, 1.42, 2.85, .05, -8.1 + s * .725, 1.43, -.05, m('paint', 0x6f4a32)); B(P, .1, 3.0, .03, -8.1 + s * .725, 1.43, -.015, dk, rz=s * .45); B(P, 1.42, .12, .03, -8.1 + s * .725, .2, -.015, dk); B(P, 1.42, .12, .03, -8.1 + s * .725, 2.7, -.015, dk)
trim(P, left[1], dk, bars=(0, 0)); B(P, .14, .14, 1.0, -8.1, 4.72, .45, dk); door(P, 6.9, 1.0, 2.15, dk, cream, leaves=1); trim(P, right[0], cream, sill=False, bars=(0, 0)); trim(P, right[1], cream, bars=(2, 1), curtain=0x3e5a4a)
back(P, H - .5)

# ---- DINER: a streamlined roadside diner, enamel panels and chrome
P, H = 'DINER', 7.94
cream, red, teal, tube = m('paint', 0xe9e0cb), m('paint', 0xa93128), m('paint', 0x2f7a78), m('bulb', 0xff6a5a); block = m('glass', 0x9fb4b4)
ops = [op(-1.2, 0, 1.9, 2.5), op(-6.6, 1.0, 7.4, 1.55), op(5.3, 1.0, 9.6, 1.55)] + [op(x, 4.3, 2.6, 1.3) for x in (-8.4, -4.9, 2.6, 5.9, 9.0)]
shell(P, -W / 2, W / 2, H, ops, cream)
for i in range(1, 12): [B(P, .02, y1 - y0, .012, -W / 2 + i * W / 12, (y0 + y1) / 2, .003, m('paint', 0xbdb39c)) for y0, y1 in ((3.3, H),)]
for a, b in cut(ops, -W / 2, W / 2, .2, .9): B(P, b - a, .8, .03, (a + b) / 2, .6, .015, red)
B(P, W, .2, .05, 0, .1, .025, DARK)
for y in (.98, .3):
    for a, b in cut([ops[0]], -W / 2, W / 2, y - .02, y + .02): B(P, b - a, .05, .06, (a + b) / 2, y - .03, .04, CHROME)
for k, y in enumerate((2.66, 2.84, 3.02)): B(P, W, .1, .1 + .04 * k, 0, y, .05, CHROME if k != 1 else red)
for k in range(3): B(P, W, .07, .05, 0, 6.9 + k * .24, .03, teal)
trim(P, ops[0], CHROME, c=.08, sill=False, bars=(0, 0)); door(P, -1.2, 1.9, 2.15, CHROME, CHROME, glass=.72, panel=red)
for o, n in ((ops[1], 5), (ops[2], 7)): trim(P, o, CHROME, c=.05, sill=False, bars=(n, 0)); B(P, o['w'] - .1, .34, .012, o['x'], 2.38, -T + .03, m('paint', 0xe7dcc0))
for o in ops[3:]:                                                                 # upstairs, glass block with a chrome edge
    trim(P, o, CHROME, c=.06, d=.03, sill=False, bars=(12, 5))
for x in (-6.6, 5.3): awning(P, x, 7.8 if x < 0 else 10.0, 3.0, 1.15, .42, red, cream, n=22 if x < 0 else 28)
for i in range(6):                                                                # glass block either side of the pylon
    for s in (-1, 1): [B(P, .19, .19, .05, -1.2 + s * (1.75 + .2 * j), 3.6 + i * .2, .02, block) for j in range(3)]
B(P, 2.6, 4.7, .22, -1.2, 5.55, .11, red); B(P, 1.9, 4.95, .34, -1.2, 5.65, .17, cream)   # the pylon with its fins, standing over the parapet
for s in (-1, 0, 1): B(P, .07, 4.4, .16, -1.2 + s * .55, 5.95, .42, CHROME)
for s in (-1, 1): kb.cyl(P, .022, 4.3, -1.2 + s * 1.12, 5.5, .26, tube, verts=6)
kb.cyl(P, .022, 7.0, 6.4, 6.55, .1, tube, verts=6, axis='x'); kb.cyl(P, .022, 5.6, -7.2, 6.55, .1, tube, verts=6, axis='x')
cornice(P, -W / 2, W / 2, H - .12, CHROME, ((.12, .12),)); back(P, H)

# ---- HOTEL: three storeys of red brick over a stone ground floor
P, H = 'HOTEL', 9.31
brick, stone, green, iron = m('brick', 0xa2604a), m('stucco', 0xc9bda6), m('paint', 0x2f4336), m('paint', 0x1f2225); sash = m('paint', 0xe4dcc8)
xs = [-9.2, -6.6, -4.0, -1.35, 1.35, 4.0, 6.6, 9.2]
up = [op(x, y, 1.05, 1.65) for y in (3.95, 6.45) for x in xs]
ops = [op(0, 0, 2.2, 2.75)] + [op(x, .75, 3.0, 1.95) for x in (-8.4, -4.4, 4.4, 8.4)] + up
shell(P, -W / 2, W / 2, H, ops, brick)
for y in range(6):                                                                # coursed stone round the ground floor
    for a, b in cut(ops, -W / 2, W / 2, .02 + y * .5, .5 + y * .5): B(P, b - a, .47, .05, (a + b) / 2, .25 + y * .5, .025, stone)
B(P, W + .1, .22, .2, 0, 3.12, .1, stone); B(P, W, .1, .08, 0, 5.95, .04, stone)
for x in (-W / 2 + .22, W / 2 - .22):
    for k in range(9): B(P, .44 if k % 2 else .3, .34, .05, x + (0 if k % 2 else (-.07 if x < 0 else .07)), 3.5 + k * .62, .025, stone)
for o in up:
    trim(P, o, sash, c=.06, d=.03, bars=(0, 1), sill=False, curtain=0xd9d0bb if o['x'] * 7 % 3 < 1.6 else 0x7f4a44); x = o['x']
    B(P, 1.35, .13, .16, x, o['y0'] - .06, .06, stone); kb.prism(P, [(x - .75, o['y1'] + .06), (x + .75, o['y1'] + .06), (x + .84, o['y1'] + .36), (x - .84, o['y1'] + .36)], .06, stone); B(P, .2, .4, .1, x, o['y1'] + .22, .05, stone)
for x in (-6.6, 6.6):                                                             # iron balconies on the second floor
    B(P, 1.7, .06, .55, x, 3.8, .28, iron); B(P, 1.7, .04, .04, x, 4.72, .53, iron)
    for i in range(12): B(P, .02, .9, .02, x - .83 + i * 1.66 / 11, 4.27, .53, iron)
    for s in (-1, 1): B(P, .04, .04, .53, x + s * .83, 4.72, .27, iron)
trim(P, ops[0], green, c=.1, sill=False, bars=(0, 0)); door(P, 0, 2.2, 2.2, green, green, glass=.62)
for o in ops[1:5]: trim(P, o, green, bars=(2, 0), c=.08); B(P, o['w'], .4, .012, o['x'], 2.45, -T + .03, m('paint', 0x6e2b2b))
B(P, 4.4, .16, 1.6, 0, 3.0, .8, green); B(P, 4.4, .06, 1.6, 0, 2.89, .8, m('glass', 0xb08d3c))
for s in (-1, 1): B(P, .03, .03, 1.75, s * 2.0, 3.55, .75, iron, rx=.62)
cornice(P, -W / 2, W / 2, H - .5, stone, ((.12, .14), (.16, .3), (.1, .5), (.12, .56)), dentil=.36); back(P, H)

# ---- GENERAL STORE: green clapboard, cream trim, two show windows
P, H = 'GENERAL STORE', 6.56
gr, cr, dg = m('paint', 0x4d6b50), m('paint', 0xe6dcc2), m('paint', 0x2c4032)
ops = [op(0, 0, 1.9, 2.6), op(-3.9, .65, 4.0, 1.95), op(3.9, .65, 4.0, 1.95), op(-8.7, .85, 1.3, 1.6), op(8.7, .85, 1.3, 1.6)] + [op(x, 3.95, .95, 1.3) for x in (-8.7, -4.5, -1.5, 1.5, 4.5, 8.7)]
shell(P, -W / 2, W / 2, H - .35, ops, gr); B(P, 13.0, .35, T, 0, H - .18, -T / 2, gr)
siding(P, -W / 2 + .1, -6.5, .25, H - .35, ops, gr); siding(P, 6.5, W / 2 - .1, .25, H - .35, ops, gr); siding(P, -6.5, 6.5, 2.75, H - .02, ops, gr)
for x in (-W / 2 + .1, -6.5, 6.5, W / 2 - .1): B(P, .2, H - .35, .07, x, (H - .35) / 2, .035, cr)
B(P, W, .24, .06, 0, .12, .03, dg)
for o in ops[1:3]:                                                                # panelled stall risers, slim columns
    trim(P, o, cr, bars=(3, 0), c=.12)
    for i in range(4): B(P, .85, .36, .03, o['x'] - 1.5 + i, .42, .035, dg)
trim(P, ops[0], cr, sill=False, bars=(0, 0)); door(P, 0, 1.9, 2.15, dg, cr, glass=.6)
for o, c in zip(ops[3:], (0xcdbf9f,) * 8): trim(P, o, cr, bars=(1, 1), curtain=c)
for o in (ops[3], ops[4]): [B(P, .42, 1.6, .05, o['x'] + s * .95, 1.65, .05, dg) for s in (-1, 1)]
cornice(P, -W / 2, -6.5, H - .45, cr, ((.08, .12), (.1, .26)), dentil=.3); cornice(P, 6.5, W / 2, H - .45, cr, ((.08, .12), (.1, .26)), dentil=.3); cornice(P, -6.6, 6.6, H - .16, cr, ((.08, .16), (.1, .32)), dentil=.3)
awning(P, 0, 12.6, 3.45, 1.5, .55, gr, cr, n=30)
goods = m('paint', 0x8a6238)
for x, r in ((-6.0, .28), (-5.35, .28), (5.6, .28)):                              # barrels and a crate by the wall
    kb.cyl(P, r, .42, x, .21, .36, goods, verts=12, r2=r * 1.12); kb.cyl(P, r * 1.12, .42, x, .63, .36, goods, verts=12, r2=r); [kb.cyl(P, r * 1.13, .04, x, y, .36, DARK, verts=12) for y in (.24, .6)]
for k in range(4): B(P, .8, .13, .02, 6.35, .09 + k * .16, .62, goods); B(P, .02, .13, .5, 6.76, .09 + k * .16, .36, goods); B(P, .02, .13, .5, 5.94, .09 + k * .16, .36, goods)
back(P, H - .35)

# ---- BANK: limestone, four half columns under a pediment
P, H = 'BANK', 7.94
lime, pale, bronze = m('stucco', 0xcfc6b3), m('stucco', 0xddd5c3), m('paint', 0x5a4327)
ops = [op(0, 0, 2.4, 3.4)] + [op(x, 1.3, 1.5, 3.3) for x in (-8.9, -6.2, 6.2, 8.9)] + [op(x, 1.3, 1.5, 3.3) for x in (-2.85, 2.85)]
shell(P, -W / 2, W / 2, H - .7, ops, lime)
for y in range(11):                                                               # blocks with sunk joints, 0.6 m a course
    for a, b in cut(ops, -W / 2, W / 2, .62 + y * .56, 1.14 + y * .56):
        n = max(1, round((b - a) / 1.15)); s = (b - a) / n; o = (y % 2) * .5
        if abs((a + b) / 2) > 4.4 or y > 8: [B(P, s - .025, .535, .035, a + s * (i + .5), .88 + y * .56, .017, lime) for i in range(n)]
for a, b in cut(ops, -W / 2, W / 2, .1, .5): B(P, b - a, .6, .16, (a + b) / 2, .3, .08, pale)
for x in (-4.2, -1.65, 1.65, 4.2):
    B(P, .82, .22, .5, x, .71, .28, pale); kb.cyl(P, .36, .12, x, .88, .26, pale, verts=16); kb.cyl(P, .31, 4.5, x, 3.18, .24, pale, verts=16, r2=.26)
    kb.cyl(P, .27, .16, x, 5.5, .24, pale, verts=16, r2=.38); B(P, .84, .14, .56, x, 5.65, .26, pale)
B(P, 9.9, .62, .5, 0, 6.03, .25, pale); B(P, 9.9, .08, .56, 0, 6.05, .28, lime); cornice(P, -4.95, 4.95, 6.34, pale, ((.08, .54), (.1, .68)), dentil=.32)
kb.prism(P, [(-4.7, 6.52), (4.7, 6.52), (0, H - .12)], .42, lime); a = math.atan2(H - .12 - 6.52, 4.7); l = math.hypot(H - .12 - 6.52, 4.7) + .3
for s in (-1, 1): B(P, l, .16, .7, s * 2.4, (6.52 + H - .12) / 2 + .07, .35, pale, rz=-s * a)
for a0, b0 in ((-W / 2, -5.1), (5.1, W / 2)): cornice(P, a0, b0, H - 1.05, pale, ((.12, .12), (.12, .26), (.1, .4)), dentil=.32)
for o in ops[1:]:
    trim(P, o, bronze, c=.0001, d=.02, bars=(2, 4), sill=False); B(P, 1.9, .14, .22, o['x'], 1.2, .1, pale); B(P, 1.9, .2, .1, o['x'], 4.75, .05, pale)
    for s in (-1, 1): B(P, .14, 3.4, .07, o['x'] + s * .85, 2.95, .035, pale)
trim(P, ops[0], pale, c=.2, d=.1, sill=False, bars=(0, 0)); door(P, 0, 2.4, 2.5, bronze, bronze, glass=.35)
for i in range(5): B(P, .04, .8, .04, -.96 + i * .48, 2.98, -.09, bronze)
back(P, H - .7)

# ---- THEATRE (it looks north, in its own shade all day in winter: a deep plum was black there): a movie palace, stepped plaster, gilt ribs, a marquee with its bulbs
P, H = 'THEATRE', 9.31
plum, deep, gilt, black, bulb = m('stucco', 0xb592a6), m('stucco', 0x856a86), m('glass', 0xc29a45), m('paint', 0x1c1a20), m('bulb', 0xffe0a0); cream = m('paint', 0xefe6d0)
ops = [op(x, 0, 1.9, 2.55) for x in (-3.4, 3.4)] + [op(x, .7, 1.1, 1.65) for x in (-9.4, -7.4, 7.4, 9.4)]
shell(P, -W / 2, W / 2, H - 1.5, ops, plum)
for w, h, d in ((13.0, H - 1.0, .1), (9.4, H - .5, .2), (5.6, H, .32)): B(P, w, h - 3.3, d, 0, 3.3 + (h - 3.3) / 2, d / 2, plum if w != 9.4 else deep)
for i in range(7): B(P, .12, H - 3.6 - abs(i - 3) * .16, .12, -1.8 + i * .6, 3.5 + (H - 3.6 - abs(i - 3) * .16) / 2, .38, gilt)
for s in (-1, 1):
    for k in range(4): B(P, .09, 3.9 - k * .28, .1, s * (3.3 + k * .38), 3.4 + (3.9 - k * .28) / 2, .24, gilt)
    for k in range(3): B(P, 3.2, .1, .06, s * 8.9, 4.6 + k * .9, .03, deep); B(P, 3.2, .04, .07, s * 8.9, 4.68 + k * .9, .035, gilt)
    cornice(P, *((-W / 2, -6.5) if s < 0 else (6.5, W / 2)), H - 1.55, deep, ((.12, .1), (.1, .18)))
B(P, W, .55, .05, 0, .28, .02, black)
B(P, 12.0, .95, 2.1, 0, 3.25, 1.05, black)                                         # the marquee: a black box, white letter boards, rows of bulbs
B(P, 11.6, .62, .03, 0, 3.27, 2.11, cream); [B(P, .03, .62, 1.8, s * 6.01, 3.27, 1.05, cream) for s in (-1, 1)]
for y in (2.85, 3.68):
    for i in range(34): kb.cyl(P, .035, .05, -5.8 + i * 11.6 / 33, y, 2.13, bulb, verts=5, axis='z')
    B(P, 12.1, .05, .06, 0, y + (.09 if y > 3 else -.09), 2.1, gilt)
for i in range(9):
    for j in range(3): kb.cyl(P, .05, .02, -5.2 + i * 1.3, 2.765, .4 + j * .6, bulb, verts=6)
for o in ops[:2]: trim(P, o, gilt, c=.08, sill=False, bars=(0, 0)); door(P, o['x'], 1.9, 2.15, m('paint', 0x6e2030), gilt, glass=.7)
for o in ops[2:]: trim(P, o, gilt, c=.07, sill=False, bars=(0, 0)); B(P, .9, 1.4, .012, o['x'], 1.52, -.1, m('paint', (0x2f5d73, 0xa9552f, 0x3b5a3a, 0x7b2f44)[int(o['x'] + 10) % 4])); B(P, .9, .25, .014, o['x'], 1.0, -.098, cream)
B(P, 1.7, 1.0, .7, 0, .5, .36, m('paint', 0x6e2030)); B(P, 1.6, 1.15, .6, 0, 1.58, .32, GLASS); B(P, 1.8, .24, .8, 0, 2.26, .4, gilt)   # the ticket booth
for x in (-.85, -.3, .3, .85): B(P, .05, 1.2, .05, x, 1.58, .66, gilt)
back(P, H - 1.5)

# ---- POST OFFICE: buff brick with stone corners and arched windows
P, H = 'POST OFFICE', 6.56
buff, stone, blue, white = m('brick', 0xc49a74), m('stucco', 0xd8cfbd), m('paint', 0x27415f), m('paint', 0xe9e4d6)
ops = [op(0, 0, 2.0, 2.6)] + [op(x, .95, 1.5, 2.1) for x in (-9.0, -6.3, -3.6, 3.6, 6.3, 9.0)]
shell(P, -W / 2, W / 2, H, ops, buff)
[B(P, b - a, .7, .06, (a + b) / 2, .35, .03, stone) for a, b in cut(ops, -W / 2, W / 2, .05, .6)]
for x in (-W / 2 + .25, W / 2 - .25, -2.1, 2.1):
    for k in range(12): B(P, .5 if k % 2 else .34, .36, .05, x, .92 + k * .42, .025, stone)
for o in ops[1:]:
    x = o['x']; trim(P, o, white, c=.05, d=.03, bars=(1, 2), sill=False, curtain=None); B(P, 1.9, .14, .2, x, .87, .08, stone)
    for i in range(9):                                                            # the arch over it, stone by stone, a panel inside
        a = math.pi * (i + .5) / 9; B(P, .2, .27, .07, x - math.cos(a) * .88, 3.1 + math.sin(a) * .88, .035, stone, rz=math.pi / 2 - a)
    kb.prism(P, [(x - math.cos(math.pi * i / 10) * .74, 3.08 + math.sin(math.pi * i / 10) * .74) for i in range(11)], .02, white)
kb.prism(P, [(-1.75, 3.45), (1.75, 3.45), (0, 4.35)], .3, stone); B(P, 3.6, .22, .36, 0, 3.36, .18, stone)
for s in (-1, 1): B(P, .3, 3.2, .2, s * 1.4, 1.65, .1, stone)
trim(P, ops[0], white, sill=False, bars=(0, 0)); door(P, 0, 2.0, 2.15, blue, white, glass=.55)
B(P, W, .16, .1, 0, 4.72, .05, stone); cornice(P, -W / 2, W / 2, H - .42, stone, ((.1, .14), (.14, .3), (.1, .42)), dentil=.34)
kb.cyl(P, .035, 2.4, -2.8, 4.75, .85, white, verts=8, axis='z'); B(P, .5, 1.0, .4, 2.9, .75, .28, blue); kb.cyl(P, .25, .4, 2.9, 1.25, .28, blue, verts=14, axis='z'); B(P, .36, .05, .02, 2.9, 1.18, .49, white)   # the flag's pole, a letter box
back(P, H)

# ---- BAKERY: warm plaster under a strip of roof tiles, shutters, a striped awning
P, H = 'BAKERY', 7.94
warm, base, sh, cr, tile = m('stucco', 0xdcae72), m('stucco', 0xa9805a), m('paint', 0x4f7468), m('paint', 0xf0e6d0), m('paint', 0xab5a3c); wood = m('paint', 0x7a4e2e); rust = m('paint', 0xc0662f)
ops = [op(-2.2, 0, 1.2, 2.5), op(2.2, .7, 5.6, 1.9), op(-7.5, .7, 4.4, 1.9)] + [op(x, 4.35, 1.05, 1.6) for x in (-8.6, -5.0, -1.4, 2.2, 5.8, 9.2)] + [op(8.6, .9, 1.4, 1.6)]
shell(P, -W / 2, W / 2, H - .5, ops, warm)
for a, b in cut(ops, -W / 2, W / 2, .05, .55): B(P, b - a, .6, .05, (a + b) / 2, .3, .025, base)
for o in ops[1:3]: trim(P, o, wood, bars=(3, 0), c=.12); B(P, o['w'] - .2, .06, .1, o['x'], 1.25, -T + .06, wood); [kb.cyl(P, .1, .3, o['x'] - o['w'] / 2 + .4 + i * .42, 1.36, -T + .08, m('paint', 0xb87a3a if i % 3 else 0x8f5524), verts=7, axis='x') for i in range(int((o['w'] - .6) / .42))]
trim(P, ops[0], wood, sill=False, bars=(0, 0)); door(P, -2.2, 1.2, 2.1, wood, wood, leaves=1, glass=.6); trim(P, ops[-1], wood, bars=(1, 1), curtain=0xf0e6d0)
for o in ops[3:-1]:
    trim(P, o, cr, bars=(1, 2), c=.07, curtain=0xf3ecdc); x = o['x']
    for s in (-1, 1):
        B(P, .52, 1.7, .04, x + s * .88, 5.15, .05, sh); [B(P, .42, .05, .02, x + s * .88, 4.48 + k * .165, .075, sh, rx=.5) for k in range(9)]
    B(P, 1.2, .2, .22, x, 4.15, .14, wood); [B(P, .22, .16 + .05 * (k % 2), .2, x - .48 + k * .24, 4.3, .15, m('paint', (0x4b6b3a, 0xb0413a, 0x55783f)[k % 3]), ry=k) for k in range(5)]
B(P, W, .12, .08, 0, 3.75, .04, base)
for i in range(74): kb.cyl(P, .095, .95, -W / 2 + .15 + i * (W - .3) / 73, H - .32, .28, tile, verts=6, axis='z')        # barrel tiles on the edge, sloping
for o in kb._parts[P][-74:]: o.rotation_euler[0] += math.radians(24)
B(P, W, .05, .9, 0, H - .42, .26, wood, rx=.42); [B(P, .09, .12, .6, -W / 2 + .4 + i * (W - .8) / 15, H - .62, .28, wood) for i in range(16)]
awning(P, 2.2, 6.4, 3.45, 1.3, .55, rust, cr, n=18); awning(P, -7.5, 5.2, 3.45, 1.3, .55, rust, cr, n=15)
back(P, H - .5)

import bpy, bmesh, json, struct
def bare(o):
    """What nobody can see: faces laid against the wall, and those inside the flat."""
    bpy.context.view_layer.update(); M = o.matrix_world; R = M.to_3x3().inverted().transposed(); bm = bmesh.new(); bm.from_mesh(o.data); gone = []
    for f in bm.faces:
        n = (R @ f.normal).normalized(); c = M @ f.calc_center_median(); nz, z = -n.y, -c.y
        if (nz < -.99 and -T - .02 < z < .3) or (nz > .99 and z < -T - .02 and o.data.materials[0] is not PLY) or (n.z < -.99 and c.z < .012): gone.append(f)
    bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free()
for objs in kb._parts.values():
    for o in objs: bare(o)

def pack(path):
    """The exporter writes 32 bytes a corner; here 12, alike corners once, no uv: the game lays the surfaces at real size itself."""
    d = open(path, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; J = json.loads(d[20:20 + n]); D = d[28 + n:]; out, views, acc = bytearray(), [], []
    fmt = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
    def read(i, k):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; return struct.unpack_from('<%d%s' % (a['count'] * k, fmt[a['componentType']]), D, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    def put(f, vals, comp, typ, count, target, stride=None, **more):
        out.extend(b'\0' * (-len(out) % 4)); at = len(out); out.extend(struct.pack('<%d%s' % (len(vals), f), *vals))
        views.append({'buffer': 0, 'byteOffset': at, 'byteLength': len(out) - at, 'target': target, **({'byteStride': stride} if stride else {})}); acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': count, 'type': typ, **more}); return len(acc) - 1
    for me in J['meshes']:
        nd = [q for q in J['nodes'] if q.get('mesh') == J['meshes'].index(me)]
        assert len(me['primitives']) == 1 and len(nd) == 1 and not any(k in nd[0] for k in ('translation', 'rotation', 'scale')), me['name']
        p = me['primitives'][0]; P, N, I = read(p['attributes']['POSITION'], 3), read(p['attributes']['NORMAL'], 3), read(p['indices'], 1)
        lo = [min(P[k::3]) for k in range(3)]; hi = [max(P[k::3]) for k in range(3)]; mid = [(a + b) / 2 for a, b in zip(lo, hi)]; ext = max(b - a for a, b in zip(lo, hi)) / 2
        known, V, X = {}, [], []
        for i in I:
            key = (*[round((P[i * 3 + k] - mid[k]) / ext * 32767) for k in range(3)], 0, *[round(N[i * 3 + k] * 127) for k in range(3)], 0); at = known.get(key)
            if at is None: at = known[key] = len(V); V.append(key)
            X.append(at)
        q = [w for v in V for w in v[:4]]; c = len(V)
        p['attributes'] = {'POSITION': put('h', q, 5122, 'VEC3', c, 34962, 8, normalized=True, min=[min(q[k::4]) for k in range(3)], max=[max(q[k::4]) for k in range(3)]), 'NORMAL': put('b', [w for v in V for w in v[4:]], 5120, 'VEC3', c, 34962, 4, normalized=True)}
        p['indices'] = put('H' if c < 65536 else 'I', X, 5123 if c < 65536 else 5125, 'SCALAR', len(X), 34963); nd[0]['translation'] = mid; nd[0]['scale'] = [ext] * 3
    J.update(accessors=acc, bufferViews=views, extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization']); out.extend(b'\0' * (-len(out) % 4)); J['buffers'] = [{'byteLength': len(out)}]
    J['materials'] = [{'name': q['name']} for q in J['materials']]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)

out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'setfronts.glb'))
print('TRIS', {p: sum(len(q.data.polygons) and sum(len(f.vertices) - 2 for f in q.data.polygons) for q in o) for p, o in kb._parts.items()})
kb.finish(out, meta={'prop': 'la_set_fronts', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
fp = out.replace('.glb', '.footprint.json')                                       # (js/solid.js goes by the shape itself)
if os.path.exists(fp):
    os.remove(fp)
pack(out); print('BYTES', os.path.getsize(out))
