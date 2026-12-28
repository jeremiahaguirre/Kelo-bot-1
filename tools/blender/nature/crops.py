# Kelo-1 — the farm's crops, built in metres: a patch of standing crop for every crop and growth look, and the
# picture of the closed stand from above.
# Run: blender -b --python tools/blender/nature/crops.py
# Writes assets/models/nature/crops.glb and assets/textures/farm/crop_<tile>.webp.
#
# A patch is 1.52 m along the row (x) and 0.76 m across (y): four drill rows of wheat, one row of corn. js/crops.js
# plants them edge to edge near the camera; behind and under them lies the closed stand (a raised cover with the
# picture from above), so a patch carries only what stands out of it.
# Object names: crop_<crop>_<look>_<role> is what is seen as far as the patches go, cropx_... what is added close by,
# crope_<crop>_<look or any>_<role> its edge seen from the side (crope_any_verge: the grass along the field's border).
# Roles (js/naturefarm.js gives the colour): plant, leaf, head, tassel, ear, flower, fruit, pod, root.
# The picture (3.04 m square, it tiles): red how light, green how much of it is ear or flower, blue how high.
# Heights: wheat 0.9 m, canola 1.3, corn 2.6, potato 0.55, carrot 0.42, squash 0.65, bean 0.45, hay 0.75, as
# js/farmmodels.js and js/farm2models.js always had them (not checked against a published source here).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np

PX, PY = 1.52, 0.76
UP = Vector((0, 0, 1))
rnd = random.Random(11)
tris = {}      # role -> list of (a, b, c), for the patch being made


def tri(role, a, b, c):
    tris.setdefault(role, []).append((Vector(a), Vector(b), Vector(c)))


def quad(role, a, b, c, d):
    tri(role, a, b, c); tri(role, a, c, d)


def polar(a, z=0.0):
    return Vector((math.cos(a), math.sin(a), z))


def stalk(role, p, top, w):
    """A stem: one thin triangle turned any way (it is a millimetre thing: never seen as flat)."""
    s = polar(rnd.uniform(0, math.pi)) * w / 2
    tri(role, p - s, p + s, top)


def post(role, p, top, w, w2=None):
    """A thick stem: two crossed strips."""
    w2 = w * 0.7 if w2 is None else w2
    a = rnd.uniform(0, math.pi)
    for k in (0, math.pi / 2):
        s = polar(a + k)
        quad(role, p - s * w / 2, p + s * w / 2, top + s * w2 / 2, top - s * w2 / 2)


def strap(role, p, ang, length, width, rise, droop, segs=3):
    """A long leaf: goes up by `rise`, arches over and hangs by `droop` (both parts of its length)."""
    d, s = polar(ang), polar(ang + math.pi / 2)
    prev = None
    for i in range(segs + 1):
        t = i / segs
        c = p + d * length * t * (1 - 0.25 * rise) + UP * length * (rise * t - droop * t * t)
        c.z = max(c.z, 0.01)
        w = width * (0.55 + 0.9 * t if t < 0.4 else 0.91 * (1 - t) / 0.6) if i else width * 0.5
        a, b = c - s * w / 2, c + s * w / 2
        if prev:
            if i == segs:
                tri(role, prev[0], prev[1], c)
            else:
                quad(role, prev[0], prev[1], b, a)
        prev = (a, b)


def oval(role, p, ang, length, width, tilt):
    """A leaf blade folded along its midrib: four corners, two halves."""
    d = polar(ang) * math.cos(tilt) + UP * math.sin(tilt)
    s = polar(ang + math.pi / 2)
    m = p + d * length * 0.45
    tip = p + d * length
    tri(role, p, m + s * width / 2 + UP * width * 0.16, tip); tri(role, p, tip, m - s * width / 2 + UP * width * 0.16)


def spike(role, c, axis, length, r, sides=2):
    """An ear, a pod: two crossed lozenges (one, for what stands behind others)."""
    axis = axis.normalized()
    u = axis.cross(polar(rnd.uniform(0, 6.28))).normalized()
    for s in (u, axis.cross(u))[:sides]:
        a, b = c - axis * length * 0.5, c + axis * length * 0.5
        m = c - axis * length * 0.08
        tri(role, a, m + s * r, b); tri(role, a, b, m - s * r)


def solid(role, c, axis, length, r, sides=6):
    """A fruit or a root's shoulder: a closed body of three rings."""
    axis = axis.normalized()
    u = axis.cross(Vector((0.3, 0.9, 0.2))).normalized(); v = axis.cross(u)
    rings = [[c + axis * length * t + (u * math.cos(k * 2 * math.pi / sides) + v * math.sin(k * 2 * math.pi / sides)) * r * q for k in range(sides)] for t, q in ((-0.36, 0.72), (0, 1), (0.36, 0.6))]
    ends = [c - axis * length / 2, c + axis * length / 2]
    for k in range(sides):
        j = (k + 1) % sides
        tri(role, ends[0], rings[0][j], rings[0][k]); tri(role, ends[1], rings[2][k], rings[2][j])
        for n in range(2):
            quad(role, rings[n][k], rings[n][j], rings[n + 1][j], rings[n + 1][k])


