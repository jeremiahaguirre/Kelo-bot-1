# The dry land's plants round LA, one kit (js/laland.js sets them out in groups, instanced).
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/nature/la_scrub.py
# Original work, CC0. In metres, foot at 0. Sizes est. from the plants' usual growth:
#   sage     California sagebrush, 1.2 m across, 0.9 m high, grey-green sprays standing out of a dark heart
#   buck     California buckwheat, 1.1 m across, 0.7 m high, olive with rust-coloured flower heads
#   grass    a tuft of dry wild oats, 0.55 m high, straw
#   oak      coast live oak, 5.5 m high, 6.5 m across, short forked trunk, dark crown in lobes
#   lump     a plain bush for far off
#   rock     weathered granite, 1.1 m
import bpy, bmesh, math, os, random
from mathutils import Vector, noise
bpy.ops.wm.read_factory_settings(use_empty=True)
mat = bpy.data.materials.new('scrub'); mat.use_nodes = True; mat.use_backface_culling = False
b = mat.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95
vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mat.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
rgb = lambda h: tuple(lin(((h >> s) & 255) / 255) for s in (16, 8, 0))

class Shape:
    def __init__(s, name): s.name, s.v, s.f, s.c = name, [], [], []
    def tri(s, a, b_, c, ca, cb=None, cc=None):
        n = len(s.v); s.v += [a, b_, c]; s.f.append((n, n + 1, n + 2)); s.c += [ca, cb or ca, cc or ca]
    def blob(s, at, r, col, sub=1, rough=.25, seed=0, low=.55):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); n0 = len(s.v)
        for v in bm.verts:
            k = 1 + rough * noise.noise(v.co * 1.7 + Vector((seed, 0, 0))); p = v.co * k
            s.v.append(Vector((at[0] + p.x * r[0], at[1] + p.y * r[1], max(0, at[2] + p.z * r[2])))); sh = low + (1 - low) * (p.z * .5 + .5); s.c.append(tuple(q * sh for q in col))
        for f in bm.faces: s.f.append(tuple(n0 + v.index for v in f.verts))
        bm.free()
    def limb(s, a, b_, ra, rb, col, n=6):
        a, b_ = Vector(a), Vector(b_); d = (b_ - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); n0 = len(s.v)
        for p, r in ((a, ra), (b_, rb)):
            for i in range(n): t = i / n * math.tau; s.v.append(p + (u * math.cos(t) + w * math.sin(t)) * r); s.c.append(col)
        for i in range(n): j = (i + 1) % n; s.f += [(n0 + i, n0 + j, n0 + n + j), (n0 + i, n0 + n + j, n0 + n + i)]
    def done(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata([tuple(v) for v in s.v], [], s.f); me.materials.append(mat)
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(s.c): at.data[i].color = (*c, 1)
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); print('SCRUB', s.name, len(me.polygons), [round(x, 2) for x in o.dimensions])

def shrub(name, seed, w, h, core, cols, n, blade, heads=None):
    R = random.Random(seed); s = Shape(name)
    s.blob((0, 0, h * .32), (w * .36, w * .34, h * .42), core, 0, .3, seed, .4)
    for i in range(n):
        a = i * 2.39996 + R.uniform(-.3, .3); e = math.asin(min(1, (i + .5) / n)) * .96 + .06
        d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); k = R.uniform(.82, 1.08)
        tip = Vector((d.x * w / 2 * k, d.y * w / 2 * k, max(.04, d.z * h * k))); root = tip * R.uniform(.42, .55)
        side = d.cross(Vector((0, 0, 1))).normalized() if abs(d.z) < .98 else Vector((1, 0, 0)); side = (side + Vector((0, 0, R.uniform(-.5, .5)))).normalized() * blade * R.uniform(.7, 1.3)
        c = R.choice(cols); dk = tuple(q * .5 for q in c); mid = root.lerp(tip, .55)
        s.tri(root, mid + side, tip, dk, c, c); s.tri(root, tip, mid - side, dk, c, tuple(q * .85 for q in c))
        if heads and i % 2 == 0:   # a flat flower head: two crossed flakes
            for u in (Vector((.06, 0, .015)), Vector((0, .06, .015))): s.tri(tip - u, tip + Vector((0, 0, .045)), tip + u, heads)
    s.done()
shrub('sage', 3, 1.2, .9, rgb(0x4a4f38), [rgb(0x8b9272), rgb(0x7b8463), rgb(0x9a9c7e), rgb(0x6f7857)], 96, .055)
shrub('buck', 8, 1.1, .7, rgb(0x46452c), [rgb(0x7a7a4c), rgb(0x6c6d42), rgb(0x8a8254)], 70, .05, rgb(0x8c5a3c))
s = Shape('grass'); R = random.Random(5)
for i in range(34):
    a = i * 2.39996; r = .02 + .11 * math.sqrt(i / 34); lean = R.uniform(.05, .28); h = R.uniform(.32, .56); p = Vector((math.cos(a) * r, math.sin(a) * r, 0)); d = Vector((math.cos(a), math.sin(a), 0)); w = d.cross(Vector((0, 0, 1))) * .014
    c = R.choice([rgb(0xc9b27a), rgb(0xb79c62), rgb(0xd4c08c)]); dk = tuple(q * .5 for q in c); s.tri(p - w, p + w, p + d * lean + Vector((0, 0, h)), dk, dk, c)
s.done()
s = Shape('oak'); R = random.Random(11); bark = rgb(0x5b5146)
s.limb((0, 0, -.2), (.1, .05, 1.5), .30, .22, bark, 8)
for a in range(4):
    t = a * 1.6 + .3; e = (math.cos(t) * 1.6, math.sin(t) * 1.6, 3.1); s.limb((.1, .05, 1.4), e, .17, .08, bark)
leaf = [rgb(0x4c5a33), rgb(0x56653a), rgb(0x434f2d), rgb(0x616b42)]
lobes = [((math.cos(t) * 1.75, math.sin(t) * 1.75, 3.0 + .3 * (i % 2)), 1.45) for i, t in enumerate(x * math.tau / 6 for x in range(6))] + [((0, 0, 3.9), 1.75), ((.9, -.4, 4.2), 1.2)]
for i, (at, r) in enumerate(lobes):
    s.blob(at, (r, r, r * .72), leaf[i % 4], 1, .55, i, .38)
    for j in range(34):   # sprays that break the outline
        a, e = j * 2.39996, R.uniform(-.35, 1.4); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e) * .74)); p = Vector(at) + d * r * R.uniform(.88, 1.02)
        t1 = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized() * R.uniform(.22, .4); t2 = d.cross(t1).normalized() * .3; c = R.choice(leaf); c = tuple(q * R.uniform(.8, 1.35) for q in c)
        s.tri(p - t1, p + t2 + d * .15, p + t1, c); s.tri(p - t1, p + t1, p - t2 + d * .22, tuple(q * .8 for q in c))
s.done()
s = Shape('lump'); s.blob((0, 0, .3), (.55, .5, .5), rgb(0x7d8465), 1, .9, 6, .45); s.done()
s = Shape('rock'); s.blob((0, 0, .22), (.62, .46, .40), rgb(0xa3988a), 2, .8, 4, .6); s.done()
out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'scrub.glb'))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_colors=True, export_texcoords=False)
