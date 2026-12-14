# Kelo-1 — valley broadleaf trees and mountain Douglas firs, built in metres.
# Run: blender -b --python tools/blender/nature/trees.py
# Writes assets/models/nature/broadleaf.glb (3 shapes) and fir.glb (2 shapes).
#
# Sizes. Species: the valley broadleaf is modelled on bigleaf maple (Acer macrophyllum), the Okanagan-coast
# maple; the conifer on Douglas-fir (Pseudotsuga menziesii). Published figures for MATURE trees:
#   bigleaf maple: about 30 m tall and up to 100 cm across (Natural Resources Canada, Trees of Canada factsheet
#     322, https://tidcf.nrcan.gc.ca/en/trees/factsheet/322; USDA Forest Service, Silvics of North America, Agric.
#     Handbook 654 vol. 2, "Acer macrophyllum", Minore & Zasada 1990); mature 15-30 m, 30-90 cm DBH (Oregon
#     Wood Innovation Center, https://owic.oregonstate.edu/node/76).
#   Douglas-fir: height growth fastest at age 20-30 (Silvics of North America vol. 1, "Pseudotsuga menziesii",
#     Hermann & Lavender 1990), site index up to about 40 m at 50 years on the best coastal sites (BC Tree Species
#     Compendium, gov.bc.ca).
# The valley's trees are YOUNG ones: the broadleaf is made 8 m tall (crown about 6 m, trunk about 0.35 m across
# at chest height), the fir 14 m (about 25 years on an interior site). Those young-tree figures are read off the
# growth descriptions above; they are my estimate, not a number printed in those sources.
# The game shows each shape at the height its tree code asks for (js/naturemodels.js), so these files
# fix the proportions; the real-size step there uses the heights above.
#
# Object names the game reads (one set per shape, letter = shape):
#   broadleaf_<s>_bark   trunk and limbs (the game's bark material)
#   broadleaf_<s>_leaves leaf cards, UV 0..1 per card (the game's alpha-cut leaf-card material)
#   fir_<s>_bark, fir_<s>_core (a slim needle cone inside the boughs), fir_<s>_boughs (drooping
#   bough cards, v = 0 at the trunk end, 1 at the tip)
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

reset()
bark_m = material('bark', (0.30, 0.22, 0.16), 0.95)
leaf_m = material('leaves', (0.22, 0.36, 0.12), 0.75, alpha_clip=True)
needle_m = material('needles', (0.12, 0.22, 0.10), 0.88)
bough_m = material('boughs', (0.16, 0.28, 0.12), 0.8, alpha_clip=True)


def curve(start, direction, length, n, bend, rnd, droop=0.0):
    pts = [start.copy()]
    d = direction.normalized()
    step = length / n
    for i in range(n):
        d = (d + Vector((rnd.uniform(-bend, bend), rnd.uniform(-bend, bend), rnd.uniform(-bend, bend) - droop))).normalized()
        pts.append(pts[-1] + d * step)
    return pts


