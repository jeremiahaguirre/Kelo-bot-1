# Pictures of one car while working: blender -b -P tools/blender/la-motors/look_car.py -- <file.glb> <out> x,y,z,lookx,looky,lookz,lens ...   (metres; only one wheel is in a show file, the game sets four)
import bpy, sys, math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; f,out=a[0],a[1]; views=[tuple(map(float,v.split(','))) for v in a[2:]]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
for m in bpy.data.materials:
    b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b and m.name=='ShowGlass': b.inputs['Alpha'].default_value=.22
    if b and m.name=='CarPaint': b.inputs['Metallic'].default_value=.3; b.inputs['Base Color'].default_value=(.05,.16,.42,1)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=24; s.cycles.use_denoising=False; s.render.resolution_x=720; s.render.resolution_y=420; s.cycles.max_bounces=5
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
l=bpy.data.lights.new('s','SUN'); l.energy=3; l.angle=.1; o=bpy.data.objects.new('s',l); o.rotation_euler=(.6,.3,.5); s.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=60)
# wheels to their axles
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; s.view_settings.view_transform='Standard'
W=bpy.data.objects.get('Wheel')
if W and len(a)>2:
    x,y,z=W.location; r=float(W.location.x)
for i,(x,y,z,tx,ty,tz,lens) in enumerate(views):
    P=Vector((x,-z,y)); T=Vector((tx,-tz,ty)); co.location=P; co.rotation_euler=(T-P).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_start=.02
    s.render.filepath='%s-%d.png'%(out,i); bpy.ops.render.render(write_still=True)
