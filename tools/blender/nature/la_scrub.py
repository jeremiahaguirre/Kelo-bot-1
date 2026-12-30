# The dry land's plants round LA, one kit (js/laland.js sets them out in groups, instanced).
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/nature/la_scrub.py
# Original work, CC0. In metres, foot at 0. Sizes est. from the plants' usual growth:
#   sage     California sagebrush, about 1.4 m across, 0.9 m high, three mounds of grey-green sprays, pale at the tips
#   buck     California buckwheat, 1.1 m across, 0.7 m high, olive with rust-coloured flower heads
#   grass    a tussock of dry wild oats, 0.55 m high, straw
#   oak      coast live oak, 5.5 m high, 6.5 m across, short forked trunk, dark crown in lobes
#   lump     a plain bush for far off
#   *_far    the same plant for the eye that is 60 m and more away
#   rock     weathered granite, 1.1 m
import bpy, bmesh, math, mathutils, os, random
from mathutils import Vector, noise
bpy.ops.wm.read_factory_settings(use_empty=True)
mat = bpy.data.materials.new('scrub'); mat.use_nodes = True; mat.use_backface_culling = False
b = mat.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95
vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mat.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
rgb = lambda h: tuple(lin(((h >> s) & 255) / 255) for s in (16, 8, 0))

class Shape:
    def __init__(s, name): s.name, s.v, s.f, s.c, s.u = name, [], [], [], {}   # u: a card's corners in the picture; all else lies on its white patch
    def tri(s, a, b_, c, ca, cb=None, cc=None):
        n = len(s.v); s.v += [a, b_, c]; s.f.append((n, n + 1, n + 2)); s.c += [ca, cb or ca, cc or ca]
    def card(s, foot, up, wide, tall, cell, dark, light, turn=0, top=.496):
        """a sprig of la_scrub_leaves.webp standing on foot along up; its middle leans out a little so it is no flat sheet"""
        foot, up = Vector(foot), Vector(up).normalized(); side = up.cross(Vector((0, 0, 1))); side = side.normalized() if side.length > .05 else Vector((1, 0, 0)); side = (mathutils.Matrix.Rotation(turn, 3, up) @ side) * wide / 2; n = len(s.v)
        s.v += [foot - side, foot + side, foot + up * tall + side, foot + up * tall - side]; s.f += [(n, n + 1, n + 2, n + 3)]; s.c += [dark, dark, light, light]
        u0, v0 = cell; s.u.update({n: (u0 + .004, v0 + .004), n + 1: (u0 + .496, v0 + .004), n + 2: (u0 + .496, v0 + top), n + 3: (u0 + .004, v0 + top)})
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
        uv = me.uv_layers.new(name='UVMap')
        for l in me.loops: uv.data[l.index].uv = s.u.get(l.vertex_index, (.97, .47))
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); print('SCRUB', s.name, len(me.polygons), [round(x, 2) for x in o.dimensions])

SAGE, BUCK, OAK, OATS = (0, .5), (.5, .5), (0, 0), (.5, 0)   # the squares of the picture
def shrub(name, seed, lobes, core, cell, n, size, wide=1):
    """lobes: (x, y, width, height): a bush is mounds grown into one another, sprigs all round and over each, their feet inside it"""
    R = random.Random(seed); s = Shape(name)
    for k, (x, y, w, h) in enumerate(lobes):
        if core: s.blob((x, y, h * .22), (w * .22, w * .20, h * .24), core, 1, .3, seed + k, .7)
        for i in range(n):
            a = i * 2.39996 + k + R.uniform(-.25, .25); e = math.asin((i + .5) / n) * .86 + .22; d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
            t = size * R.uniform(.82, 1.12) * h; foot = Vector((x + d.x * w * .10, y + d.y * w * .10, h * .04 + d.z * h * .10)); l = R.uniform(.88, 1.12)
            s.card(foot, d, t * 1.12 * wide, t, cell, (.42 * l,) * 3, tuple(v * l for v in (.92, .92, .9)), R.uniform(-.5, .5))
    s.done()
