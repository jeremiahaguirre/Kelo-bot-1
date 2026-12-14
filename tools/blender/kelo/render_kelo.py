# Check renders of Kelo-1 (front, side, three-quarter, back) from the GLB the game loads.
#   blender -b --python tools/blender/kelo/render_kelo.py -- assets/models/kelo/kelo.glb out_dir
import bpy, sys, os, math
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
glb, out = argv[0], argv[1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 48
sc.cycles.device = 'CPU'
sc.cycles.use_denoising = False
sc.cycles.samples = 64
sc.render.resolution_x, sc.render.resolution_y = 700, 900
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.62, 0.7, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
# ground
bpy.ops.mesh.primitive_plane_add(size=4)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.95
H = 0.82
for name, yaw in (('front', 0), ('three-quarter', 35), ('side', 90), ('back', 180)):
    a = math.radians(yaw)
    # Kelo faces -Y in Blender (glTF +Z)
    pos = Vector((math.sin(a) * 6, -math.cos(a) * 6, H + 0.6))
    cam.location = pos
    d = Vector((0, 0, H)) - pos
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, f'kelo-{name}.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', sc.render.filepath)
