# Kelo-1 — the young trees on the farm's uncleared land (TREE-1): Engelmann spruce and paper birch, built in metres.
# Run: blender -b --python tools/blender/nature/farmtrees.py
# Writes assets/models/nature/farmtrees.glb (two shapes of each kind, one light one for far off, one trunk with its root plate).
#
# Sizes: as the land's trees always were (js/farmland.js: a crown from 1.3 u up to 5.7 u, 2.6 to 2.8 u across, the trunk 2.2 u and its root 0.5 u under the
# ground, at 1.6 u a metre): saplings 3.4 to 3.6 m tall. The dozer pushes them whole, so his way with them, their heaps and the saw are as they were.
#
# Names the game reads (js/farmtrees.js):
#   spruce_trunk, birch_trunk        the log with the root plate: what stays once the limbs are off (what is solid)
#   spruce_<a|b>_boughs, spruce_far_boughs   bough cards, v = 0 at the trunk's end, 1 at the tip (the valley firs' bough picture)
#   birch_<a|b|far>_limbs            the leader and the branches (bare in winter)
#   birch_<a|b>_leaves               leaf cards, uv 0..1 (the valley broadleafs' leaf picture)
#   birch_far_leaves                 fewer, larger cards
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

U = 1 / 1.6   # a game unit in metres: the numbers below are in units, as js/farmland.js has them
reset()
bark_m = material('spruce_bark', (0.13, 0.09, 0.06), 0.95)
birch_m = material('birch_bark', (0.75, 0.72, 0.66), 0.8)
twig_m = material('birch_twig', (0.16, 0.10, 0.07), 0.9)
leaf_m = material('leaves', (0.22, 0.36, 0.12), 0.75, alpha_clip=True)
bough_m = material('boughs', (0.10, 0.20, 0.10), 0.8, alpha_clip=True)


def V(x, y, z):
    return Vector((x * U, y * U, z * U))


def wrap_uv(ob, birch=False):
    """u once round the trunk (a face over the seam goes past 1). v up it: a metre each for the spruce. The birch's bark is one picture from the ground up
    (js/farmtrees.js farmBirchBark): earth 0 to 0.06, the log's white 0.08 to 0.74, then from white to the brown of thin twigs at 1."""
    me = ob.data
    uvl = me.uv_layers.new(name='UVMap')

    def up(co):
        z, r = co.z / U, math.hypot(co.x, co.y) / U
        if not birch:
            return co.z
        if birch == 'limbs':
            return 0.76 + 0.22 * min(1, r / 0.55 + max(0, z - 3.6) / 1.2)
        return 0.02 if z < -0.12 or r > 0.36 else max(0.08, 0.1 + 0.64 * z / 2.35)
    for p in me.polygons:
        us = [(math.atan2(me.vertices[i].co.y, me.vertices[i].co.x) / (2 * math.pi)) % 1.0 for i in p.vertices]
        wrap = max(us) - min(us) > 0.5
        for li, vi, u in zip(p.loop_indices, p.vertices, us):
            uvl.data[li].uv = (u + 1 if wrap and u < 0.5 else u, up(me.vertices[vi].co))


