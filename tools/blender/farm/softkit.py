# Soft and round things for the farm's rooms (used with inkit.py): cloth as one sheet with folds, stitched patches, cushions, pillows, coats; walls of boards as
# faces with a drawn board on them (own.clap, own.bead: js/farmhouse.js farmHouseBoards), whose lines fade with distance instead of breaking into dashes.
import math
from mathutils import Vector
from inkit import add, pipe, rotm, torus
tau = math.tau
_last = [0]

def surf(node, m, f, nu, nv, su, sv, out=None, both=False, smooth=True):
    """one sheet: f(u, v) for u, v in 0..1 gives its points, su by sv metres of cloth; `out`: the way its face looks; both: a back as well"""
    P = [Vector(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1
    Q = [[j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i] for j in range(nv) for i in range(nu)]
    T = [((k % w) / nu * su, (k // w) / nv * sv) for k in range(len(P))]
    if out is not None:
        s = Vector()
        for q in Q: s += (P[q[1]] - P[q[0]]).cross(P[q[3]] - P[q[0]])
        if s.dot(Vector(out)) < 0: Q = [q[::-1] for q in Q]
    import inkit; _last[0] = len(inkit._buf.get((node, m), dict(f=[]))['f'])
    add(node, m, P, Q, [[T[k] for k in q] for q in Q], smooth)
    if both: B = [q[::-1] for q in Q]; add(node, m, P, B, [[T[k] for k in q] for q in B], smooth)

def cushion(node, m, size, at, r=.04, puff=0.0, rot=None, dent=0.0, mtx=None, fine=False):
    """a stuffed block: rounded edges, its top (and bottom) full by `puff`, sat in by `dent`"""
    q = mtx if mtx is not None else rotm(rot); at = Vector(at); h = [s / 2 for s in size]; r = min(r, *[k * .98 for k in h])
    ax = [[-k, -k + r, *([-(k - r) / 2] if fine else []), 0, *([(k - r) / 2] if fine else []), k - r, k] for k in h]; key = {}; V, F, U = [], [], []
    def pt(c):
        k = tuple(round(v, 5) for v in c)
        if k not in key:
            i = [max(-h[a] + r, min(h[a] - r, c[a])) for a in range(3)]; d = Vector([c[a] - i[a] for a in range(3)]); p = Vector(i) + d.normalized() * r
            full = max(0, 1 - (c[0] / h[0]) ** 2) * max(0, 1 - (c[2] / h[2]) ** 2); up = 1 if c[1] > 0 else -1
            if abs(c[1]) > h[1] - r - 1e-6: p.y += up * puff * full - (dent * math.exp(-((c[0] / h[0]) ** 2 + (c[2] / h[2]) ** 2) * 3) if up > 0 else 0)
            key[k] = len(V); V.append(q @ p + at)
        return key[k]
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        for s in (-1, 1):
            for i in range(len(ax[b]) - 1):
                for j in range(len(ax[c]) - 1):
                    f, u = [], []
                    for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)): p = [0, 0, 0]; p[a] = s * h[a]; p[b] = ax[b][i + di]; p[c] = ax[c][j + dj]; f.append(pt(p)); u.append((p[b], p[c]))
                    F.append(f if s > 0 else f[::-1]); U.append(u if s > 0 else u[::-1])
    add(node, m, V, F, U, True)

def pillow(node, m, w, d, t, at, rot=None, dent=.03):
    """filled cloth sewn at its edges: full in the middle, thin at the seam, the mark of a head in it"""
    q = rotm(rot); at = Vector(at)
    def side(s):
        def f(u, v):
            a, b = u * 2 - 1, v * 2 - 1; e = max(0, 1 - abs(a) ** 3.2) ** .55 * max(0, 1 - abs(b) ** 3.2) ** .55; pull = 1 - .05 * (1 - abs(a)) * abs(b) ** 6
            y = s * t / 2 * e - (dent * math.exp(-(a * a + b * b) * 4) if s > 0 else 0) + .004 * math.sin(a * 9 + b * 5) * e
            return q @ Vector((a * w / 2 * (1 - .07 * (1 - b * b) * abs(a) ** 6), y, b * d / 2 * pull)) + at
        return f
    for s in (1, -1): surf(node, m, side(s), 12, 9, w, d, q @ Vector((0, s, 0)))

def drape(node, cell, at, W, L, hang, s, sub=3, puff=.006, flare=.03, R=.04, wave=.01, hem=None, freq=16):
    """a cloth of patches (cell(i, j) gives each one's material) W by L on top of something, hanging over its sides by hang (x-, x+, z-, z+); a corner falls in one fold"""
    at = Vector(at); hw, hl = W / 2 - R, L / 2 - R; ax = (-hw - hang[0], hw + hang[1]) ; bz = (-hl - hang[2], hl + hang[3])
    nx = max(1, round((ax[1] - ax[0]) / s)); nz = max(1, round((bz[1] - bz[0]) / s)); sx = (ax[1] - ax[0]) / nx; sz = (bz[1] - bz[0]) / nz
    def pos(a, b, lift=0.0):
        ex = max(0, abs(a) - hw) * (1 if a > 0 else -1); ez = max(0, abs(b) - hl) * (1 if b > 0 else -1); r = math.hypot(ex, ez); dx, dz = (ex / r, ez / r) if r else (0, 0); q = R * math.pi / 2
        if r < q: g = r / R; o, y, c, k = R * math.sin(g), R * (1 - math.cos(g)), math.cos(g), math.sin(g)
        else: o, y, c, k = R + flare * (r - q) / .3, R + r - q, 0, 1
        t = (b * freq if abs(dx) > .9 else a * freq if abs(dz) > .9 else 0) ; o += wave * min(1, max(0, r - q) / .15) * (math.sin(t) + .4 * math.sin(t * 2.3 + 1)) + lift * k
        return at + Vector((max(-hw, min(hw, a)) + dx * o, lift * c - y + .003 * math.sin(a * 11 + b * 7) * (0 if r else 1), max(-hl, min(hl, b)) + dz * o))
    for i in range(nx):
        for j in range(nz):
            a0, b0 = ax[0] + i * sx, bz[0] + j * sz; f = lambda u, v: pos(a0 + u * sx, b0 + v * sz, puff * (math.sin(math.pi * u) * math.sin(math.pi * v)) ** .5)
            c = pos(a0 + sx / 2, b0 + sz / 2); n = (pos(a0 + sx / 2, b0 + sz / 2 + .01) - c).cross(pos(a0 + sx / 2 + .01, b0 + sz / 2) - c); surf(node, cell(i, j), f, sub, sub, sx, sz, n)
    if hem:
        E = []
        for i in range(nx * 2): E.append((ax[0] + i * sx / 2, bz[0]))
        for j in range(nz * 2): E.append((ax[1], bz[0] + j * sz / 2))
        for i in range(nx * 2): E.append((ax[1] - i * sx / 2, bz[1]))
        for j in range(nz * 2 + 1): E.append((ax[0], bz[1] - j * sz / 2))
        pipe(node, hem, [pos(a, b) for a, b in E], .006, 5, caps=False)

def throw(node, cell, path, x0, w, s, sub=3, puff=.006, hem=None):
    """a patched throw laid along `path` [(y, z)], w wide from x0"""
    P = [Vector((0, y, z)) for y, z in path]; Q = [P[0]]
    for i in range(1, len(P) - 1):
        a, c, b = P[i - 1], P[i], P[i + 1]; k = min(.06, (a - c).length * .45, (b - c).length * .45); q, e = c + (a - c).normalized() * k, c + (b - c).normalized() * k
        Q += [q.lerp(c, t).lerp(c.lerp(e, t), t) for t in (0, .25, .5, .75, 1)]
    Q.append(P[-1]); D = [0]
    for a, b in zip(Q, Q[1:]): D.append(D[-1] + (b - a).length)
    def on(t):
        i = max(0, min(len(Q) - 2, next((k for k in range(len(D) - 1) if D[k + 1] >= t), len(Q) - 2))); d = (Q[i + 1] - Q[i]).normalized(); return Q[i] + d * (t - D[i]), Vector((0, d.z, -d.y))
    ln = D[-1]; ni, nj = max(1, round(w / s)), max(1, round(ln / s)); sx, sl = w / ni, ln / nj; up = 1 if on(ln * .5)[1].y + on(ln * .5)[1].z * -1 > 0 else -1
    def pos(a, t, lift=0): p, n = on(t); return p + n * up * (lift + .004 * math.sin(a * 23)) + Vector((x0 + a + .006 * math.sin(t * 9), 0, 0))
    for i in range(ni):
        for j in range(nj):
            f = lambda u, v: pos((i + u) * sx, (j + v) * sl, puff * (math.sin(math.pi * u) * math.sin(math.pi * v)) ** .5); surf(node, cell(i, j), f, sub, sub, sx, sl, on((j + .5) * sl)[1] * up)
    if hem:
        for a in (0, w): pipe(node, hem, [pos(a, k * ln / (nj * 3)) for k in range(nj * 3 + 1)], .006, 5)
        for t in (0, ln): pipe(node, hem, [pos(w * k / 8, t) for k in range(9)], .006, 5)

def curtain(node, cloth, band, rod, brass, P, c, half, foot, head, n):
    """a pair on one whole rod with its rings, each held back by a band. P(u, y, p): a point along the wall, up, and off it (n: into the room)"""
    top = head + .1; q = n * .1; pipe(node, rod, [P(c - half - .2, top, q), P(c + half + .2, top, q)], .009, 8)
    for d in (-1, 1):
        pipe(node, rod, [P(c + d * (half + .14), top, 0), P(c + d * (half + .14), top, q)], .008, 6); torus(node, brass, P(c + d * (half + .205), top, q), .007, .008, 'y', 8, 5)
        u0 = c + d * (half + .12); H = top - .024 - foot - .012; tie = .6
        def wide(v): t = min(1, v / tie); return .33 - .19 * t ** 2.2 if v < tie else .14 + .1 * ((v - tie) / (1 - tie)) ** .8
        def f(u, v): deep = .017 * (.75 + .25 * math.cos((v - tie) * 6)); return P(u0 - d * u * wide(v), top - .024 - v * H - .02 * math.sin(math.pi * v) * u, q + n * deep * math.sin(u * 6 * tau + .5 * math.sin(v * 4 + c)))
        surf(node, cloth, f, 24, 5, 1.0, H, P(0, 0, n), True)
        for i in range(7): torus(node, brass, P(u0 - d * i / 6 * .33, top - .006, q), .0155, .002, 'x' if abs(P(1, 0, 0)[0]) > .5 else 'z', 8, 3)
        y = top - .024 - tie * H; m = u0 - d * .07; pipe(node, band, [P(m + math.cos(k / 14 * tau) * .08, y + .012 * math.cos(k / 14 * tau) * d, q + math.sin(k / 14 * tau) * .03) for k in range(15)], .009, 5, caps=False)
        pipe(node, brass, [P(u0 + d * .008, y + .012, q), P(u0 + d * .02, y + .012, n * .02)], .005, 5)

def coat(node, m, lining, brass, x, y, z, out=1, long=.74, seed=0.0):
    """hung by its loop on a hook at (x, y, z): the collar at the hook, shoulders fallen, the front a little open, the skirt in folds, two sleeves hanging beside it"""
    LV = [(-.0, .035, .02), (-.03, .07, .034), (-.07, .125, .045), (-.12, .165, .052), (-.2, .178, .058), (-.34, .172, .058), (-.5, .178, .064), (-.62, .192, .07), (-long, .205, .076)]
    def ring(g, v, tight=1.0):
        k = v * (len(LV) - 1); i = min(len(LV) - 2, int(k)); t = k - i; h, a, b = [p + (q - p) * t for p, q in zip(LV[i], LV[i + 1])]; fold = max(0, v - .4) / .6; w = 1 + .16 * fold * math.sin(g * 5 + seed)
        return (x + out * (math.cos(g) * b * w * tight + .004), y + h - .014 * fold * abs(math.sin(g * 2.5 + seed)), z + math.sin(g) * a * tight * (1 + .04 * fold * math.sin(g * 5 + seed)))
    gap = lambda v: .03 + .16 * max(0, v - .3)
    surf(node, m, lambda u, v: ring(gap(v) + u * (tau - 2 * gap(v)), v), 32, 9, 1.1, long, None); _out(node, m, (x, z))
    surf(node, lining, lambda u, v: ring((u - .5) * .9, .04 + v * .93, .84), 6, 10, .16, long * .93, (out, 0, 0))
    for d in (1,): surf(node, m, lambda u, v: Vector(ring(gap(.12 + v * .85) * d + u * .14 * d, .12 + v * .85)) + Vector((out * .005, 0, 0)), 2, 12, .04, long * .8, (out, 0, 0))   # the front's edge, turned over
    for q in range(4): p = ring(gap(.3 + q * .15) + .09, .3 + q * .15); torus(node, brass, (p[0] + out * .008, p[1], p[2]), .006, .004, 'x', 7, 4)
    # collar, folded down
    for d in (-1, 1):
        surf(node, m, lambda u, v: (x + out * (.012 + math.cos(u * 2.6) * (.03 + .04 * v)), y + .012 + .02 * math.sin(math.pi * v) - .062 * v - .03 * v * (1 - u), z + d * math.sin(.12 + u * 2.6) * (.045 + .045 * v)), 8, 4, .2, .08, (out * .4, 1, 0), True)
    # sleeves: out of the shoulder, down beside the body, a slack fold at the elbow, the cuff
    for d in (-1, 1):
        C = [(-.075, .115, .0, .05), (-.13, .165, .004, .058), (-.24, .19, .012, .053), (-.36, .2, .02, .05), (-.4, .202, .026, .046), (-.5, .203, .034, .045), (-.585, .2, .04, .043)]
        def sl(u, v):
            k = v * (len(C) - 1); i = min(len(C) - 2, int(k)); t = k - i; h, a, o, r = [p + (q - p) * t for p, q in zip(C[i], C[i + 1])]; g = u * tau; r *= 1 + .07 * math.sin(v * 30 + math.cos(g) * 2) * (.3 < v < .85)
            return (x + out * (o + .012 + math.cos(g) * r * .82), y + h, z + d * a + math.sin(g) * r)
        surf(node, m, sl, 9, 9, .3, .55); _out(node, m, None, [(x + out * (o + .012), y + h, z + d * a) for h, a, o, r in C]); e = C[-1]
        torus(node, m, (x + out * (e[2] + .012), y + e[0] + .02, z + d * e[1]), .04, .008, 'y', 12, 5); torus(node, lining, (x + out * (e[2] + .012), y + e[0] + .012, z + d * e[1]), .017, .02, 'y', 10, 4)
        p = ring(d * .75, .66); cushion(node, m, (.012, .1, .1), (p[0] + out * .004, p[1], p[2]), .005, 0, (0, -d * .3 * out, 0)); cushion(node, m, (.016, .035, .108), (p[0] + out * .007, p[1] + .055, p[2]), .006, 0, (0, -d * .3 * out, 0))
    torus(node, m, (x + out * .002, y + .018, z), .018, .003, 'x', 10, 4)   # the loop over the hook

def _out(node, m, axis, line=None):
    """the sheet just made, its faces turned to look away from the upright through axis (x, z), or from the nearest point of `line`"""
    import inkit
    b = inkit._buf[(node, m)]; f = _last[0]
    L = [Vector(p) for p in line] if line else None
    for k in range(f, len(b['f'])):
        q = b['f'][k]; P = [Vector(b['v'][i]) for i in q]; c = sum(P, Vector()) / len(P); n = (P[1] - P[0]).cross(P[3] - P[0])
        o = Vector((axis[0], c.y, axis[1])) if axis else min(L, key=lambda p: (p - c).length)
        if n.dot(c - o) < 0: _turn(b, k)

def _turn(b, k):
    n = _uvat(b, k); m = len(b['f'][k]); b['f'][k] = b['f'][k][::-1]; b['u'][n:n + m] = b['u'][n:n + m][::-1]
def _uvat(b, k): return len(b['u']) - sum(len(f) for f in b['f'][k:])
