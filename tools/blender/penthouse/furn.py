# The penthouse's furniture, shared by its rooms (tools/blender/penthouse/salon.py, upper.py, main.py). Each piece faces +z before it is turned.
# floor(part, y): what is made after it belongs to that node and stands on the floor at height y.
# Original work, CC0. Real sizes (est. from common furniture).
from plib import *
import functools
from mathutils import Matrix, Vector
S, Y, _in = 'salon', 0, False
def floor(part, y=0):
    global S, Y
    S, Y = part, y
def stands(f):
    """Made on the floor given by floor()."""
    @functools.wraps(f)
    def g(*a, **o):
        global _in
        if not Y or _in: return f(*a, **o)   # (a piece made of others is lifted once)
        _in = True
        try:
            with Put(0, Y, 0): return f(*a, **o)
        finally: _in = False
    return g
def lean(o, deg, y=0, z=0):
    """Turn a piece back about the x-axis through (y, z)."""
    A = Vector(kb._g2b(0, y, z)); M4 = Matrix.Translation(A) @ Matrix.Rotation(math.radians(deg), 4, 'X') @ Matrix.Translation(-A)
    bpy.context.view_layer.update(); o.data.transform(M4 @ o.matrix_world); o.matrix_world = Matrix.Identity(4); return o
@stands
def sofa(x, z, yaw, l=2.6, pillows=()):
    with Put(x, 0, z, yaw):
        slab(S, -l / 2 + .06, l / 2 - .06, .1, .17, -.4, .42, 'walnut')
        for a in (-1, 1):
            for b in (-.36, .38): slab(S, a * (l / 2 - .12) - .03, a * (l / 2 - .12) + .03, 0, .1, b - .03, b + .03, 'black')
            pad(S, *sorted((a * l / 2, a * (l / 2 - .17))), .15, .64, -.46, .47, 'linen', .05)
        pad(S, -l / 2 + .02, l / 2 - .02, .15, .82, -.47, -.28, 'linen', .06); pad(S, -l / 2 + .16, l / 2 - .16, .15, .3, -.3, .46, 'linen', .03)
        n = 3 if l < 2.9 else 4; w = (l - .36) / n
        for i in range(n): u = -l / 2 + .18 + i * w; pad(S, u + .005, u + w - .005, .29, .45, -.24, .48, 'linen', .05); lean(pad(S, u + .01, u + w - .01, .44, .86, -.3, -.14, 'linen', .07), 9, .44, -.22)
        for px, k in pillows: lean(pad(S, px - .22, px + .22, .46, .88, -.12, .02, k, .065), 20, .46, -.05)
@stands
def club(x, z, yaw):
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            for b in (-.3, .3): slab(S, a * .32 - .02, a * .32 + .02, 0, .12, b - .02, b + .02, 'black')
            pad(S, *sorted((a * .41, a * .28)), .12, .6, -.4, .4, 'cognac', .055)
        pad(S, -.4, .4, .12, .84, -.42, -.24, 'cognac', .07); pad(S, -.29, .29, .12, .3, -.26, .4, 'cognac', .03); pad(S, -.285, .285, .29, .45, -.24, .42, 'cognac', .06)
@stands
def table(x, z, yaw, w, d, h, top='viola', leg='walnut'):
    with Put(x, 0, z, yaw):
        slab(S, -w / 2, w / 2, h - .045, h, -d / 2, d / 2, top); slab(S, -w / 2 + .05, w / 2 - .05, .1, .125, -d / 2 + .05, d / 2 - .05, leg)
        for a in (-1, 1):
            for b in (-1, 1): slab(S, a * (w / 2 - .06) - .03, a * (w / 2 - .06) + .03, 0, h - .045, b * (d / 2 - .06) - .03, b * (d / 2 - .06) + .03, leg)
@stands
def vase(x, y, z, k='greyglass', r=.07, h=.2):
    turned(S, ((r * .5, y), (r, y + h * .3), (r * .9, y + h * .7), (r * .6, y + h), (r * .5, y + h), (r * .7, y + h * .6), (.001, y + h * .2)), x, z, k, 16)
@stands
def stoolround(x, z, r=.22, h=.46, k='bronze'):
    turned(S, ((r * .75, 0), (r * .8, .02), (r * .55, h * .5), (r * .95, h - .03), (r, h), (.001, h)), x, z, k, 24)