shrub('sage', 3, [(0, 0, 1.0, .92), (.40, .16, .74, .66), (-.32, .26, .70, .58)], rgb(0x55574a), SAGE, 13, .95)
shrub('buck', 8, [(0, 0, .86, .70), (-.32, -.18, .62, .52)], rgb(0x534c38), BUCK, 13, .98)
# from 60 m off (js/laland.js laSpread): the same mounds in fewer, wider sprigs
shrub('sage_far', 3, [(0, 0, 1.0, .92), (.40, .16, .74, .66), (-.32, .26, .70, .58)], None, SAGE, 7, .98, 1.35)
shrub('buck_far', 8, [(0, 0, .86, .70), (-.32, -.18, .62, .52)], None, BUCK, 7, 1.0, 1.35)
s = Shape('grass')   # wild oats gone dry: a tussock of three sheets of stems
for i in range(3): a = i * math.pi / 3 + .2; s.card((0, 0, -.02), (math.cos(a) * .06, math.sin(a) * .06, 1), .62, .53, OATS, (.62,) * 3, (1, 1, 1), a, .434)   # (under the white patch)
s.done()
s = Shape('oak'); R = random.Random(11); bark = rgb(0x5b5146)
s.limb((0, 0, -.2), (.1, .05, 1.5), .30, .22, bark, 8)
for a in range(4):
    t = a * 1.6 + .3; e = (math.cos(t) * 1.6, math.sin(t) * 1.6, 3.1); s.limb((.1, .05, 1.4), e, .17, .08, bark)
leaf = [rgb(0x4c5a33), rgb(0x56653a), rgb(0x434f2d), rgb(0x616b42)]
lobes = [((math.cos(t) * 1.75, math.sin(t) * 1.75, 3.0 + .3 * (i % 2)), 1.45) for i, t in enumerate(x * math.tau / 6 for x in range(6))] + [((0, 0, 3.9), 1.75), ((.9, -.4, 4.2), 1.2)]
for i, (at, r) in enumerate(lobes):
    s.blob(at, (r * .88, r * .88, r * .62), rgb(0x566238), 1, .45, i, .6)
    for j in range(20):   # leafy twigs all over it
        a, e = j * 2.39996 + i, R.uniform(-.5, 1.45); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e) * .74)); out = (d + Vector((R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(-.1, .6)))).normalized(); l = R.uniform(.8, 1.1) * (.72 + .28 * max(0, d.z)); t = R.uniform(.85, 1.15)
        s.card(Vector(at) + d * r * .72, out, t * 1.1, t, OAK, (.62 * l,) * 3, (l,) * 3, R.uniform(-1, 1))
s.done()
s = Shape('oak_far'); R = random.Random(11)
s.limb((0, 0, -.2), (.1, .05, 2.4), .28, .20, bark, 5)
for i, (at, r) in enumerate(lobes):
    s.blob(at, (r * .92, r * .92, r * .66), rgb(0x4c5732), 0, .45, i, .6)
    for j in range(7):
        a, e = j * 2.39996 + i, R.uniform(-.4, 1.4); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e) * .74)); l = R.uniform(.8, 1.1) * (.72 + .28 * max(0, d.z)); t = R.uniform(1.1, 1.3)
        s.card(Vector(at) + d * r * .55, d, t * 1.25, t, OAK, (.62 * l,) * 3, (l,) * 3, R.uniform(-1, 1))
s.done()
shrub('lump', 5, [(0, 0, 1.15, .82)], None, SAGE, 12, 1.0)   # far off: sprigs only
s = Shape('rock'); s.blob((0, 0, .22), (.62, .46, .40), rgb(0xa3988a), 2, .8, 4, .6); s.done()
out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'scrub.glb'))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_colors=True, export_texcoords=True)
