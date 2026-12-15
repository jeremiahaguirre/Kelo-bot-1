# Hull kit for the canoe and the kayak (tools/blender/vehicles/canoe.py, kayak.py). Original work, CC0.
# The same numbers as js/gearmodels.js paddleHullStation / paddleHullPoint / kayakDeckY / kayakInCockpit
# (metres, game frame: x the bow, y up, z Kelo's right is -z ... his left +z, as the rowboat).
import math
from vkit import *
from vkit import _obj

NX, NU = 32, 12


def station(D, t):
    a = abs(t)
    w = max(0.005, D['beam'] / 2 * max(0.0, 1 - a ** 2.2) ** 0.6)
    top = D['depth'] + (D['bowH'] - D['depth']) * a ** 3 if 'bowH' in D else D['sheer'] + 0.02 * a * a
    return t * D['len'] / 2, w, top, D['rocker'] * t * t


def point(D, st, g, inset=0.0):
    x, w, top, bottom = st
    k = 0.6 if 'bowH' in D else 0.8
    return (x, D['keel'] + top - (top - bottom - inset) * math.sin(g) ** k, max(0.002, w - inset) * math.cos(g))


def skin(D, name, material, parent, inset, inward):
    bm = bmesh.new()
    rows = []
    for i in range(NX + 1):
        st = station(D, i / NX * 2 - 1)
        rows.append([bm.verts.new(g2b(*point(D, st, math.pi * j / NU, inset))) for j in range(NU + 1)])
    for i in range(NX):
        for j in range(NU):
            q = (rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
            bm.faces.new(q if not inward else q[::-1])
    bm.normal_update()
    f = [f for f in bm.faces if rows[NX // 2][NU // 2] in f.verts][0]
    if (f.normal.z < 0) == inward:
        for f in bm.faces:
            f.normal_flip()
    o = _obj(name, bm, material, parent, (0, 0, 0), None)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tube(name, pts, r, material, parent, verts=8, closed=False):
    """A tube along game-frame points (metres) in the parent's frame."""
    bm = bmesh.new()
    P = [g2b(*p) for p in pts]
    n = len(P)
    rings = []
    for k, p in enumerate(P):
        if closed:
            a, b = P[(k - 1) % n], P[(k + 1) % n]
        else:
            a, b = P[max(0, k - 1)], P[min(n - 1, k + 1)]
        tng = (b - a).normalized()
        side = tng.cross(Vector((0, 0, 1)))
        if side.length < 1e-4:
            side = tng.cross(Vector((0, 1, 0)))
        side.normalize()
        up = side.cross(tng).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(2 * math.pi * v / verts) + up * math.sin(2 * math.pi * v / verts)) * r) for v in range(verts)])
    for k in range(n if closed else n - 1):
        r0, r1 = rings[k], rings[(k + 1) % n]
        for v in range(verts):
            bm.faces.new((r0[v], r0[(v + 1) % verts], r1[(v + 1) % verts], r1[v]))
    if not closed:
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _obj(name, bm, material, parent, (0, 0, 0), None)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def gunwale_pts(D, side):
    g = 0.0 if side > 0 else math.pi
    return [point(D, station(D, i / NX * 2 - 1), g) for i in range(NX + 1)]


def slab(name, centre, ax, ay, az, size, material, parent):
    """A box centred at a game-frame point with its own axes ax, ay, az (unit Vectors, game frame) and size along them."""
    c = Vector(centre)
    bm = bmesh.new()
    vs = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                p = c + ax * (sx * size[0] / 2) + ay * (sy * size[1] / 2) + az * (sz * size[2] / 2)
                vs.append(bm.verts.new(g2b(p.x, p.y, p.z)))
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([vs[i] for i in q])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, material, parent, (0, 0, 0), None)


def deck_y(D, x, z):
    t = max(-1.0, min(1.0, 2 * x / D['len']))
    _, w, top, _ = station(D, t)
    crown = D['endH'] + (D['deckH'] - D['endH']) * (1 - t * t)
    return D['keel'] + top + (crown - top) * math.cos(min(1.0, abs(z) / w) * math.pi / 2)


def in_cockpit(D, x, z):
    u = (x - D['cockX']) / (D['cockLen'] / 2); v = z / (D['cockW'] / 2)
    return u * u + v * v < 1


def js_dim(name):
    """The dims object straight from js/gearmodels.js (one source of truth)."""
    import os, re
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../js/gearmodels.js')).read()
    body = re.search(r'const %s = \{([^}]*)\}' % name, src).group(1)
    return {k.strip(): float(v) for k, v in (kv.split(':') for kv in body.split(','))}


def floor_outline(D):
    """The inside of the hull at D['floorY'], station by station: [(x, half width)] (js/gearmodels.js paddleHullFloor)."""
    k = 0.6 if 'bowH' in D else 0.8
    side = []
    for i in range(NX + 1):
        x, w, top, bottom = station(D, i / NX * 2 - 1)
        f = (D['keel'] + top - D['floorY']) / (top - bottom)
        if f >= 1 or f <= 0:
            continue
        side.append((x, w * math.cos(math.asin(f ** (1 / k))) * 0.97))
    return side


def hull_floor(D, material, parent):
    """The floor laid in the hull over the water line (as the rowboat's floorboards), 1 cm thick, its top at floorY."""
    side = floor_outline(D)
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(g2b(x, D['floorY'] - 0.01, w)) for x, w in side] + [bm.verts.new(g2b(x, D['floorY'] - 0.01, -w)) for x, w in reversed(side)])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, 0.01))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj('floor', bm, material, parent, (0, 0, 0), None)
