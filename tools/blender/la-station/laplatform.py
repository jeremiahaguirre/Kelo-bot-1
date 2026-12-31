# Platform 1 and the island beneath their roofs (for inside.py, which bakes them with the hall): paving in cast slabs, a line of ribbed yellow slabs before the edge,
# the roofs' undersides in pale panels, the lamps' light. The bodies they lie on: line.py. Game units, x from the hall's front, z from its middle.
import random
from way import *
T = P['line']; SX0, SX1 = T['side']; IX0, IX1 = T['island']; Z0, Z1 = T['z0'], T['z1']; TOP = PL + .004
def build(K):
    mesh, box, flat, turned = (K[k] for k in ('mesh', 'box', 'flat', 'turned')); lamps = []
    def field(x0, x1, z0, z1): flat('paving', TOP, [(z0, x0, x1), (z1, x0, x1)])
    tac = 1.0   # (ribbed slabs 0.6 m wide, 0.6 m from the edge)
    for x0, x1, z0, z1, edges in ((SX0 + .15, SX1, Z0 + .15, T['narrowAt'], (1,)), (T['sideNarrow'] + .15, SX1, T['narrowAt'], Z1 - .15, (1,)), (IX0, IX1, Z0 + .15, Z1 - .15, (-1, 1))):
        a, b = x0, x1
        for s in edges:
            e = x1 if s > 0 else x0; q = sorted((e - s * .9, e - s * (.9 + tac))); flat('tactile', TOP, [(z0, *q), (z1, *q)]); r = sorted((e, e - s * .9)); field(*r, z0, z1)
            if s > 0: b = q[0]
            else: a = q[1]
        field(a, b, z0, z1)
    # --- the roofs' undersides: panels 1.9 m long between the arms, a dark joint between, close under the plate
    for x0, x1, z0, z1, y, posts, px in ((31.3, SX1 + .5, Z0 + .5, T['roofTo'], T['roofSide'], T['postsSide'], 34.2), (IX0 - .5, IX1 + .5, Z0 + .5, Z1 - 1.0, T['roof'], None, (IX0 + IX1) / 2)):
        if not posts: n = max(1, round((z1 - z0 - 6) / 9)); posts = [z0 + 3 + (z1 - z0 - 6) * i / n for i in range(n + 1)]
        # boards of oak 19 cm wide along the platform, a dark open joint between them, their ends staggered: each its own bit of the wood. One sheet in the light's picture
        a, b = x0 + .42, x1 - .42; k = round((b - a) / .304); w = (b - a) / k; flat('black', y - .004, [(z0 + .02, a, b), (z1 - .02, a, b)]).data.flip_normals(); v, f, n = [], [], 7.6
        for i in range(k):
            z = z0 + .02 - n * ((i * 7 % 12) / 12)
            while z < z1 - .02:
                u, e = max(z, z0 + .02) + .006, min(z + n, z1 - .02) - .006; z += n
                if e - u > .1: f.append(tuple(range(len(v), len(v) + 4))); v += [(q, y - .02, r) for q, r in ((a + i * w + .011, u), (a + (i + 1) * w - .011, u), (a + (i + 1) * w - .011, e), (a + i * w + .011, e))]
        o = mesh('board', v, f); me = o.data; uv = me.uv_layers.new(name='UVMap').data; rb = random.Random(5)
        for q in me.polygons:
            c, d = rb.uniform(0, 7), rb.uniform(0, 7)
            if q.normal.z > 0: q.flip()
            for l in q.loop_indices: p = me.vertices[me.loops[l].vertex_index].co; uv[l].uv = (p.x + c, p.y + d)
        K['lie'](o, 'roofside' if x0 < 40 else 'roofisle', [('board', [(a, y - .02, z0), (b, y - .02, z0), (b, y - .02, z1), (a, y - .02, z1)])], (0, -1, 0))
        for p, q in zip(posts, posts[1:]): lamps += [(px + (x1 - x0) * s, y - .235, (p + q) / 2) for s in ((-.25, .25) if x1 - x0 < 13 else (-.27, .27))]
    # --- benches of oak slats on steel, a bin beside each, the signs' rods up to the roof (their places: js/lastation.js)
    ix = (IX0 + IX1) / 2
    for x, z in BENCH:
        for i in range(5): u = x + (i - 2) * .125; box('seat', u - .054, u + .054, PL + .66, PL + .73, z - 1.2, z + 1.2, .012)
        for d in (-.85, .85): box('steel', x - .27, x + .27, PL + .6, PL + .66, z + d - .05, z + d + .05, .01); [box('steel', x + e - .04, x + e + .04, PL + .004, PL + .6, z + d - .05, z + d + .05, .01) for e in (-.2, .2)]
        turned('steel', x, z + 2.2, [(.3, PL + .004), (.32, PL + .05), (.36, PL + 1.38), (.38, PL + 1.4), (.38, PL + 1.5), (.2, PL + 1.5), (.2, PL + 1.3)], 24)
    for x, z, w, y in [(34.2, z, 1.9, 3.95) for z in (-12, 7.2)] + [(ix, z, 1.9, 3.95) for z in (-18, 8, 32, 47)] + [(34.8, -2.4, 1.8, 4.42)]:
        for d in (-w, w): box('steel', x - .03, x + .03, PL + y - .02, (T['roofSide'] if x < 40 else T['roof']) - .03, z + d - .03, z + d + .03, .006)
    return lamps
BENCH = [(34.2, -40.6), (34.2, -2.4), (34.2, -30.2)] + [((IX0 + IX1) / 2, z) for z in (-34, -10, 14, 38, 54)]
