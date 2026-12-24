# Pictures of a built animal in its bind pose (KELO_SHOTS=<folder>), Cycles on the processor
import bpy, math, numpy as np
from mathutils import Vector
def shoot(kind, lods, out, views='side,front,rear,head,udder', lod=0):
    P, N, C, U, W, T = lods[lod][:6]; me = bpy.data.meshes.new('cow'); me.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).tolist(), [], T.tolist()); ob = bpy.data.objects.new('cow', me); bpy.context.collection.objects.link(ob)
    for o in list(bpy.data.objects):
        if o != ob: bpy.data.objects.remove(o)
    ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); dk = (.55 * U[:, 1])[:, None]; col = (C * (1 - dk) + np.array([.2, .14, .1]) * C.mean() * dk) ** 2.2; ca.data.foreach_set('color', np.concatenate([col, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist()); me.use_auto_smooth = True; me.polygons.foreach_set('use_smooth', [True] * len(T))
    m = bpy.data.materials.new('c'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7; me.materials.append(m)
    bpy.ops.mesh.primitive_plane_add(size=20); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .7, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3; s.rotation_euler = (.7, .3, .4); bpy.context.collection.objects.link(s); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc = bpy.context.scene; sc.camera = cam
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.device = 'CPU'; sc.render.resolution_x, sc.render.resolution_y = 900, 620; sc.view_settings.view_transform = 'Standard'
    V = {'side': ((.2, -4.2, 1.0), (.2, 0, .7), 42), 'front': ((3.6, -1.6, 1.3), (.2, 0, .75), 50), 'rear': ((-3.4, -1.7, 1.2), (-.1, 0, .7), 50), 'head': ((2.1, -.9, 1.35), (1.12, 0, 1.12), 60), 'udder': ((-1.2, -1.5, .5), (-.5, 0, .55), 45)}
    for n in views.split(','): c, t, l = V[n]; cam.location = c; cam.rotation_euler = (Vector(t) - Vector(c)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = l; sc.render.filepath = '%s/%s-%s.png' % (out, kind, n); bpy.ops.render.render(write_still=True)