def broadleaf(shape, seed):
    rnd = random.Random(seed)
    bm = bmesh.new()
    H = 8.0
    trunk_top = rnd.uniform(2.3, 2.8)
    # trunk with a little root flare and sweep
    tp = [Vector((0, 0, 0)), Vector((0, 0, 0.35)), Vector((0.03, 0.02, 1.2)), Vector((0.06, -0.02, trunk_top))]
    tube(bm, tp, [0.30, 0.20, 0.175, 0.15], sides=9, cap_bottom=False)
    tips = []
    limbs = rnd.randint(4, 5)
    for b in range(limbs):
        a = 2 * math.pi * b / limbs + rnd.uniform(-0.35, 0.35)
        tilt = rnd.uniform(0.45, 0.85)
        dirv = Vector((math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt), math.cos(tilt)))
        L = rnd.uniform(2.8, 3.8)
        start = tp[-1] + Vector((0, 0, rnd.uniform(-0.25, 0.1)))
        pts = curve(start, dirv, L, 4, 0.12, rnd)
        tube(bm, pts, [0.11, 0.085, 0.065, 0.045, 0.03], sides=6)
        tips.append(pts[-1])
        # side branches from the middle of the limb
        for s in range(2):
            k = rnd.randint(1, 3)
            sa = a + rnd.choice((-1, 1)) * rnd.uniform(0.6, 1.1)
            sd = Vector((math.cos(sa) * 0.8, math.sin(sa) * 0.8, rnd.uniform(0.3, 0.8)))
            sp = curve(pts[k], sd, rnd.uniform(1.2, 2.0), 3, 0.15, rnd)
            tube(bm, sp, [0.05, 0.035, 0.025, 0.015], sides=5)
            tips.append(sp[-1])
    # a leader up the middle
    lp = curve(tp[-1], Vector((0, 0, 1)), H - trunk_top - 1.6, 4, 0.08, rnd)
    tube(bm, lp, [0.12, 0.09, 0.06, 0.04, 0.025], sides=6)
    tips.append(lp[-1])
    bark = new_object('broadleaf_%s_bark' % shape, bm, bark_m, smooth=True)

    # leaf clusters around the branch tips; cards face out from each cluster's centre
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    centres = []
    for t in tips:
        r = rnd.uniform(1.1, 1.5)
        c = t + Vector((0, 0, r * 0.25))
        c.z = min(c.z, H - r * 0.8)
        centres.append((c, r))
    crown_c = Vector((0, 0, (trunk_top + H) / 2 + 0.3))
    for c, r in centres:
        n = int(18 + 16 * r)
        for k in range(n):
            v = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.8, 1)))
            if v.length < 1e-3:
                v = Vector((0, 0, 1))
            v.normalize()
            p = c + v * r * (0.45 + 0.5 * rnd.random() ** (1 / 3))
            out = (p - crown_c).normalized() * 0.5 + v * 0.5
            out.normalize()
            up = Vector((1, 0, 0)) if abs(out.z) > 0.9 else Vector((0, 0, 1))
            t1 = up.cross(out).normalized(); t2 = out.cross(t1).normalized()
            tw = rnd.uniform(0, 2 * math.pi)
            a1 = t1 * math.cos(tw) + t2 * math.sin(tw)
            b1 = -t1 * math.sin(tw) + t2 * math.cos(tw)
            a1 = (a1 + out * rnd.uniform(-0.4, 0.4)).normalized(); b1 = (b1 + out * rnd.uniform(-0.4, 0.4)).normalized()
            h = rnd.uniform(0.38, 0.52)
            card(bm, uvl, p, a1, b1, h, h)
    leaves = new_object('broadleaf_%s_leaves' % shape, bm, leaf_m)
    # normals out from the whole crown (soft volume shading, as the game's own cards do)
    set_custom_normals(leaves, lambda co: (co - crown_c).normalized() * 0.85 + Vector((0, 0, 0.25)))
    return [bark, leaves]


