# Kelo-bot-1 — tools/blender/people/render_check.py
# Check pictures of the LA people: imports each exported GLB (so this also proves the file reads back),
# stands them in a row beside a 1.0 / 1.5 / 2.0 m height rod, and renders one picture per clip pose.
#   blender -b --python tools/blender/people/render_check.py -- <out dir> [walk|idle|sit|rest] [frame] [side]
import bpy, sys, os, math, glob
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'models', 'people')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = argv[0] if argv else '/tmp'
clip = argv[1] if len(argv) > 1 else 'rest'
frame = int(argv[2]) if len(argv) > 2 else 0
side = len(argv) > 3 and argv[3] == 'side'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
files = sorted(glob.glob(os.path.join(SRC, '*.glb')))
for i, f in enumerate(files):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    tops = [o for o in new if o.parent is None]
    for o in tops: o.location.x += i * 0.9
    rig = next((o for o in new if o.type == 'ARMATURE'), None)
    if rig and clip != 'rest':
        act = bpy.data.actions.get(clip) or next((a for a in bpy.data.actions if a.name.startswith(clip) and os.path.basename(f)[:-4] in a.name), None)
        # the importer names each clip "<clip>_<rig>" or "<clip>" — take the one bound to this rig's file
        cands = [a for a in bpy.data.actions if a.name.split('_')[0] == clip or a.name == clip]
        act = cands[-1] if cands else None
        if act:
            rig.animation_data_create(); rig.animation_data.action = act
    if clip == 'sit':  # a 0.47 m seat block under each sitter
        bpy.ops.mesh.primitive_cube_add(size=1, location=(i * 0.9, 0.0, 0.235)); c = bpy.context.object
        c.scale = (0.41, 0.41, 0.47)
# height rod: marks at 1.0, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0 m
x0 = -0.8
bpy.ops.mesh.primitive_cylinder_add(radius=0.01, depth=2.0, location=(x0, 0, 1.0))
for h in (1.0, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x0 + 0.1, 0, h)); m = bpy.context.object
    m.scale = (0.2 if h in (1.0, 1.5, 2.0) else 0.1, 0.01, 0.005)
bpy.ops.mesh.primitive_plane_add(size=30, location=(2.5, 0, 0))
sc.frame_set(frame)
W = (len(files) - 1) * 0.9
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam)
cam.data.type = 'ORTHO'; cam.data.ortho_scale = W + 2.4
if side:
    cam.location = (W / 2, 0, 1.0); cam.rotation_euler = (math.radians(90), 0, math.radians(90))
    cam.location = (W + 6, 0, 1.0); cam.data.ortho_scale = 3.0
    sc.render.resolution_x, sc.render.resolution_y = 900, 900
else:
    cam.location = (W / 2 - 0.4, -10, 1.0); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = 1600, 760
sc.camera = cam
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30)); sun.data.energy = 3.5
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.62, 0.72, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
sc.render.filepath = os.path.join(out, 'people-%s-%d%s.png' % (clip, frame, '-side' if side else ''))
bpy.ops.render.render(write_still=True)
print('RENDERED', sc.render.filepath)
