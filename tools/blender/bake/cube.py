# The proof of the bake on a plain room: 4 x 3 x 4 m, a window, a box, a ball on a stick, one lamp. blender -b --python tools/blender/bake/cube.py -- <outdir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math; from roombake import *
out = sys.argv[-1]; bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c):
    m = bpy.data.materials.new('cube|' + n); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1); return m
W, R, B = mat('plaster', (.8, .78, .74)), mat('oak', (.45, .25, .12)), mat('walnut', (.5, .05, .04)); L = []
def box(x0, x1, y0, y1, z0, z1, m): bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, scale=True); o.data.uv_layers.remove(o.data.uv_layers[0]); o.data.materials.append(m); L.append(o)
box(0, 4, 0, 4, -.1, 0, R); box(0, 4, 0, 4, 3, 3.1, W); box(-.1, 0, 0, 4, 0, 3, W); box(4, 4.1, 0, 4, 0, 3, W); box(0, 4, 4, 4.1, 0, 3, W); box(0, 1, -.1, 0, 0, 3, W); box(3, 4, -.1, 0, 0, 3, W); box(1, 3, -.1, 0, 2.4, 3, W); box(1, 3, -.1, 0, 0, .8, W)
box(2.4, 3.2, 2.2, 3, .1, .8, B); box(2.45, 2.5, 2.25, 2.3, 0, .1, B); box(3.1, 3.15, 2.9, 2.95, 0, .1, B)
for o in L: uv0(o)
sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.7, .85, 1, 1); bg.inputs[1].default_value = 3
S = int(os.environ.get('SIZE', 512)); atlas(L, S); say('atlas used %.2f' % used(L)); o = join(L)
day = denoise(bake(o, S, 64)); bg.inputs[1].default_value = 0; l = bpy.data.lights.new('l', 'POINT'); l.energy = 60; l.color = (1, .75, .5); l.shadow_soft_size = .1; q = bpy.data.objects.new('l', l); q.location = (1, 2.5, 2.4); sc.collection.objects.link(q); night = denoise(bake(o, S, 64))
write(day, out + '/cube-day.webp', 4); write(night, out + '/cube-night.webp', 4); parts_out(o, out + '/cube.glb', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')))