def trunk(name, mat, top, r0, seed):
    """The log: a flared foot, straight up to where the saw topped it, and under the ground the root plate with its torn roots."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    prof = [(-0.10, r0 * 2.0), (0.0, r0 * 1.5), (0.16, r0 * 1.08), (top * 0.5, r0 * 0.84), (top, r0 * 0.6)]
    tube(bm, [V(0, 0, z) for z, r in prof], [r * U for z, r in prof], sides=8)
    # the plate: earth and roots, thin at its rim, uneven
    n = 10
    rim = [rnd.uniform(0.42, 0.6) for _ in range(n)]
    ring = lambda k, z, f: bm.verts.new(V(math.cos(2 * math.pi * k / n) * rim[k] * f, math.sin(2 * math.pi * k / n) * rim[k] * f, z + rnd.uniform(-0.03, 0.03)))
    a = [ring(k, -0.08, 0.45) for k in range(n)]
    b = [ring(k, -0.2, 1.0) for k in range(n)]
    c = [ring(k, -0.4, 0.6) for k in range(n)]
    foot = bm.verts.new(V(0, 0, -0.5))
    for k in range(n):
        m = (k + 1) % n
        bm.faces.new((a[m], a[k], b[k], b[m]))
        bm.faces.new((b[m], b[k], c[k], c[m]))
        bm.faces.new((c[m], c[k], foot))
    # roots out of the plate, torn off
    for k in range(6):
        w = 2 * math.pi * (k + rnd.uniform(-0.3, 0.3)) / 6
        d = Vector((math.cos(w), math.sin(w), 0))
        tube(bm, [V(d.x * 0.3, d.y * 0.3, -0.2), V(d.x * 0.62, d.y * 0.62, -0.27), V(d.x * rnd.uniform(0.75, 0.95), d.y * rnd.uniform(0.75, 0.95), -0.42)],
             [0.06 * U, 0.04 * U, 0.018 * U], sides=4)
    # stubs where the lowest limbs died off
    for k in range(5):
        w, z = rnd.uniform(0, 6.28), rnd.uniform(0.5, top - 0.15)
        r = r0 * (1 - 0.4 * z / top)
        tube(bm, [V(math.cos(w) * r * 0.7, math.sin(w) * r * 0.7, z), V(math.cos(w) * (r + 0.07), math.sin(w) * (r + 0.07), z + 0.03)], [0.022 * U, 0.016 * U], sides=4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_object(name, bm, mat, smooth=True)
    wrap_uv(ob, 'birch' in name)
    return ob


def bough(bm, uvl, root, a, L, drop, wid, bend):
    """One spruce bough: a card in two lengths, out and down and up again at its tip, folded a little along its middle rib."""
    ca, sa = math.cos(a), math.sin(a)
    across = Vector((-sa, ca, 0))
    rows = []
    for t, w in ((0.0, 0.3), (0.55, 1.0), (1.0, 0.8)):
        z = root.z - drop * (t ** 0.8) + bend * max(0, t - 0.5) * 2
        mid = Vector((root.x + ca * L * t, root.y + sa * L * t, z))
        rows.append((t, [bm.verts.new(mid + across * (s * wid * w) - Vector((0, 0, abs(s) * wid * w * 0.35))) for s in (-1, 0, 1)]))
    for (t0, p), (t1, q) in zip(rows, rows[1:]):
        for k in (0, 1):
            f = bm.faces.new((p[k], p[k + 1], q[k + 1], q[k]))
            for loop, uv in zip(f.loops, [(k / 2, t0), ((k + 1) / 2, t0), ((k + 1) / 2, t1), (k / 2, t1)]):
                loop[uvl].uv = uv


def spruce(shape, seed, step, count, fat):
    rnd = random.Random(seed)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    lo, top = 1.45, 5.7
    z, turn = lo, rnd.uniform(0, 6)
    while z < top - 0.35:
        t = (z - lo) / (top - lo)
        R = 1.24 * (1 - t) ** 0.85 + 0.1
        n = max(4, round(count * (1 - 0.45 * t)))
        for k in range(n):
            a = turn + 2 * math.pi * k / n + rnd.uniform(-0.18, 0.18)
            L = R * rnd.uniform(0.84, 1.06)
            zz = z + rnd.uniform(-0.09, 0.09)
            # low boughs hang, high ones reach up
            drop = L * (0.42 - 0.62 * t)
            bough(bm, uvl, V(math.cos(a) * 0.05, math.sin(a) * 0.05, zz), a, L * U, drop * U, (0.17 + 0.26 * L) * fat * U, 0.1 * L * U)
        turn += 0.55 + rnd.uniform(-0.1, 0.1)
        z += step * rnd.uniform(0.85, 1.15) * (1 - 0.25 * t)
    # the leader: three thin cards standing up
    for k in range(3):
        a = turn + math.pi * k / 3
        d = Vector((math.cos(a), math.sin(a), 0)) * 0.13 * U * fat
        b0, b1 = V(0, 0, top - 0.75), V(0, 0, top)
        f = bm.faces.new([bm.verts.new(p) for p in (b0 - d, b0 + d, b1 + d * 0.5, b1 - d * 0.5)])
        for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            loop[uvl].uv = uv
    ob = new_object('spruce_%s_boughs' % shape, bm, bough_m)
    set_custom_normals(ob, lambda co: Vector((co.x, co.y, 0)).normalized() * 0.9 + Vector((0, 0, 0.7)) if (abs(co.x) + abs(co.y)) > 1e-4 else Vector((0, 0, 1)))
    return ob


def birch(shape, seed, limbs, cards, size):
    near = shape != 'far'
    rnd = random.Random(seed)
    bm = bmesh.new()
    tips = []
    lead = [V(0, 0, 2.1), V(rnd.uniform(-0.06, 0.06), rnd.uniform(-0.06, 0.06), 3.2), V(rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), 4.3), V(rnd.uniform(-0.15, 0.15), rnd.uniform(-0.15, 0.15), 5.15)]
    tube(bm, lead, [0.115 * U, 0.08 * U, 0.045 * U, 0.015 * U], sides=6 if near else 3)
    at = lambda z: next(p.lerp(q, (z * U - p.z) / (q.z - p.z)) for p, q in zip([V(0, 0, 0)] + lead, lead) if z * U <= q.z + 1e-6)
    turn = rnd.uniform(0, 6)
    for k in range(limbs):
        t = k / (limbs - 1)
        z = 1.55 + 3.1 * t
        a = turn + k * 2.4 + rnd.uniform(-0.3, 0.3)
        reach = (1.15 * math.sin(math.pi * (0.24 + 0.62 * t)) + 0.1) * rnd.uniform(0.85, 1.05)
        s = at(z)
        up = 0.75 + 0.5 * t
        d = Vector((math.cos(a), math.sin(a), 0))
        # up and out, the thin end hanging over
        p1 = s + (d * 0.45 * reach + Vector((0, 0, 0.5 * up * reach))) * U
        p2 = s + (d * 0.82 * reach + Vector((0, 0, 0.72 * up * reach))) * U
        p3 = s + (d * reach + Vector((0, 0, 0.62 * up * reach))) * U
        if near:
            tube(bm, [s, p1, p2, p3], [0.045 * U * (1.2 - 0.5 * t), 0.03 * U, 0.018 * U, 0.008 * U], sides=4)
        else:
            tube(bm, [s, p1, p3], [0.05 * U, 0.035 * U, 0.015 * U], sides=3)
        tips += [(p1, 0.5), (p2, 0.9), (p3, 1.0)]
        for side in (-1, 1):
            b = a + side * rnd.uniform(0.6, 1.0)
            e = p1 + (Vector((math.cos(b), math.sin(b), 0)) * 0.45 * reach + Vector((0, 0, rnd.uniform(0.1, 0.35)))) * U
            if near:
                tube(bm, [p1, e], [0.018 * U, 0.007 * U], sides=3)
            tips.append((e, 1.0))
    tips += [(lead[2], 0.8), (lead[3], 1.0), (lead[3] - V(0, 0, 0.35), 1.0)]
    wood = new_object('birch_%s_limbs' % shape, bm, twig_m, smooth=True)
    wrap_uv(wood, 'limbs')

    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    mid = V(0, 0, 3.4)
    for k in range(cards):
        tip, w = tips[(k * 7) % len(tips)]
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        p = tip + v * rnd.uniform(0.05, 0.34) * U
        # (inside the crown it always was: 1.4 round and 2.1 up and down from 3.4)
        q = (p - mid) / U
        e = math.sqrt((q.x / 1.22) ** 2 + (q.y / 1.22) ** 2 + (q.z / 1.95) ** 2)
        if e > 1:
            p = mid + (p - mid) / e
        out = ((p - mid).normalized() * 0.55 + v * 0.45).normalized()
        ref = Vector((1, 0, 0)) if abs(out.z) > 0.9 else Vector((0, 0, 1))
        t1 = ref.cross(out).normalized(); t2 = out.cross(t1).normalized()
        tw = rnd.uniform(0, 2 * math.pi)
        a1 = (t1 * math.cos(tw) + t2 * math.sin(tw) + out * rnd.uniform(-0.4, 0.4)).normalized()
        b1 = (-t1 * math.sin(tw) + t2 * math.cos(tw) + out * rnd.uniform(-0.4, 0.4)).normalized()
        h = size * rnd.uniform(0.85, 1.15) * U
        card(bm, uvl, p, a1, b1, h, h)
    leaves = new_object('birch_%s_leaves' % shape, bm, leaf_m)
    set_custom_normals(leaves, lambda co: (co - mid).normalized() * 0.85 + Vector((0, 0, 0.25)))
    return [wood, leaves]


obs = [trunk('spruce_trunk', bark_m, 2.2, 0.17, 3), trunk('birch_trunk', birch_m, 2.2, 0.15, 8),
       spruce('a', 11, 0.30, 10, 1.3), spruce('b', 23, 0.34, 9, 1.4), spruce('far', 5, 0.55, 7, 2.0),
       *birch('a', 31, 9, 260, 0.29), *birch('b', 47, 11, 280, 0.28), *birch('far', 31, 9, 80, 0.46)]
for o in obs:
    lo, hi = bounds([o])
    print('PART %-18s tris %4d  units: across %.2f x %.2f, from %.2f to %.2f' % (o.name, tri_count([o]), (hi.x - lo.x) / U, (hi.y - lo.y) / U, lo.z / U, hi.z / U))
export(obs, 'farmtrees.glb')