def places(n, rows, across=0.02):
    """n plants on `rows` drill rows of the patch: evenly along the row with a little jitter."""
    out = []
    per = -(-n // rows)
    for i in range(n):
        r, k = i % rows, i // rows
        out.append(Vector(((k + 0.5 + rnd.uniform(-0.35, 0.35)) / per * PX - PX / 2, (r + 0.5) / rows * PY - PY / 2 + rnd.uniform(-across, across), 0)))
    return out


# --- grain ------------------------------------------------------------------------------------------------
def wheat(look, x):
    H = {'sprout': 0.1, 'leafy': 0.35, 'head': 0.85, 'turning': 0.88, 'ripe': 0.87}[look]
    if look in ('sprout', 'leafy'):
        for p in places({'sprout': 20, 'leafy': 24}[look] * (3 if x else 1), 4):
            strap('plant', p, rnd.uniform(0, 6.28), H * rnd.uniform(1.0, 1.35), 0.011 if look == 'sprout' else 0.017, 0.95, 0.3 if look == 'leafy' else 0.15, 2)
        return
    for i, p in enumerate(places(80 if x else 36, 4, 0.045)):
        a, h = rnd.uniform(0, 6.28), H * (rnd.uniform(0.82, 1.0) if x else rnd.uniform(0.93, 1.04)) - 0.09
        lean = rnd.uniform(0.01, 0.09)
        top = p + polar(a) * lean + UP * h
        stalk('plant', p, top, 0.009)
        nod = {'head': 0.15, 'turning': 0.45, 'ripe': 0.8}[look] * rnd.uniform(0.6, 1.3)
        ax = (polar(a) * nod + UP).normalized()
        c = top + ax * 0.045
        spike('head', c, ax, 0.105, 0.0085, 1)
        # the beard: awns beyond the ear
        s = polar(a + 1.57)
        tip = c + ax * 0.05
        for k in (i % 2 * 2 - 1,):
            tri('head', tip - s * 0.002, tip + s * 0.002, tip + ax * 0.05 + s * 0.017 * k)
        if i % 10 < (3 if look == 'head' else 1):
            strap('plant', p + polar(a) * lean * 0.6 + UP * h * rnd.uniform(0.5, 0.78), a + rnd.uniform(-1.5, 1.5), 0.2, 0.014, 0.6, 0.35 if look == 'head' else 0.95, 2)


def canola(look, x):
    H = {'sprout': 0.08, 'leafy': 0.3, 'flower': 1.2, 'turning': 1.3, 'ripe': 1.25}[look]
    if look in ('sprout', 'leafy'):
        n, L = (4, 0.05) if look == 'sprout' else (6, 0.2)
        for p in places(12, 3):
            t = p + UP * H * (0.45 if x else 0.62)
            stalk('plant', p, t, 0.008)
            for k in range(n // 2 if x else n):
                oval('plant', t, k * 6.28 / n + rnd.uniform(-0.4, 0.4), L * rnd.uniform(0.8, 1.2), L * 0.62, 0.45 if not x else 0.1)
        return
    for p in places(12 if x else 6, 3, 0.07):
        a0, h = rnd.uniform(0, 6.28), H * rnd.uniform(0.88, 1.0) * (0.86 if x else 1)
        fork = p + UP * h * 0.55
        post('plant', p, fork, 0.012)
        for k in range(3):
            a = a0 + k * 2.1 + rnd.uniform(-0.3, 0.3)
            out = 0.03 if k == 0 else rnd.uniform(0.1, 0.17)
            top = fork + polar(a) * out + UP * h * (0.45 if k == 0 else rnd.uniform(0.26, 0.42))
            stalk('plant', fork, top, 0.009)
            if look == 'flower':
                # the raceme: four-petalled flowers round the top of the stem, buds above
                for m in range(3 if x else 4):
                    b, r = a + m * 2.4, 0.03 * (1 - m * 0.13)
                    c = top + polar(b) * r + UP * (m * 0.022 - 0.05)
                    q, w = polar(b + 0.78), 0.021
                    s = polar(b + 2.35)
                    up = UP * 0.008
                    quad('flower', c - q * w + up, c - s * w - up, c + q * w + up, c + s * w - up)
            else:
                for m in range(4):
                    b = a + m * 2.2
                    q = top + UP * (-0.05 * m - 0.02)
                    ax = polar(b, 1.1).normalized()
                    s = polar(b + 1.57) * 0.0045
                    tri('pod', q, q + ax * 0.035 + s, q + ax * 0.075); tri('pod', q, q + ax * 0.075, q + ax * 0.035 - s)
        if look != 'ripe':
            for k in range(3 if x else 1):
                oval('plant', p + UP * h * (0.25 + 0.13 * k), a0 + k * 2.2, 0.17, 0.08, 0.2 if look == 'flower' else -0.3)


def corn(look, x):
    H = {'sprout': 0.2, 'leafy': 0.9, 'head': 2.4, 'turning': 2.5, 'ripe': 2.5}[look]
    n = 8
    dry = look == 'ripe'
    for i, p in enumerate(places(n, 1, 0.03)):
        if x and look in ('sprout', 'leafy'):
            continue
        a0, h = rnd.uniform(-0.5, 0.5) + 1.57, H * rnd.uniform(0.93, 1.02)
        if look == 'sprout':
            for k in range(3):
                strap('plant', p, a0 + k * 2.6, 0.3, 0.022, 0.9, 0.28, 2)
            continue
        if not x:
            post('plant', p, p + UP * h * (0.62 if look == 'leafy' else 1), 0.026, 0.01)
        L = 0.62 if look == 'leafy' else 0.78
        for k in range(6 if look == 'leafy' else 8):
            low = look != 'leafy' and k < 4      # the lower leaves only show close by
            if low != bool(x):
                continue
            z = h * ((0.12 + 0.13 * k) if look == 'leafy' else (0.16 + 0.1 * k))
            # two-ranked across the row, as corn stands
            strap('plant', p + UP * z, a0 + k * math.pi + rnd.uniform(-0.45, 0.45), L * (1 - 0.05 * abs(k - 3)) * rnd.uniform(0.85, 1.1), 0.075 if not dry else 0.05, 0.75 if not dry else 0.35, 0.75 if not dry else 1.0, 3 if x else 2)
        if look == 'leafy' or x:
            continue
        t = p + UP * h
        for k in range(3):
            stalk('tassel', t - UP * 0.05, t + polar(k * 1.6 + a0) * (0.09 if k else 0.01) + UP * (0.17 if k else 0.26), 0.02)
        ax = polar(a0 + (0.2 if i % 2 else 3.3), 1.5 if not dry else 0.4)
        spike('ear', p + UP * h * 0.42 + polar(a0 + (0.2 if i % 2 else 3.3)) * 0.06, ax, 0.27, 0.034)


# --- the plots --------------------------------------------------------------------------------------------
def potato(look, x):
    H = {'sprout': 0.12, 'leafy': 0.4, 'flower': 0.53, 'turning': 0.4, 'ripe': 0.16}[look]
    w = {'sprout': 0.1, 'leafy': 0.24, 'flower': 0.33, 'turning': 0.33, 'ripe': 0.33}[look]
    for p in places(5, 1, 0.03):
        n = {'sprout': 5, 'leafy': 9, 'flower': 9, 'turning': 8, 'ripe': 6}[look] - (0 if x else 3)
        for k in range(n):
            a, q = k * 2.4 + rnd.uniform(-0.3, 0.3), math.sqrt((k + 0.5) / n)
            z = H * (0.95 - 0.55 * q * q) * (0.75 if x else 1) * rnd.uniform(0.85, 1.05)
            at = p + polar(a) * w * q * 0.7 + UP * z
            L = {'sprout': 0.07, 'ripe': 0.1}.get(look, 0.15)
            droop = -0.6 if look == 'ripe' else 0.25 - 0.5 * q
            for b in (-0.75, 0, 0.75):          # a compound leaf: three leaflets
                oval('plant', at, a + b, L * (1.1 if b == 0 else 0.85), L * 0.62, droop + rnd.uniform(-0.15, 0.15))
        if x:
            continue
        for k in range(3 if look != 'sprout' else 1):
            stalk('plant', p, p + polar(k * 2.1) * w * 0.6 + UP * H * 0.85, 0.014)
        if look == 'flower':
            for k in range(4):
                c = p + polar(k * 1.7) * 0.11 + UP * (H + 0.035)
                rim = [c + polar(m * 1.257, 0.25) * 0.022 for m in range(5)]
                for m in (1, 2, 3):
                    tri('flower', rim[0], rim[m], rim[m + 1])


def carrot(look, x):
    H = {'sprout': 0.06, 'leafy': 0.2, 'head': 0.36, 'ripe': 0.4}[look]
    for p in places(16, 2, 0.012):
        for k in range(2 if look == 'sprout' or not x else 4):
            a = rnd.uniform(0, 6.28)
            L = H * rnd.uniform(1.0, 1.25)
            if look == 'sprout':
                strap('plant', p, a, L, 0.006, 0.95, 0.1, 2); continue
            strap('plant', p, a, L, 0.006, 1.12, 0.22, 2)
            d, s = polar(a), polar(a + 1.57)
            for m in range(2):        # the feathered frond
                t = 0.55 + 0.3 * m
                c = p + d * L * t * 0.77 + UP * L * (1.12 * t - 0.22 * t * t)
                r = L * 0.3 * (1.25 - t)
                tri('plant', c - d * r * 0.25, c + s * r + d * r * 0.5 + UP * r * 0.3, c + d * r * 0.4)
                tri('plant', c - d * r * 0.25, c + d * r * 0.4, c - s * r + d * r * 0.5 + UP * r * 0.3)
        if look in ('head', 'ripe') and not x:
            spike('root', p + UP * 0.012, UP, 0.06, 0.02)


def squash(look, x):
    H = {'sprout': 0.07, 'leafy': 0.36, 'flower': 0.48, 'turning': 0.5, 'ripe': 0.36}[look]
    if look == 'sprout':
        for p in places(3, 1, 0.05):
            stalk('plant', p, p + UP * 0.05, 0.008)
            for k in range(0 if x else 4):
                oval('plant', p + UP * 0.05, k * 1.57, 0.09, 0.07, 0.25)
        return
    for i, p in enumerate(places(9 if look != 'leafy' else 7, 3 if look != 'leafy' else 1, 0.1)):
        a, z = rnd.uniform(0, 6.28), H * rnd.uniform(0.55, 1.0) * (0.7 if x else 1)
        c = p + UP * z
        stalk('plant', p + polar(a) * 0.12, c, 0.014)
        # a big five-cornered leaf, cupped
        r = 0.16 * rnd.uniform(0.8, 1.15) * (0.75 if look == 'ripe' else 1)
        rim = [c + polar(a + m * 1.257) * r * (1 if m else 0.7) + UP * r * (0.28 if look != 'ripe' else -0.35 + 0.3 * (m % 2)) for m in range(5)]
        for m in range(5):
            tri('plant', c, rim[m], rim[(m + 1) % 5])
        if x:
            continue
        if look == 'flower' and i % 3 == 0:
            q = c + polar(a) * 0.1 + UP * 0.05
            for m in range(5):
                tri('flower', q, q + polar(m * 1.257, 0.8) * 0.05, q + polar(m * 1.257 + 1.0, 0.8) * 0.05)
        if look in ('turning', 'ripe') and i % 4 == 1:
            g = Vector((p.x * 0.8, p.y * 0.6, 0.062))
            ax = polar(a)
            solid('fruit', g, ax, 0.25, 0.05, 8); solid('fruit', g - ax * 0.07, ax, 0.14, 0.062, 8)


def bean(look, x):
    H = {'sprout': 0.08, 'leafy': 0.3, 'flower': 0.4, 'ripe': 0.44}[look]
    for p in places(9, 1, 0.02):
        n = {'sprout': 1}.get(look, 5 if x else 3)
        w = 0.05 if look == 'sprout' else 0.13
        for k in range(n if not (x and look == 'sprout') else 0):
            a, q = k * 2.4 + rnd.uniform(-0.4, 0.4), (k + 0.5) / n
            at = p + polar(a) * w * math.sqrt(q) + UP * H * (0.94 - 0.5 * q) * (0.7 if x else 1)
            for b in (-1.5, 0, 1.5):
                oval('plant', at, a + b, 0.085 if look != 'sprout' else 0.05, 0.065 if look != 'sprout' else 0.035, 0.2 - q * 0.6)
        if x:
            continue
        post('plant', p, p + UP * H * 0.85, 0.008)
        if look == 'flower':
            for k in range(3):
                c = p + polar(k * 2.1) * 0.1 + UP * H * 0.98
                for m in (0, 1.57):
                    tri('flower', c, c + polar(m, 0.8) * 0.022, c + polar(m + 2.2, 0.8) * 0.022)
        if look == 'ripe':
            for k in range(4):
                a = k * 1.7
                spike('pod', p + polar(a) * 0.14 + UP * H * 0.4, polar(a + 1.0, -1.3), 0.13, 0.007)


def hay(look, x):
    H = {'sprout': 0.15, 'leafy': 0.4, 'head': 0.65, 'ripe': 0.75}[look]
    for i in range(58 if x else 24):
        p = Vector((rnd.uniform(-PX / 2, PX / 2), rnd.uniform(-PY / 2, PY / 2), 0))
        a = rnd.uniform(0, 6.28)
        if i % 5 < 3:                              # orchardgrass
            strap('plant', p, a, H * rnd.uniform(0.95, 1.2) * (0.85 if x else 1), 0.011, 0.93, rnd.uniform(0.15, 0.4), 2)
            continue
        h = H * rnd.uniform(0.8, 0.98) * (0.85 if x else 1)      # alfalfa: leafy to the top
        top = p + polar(a) * 0.08 + UP * h
        stalk('leaf', p, top, 0.007)
        for k in range(4 if not x else 3):
            t = 0.55 + 0.14 * k
            oval('leaf', p.lerp(top, t), a + k * 2.4, 0.045 if look != 'sprout' else 0.03, 0.03, 0.4)
            oval('leaf', p.lerp(top, t), a + k * 2.4 + 1.2, 0.045 if look != 'sprout' else 0.03, 0.03, 0.2)
        if not x and (look == 'ripe' or (look == 'head' and i % 3 == 0)):
            spike('flower', top + UP * 0.015, UP, 0.045, 0.014)


def stubble(x):
    # cut straws in their drill rows, and what the combine threw out behind
    if not x:
        for p in places(44, 4, 0.02):
            q = polar(rnd.uniform(0, 6.28)) * 0.012
            h = rnd.uniform(0.13, 0.19)
            s = polar(rnd.uniform(0, 3.14)) * 0.004
            quad('plant', p - s, p + s, p + q + s + UP * h, p + q - s + UP * h)
        for i in range(16):
            straw(0.01, 0.05)
    else:
        for i in range(110):       # the swath: a loose heap along the middle of the pass
            y = max(-1, min(1, rnd.gauss(0, 0.45))) * PY * 0.8
            straw(0.02 + 0.2 * (1 - abs(y) / (PY * 0.8)) * rnd.uniform(0.3, 1), 0.06, y)


# --- the edge ---------------------------------------------------------------------------------------------
# Where a crop ends, at a cut strip and at the field's border, it is seen from the side and down to the ground:
# 1.52 m along the edge and 0.6 m into the crop (its outer face at y = -0.3), every stalk whole, no two of a height.
def edge_places(n, crowd=1.6):
    # (thicker toward the inside, so the outer face has gaps and one looks into it)
    return [Vector(((i + rnd.uniform(0.1, 0.9)) / n * PX - PX / 2, -0.3 + 0.6 * rnd.uniform(0, 1) ** (1 / crowd), 0)) for i in range(n)]


def out_lean(p, most):
    # what stands outermost leans out most
    return polar(rnd.uniform(0, 6.28)) * rnd.uniform(0, 0.06) + Vector((rnd.uniform(-0.03, 0.03), -most * max(0.0, 1 - (p.y + 0.3) / 0.35) * rnd.uniform(0, 1) ** 2, 0))


def edge_wheat():
    for i, p in enumerate(edge_places(112)):
        h = 0.87 * rnd.uniform(0.74, 1.06) - 0.09
        bend = out_lean(p, 0.2)
        mid, top = p + bend * 0.35 + UP * h * 0.55, p + bend + UP * h
        s = polar(rnd.uniform(0, 3.14)) * 0.0045
        if p.y < 0.08:
            quad('plant', p - s, p + s, mid + s * 0.8, mid - s * 0.8); tri('plant', mid - s * 0.8, mid + s * 0.8, top)
        else:                                      # (behind the others: one thin triangle)
            tri('plant', p - s, p + s, top)
        a = math.atan2(bend.y, bend.x)
        ax = (polar(a) * rnd.uniform(0.4, 1.3) + UP).normalized()
        c = top + ax * 0.045
        spike('head', c, ax, 0.105, 0.0095, 1)
        q, tip = polar(a + 1.57), c + ax * 0.05
        tri('head', tip - q * 0.002, tip + q * 0.002, tip + ax * 0.05 + q * 0.017 * (i % 2 * 2 - 1))
        if i % 3 == 0:                             # its leaves, dry and hanging
            strap('plant', p.lerp(mid, rnd.uniform(0.5, 1.0)), rnd.uniform(0, 6.28), rnd.uniform(0.14, 0.24), 0.013, 0.5, rnd.uniform(0.9, 1.5), 2)
    for i in range(9):                             # and some that have gone over
        p = Vector((rnd.uniform(-PX / 2, PX / 2), rnd.uniform(-0.3, 0.0), 0))
        t = p + Vector((rnd.uniform(-0.4, 0.4), rnd.uniform(-0.16, 0.1), rnd.uniform(0.12, 0.4)))
        stalk('plant', p, t, 0.01); spike('head', t, (t - p) + UP * -0.1, 0.1, 0.009, 1)


def edge_canola(look):
    for i, p in enumerate(edge_places(34)):
        h, a0 = 1.25 * rnd.uniform(0.74, 1.05), rnd.uniform(0, 6.28)
        bend = out_lean(p, 0.22)
        fork = p + bend * 0.5 + UP * h * rnd.uniform(0.42, 0.6)
        post('plant', p, fork, 0.013)
        for k in range(3):
            a = a0 + k * 2.1 + rnd.uniform(-0.3, 0.3)
            at = p.lerp(fork, 1 if k < 2 else 0.65)
            top = at + bend * 0.5 + polar(a) * (0.03 if k == 0 else rnd.uniform(0.09, 0.19)) + UP * (p.z + h - at.z) * (1 if k == 0 else rnd.uniform(0.5, 0.95))
            stalk('plant', at, top, 0.009)
            if look == 'flower':
                for m in range(4):
                    b, r = a + m * 2.4, 0.03 * (1 - m * 0.13)
                    c = top + polar(b) * r + UP * (m * 0.022 - 0.05)
                    q, w, s, up = polar(b + 0.78), 0.021, polar(b + 2.35), UP * 0.008
                    quad('flower', c - q * w + up, c - s * w - up, c + q * w + up, c + s * w - up)
            else:
                for m in range(5):                 # the pods, all the way down the stem
                    b = a + m * 2.2
                    q = top.lerp(at, 0.1 * m + 0.02)
                    ax = polar(b, 0.9).normalized()
                    s = polar(b + 1.57) * 0.005
                    tri('pod', q, q + ax * 0.035 + s, q + ax * 0.078); tri('pod', q, q + ax * 0.078, q + ax * 0.035 - s)
        if look == 'flower':
            for k in range(3):
                oval('plant', p + bend * 0.3 + UP * h * (0.15 + 0.13 * k), a0 + k * 2.2, 0.18, 0.085, 0.1 - 0.15 * k)


def edge_corn():
    for i in range(14):
        p = Vector(((i // 2 + 0.5 + rnd.uniform(-0.3, 0.3)) / 7 * PX - PX / 2, (-0.17 if i % 2 else 0.2) + rnd.uniform(-0.05, 0.05), 0))
        a0, h = rnd.uniform(-0.8, 0.8) + 1.57, 2.5 * rnd.uniform(0.86, 1.03)
        t = p + polar(rnd.uniform(0, 6.28)) * rnd.uniform(0, 0.12) + UP * h
        post('plant', p, t, 0.028, 0.011)
        for k in range(10):                        # leaves from the foot up, the lowest dead and hanging
            z = 0.07 + 0.085 * k + rnd.uniform(-0.02, 0.02)
            low = k < 4
            strap('plant', p.lerp(t, z), a0 + k * math.pi + rnd.uniform(-0.7, 0.7), rnd.uniform(0.42, 0.62) if low else 0.78 * rnd.uniform(0.75, 1.05), 0.048, 0.2 if low else 0.4, rnd.uniform(1.1, 1.5) if low else rnd.uniform(0.8, 1.1), 3)
        for k in range(3):
            stalk('tassel', t - UP * 0.05, t + polar(k * 1.6 + a0) * (0.09 if k else 0.01) + UP * (0.17 if k else 0.26), 0.02)
        b = a0 + (0.2 if i % 2 else 3.3)
        spike('ear', p.lerp(t, 0.42) + polar(b) * 0.06, polar(b, 0.4), 0.27, 0.036)


def edge_hay():
    for i, p in enumerate(edge_places(70, 1.2)):
        a, h = rnd.uniform(0, 6.28), 0.75 * rnd.uniform(0.6, 1.02)
        if i % 5 < 3:
            strap('plant', p, a, h * 1.15, 0.012, 0.93, rnd.uniform(0.15, 0.5), 2); continue
        top = p + out_lean(p, 0.15) + UP * h
        stalk('leaf', p, top, 0.008)
        for k in range(4):
            oval('leaf', p.lerp(top, 0.3 + 0.2 * k), a + k * 2.4, 0.045, 0.03, 0.4)
        if i % 2:
            spike('flower', top + UP * 0.015, UP, 0.045, 0.014, 1)


def verge():
    # the grass that grows over the border of the ploughed ground: tufts, not a line
    for t in range(9):
        c = Vector((rnd.uniform(-PX / 2, PX / 2), rnd.gauss(0, 0.13), 0))
        big = rnd.uniform(0.5, 1.15)
        for i in range(9):
            p = c + polar(rnd.uniform(0, 6.28)) * rnd.uniform(0, 0.06) * big
            strap('leaf', p, rnd.uniform(0, 6.28), 0.27 * big * rnd.uniform(0.6, 1.2), 0.011, 0.95, rnd.uniform(0.2, 0.7), 2)


def straw(z, dz, y=None):
    p = Vector((rnd.uniform(-PX / 2, PX / 2), rnd.uniform(-PY / 2, PY / 2) if y is None else y, z))
    a, L = rnd.uniform(0, 6.28), rnd.uniform(0.1, 0.28)
    d = polar(a) * L / 2 + UP * rnd.uniform(-dz, dz) * 0.5
    s = polar(a + 1.57) * 0.0045
    lo = max(0, 0.006 - (p - d).z, 0.006 - (p + d).z)
    p = p + UP * lo
    quad('leaf', p - d - s, p + d - s, p + d + s, p - d + s)


def cornstubble(x):
    if not x:
        for p in places(8, 1, 0.03):
            post('plant', p, p + polar(rnd.uniform(0, 6.28)) * 0.02 + UP * rnd.uniform(0.18, 0.28), 0.026, 0.026)
    for i in range(26 if x else 12):
        p = Vector((rnd.uniform(-PX / 2, PX / 2), rnd.uniform(-PY / 2, PY / 2), rnd.uniform(0.01, 0.12 if x else 0.03)))
        strap('leaf', p, rnd.uniform(0, 6.28), rnd.uniform(0.2, 0.45), 0.04, 0.15, 0.2, 2)


CROPS = {
    'wheat': (wheat, ['sprout', 'leafy', 'head', 'turning', 'ripe']),
    'canola': (canola, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'corn': (corn, ['sprout', 'leafy', 'head', 'turning', 'ripe']),
    'potato': (potato, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'carrot': (carrot, ['sprout', 'leafy', 'head', 'ripe']),
    'squash': (squash, ['sprout', 'leafy', 'flower', 'turning', 'ripe']),
    'bean': (bean, ['sprout', 'leafy', 'flower', 'ripe']),
    'hay': (hay, ['sprout', 'leafy', 'head', 'ripe']),
}
SECOND = ('head', 'flower', 'tassel', 'pod', 'fruit')


# --- the closed stand from above --------------------------------------------------------------------------
def picture(name, plant, H, thick, size):
    """`thick` times the patches of 3.04 m x 3.04 m, seen from straight above, wrapped at the edges."""
    N, M = size * 2, 3.04
    z = np.zeros((N, N), np.float32); lum = np.full((N, N), 0.3, np.float32); two = np.zeros((N, N), np.float32)
    for again in range(thick):
        for ix in range(2):
            for iy in range(4):
                for x in (False, True):
                    tris.clear(); plant(x)
                    ox, oy = (ix + 0.5) * PX, (iy + 0.5) * PY
                    for role, L in tris.items():
                        tint = 1 if role in SECOND else 0
                        for t in L:
                            P = np.array([((v.x + ox) / M * N, (v.y + oy) / M * N, v.z) for v in t], np.float32)
                            n = (t[1] - t[0]).cross(t[2] - t[0])
                            if n.length < 1e-12:
                                continue
                            n.normalize()
                            if n.z < 0:
                                n = -n
                            shade = 0.62 + 0.38 * max(0.0, n.dot(Vector((0.42, 0.3, 0.86)).normalized())) + rnd.uniform(-0.05, 0.05)
                            x0, x1 = int(np.floor(P[:, 0].min())), int(np.ceil(P[:, 0].max()))
                            y0, y1 = int(np.floor(P[:, 1].min())), int(np.ceil(P[:, 1].max()))
                            d = (P[1, 0] - P[0, 0]) * (P[2, 1] - P[0, 1]) - (P[2, 0] - P[0, 0]) * (P[1, 1] - P[0, 1])
                            if abs(d) < 1e-4:
                                d = 1e-4
                            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
                            u = ((X - P[0, 0]) * (P[2, 1] - P[0, 1]) - (P[2, 0] - P[0, 0]) * (Y - P[0, 1])) / d
                            v = ((P[1, 0] - P[0, 0]) * (Y - P[0, 1]) - (X - P[0, 0]) * (P[1, 1] - P[0, 1])) / d
                            e = 0.02
                            m = (u >= -e) & (v >= -e) & (u + v <= 1 + e)
                            if not m.any():
                                continue
                            h = P[0, 2] + u * (P[1, 2] - P[0, 2]) + v * (P[2, 2] - P[0, 2])
                            yy, xx, hh = Y[m].astype(int) % N, X[m].astype(int) % N, h[m]
                            on = hh > z[yy, xx]
                            z[yy[on], xx[on]] = hh[on]; lum[yy[on], xx[on]] = shade; two[yy[on], xx[on]] = tint
    # deep between the plants it is dark: how far below what stands round it
    around = z.copy()
    for r in (3, 9, 27):
        for ax in (0, 1):
            around = sum(np.roll(around, k * r // 3, ax) for k in range(-3, 4)) / 7
    hi = max(H * 0.95, 0.01)
    dark = np.clip(1 - 1.1 * np.clip(around - z, 0, None) / hi - 0.35 * np.clip(1 - z / hi, 0, 1), 0.16, 1)
    A = np.stack([lum * dark, two, np.clip(z / hi, 0, 1)], 2).reshape(size, 2, size, 2, 3).mean((1, 3))
    save(name, A)


def save(name, A):
    img = bpy.data.images.new(name, A.shape[1], A.shape[0])
    B = np.ones((A.shape[0], A.shape[1], 4), np.float32); B[:, :, :3] = A
    img.pixels.foreach_set(B.ravel())
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'textures', 'farm', 'crop_%s.webp' % name)
    img.filepath_raw = os.path.abspath(f); img.file_format = 'WEBP'
    img.save(quality=82)
    print('picture %-14s mean light %.2f, second colour %.2f, height %.2f, bare %.3f' % (name, A[:, :, 0].mean(), A[:, :, 1].mean(), A[:, :, 2].mean(), (A[:, :, 2] < 0.02).mean()))


def ground():
    """The bare ground, 3.04 m square: red ploughed furrows, green worked and drilled earth, blue straw lying on stubble."""
    n = 512
    g = np.random.default_rng(5)
    y, x = np.mgrid[0:n, 0:n] / n

    def noise(f):
        a = g.random((f, f)); i = x * f; j = y * f
        i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        q = lambda b, c: a[(j0 + b) % f, (i0 + c) % f]
        return (q(0, 0) * (1 - u) + q(0, 1) * u) * (1 - v) + (q(1, 0) * (1 - u) + q(1, 1) * u) * v
    clod = 0.45 * noise(24) + 0.3 * noise(56) + 0.25 * noise(130)
    fine = 0.3 * noise(48) + 0.35 * noise(110) + 0.35 * noise(230)
    w = (y * 8 + 0.12 * (noise(6) - 0.5) + 0.35 * (clod - 0.5)) % 1            # eight furrows of 38 cm
    slice_ = np.where(w < 0.72, 0.62 + 0.45 * w, 0.95 - 2.6 * (w - 0.72))      # the turned slice, then the furrow's dark side
    R = np.clip(slice_ * (0.62 + 0.75 * clod), 0, 1)
    d = np.abs(((y * 16 + 0.05 * (noise(10) - 0.5)) % 1) - 0.5)
    G = np.clip((0.55 + 0.75 * fine) * np.where(d < 0.12, 0.8, 1.0), 0, 1)
    tris.clear()
    B = np.clip(0.42 + 0.35 * fine, 0, 1)
    d = np.abs(((y * 16) % 1) - 0.5)
    B = np.where((d < 0.14) & (noise(200) > 0.42), 0.62 + 0.35 * noise(180), B)
    for i in range(2600):
        a, L, px, py = g.uniform(0, 6.28), g.uniform(16, 48), g.uniform(0, n), g.uniform(0, n)
        t = np.arange(0, L, 0.5); s = g.uniform(0.75, 1)
        B[(py + np.sin(a) * t).astype(int) % n, (px + np.cos(a) * t).astype(int) % n] = s
    save('ground', np.stack([R, G, B], 2).astype(np.float32))


if '--no-pictures' not in sys.argv:
    PICTURES = [('wheat_leafy', wheat, 'leafy', 0.35, 8, 512), ('wheat_ear', wheat, 'ripe', 0.87, 16, 512), ('canola_leafy', canola, 'leafy', 0.3, 2, 256),
                ('canola_flower', canola, 'flower', 1.2, 8, 512), ('canola_pod', canola, 'ripe', 1.25, 15, 512), ('corn_leafy', corn, 'leafy', 0.9, 2, 256),
                ('corn_top', corn, 'head', 2.6, 4, 512), ('potato', potato, 'flower', 0.55, 2, 256), ('carrot', carrot, 'ripe', 0.42, 1, 256),
                ('squash', squash, 'flower', 0.5, 2, 256), ('bean', bean, 'leafy', 0.33, 3, 256), ('hay', hay, 'ripe', 0.75, 14, 512)]
    only = [a[7:] for a in sys.argv if a.startswith('--only=')]
    for name, fn, look, H, thick, size in PICTURES:
        if not only or name in only[0].split(','):
            rnd.seed(name); picture(name, lambda x: fn(look, x), H, thick, size)
    ground()

# --- the patches ------------------------------------------------------------------------------------------
reset()
mat = material('crop', (0.3, 0.45, 0.15), 0.85)
objs = []


def flush(name):
    for role, L in tris.items():
        bm = bmesh.new()
        for t in L:
            bm.faces.new([bm.verts.new(v) for v in t])
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
        ob = new_object('%s_%s' % (name, role), bm, mat, smooth=True)
        objs.append(ob)
    tris.clear()


for crop, (fn, looks) in CROPS.items():
    for look in looks:
        for x in (False, True):
            rnd.seed('%s%s%s' % (crop, look, x)); tris.clear(); fn(look, x)
            flush('crop%s_%s_%s' % ('x' if x else '', crop, look))
for x in (False, True):
    rnd.seed(3); tris.clear(); stubble(x); flush('crop%s_any_stubble' % ('x' if x else ''))
    rnd.seed(4); tris.clear(); cornstubble(x); flush('crop%s_corn_stubble' % ('x' if x else ''))
for name, fn in {'wheat_any': edge_wheat, 'canola_flower': lambda: edge_canola('flower'), 'canola_any': lambda: edge_canola('ripe'), 'corn_any': edge_corn, 'hay_any': edge_hay, 'any_verge': verge}.items():
    rnd.seed('edge' + name); tris.clear(); fn(); flush('crope_' + name)
# (no normals: the game lights a field from above as one, js/crops.js)
os.makedirs(OUT_DIR, exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT_DIR, 'crops.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_normals=False, export_texcoords=False, export_materials='NONE', export_colors=False, export_extras=False, export_cameras=False, export_lights=False)
n = {}
for o in objs:
    k = '_'.join(o.name.split('_')[:3]); n[k] = n.get(k, 0) + tri_count([o])
print('triangles', n)