@stands
def rug(x0, x1, z0, z1, k): slab(S, x0, x1, .001, .014, z0, z1, k); slab(S, x0 + .12, x1 - .12, .0145, .0155, z0 + .12, z1 - .12, 'rugline'); slab(S, x0 + .16, x1 - .16, .016, .0165, z0 + .16, z1 - .16, k)
@stands
def chair(P, x, z, yaw, k='cognac'):
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            slab(P, a * .19 - .018, a * .19 + .018, 0, .45, .16, .196, 'walnut'); bar(P, (a * .19, 0, -.22), (a * .19, .47, -.19), .036, 'walnut')
        slab(P, -.21, .21, .4, .45, -.2, .2, 'walnut'); pad(P, -.23, .23, .44, .5, -.21, .24, k, .025); lean(pad(P, -.225, .225, .47, .95, -.235, -.18, k, .025), 8, .47, -.2)
@stands
def plant(x, z, h=1.3):
    turned(S, ((.15, 0), (.19, .1), (.21, .34), (.215, .42), (.19, .42), (.001, .38)), x, z, 'potgrey', 20)
    for i in range(26):
        a = math.radians(i * 137.5); u = math.radians(28 + (i * 37) % 58); l = (h - .42) * (.65 + .35 * ((i * 13) % 10) / 10); V, F = [], []; n = 5; px = py = 0; e = u
        for j in range(n + 1):
            t = j / n; q = .06 * math.sin(math.pi * min(1, t * .9 + .1)) + .004; X, Y, Z = x + math.cos(a) * px, .38 + py, z + math.sin(a) * px
            V += [(X - math.sin(a) * q, Y + q * .2, Z + math.cos(a) * q), (X + math.sin(a) * q, Y + q * .2, Z - math.cos(a) * q), (X, Y - q * .2, Z)]; px += l / n * math.cos(e); py += l / n * math.sin(e); e -= .19
        for j in range(n):
            for k in range(3): F.append((j * 3 + k, j * 3 + (k + 1) % 3, j * 3 + 3 + (k + 1) % 3, j * 3 + 3 + k))
        mesh(S, V, F + [(0, 1, 2), (n * 3, n * 3 + 1, n * 3 + 2)], 'palmleaf')
@stands
def ringlight(x, z, y, h, r):
    """The lamps' one family (real.py ringlamp) for the rooms without baked light: a ring of light on edge, a slim stem, a stone foot. y: what it stands on."""
    cy = y + h - r; P = lambda q: [(x + math.cos(math.tau * i / 36) * q, cy + math.sin(math.tau * i / 36) * q, z) for i in range(37)]
    cyl(S, r * .62, y, y + .024, x, z, 'viola', 28); cyl(S, .008, y + .02, cy - r, x, z, 'bronze', 8); tube(S, P(r), .013, 'bronze', 8); tube(S, P(r - .009), .0105, 'bulb', 8)
def lampstand(x, z): ringlight(x, z, 0, 1.65, .24)
def curtain(P, ax, at, a, b, y0, y1, k='curtain'):
    n = max(6, round((b - a) / .045)); V, F = [], []
    for i in range(n + 1):
        u = a + (b - a) * i / n; w = .055 * math.sin(i * 1.25) + .012 * math.sin(i * .7)
        for y, q in ((y0, 1.15), (y1, .8)):
            for s in (-.004, .004): V.append((u, y, at + w * q + s) if ax == 'x' else (at + w * q + s, y, u))
    for i in range(n):
        p, q = i * 4, i * 4 + 4; F += [(p, q, q + 2, p + 2), (p + 1, p + 3, q + 3, q + 1), (p, p + 1, q + 1, q), (p + 2, q + 2, q + 3, p + 3)]
    mesh(P, V, F + [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)], k)
