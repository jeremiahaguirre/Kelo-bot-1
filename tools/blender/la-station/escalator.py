# What moves or is glass on the way up to LA Station's platform: a step, the two hand belts, the glass sides, a leaf of the sliding doors.
#   blender -b --python tools/blender/la-station/escalator.py    -> assets/models/la-station/way.glb (js/lastationway.js). Game units as in hall.py; original work, CC0.
# Sizes: steps 1.0 m wide, 0.40 m deep, 0.20 m high, belts 0.94 m over the steps (EN 115-1: 0.9 to 1.1 m), sides 1.07 m on the landing.
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from way import *
bpy.ops.wm.read_factory_settings(use_empty=True); U = 1 / 1.6; M = {}
def mesh(part, mat, v, f, uv=None, soft=False):
    me = bpy.data.meshes.new(part); me.from_pydata([(x * U, -z * U, y * U) for x, y, z in v], [], f); o = bpy.data.objects.new(f'{part}__{mat}', me); bpy.context.scene.collection.objects.link(o)
    q = bpy.data.objects.get(part) or bpy.data.objects.new(part, None); o.parent = q   # (the game knows a part by the name of what its meshes hang on)
    if not q.users_collection: bpy.context.scene.collection.objects.link(q)
    me.materials.append(M.setdefault(mat, bpy.data.materials.new('st:' + mat)))
    if uv: L = me.uv_layers.new(name='UVMap').data; [setattr(L[l.index], 'uv', uv[l.vertex_index]) for l in me.loops]
    if soft: me.shade_smooth()
    return o
def boxes(part, mat, L):
    v, f = [], []
    for x0, x1, y0, y1, z0, z1 in L: n = len(v); v += [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; f += [tuple(n + i for i in q) for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    return mesh(part, mat, v, f)
# --- a step, its tread's middle at the origin: ribs along the way, a bent riser in front, yellow along the edges
h, d, n = E['half'], E['step'], 28; p = 2 * h / n
boxes('step', 'grey', [(-h, h, -.06, -.012, -d / 2, d / 2 - .004)] + [(-h + p * i + p * .22, -h + p * i + p * .78, -.012, 0, -d / 2, d / 2 - .004) for i in range(n)])
v, f = [], []
for i in range(5): t = i / 4; v += [(x, -.05 - .33 * t, d / 2 - .006 - .05 * math.sin(t * math.pi / 2) ** 2) for x in (-h, h)]
mesh('step', 'grey', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(4)])
boxes('step', 'yellow', [(-h, h, -.012, .0015, d / 2 - .045, d / 2 - .002)] + [(*sorted((s * h, s * (h - .05))), -.012, .0015, -d / 2, d / 2 - .046) for s in (-1, 1)])
# --- the belts: over the glass from newel to newel and round into the deck; uv: along it in metres
HB, NB, RB = 1.47, .55, .42
top = [line(s) for s in stops(-NB, LEN + NB, 8)]; pts = [(z, y + HB) for z, y in top]
end = lambda z, y, s: [(z + s * RB * math.sin(math.pi * i / 10), y + HB - RB + RB * math.cos(math.pi * i / 10)) for i in range(1, 11)]
pts = end(*top[0], 1)[::-1] + pts + end(*top[-1], -1); at = [0]
for a, b in zip(pts, pts[1:]): at.append(at[-1] + math.hypot(b[0] - a[0], b[1] - a[1]) * U)
prof = [(-.045, -.03), (-.066, -.012), (-.066, .012), (-.045, .028), (.045, .028), (.066, .012), (.066, -.012), (.045, -.03)]
for s in (-1, 1):
    v, uv = [], []
    for i, (z, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nz, ny = (b[1] - a[1]) / l, -(b[0] - a[0]) / l   # (outwards: up on the slope)
        for j, (w, k) in enumerate(prof): v.append((E['x'] + s * (h + .2) + w, y + ny * k, z + nz * k)); uv.append((at[i], j / 8))
    m = len(prof); mesh('belt', 'belt', v, [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(pts) - 1) for j in range(m)], uv, True)
# --- glass: the escalator's sides, the stair's, the landing's
def pane(P_, lo, hi, x): v = [q for z, y in P_ for q in ((x, y + lo, z), (x, y + hi, z))]; mesh('sides', 'balustrade', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(P_) - 1)])
for s in (-1, 1): pane([line(q) for q in stops(-NB - .1, LEN + NB + .1, 8)], .5, HB - .02, E['x'] + s * (h + .2))
pane([(UP['foot'] + .4, FY + R)] + STAIR + [(UP['head'] - .4, PL)], .16, 1.4, UP['x0'] - .06)
W, LX, LZ = P['deep'] - .36, UP['land']['x0'] + .045, UP['land']['z0'] + .045
mesh('sides', 'balustrade', [(LX, PL + .06, LZ), (W - .14, PL + .06, LZ), (W - .14, PL + 1.67, LZ), (LX, PL + 1.67, LZ)], [(0, 1, 2, 3)]); mesh('sides', 'balustrade', [(LX, PL + .06, LZ), (LX, PL + .06, UP['head'] - .16), (LX, PL + 1.67, UP['head'] - .16), (LX, PL + 1.67, LZ)], [(0, 1, 2, 3)])
# --- the mezzanine's stair and the rails up there (mezz.py)
import mezz
for z in (mezz.SZ - mezz.SW2 - .055, mezz.SZ + mezz.SW2 + .055): q = mezz.stairline(); mesh('sides', 'balustrade', [c for x, y in q for c in ((x, y + .16, z), (x, y + 1.4, z))], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(3)])
for (xa, za), (xb, zb) in mezz.edges(): mesh('sides', 'balustrade', [(xa, PL + .06, za), (xb, PL + .06, zb), (xb, PL + 1.67, zb), (xa, PL + 1.67, za)], [(0, 1, 2, 3)])
# --- a leaf of the sliding doors, 1.2 x 2.4 m, its middle at the origin's foot, flat across x
w, H = UP['door']['w'] / 4 + .02, UP['door']['h'] - .03; b = .07
boxes('slide', 'bronze', [(-.035, .035, .02, H, -w, -w + b), (-.035, .035, .02, H, w - b, w), (-.035, .035, .02, .2, -w + b, w - b), (-.035, .035, H - .12, H, -w + b, w - b)] + [(x - .02, x + .02, 1.3, 2.3, s * (w - .16) - .02, s * (w - .16) + .02) for x in (-.09, .09) for s in (1,)] + [(-.1, .1, y, y + .04, w - .175, w - .145) for y in (1.34, 2.22)])
mesh('slide', 'balustrade', [(0, .2, -w + b), (0, .2, w - b), (0, H - .12, w - b), (0, H - .12, -w + b)], [(0, 1, 2, 3)])
bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/la-station/way.glb'), export_format='GLB', export_yup=True)
print('way.glb', sum(len(q.vertices) - 2 for o in bpy.data.objects if o.data for q in o.data.polygons), 'triangles')
