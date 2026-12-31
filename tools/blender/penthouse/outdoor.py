# Furniture for terraces, shared by terrace.py and roof.py: loungers, woven round chairs, teak armchairs, stools. Each faces +z before it is turned (a lounger's
# feet to -x). They belong to the node furn.S. Original work, CC0. Real sizes (est. from common outdoor furniture).
import math
from plib import *
from mathutils import Matrix, Vector
def tilt(o, x, y, z, a):
    """Turn a piece about the z-axis line through (x, y), a in degrees: up at its +x end."""
    R = Matrix.Translation(kb._g2b(x, y, z)) @ Matrix.Rotation(-math.radians(a), 4, 'Y') @ Matrix.Translation(-Vector(kb._g2b(x, y, z)))
    bpy.context.view_layer.update(); o.data.transform(R @ o.matrix_world); o.matrix_world = Matrix.Identity(4)
import real, furn
from real import rbox, padded, cushion, taper, smoothpts, turnedr, pile
def soft(x0, x1, y0, y1, z0, z1, k='cushion', seed=0): return padded(x0, x1, y0, y1, z0, z1, k, (y1 - y0) * .46, .010, .13, seed=seed, crease=.006)
def lounger(x, z, yaw=0, back=48, seed=0):
    """Feet to -x (the pool), its back to +x: a teak frame with eased edges, a mattress in five stuffed parts, a roll for the head."""
    with Put(x, 0, z, yaw):
        for s in (-1, 1): rbox(-1.0, .98, .22, .29, s * .33 - .025, s * .33 + .025, 'teak', .008, 2)
        for a in (-.92, .86):
            for s in (-1, 1): taper((a, 0, s * .33), (a, .225, s * .33), .045, .06, 'teak', .006)
            rbox(a - .025, a + .025, .1, .15, -.3, .3, 'teak', .006)
        for i in range(12): rbox(-.98 + i * .11, -.895 + i * .11, .285, .305, -.33, .33, 'teak', .004)
        for i in range(3): soft(-.985 + i * .437, -.552 + i * .437, .305, .40, -.32, .32, seed=seed + i)
        for s in (-1, 1): tilt(rbox(.33, 1.02, .285, .315, s * .3 - .025, s * .3 + .025, 'teak', .006), .33, .3, 0, back)
        for i in range(6): tilt(rbox(.36 + i * .115, .44 + i * .115, .29, .31, -.3, .3, 'teak', .004), .33, .3, 0, back)
        for i, (a, b) in enumerate(((.34, .685), (.69, 1.03))): tilt(soft(a, b, .315, .41, -.32, .32, seed=seed + 4 + i), .33, .3, 0, back)
        tilt(soft(.80, 1.0, .40, .49, -.26, .26, 'rustpillow', seed + 7), .33, .3, 0, back); bar(furn.S, (.72, .27, 0), (.72, .7, 0), .03, 'teak')
def sidestool(x, z, k='teak'): turnedr(((.001, 0), (.17, 0), (.18, .012), (.115, .20), (.19, .43), (.205, .445), (.20, .46), (.001, .46)), x, z, k, 36)
def tub(x, z, yaw):
    """A round woven chair, open to its front (+z before it is turned)."""
    with Put(x, 0, z, yaw):
        n, rows, V, F = 40, 8, [], []
        def rim(a): return .5 + .34 * (max(0, -math.sin(a) * .5 + .5) ** 1.3)
        for side in (0, 1):
            for r in range(rows + 1):
                t = r / rows
                for i in range(n):
                    a = 2 * math.pi * i / n; h = rim(a); y = .17 + (h - .17) * t; R = .25 + .19 * math.sin(min(1, t * 1.25) * math.pi / 2) - side * .028 + .005 * math.sin(a * 20) * (1 if r % 2 else -1)
                    V.append((math.cos(a) * R, y + side * .012, math.sin(a) * R))
        w = (rows + 1) * n
        for r in range(rows):
            for i in range(n):
                q = (r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i); F += [q, tuple(w + k for k in reversed(q))]
        for i in range(n): F += [(rows * n + i, rows * n + (i + 1) % n, w + rows * n + (i + 1) % n, w + rows * n + i), (i, w + i, w + (i + 1) % n, (i + 1) % n)]
        mesh(furn.S, V, F, 'wicker')
        tube(furn.S, [(math.cos(2 * math.pi * i / 40) * .425, rim(2 * math.pi * i / 40) + .005, math.sin(2 * math.pi * i / 40) * .425) for i in range(41)], .022, 'teak', 8)
        turned(furn.S, ((.24, .2), (.25, .22)), 0, 0, 'wicker', 24)
        turned(furn.S, ((.18, .29), (.24, .3), (.285, .36), (.29, .42), (.23, .45), (.0001, .455)), 0, .01, 'cushion', 28)
        V, F = [], []                                              # the back's cushion, bent to the shell
        for i in range(13):
            a = math.radians(200 + i * 140 / 12); e = 1 - abs(i - 6) / 6 * .35
            for R, y in ((.36, .46), (.385, .46 + .3 * e), (.32, .48 + .31 * e), (.26, .44 + .2 * e), (.26, .45)): V.append((math.cos(a) * R, y, math.sin(a) * R))
        for i in range(12):
            for k in range(5): F.append((i * 5 + k, i * 5 + (k + 1) % 5, i * 5 + 5 + (k + 1) % 5, i * 5 + 5 + k))
        mesh(furn.S, V, F + [(0, 1, 2, 3, 4), (60, 61, 62, 63, 64)], 'cushion')
        for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube(furn.S, [(c * .22, .2, s * .22), (c * .31, 0, s * .31)], .02, 'teak', 8)
def armchair(x, z, yaw, seed=0):
    with Put(x, 0, z, yaw):
        for sx in (-1, 1):
            for sz, h in ((-.34, .5), (.34, .605)): taper((sx * .35, 0, sz), (sx * .35, h, sz), .042, .06, 'teak', .007)
            rbox(sx * .35 - .045, sx * .35 + .045, .6, .635, -.36, .4, 'teak', .010, 2)
            for y0, y1 in ((.24, .31), (.42, .46)): rbox(sx * .35 - .017, sx * .35 + .017, y0, y1, -.33, .33, 'teak', .004)
        for sz in (-.34, .34): rbox(-.34, .34, .24, .31, sz - .02, sz + .02, 'teak', .005)
        for i in range(6): rbox(-.33, .33, .3, .315, -.31 + i * .11, -.24 + i * .11, 'teak', .003)
        cushion((0, .385, .06), .64, .64, .14, 'cushion', 90, seed=seed, side=.09, fill=5, res=.05, piping='cushion', dent=(0, -.02, .18, .02), soft=1.6)
        for sx in (-1, 1): taper((sx * .33, .26, -.3), (sx * .33, .86, -.46), .045, .04, 'teak', .006)
        for i in range(4): bar(furn.S, (-.33, .46 + i * .125, -.345 - i * .034), (.33, .46 + i * .125, -.345 - i * .034), .04, 'teak')
        cushion((0, .665, -.27), .62, .46, .15, 'cushion', 15, seed=seed + 1, side=.05, fill=5, res=.05, piping='cushion', dent=(0, -.06, .16, .015), soft=1.4)
