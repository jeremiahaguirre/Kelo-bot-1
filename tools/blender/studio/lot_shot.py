"""Looks at a building of set_lot.py as the game draws it (its painted light, no lamps): blender -b -P lot_shot.py -- <glb> <out prefix> "x,y,z tx,ty,tz fov" ... (metres, y up)"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; T = lambda s: (lambda x, y, z: Vector((x, -z, y)))(*map(float, s.split(',')))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 6; s.cycles.use_denoising = False; s.cycles.max_bounces = 0; s.render.resolution_x, s.render.resolution_y = 800, 500
for m in bpy.data.materials:
    n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); e = n.nodes.new('ShaderNodeEmission'); v = n.nodes.new('ShaderNodeVertexColor'); v.layer_name = next((o9.data.color_attributes[0].name for o9 in bpy.data.objects if o9.type == 'MESH' and len(o9.data.color_attributes)), 'Color'); n.links.new(v.outputs[0], e.inputs[0]); g = n.nodes.new('ShaderNodeNewGeometry'); t9 = n.nodes.new('ShaderNodeBsdfTransparent'); x9 = n.nodes.new('ShaderNodeMixShader'); n.links.new(g.outputs['Backfacing'], x9.inputs[0]); n.links.new(e.outputs[0], x9.inputs[1]); n.links.new(t9.outputs[0], x9.inputs[2]); n.links.new(x9.outputs[0], o.inputs[0]); e.inputs[1].default_value = 1.7
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .7, 1); s.view_settings.view_transform = 'Standard'
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c
for i, v in enumerate(a[2:]):
    p, t, f = v.split(); c.location = T(p); c.rotation_euler = (T(t) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(float(f)); s.render.filepath = f'{a[1]}{i}.png'; bpy.ops.render.render(write_still=True)