BOOK = ('bookred', 'bookblue', 'bookgreen', 'booktan', 'bookgrey', 'bookcream', 'booktan', 'bookcream')
def bookcase(P, y, h, z0, z1, x=14.55, deep=.36, low=.78):
    n = max(1, round((z1 - z0) / .98)); w = (z1 - z0) / n
    slab(P, x + deep - .02, x + deep, y, y + h, z0, z1, 'walnut'); slab(P, x - .03, x + deep, y, y + .09, z0, z1, 'walnut'); slab(P, x - .04, x + deep, y + h - .12, y + h, z0, z1, 'walnut'); slab(P, x - .05, x + deep, y + low, y + low + .04, z0, z1, 'walnut')
    for i in range(n + 1): slab(P, x - .02, x + deep - .02, y + .09, y + h - .12, z0 + i * w - .025, z0 + i * w + .025, 'walnut')
    for i in range(n):
        for a in (0, .5): slab(P, x - .015, x + .01, y + .11, y + low - .02, z0 + (i + a) * w + .03, z0 + (i + a + .5) * w - .03, 'walnut'); slab(P, x - .035, x - .015, y + low - .2, y + low - .08, z0 + (i + .5) * w + (.05 if a else -.06), z0 + (i + .5) * w + (.06 if a else -.05), 'brass')
        rows = int((h - low - .2) / .36); g = (h - low - .16) / rows
        for r in range(rows):
            yy = y + low + .04 + r * g; r and slab(P, x + .01, x + deep - .02, yy - .025, yy, z0 + i * w + .025, z0 + (i + 1) * w - .025, 'walnut'); u = z0 + i * w + .035; k = i * 11 + r * 5
            while u < z0 + (i + 1) * w - .1:
                if k % 9 == 7: u += .09; k += 1; continue
                bw = .07 + (k * 7 % 5) * .022; bh = g - .06 - (k * 5 % 4) * .025; slab(P, x + .05 + (k * 3 % 3) * .012, x + deep - .06, yy, yy + bh, u, min(u + bw, z0 + (i + 1) * w - .04), BOOK[k % 8]); u += bw + .003; k += 1
def painting(P, x, y, w, h, k):
    slab(P, x - w / 2, x + w / 2, y - h / 2, y + h / 2, .3, .335, 'walnut'); slab(P, x - w / 2 + .04, x + w / 2 - .04, y - h / 2 + .04, y + h / 2 - .04, .335, .34, 'ivory'); slab(P, x - w / 2 + .12, x + w / 2 - .12, y - h / 2 + .12, y + h / 2 - .12, .34, .343, k)
# --- walls, and what the other rooms need (upper.py, main.py); floor() says where ---
def side(ax, at, a, b, y0, y1, t0, t1, k):
    """A box on a wall line along ax ('x' or 'z') at `at`: a to b along it, t0 to t1 across it."""
    return slab(S, *((a, b, y0, y1, at + t0, at + t1) if ax == 'x' else (at + t0, at + t1, y0, y1, a, b)), k)
@stands
def wall(ax, at, a, b, doors=(), h=3.4, t=.12, k='plaster', skirt=True, base=0):
    """A partition with doorways (from, to[, 'open' without a leaf]), 2.2 m high, walnut frames, the leaf of a pocket door showing 9 cm at its first side."""
    # (one body on a grid of its doors' edges, or light comes through hairlines where boxes meet)
    D = sorted(doors); X = [a] + [e for d in D for e in d[:2]] + [b]; Yy = [base, 2.2, h] if D else [base, h]; n, m = len(X), len(Yy)
    solid = lambda i, j: 0 <= i < n - 1 and 0 <= j < m - 1 and not (D and i % 2 == 1 and j == 0); at3 = lambda u, y, q: (u, y, at + q * t / 2) if ax == 'x' else (at + q * t / 2, y, u)
    V = [at3(u, y, q) for q in (-1, 1) for y in Yy for u in X]; I = lambda i, j, q: q * n * m + j * n + i; F_ = []
    for i in range(n - 1):
        for j in range(m - 1):
            if not solid(i, j): continue
            for q in (0, 1): F_.append((I(i, j, q), I(i + 1, j, q), I(i + 1, j + 1, q), I(i, j + 1, q)))
            for di, dj, p, r in ((-1, 0, (i, j), (i, j + 1)), (1, 0, (i + 1, j), (i + 1, j + 1)), (0, -1, (i, j), (i + 1, j)), (0, 1, (i, j + 1), (i + 1, j + 1))):
                if not solid(i + di, j + dj): F_.append((I(*p, 0), I(*r, 0), I(*r, 1), I(*p, 1)))
    mesh(S, V, F_, k)
    for d in D:
        for e in (d[0], d[1] - .04): side(ax, at, e, e + .04, 0, 2.2, -t / 2 - .015, t / 2 + .015, 'walnut')
        side(ax, at, d[0] + .04, d[1] - .04, 2.16, 2.2, -t / 2 - .015, t / 2 + .015, 'walnut')
        if len(d) < 3: side(ax, at, d[0] + .04, d[0] + .13, .005, 2.155, -.02, .02, 'walnut'); [side(ax, at, d[0] + .085, d[0] + .11, .98, 1.12, *sorted((q * .02, q * .023)), 'bronze') for q in (-1, 1)]
    if skirt:
        u = a
        for d in [*sorted(doors), (b, b)]:
            if d[0] - u > .05: [side(ax, at, u, d[0], 0, .09, *sorted((q * t / 2, q * (t / 2 + .012))), 'white') for q in (-1, 1)]
            u = d[1]
