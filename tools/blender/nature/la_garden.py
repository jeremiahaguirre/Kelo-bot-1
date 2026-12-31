# What grows in the boulevard's planters, one kit (js/laland.js laGardenPlants): plants of Californian street gardens that live on little water.
#   PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/nature/la_garden.py      -> assets/models/la-kit/garden.glb
# Original work, CC0. In metres, foot at 0. Sizes est. from the plants' usual growth in a planter:
#   agave     blue agave, a rosette 0.80 m across, 0.52 m high, 27 stiff gutter-shaped leaves
#   lavender  a cushion 0.55 m across, its spikes at 0.60 m
#   miller    dusty miller, 0.46 m across, 0.32 m high, silver white
#   green     dwarf pittosporum, a mound 0.66 m across, 0.42 m high, fresh green
import bpy, math, mathutils, os, random
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
mat = bpy.data.materials.new('garden'); mat.use_nodes = True; mat.use_backface_culling = False
b = mat.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9
vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mat.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
class Shape:
    def __init__(s, name): s.name, s.v, s.f, s.c, s.u = name, [], [], [], []
    def grid(s, rows, uvs, shades):
        """rows of points, sewn together; uvs the same, shades one grey a row"""
        n = len(s.v); w = len(rows[0])
        for r, u, k in zip(rows, uvs, shades): s.v += r; s.u += u; s.c += [(k, k, k)] * w
        for i in range(len(rows) - 1):
            for j in range(w - 1): a = n + i * w + j; s.f.append((a, a + 1, a + w + 1, a + w))
    def card(s, foot, up, wide, tall, cell, dark, light, turn):
        """a sprig standing on foot along up, its top bent a little further out"""
        foot, up = Vector(foot), Vector(up).normalized(); side = up.cross(Vector((0, 0, 1))); side = side.normalized() if side.length > .05 else Vector((1, 0, 0)); side = mathutils.Matrix.Rotation(turn, 3, up) @ side * wide / 2
        out = Vector((up.x, up.y, 0)) * tall * .10; rows = []; uvs = []
        for t in (0, .55, 1): c = foot + up * tall * t + out * t * t; rows.append([c - side, c + side]); uvs.append([(cell[0] + .004, cell[1] + .004 + .492 * t), (cell[0] + .496, cell[1] + .004 + .492 * t)])
        s.grid(rows, uvs, (dark, (dark + light) / 2, light))
    def done(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata([tuple(v) for v in s.v], [], s.f); me.materials.append(mat); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(s.c): at.data[i].color = (*c, 1)
        uv = me.uv_layers.new(name='UVMap')
        for l in me.loops: uv.data[l.index].uv = s.u[l.vertex_index]
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); print('GARDEN', s.name, sum(len(p.vertices) - 2 for p in me.polygons), [round(x, 2) for x in o.dimensions])
LAV, MIL, PIT, AGA = (0, .5), (.5, .5), (0, 0), (.5, 0)
def cushion(name, seed, n, size, spread, cell, dark, low, wide=1.1):
    R = random.Random(seed); s = Shape(name)
    for i in range(n):
        a = i * 2.39996 + R.uniform(-.2, .2); e = low + (1.5 - low) * (i + .5) / n; d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); t = size * R.uniform(.86, 1.1); l = R.uniform(.86, 1.08)
        s.card((d.x * spread, d.y * spread, -.02), d, t * wide, t, cell, dark * l, l, R.uniform(-.45, .45))
    s.done()
cushion('lavender', 4, 11, .56, .05, LAV, .34, .62, .95)
cushion('miller', 7, 11, .33, .06, MIL, .40, .42, 1.15)
cushion('green', 9, 16, .40, .10, PIT, .30, .40, 1.2)
s = Shape('agave'); R = random.Random(2); n = 27
for i in range(n):
    q = i / (n - 1); a = i * 2.39996; L = .50 - .20 * q; W = .098 - .030 * q; e = .16 + 1.20 * q ** 1.15; bend = .55 * (1 - q) + .06; x, z = .035 * (1 - q), .02 + .06 * q; rows, uvs, sh = [], [], []; l = R.uniform(.92, 1.06)
    for k in range(6):
        t = k / 5; w = W * (.62 + .9 * t - 1.0 * t * t if t < .6 else (.80 * (1 - t) / .4)) ; w = max(w, .001); up = e + bend * t * (1 - .5 * t); g = w * .34 * (1 - t * .5)
        c, sn = math.cos(a), math.sin(a); mid = (x, z); nx, nz = -math.sin(up), math.cos(up)
        P = lambda off, lift: Vector((c * (x + nx * lift) - sn * off, sn * (x + nx * lift) + c * off, z + nz * lift))
        rows.append([P(w, g), P(0, 0), P(-w, g)]); v = .004 + .492 * t; uvs.append([(.996, v), (.75, v), (.504, v)]); sh.append(l * (.46 + .54 * min(1, t * 1.8)))
        x += math.cos(up) * L / 5; z += math.sin(up) * L / 5
    s.grid(rows, uvs, sh)
s.done()
out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'garden.glb'))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_colors=True, export_texcoords=True)
