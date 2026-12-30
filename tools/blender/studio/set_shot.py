"""A quick look at a film set: blender -b -P set_shot.py -- <glb> <out.png> x,y,z tx,ty,tz [fov] (metres, y up)"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; T = lambda s: (lambda x, y, z: Vector((x, -z, y)))(*map(float, s.split(',')))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0]); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.render.resolution_x, s.render.resolution_y = 1100, 680
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c; c.location = T(a[2]); c.rotation_euler = (T(a[3]) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(float(a[4]) if len(a) > 4 else 60)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .75, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.5
l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.energy = 500; l.data.size = 2; l.location = T('-3,4.5,7'); l.rotation_euler = (T('0,1,1') - l.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(l)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.002)); s.view_settings.view_transform = 'Standard'; s.render.filepath = a[1]; bpy.ops.render.render(write_still=True)