def canvas(x0, x1, y0, y1, z, k):
    """The picture itself: one face to +z with the whole picture on it."""
    me = bpy.data.meshes.new('p'); me.from_pydata([kb._g2b(*v) for v in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap')
    for i, q in enumerate(((0, 1), (1, 1), (1, 0), (0, 0))): uv.data[i].uv = q
    o = bpy.data.objects.new('p', me); o.data.materials.append(M(k)); return kb._link(o, S)
@stands
def art(x, z, yaw, w, h, k, y=1.62, lamp=True):
    """A framed picture on a wall behind it, its small lamp over it."""
    with Put(x, 0, z, yaw):
        slab(S, -w / 2, w / 2, y - h / 2, y + h / 2, 0, .035, 'walnut'); slab(S, -w / 2 + .03, w / 2 - .03, y - h / 2 + .03, y + h / 2 - .03, .035, .037, 'white'); canvas(-w / 2 + .08, w / 2 - .08, y - h / 2 + .08, y + h / 2 - .08, .04, k)
        if lamp: slab(S, -.02, .02, y + h / 2 + .05, y + h / 2 + .07, 0, .16, 'bronze'); kb.cyl(S, .018, min(.5, w * .6), 0, y + h / 2 + .06, .17, M('bronze'), verts=10, axis='x'); slab(S, -min(.24, w * .28), min(.24, w * .28), y + h / 2 + .038, y + h / 2 + .043, .155, .185, 'bulb')
@stands
def spots(pts, h=3.4, r=.05):
    """Ceiling lamps, flush."""
    for x, z in pts: cyl(S, r + .012, h - .006, h - .001, x, z, 'white', 16); cyl(S, r, h - .009, h - .005, x, z, 'downlight', 14)
def soft(x0, x1, y0, y1, z0, z1, k, r=.06, n=9, sag=.0, fold=0):
    """Cloth lying over something: a rounded body whose top is not flat."""
    V, F = [], []; m = n
    for i in range(n + 1):
        for j in range(m + 1):
            u, v = i / n, j / m; e = min(u, 1 - u, v, 1 - v) * min(x1 - x0, z1 - z0); q = min(1, e / (r * 1.6)); y = y1 - r * (1 - math.sin(q * math.pi / 2)) - sag * math.sin(u * math.pi) * math.sin(v * math.pi) + fold * math.sin(i * 2.3 + j * .9) * math.sin(j * 1.7 + i * .4) * q
            V.append((x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v))
    for i in range(n):
        for j in range(m): a = i * (m + 1) + j; F.append((a, a + 1, a + m + 2, a + m + 1))
    c = (n + 1) * (m + 1); ed = [i * (m + 1) for i in range(n + 1)] + [n * (m + 1) + j for j in range(1, m + 1)] + [i * (m + 1) + m for i in range(n - 1, -1, -1)] + list(range(m - 1, 0, -1))
    for a in ed: V.append((V[a][0], y0, V[a][2]))
    for i in range(len(ed)): j = (i + 1) % len(ed); F.append((ed[i], ed[j], c + j, c + i))
    F.append(tuple(c + i for i in range(len(ed)))); o = mesh(S, V, F, k)
    for f in o.data.polygons: f.use_smooth = True
    return o
@stands
def bed(x, z, yaw, w=1.93, l=2.05, head='walnut', throw='moss'):
    """x, z: the middle of its head's edge; it lies out along +z."""
    with Put(x, 0, z, yaw):
        slab(S, -w / 2 - .06, w / 2 + .06, .12, .32, .06, l + .1, 'walnut'); slab(S, -w / 2 + .1, w / 2 - .1, 0, .12, .25, l - .15, 'black')
        slab(S, -w / 2 - .16, w / 2 + .16, .1, 1.12, 0, .06, head)
        for i in range(4): u = -w / 2 - .1 + i * (w + .2) / 4; pad(S, u + .005, u + (w + .2) / 4 - .005, .5, 1.1, .05, .12, 'linen', .03, seam=False)
        soft(-w / 2, w / 2, .32, .55, .1, l + .06, 'linen', .05)
        soft(-w / 2 - .035, w / 2 + .035, .34, .655, .72, l + .095, 'cushion', .07, 13, 0, .008)
        soft(-w / 2 - .05, w / 2 + .05, .36, .688, l - .52, l - .02, throw, .014, 13, 0, .003)   # (its edges lie on the duvet, not in it)
        for a in (-1, 1): lean(pad(S, a * w / 4 - .34, a * w / 4 + .34, .53, .99, .3, .44, 'linen', .068, seam=False), 34, .54, .36); lean(pad(S, a * w / 4 - .31, a * w / 4 + .31, .54, .94, .45, .57, 'cushion', .058, seam=False), 40, .55, .5)
        lean(pad(S, -.27, .27, .62, .92, .72, .83, 'rustpillow', .05), 30, .62, .78)
@stands
def nightstand(x, z, yaw, lamp=True):
    with Put(x, 0, z, yaw):
        slab(S, -.27, .27, .12, .52, .02, .44, 'walnut'); slab(S, -.255, .255, .325, .505, .44, .452, 'oakfront'); slab(S, -.255, .255, .135, .315, .44, .452, 'oakfront')
        for y in (.22, .41): slab(S, -.05, .05, y, y + .012, .452, .468, 'bronze')
        for a in (-1, 1): slab(S, a * .24 - .015, a * .24 + .015, 0, .12, .06, .09, 'bronze'); slab(S, a * .24 - .015, a * .24 + .015, 0, .12, .38, .41, 'bronze')
        if lamp: ringlight(-.06, .2, .52, .44, .13)
        slab(S, .06, .22, .52, .545, .16, .38, 'bookblue'); slab(S, .07, .21, .545, .565, .17, .37, 'bookcream')
@stands
def bench(x, z, yaw, l=1.3, k='cognac'):
    with Put(x, 0, z, yaw):
        pad(S, -l / 2, l / 2, .36, .46, -.2, .2, k, .04); slab(S, -l / 2 + .02, l / 2 - .02, .32, .36, -.18, .18, 'walnut')
        for a in (-1, 1): [slab(S, a * (l / 2 - .08) - .018, a * (l / 2 - .08) + .018, 0, .32, b * .15 - .018, b * .15 + .018, 'bronze') for b in (-1, 1)]
@stands
def console(x, z, yaw, l=1.4, h=.8):
    with Put(x, 0, z, yaw):
        slab(S, -l / 2, l / 2, h - .03, h, .02, .4, 'viola'); slab(S, -l / 2 + .04, l / 2 - .04, .16, .18, .05, .37, 'walnut')
        for a in (-1, 1): slab(S, a * (l / 2 - .06) - .02, a * (l / 2 - .06) + .02, 0, h - .03, .05, .09, 'bronze'); slab(S, a * (l / 2 - .06) - .02, a * (l / 2 - .06) + .02, 0, h - .03, .33, .37, 'bronze')
        vase(-l / 2 + .25, h, .2, 'greyglass', .08, .28); slab(S, .1, .42, h, h + .03, .09, .31, 'bookgreen'); slab(S, .12, .4, h + .03, h + .055, .1, .3, 'bookcream'); turned(S, ((.05, h + .055), (.06, h + .07), (.02, h + .1), (.05, h + .16), (.03, h + .2), (.001, h + .21)), .26, .2, 'bronze', 14)
@stands
def shelves(x, z, yaw, w=.6, h=1.95):
    """A narrow glazed cabinet with a lamp in it and small things on its shelves."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1): slab(S, a * w / 2 - .02, a * w / 2 + .02, 0, h, 0, .38, 'walnut')
        slab(S, -w / 2, w / 2, 0, h, 0, .02, 'walnut'); slab(S, -w / 2, w / 2, h - .05, h, 0, .38, 'walnut'); slab(S, -w / 2, w / 2, 0, .12, 0, .38, 'walnut'); slab(S, -w / 2 + .02, w / 2 - .02, .14, h - .06, .365, .371, 'glass'); slab(S, -w / 4, w / 4, h - .056, h - .05, .16, .22, 'bulb')
        for i in range(4):
            y = .12 + i * (h - .2) / 4; slab(S, -w / 2 + .02, w / 2 - .02, y, y + .02, .02, .35, 'walnut')
            turned(S, ((.04, y + .02), (.06 + .01 * (i % 3), y + .08), (.03, y + .16), (.035, y + .2 + .03 * (i % 2)), (.001, y + .19)), -.12 + .05 * (i % 2), .19, ('greyglass', 'bronze', 'leafglass', 'white')[i], 14); slab(S, .06, .2, y + .02, y + .12, .1, .24, ('bookred', 'white', 'bronze', 'moss')[i])
@stands
def desk(x, z, yaw, l=1.4):
    with Put(x, 0, z, yaw):
        slab(S, -l / 2, l / 2, .71, .75, -.32, .32, 'walnut'); slab(S, l / 2 - .45, l / 2 - .03, .5, .71, -.3, .29, 'walnut'); slab(S, l / 2 - .42, l / 2 - .06, .53, .69, -.312, -.3, 'oakfront')
        for a in (-1, 1): [slab(S, a * (l / 2 - .04) - .02, a * (l / 2 - .04) + .02, 0, .71, b * .28 - .02, b * .28 + .02, 'bronze') for b in (-1, 1)]
        slab(S, -.24, .1, .75, .762, -.13, .11, 'black'); turned(S, ((.08, .75), (.085, .765), (.015, .78), (.015, 1.1)), -l / 2 + .2, .12, 'bronze', 14); cyl(S, .12, 1.06, 1.22, -l / 2 + .2, .12, 'shade', 18, r2=.08); slab(S, .22, .5, .75, .78, -.1, .12, 'booktan')
def clothes(x0, x1, y, z, n, long=.95):
    """Coats, shirts and trousers on hangers along x, seen edge on."""
    kb.cyl(S, .012, x1 - x0, (x0 + x1) / 2, y, z, M('steel'), verts=8, axis='x')
    C_ = ('linen', 'moss', 'navy', 'cognac', 'white', 'felt', 'rustpillow', 'black', 'sand')
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n; l = long * (.72 + .28 * ((i * 5) % 7) / 7); w = .2 + .02 * (i % 3); t = min(.035, (x1 - x0) / n * .42)
        V = [(x + s * t, y - .05, z + q * .05) for s in (-1, 1) for q in (-1, 1)] + [(x + s * t, y - .11, z + q * w) for s in (-1, 1) for q in (-1, 1)] + [(x + s * t * 1.3, y - l, z + q * w * 1.05) for s in (-1, 1) for q in (-1, 1)]
        mesh(S, V, [(0, 1, 3, 2), (8, 10, 11, 9)] + [q for a in (0, 4) for q in ((a, a + 4, a + 5, a + 1), (a + 2, a + 3, a + 7, a + 6), (a, a + 2, a + 6, a + 4), (a + 1, a + 5, a + 7, a + 3))], C_[(i * 4 + i // 3) % 9])
@stands
def wardrobe(x, z, yaw, w, h=2.5, open_=True, deep=.58):
    """Open to +z: hanging clothes, shelves with folded things, shoes; a lamp along its top."""
    n = max(1, round(w / .95)); q = w / n
    with Put(x, 0, z, yaw):
        slab(S, -w / 2, w / 2, 0, h, 0, .02, 'walnut'); slab(S, -w / 2, w / 2, h - .05, h, 0, deep, 'walnut'); slab(S, -w / 2, w / 2, 0, .1, 0, deep - .03, 'walnut')
        for i in range(n + 1): u = -w / 2 + i * q; slab(S, u - .015, u + .015, .1, h - .05, 0, deep, 'walnut')
        slab(S, -w / 2 + .03, w / 2 - .03, h - .062, h - .05, deep - .1, deep - .07, 'bulb')
        for i in range(n):
            a, b = -w / 2 + i * q + .02, -w / 2 + (i + 1) * q - .02
            if not open_:
                m = (a + b) / 2
                for c, d in ((a, m - .003), (m + .003, b)): slab(S, c, d, .11, h - .06, deep, deep + .02, 'walnut')
                for c in (m - .05, m + .035): slab(S, c, c + .015, .95, 1.25, deep + .02, deep + .045, 'bronze')
            elif i % 3 == 1:
                for r in range(6):
                    y = .1 + r * (h - .2) / 6; slab(S, a, b, y, y + .02, .02, deep - .02, 'walnut')
                    for c in range(2 if r else 3):
                        g = (b - a) / (2 if r else 3); m = a + (c + .5) * g
                        if r == 0: [turned(S, ((.045, y + .02), (.05, y + .05), (.04, y + .1), (.001, y + .11)), m + s * .055, .36, 'cognac' if c % 2 else 'black', 12) for s in (-1, 1)]
                        else: [slab(S, m - .15 + .006 * ((e * 3 + c) % 4), m + .14 + .006 * ((e * 5 + r) % 4), y + .02 + e * .026, y + .043 + e * .026, .12, .43 + .008 * ((e * 7 + r) % 4), ('linen', 'moss', 'white', 'navy', 'sand')[(r + c * 2 + e // 2) % 5]) for e in range(3 + (r + c) % 4)]
            else:
                clothes(a + .03, b - .03, h - .3, deep / 2 + .02, 9, 1.15)
                for e in range(2): slab(S, a + .005, b - .005, .1 + e * .22, .31 + e * .22, .02, deep - .02, 'oakfront'); slab(S, (a + b) / 2 - .07, (a + b) / 2 + .07, .23 + e * .22, .245 + e * .22, deep - .02, deep, 'bronze')
# --- bathrooms ---
@stands
def basin(x, z, yaw, l=1.7, n=2, mirror=True):
    """A stone top on a walnut chest, n bowls, their taps, the mirror over it with its lamps; its back at z 0."""
    with Put(x, 0, z, yaw):
        slab(S, -l / 2, l / 2, .28, .8, .02, .5, 'walnut'); slab(S, -l / 2 - .02, l / 2 + .02, .8, .84, 0, .54, 'arabescato'); slab(S, -l / 2 - .02, l / 2 + .02, .84, .94, 0, .015, 'arabescato')
        for i in range(2 * n): u = -l / 2 + (i + .5) * l / (2 * n); slab(S, u - l / (4 * n) + .006, u + l / (4 * n) - .006, .3, .78, .5, .515, 'oakfront'); slab(S, u - .06, u + .06, .72, .735, .515, .532, 'bronze')
        for i in range(n):
            u = -l / 2 + (i + .5) * l / n
            turned(S, ((.12, .84), (.17, .86), (.2, .95), (.205, .97), (.19, .97), (.15, .875), (.001, .865)), u, .29, 'white', 28); tube(S, [(u, .84, .06), (u, 1.1, .06), (u, 1.13, .09), (u, 1.13, .2), (u, 1.1, .215)], .011, 'bronze', 8); [cyl(S, .018, .84, .9, u + a * .1, .07, 'bronze', 10) for a in (-1, 1)]
            if mirror: slab(S, u - .33, u + .33, 1.12, 1.98, 0, .02, 'bronze'); slab(S, u - .32, u + .32, 1.13, 1.97, .02, .023, 'mirror')
        if mirror:
            for i in range(n + 1): u = -l / 2 + i * l / n; u = max(-l / 2 + .05, min(l / 2 - .05, u)); slab(S, u - .02, u + .02, 1.36, 1.76, 0, .05, 'bronze'); cyl(S, .028, 1.4, 1.72, u, .07, 'bulb', 10)
        cyl(S, .03, .84, .98, l / 2 - .14, .12, 'leafglass', 12); slab(S, -l / 2 + .06, -l / 2 + .28, .84, .9, .1, .32, 'linen')
@stands
def toilet(x, z, yaw):
    """Hung on the wall at z 0."""
    with Put(x, 0, z, yaw):
        n, V, F = 24, [], []
        for r, y in ((.55, .12), (.8, .2), (1, .36), (1, .4), (.74, .4), (.5, .28)):
            for i in range(n): a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); V.append((c * .18 * r, y, .3 + (s * .24 if s > 0 else s * .29) * (r if s > 0 else 1 if r > .75 else r)))
        for k in range(5):
            for i in range(n): F.append((k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i))
        F += [tuple(range(n)), tuple(range(5 * n, 6 * n))]; mesh(S, V, F, 'white'); pad(S, -.18, .18, .4, .43, .02, .53, 'white', .015, seam=False)
        slab(S, -.12, .12, 1.0, 1.16, 0, .01, 'steel'); [slab(S, a - .045, a + .045, 1.03, 1.13, .01, .016, 'white') for a in (-.05, .05)]
        slab(S, .3, .33, .68, .72, 0, .1, 'bronze'); kb.cyl(S, .055, .1, .38, .66, .06, M('white'), verts=16, axis='x')
@stands
def tub(x, z, yaw, l=1.75, w=.8):
    """A freestanding tub, long along x, its tap standing behind it (at -z)."""
    with Put(x, 0, z, yaw):
        n, V, F = 40, [], []; P_ = ((.8, 0), (.86, .04), (.9, .3), (1, .56), (1, .585), (.955, .585), (.86, .3), (.72, .16), (.001, .15))
        for r, y in P_:
            for i in range(n): a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); e = (abs(c) ** 2.6 + abs(s) ** 2.6) ** (-1 / 2.6); V.append((c * e * l / 2 * r, y + (.05 * abs(c) ** 3 if y > .4 else 0), s * e * w / 2 * r))
        for k in range(len(P_) - 1):
            for i in range(n): F.append((k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i))
        mesh(S, V, F + [tuple(range(n))], 'white')
        tube(S, [(0, 0, -w / 2 - .12), (0, .86, -w / 2 - .12), (0, .92, -w / 2 - .06), (0, .92, -w / 2 + .1), (0, .88, -w / 2 + .12)], .017, 'bronze', 10); cyl(S, .06, 0, .015, 0, -w / 2 - .12, 'bronze', 16); tube(S, [(.05, .7, -w / 2 - .12), (.14, .78, -w / 2 - .1), (.14, .92, -w / 2 - .1)], .01, 'bronze', 8)
        slab(S, -l / 2 + .3, -l / 2 + .48, .585, .605, -w / 2 - .02, w / 2 + .02, 'teakin'); slab(S, -l / 2 + .32, -l / 2 + .46, .605, .625, -.12, .1, 'linen')
@stands
def shower(x0, x1, z0, z1, glass, door):
    """A walk-in shower: stone floor, clear glass on the sides named ('x0', 'x1', 'z0', 'z1'); door: (side, from, to) left open."""
    slab(S, x0, x1, .012, .02, z0, z1, 'castfloor'); slab(S, (x0 + x1) / 2 - .3, (x0 + x1) / 2 + .3, .02, .023, (z0 + z1) / 2 - .03, (z0 + z1) / 2 + .03, 'steel')
    for g in glass:
        ax, at, a, b = {'x0': ('z', x0, z0, z1), 'x1': ('z', x1, z0, z1), 'z0': ('x', z0, x0, x1), 'z1': ('x', z1, x0, x1)}[g]
        for u, v in ([(a, door[1]), (door[2], b)] if door and door[0] == g else [(a, b)]):
            if v - u > .05: side(ax, at, u, v, .02, 2.1, -.005, .005, 'glass'); side(ax, at, u, v, 2.1, 2.13, -.012, .012, 'bronze'); [side(ax, at, e - .008, e + .008, .02, 2.1, -.01, .01, 'bronze') for e in (u, v)]
@stands
def showerhead(x, z, yaw):
    with Put(x, 0, z, yaw): tube(S, [(0, 1.0, .03), (0, 2.12, .03), (0, 2.16, .07), (0, 2.16, .36)], .012, 'bronze', 8); cyl(S, .13, 2.12, 2.14, 0, .36, 'bronze', 24); slab(S, -.13, .13, 1.0, 1.05, 0, .06, 'bronze'); slab(S, .25, .55, 1.15, 1.17, 0, .12, 'arabescato'); [cyl(S, .028, 1.17, 1.33 + i * .03, .32 + i * .08, .06, ('leafglass', 'white', 'bronze')[i], 12) for i in range(3)]
@stands
def towels(x, z, yaw, w=.6):
    with Put(x, 0, z, yaw):
        for y in (.55, .85, 1.15, 1.45): kb.cyl(S, .011, w, 0, y, .07, M('bronze'), verts=8, axis='x')
        for a in (-1, 1): slab(S, a * w / 2 - .01, a * w / 2 + .01, .5, 1.5, .06, .08, 'bronze'); slab(S, a * w / 2 - .01, a * w / 2 + .01, 1.3, 1.32, 0, .06, 'bronze'); slab(S, a * w / 2 - .01, a * w / 2 + .01, .7, .72, 0, .06, 'bronze')
        for y, k, l in ((1.45, 'linen', .5), (.85, 'cushion', .42)): slab(S, -w / 2 + .08, w / 2 - .08, y - l, y + .016, .084, .1, k); slab(S, -w / 2 + .08, w / 2 - .08, y - l * .8, y + .016, .04, .056, k); slab(S, -w / 2 + .08, w / 2 - .08, y + .008, y + .018, .04, .1, k)
@stands
def recliner(x, z, yaw, k='cognac', rest=True):
    """A deep cinema seat, 0.86 wide, its foot rest half out."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1): pad(S, *sorted((a * .43, a * .29)), .06, .6, -.42, .42, k, .05); cyl(S, .042, .6, .603, a * .36, .28, 'black', 16)
        pad(S, -.29, .29, .1, .3, -.38, .4, k, .03, seam=False); pad(S, -.285, .285, .28, .45, -.26, .46, k, .06); lean(pad(S, -.285, .285, .42, 1.06, -.42, -.22, k, .07), 14, .42, -.3); lean(pad(S, -.24, .24, .86, 1.08, -.26, -.17, k, .045), 14, .42, -.3)
        if rest: pad(S, -.27, .27, .26, .34, .47, .86, k, .035)