def fir(shape, seed):
    rnd = random.Random(seed)
    H = 14.0
    bm = bmesh.new()
    tube(bm, [Vector((0, 0, 0)), Vector((0, 0, 0.3)), Vector((0, 0, 5)), Vector((0, 0, 10)), Vector((0, 0, H - 0.3))],
         [0.26, 0.17, 0.13, 0.08, 0.025], sides=8)
    bark = new_object('fir_%s_bark' % shape, bm, bark_m, smooth=True)
    # the dark core: a slim, slightly ragged cone the boughs hang over
    bm = bmesh.new()
    rings, segs = 8, 9
    base, top = 1.6, H
    verts = []
    for i in range(rings):
        t = i / (rings - 1)
        z = base + (top - base - 0.6) * t
        R = 1.25 * (1 - t) ** 1.05 + 0.08
        ring = []
        for k in range(segs):
            a = 2 * math.pi * k / segs + i * 0.3
            rr = R * rnd.uniform(0.85, 1.1)
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        verts.append(ring)
    for i in range(rings - 1):
        for k in range(segs):
            a, b = verts[i], verts[i + 1]
            bm.faces.new((a[k], a[(k + 1) % segs], b[(k + 1) % segs], b[k]))
    tip = bm.verts.new((0, 0, top))
    for k in range(segs):
        bm.faces.new((verts[-1][k], verts[-1][(k + 1) % segs], tip))
    bot = bm.verts.new((0, 0, base - 0.2))
    for k in range(segs):
        bm.faces.new((verts[0][(k + 1) % segs], verts[0][k], bot))
    core = new_object('fir_%s_core' % shape, bm, needle_m, smooth=True)
    # boughs: whorls of drooping cards, long at the bottom, short at the top
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    z = 1.5
    w = 0
    while z < H - 0.4:
        t = (z - 1.5) / (H - 1.9)
        L = 2.4 * (1 - t) ** 0.95 + 0.35
        n = 7 if t < 0.6 else 5
        off = rnd.uniform(0, 2 * math.pi)
        for k in range(n):
            a = off + 2 * math.pi * k / n + rnd.uniform(-0.2, 0.2)
            ca, sa = math.cos(a), math.sin(a)
            root = Vector((ca * 0.12, sa * 0.12, z + 0.1))
            droop = rnd.uniform(0.25, 0.45) * L
            tipp = Vector((ca * L, sa * L, z - droop + 0.15 * L * (1 - t)))
            wid = L * rnd.uniform(0.28, 0.36) + 0.12
            across = Vector((-sa, ca, 0))
            # a quad from root (narrow) to tip (wide): v = 0 at the trunk end
            vs = [bm.verts.new(root - across * wid * 0.35), bm.verts.new(root + across * wid * 0.35),
                  bm.verts.new(tipp + across * wid), bm.verts.new(tipp - across * wid)]
            f = bm.faces.new(vs)
            for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
                loop[uvl].uv = uv
        z += rnd.uniform(0.42, 0.55)
        w += 1
    boughs = new_object('fir_%s_boughs' % shape, bm, bough_m)
    set_custom_normals(boughs, lambda co: Vector((co.x, co.y, 0)).normalized() + Vector((0, 0, 0.9)) if (co.x or co.y) else Vector((0, 0, 1)))
    return [bark, core, boughs]


def broadleaf_far(seed):
    # The meadows' far trees (hundreds, instanced, js/siteterrain.js): a solid, lumpy crown (UV-mapped for the
    # game's leaf texture) on a trunk with three limbs, about 300 triangles, same 8 m tree.
    from mathutils import noise
    rnd = random.Random(seed)
    bm = bmesh.new()
    tube(bm, [Vector((0, 0, 0)), Vector((0, 0, 1.2)), Vector((0.05, 0, 2.6))], [0.26, 0.17, 0.13], sides=6)
    for b in range(3):
        a = b * 2.1 + 0.3
        tube(bm, [Vector((0.05, 0, 2.5)), Vector((math.cos(a) * 1.1, math.sin(a) * 1.1, 3.8))], [0.09, 0.04], sides=4)
    bark = new_object('broadleaf_far_bark', bm, bark_m, smooth=True)
    bm = bmesh.new()
    for (x, y, z, r) in [(0, 0, 5.3, 2.3), (1.4, 0.5, 4.5, 1.7), (-1.3, -0.4, 4.6, 1.8), (0.3, -0.8, 6.6, 1.5), (-0.5, 1.1, 4.2, 1.5)]:
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        off = Vector((rnd.uniform(0, 30), rnd.uniform(0, 30), rnd.uniform(0, 30)))
        for v in ret['verts']:
            p = v.co.copy()
            p *= 1 + 0.25 * noise.noise(p * 1.3 + off)
            p.z *= 0.85
            v.co = p + Vector((x, y, z))
    crown = new_object('broadleaf_far_crown', bm, leaf_m, smooth=True)
    bpy.context.view_layer.objects.active = crown
    crown.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.sphere_project(); bpy.ops.object.mode_set(mode='OBJECT'); crown.select_set(False)
    return [bark, crown]


all_b = []
for i, s in enumerate('abc'):
    objs = broadleaf(s, 101 + i * 37)
    for o in objs:
        o.location.x = i * 9  # spread out only for the check render; reset before export
    all_b += objs
far = broadleaf_far(911)
for o in far:
    o.location.x = 27
all_b += far
render_check(all_b, 'broadleaf.png')
for o in all_b:
    o.location.x = 0
export(all_b, 'broadleaf.glb')
for o in all_b:
    bpy.data.objects.remove(o, do_unlink=True)

all_f = []
for i, s in enumerate('ab'):
    objs = fir(s, 501 + i * 53)
    for o in objs:
        o.location.x = i * 6
    all_f += objs
render_check(all_f, 'fir.png')
for o in all_f:
    o.location.x = 0
export(all_f, 'fir.glb')
