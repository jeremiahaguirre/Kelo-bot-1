# Moulded-pulp egg flat for 30 eggs: 0.30 m square, 5 x 6 cups, 0.05 m deep (the standard 30-cell tray, 11 3/4 in), with thirty brown eggs (57 x 44 mm, large) in it,
# each a node of its own (egg_00 to egg_29), shown one after another as he gathers them.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
pulp = mat('pulp', (0.55, 0.53, 0.49), rough=0.95)
shell = mat('shell', (0.71, 0.44, 0.28), rough=0.55)
W, NX, NY = 0.30, 6, 5
dx, dy = W / NX, W / NY
parts = [box((W, W, 0.004), loc=(0, 0, 0.012), m=pulp)]
for i in range(NX + 1):
    parts.append(box((0.006, W, 0.03), loc=(-W / 2 + i * dx * 0.98 + 0.003, 0, 0.024), m=pulp, bevel=0.002))
for j in range(NY + 1):
    parts.append(box((W, 0.006, 0.03), loc=(0, -W / 2 + j * dy * 0.98 + 0.003, 0.024), m=pulp, bevel=0.002))
for i in range(NX + 1):
    for j in range(NY + 1):
        parts.append(cyl(0.011, 0.045, loc=(-W / 2 + i * dx * 0.96 + 0.006, -W / 2 + j * dy * 0.96 + 0.006, 0.0235), m=pulp, verts=8, r2=0.005))
egg = sphere(1, m=shell, seg=10, rings=7, name='egg_00')
for v in egg.data.vertices: v.co = (v.co.x * 0.0215, v.co.y * 0.0215, v.co.z * 0.0285)
egg.scale = (1, 1, 1)
for n in range(NX * NY):   # (one mesh, thirty times)
    o = egg if n == 0 else bpy.data.objects.new('egg_%02d' % n, egg.data)
    if n: bpy.context.scene.collection.objects.link(o)
    o.location = (-W / 2 + (n % NX + 0.5) * dx, -W / 2 + (n // NX + 0.5) * dy, 0.044)
# (the tray in one piece, the eggs by themselves: not export(), which joins everything)
for o in bpy.data.objects: o.select_set(o in parts)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
parts[0].name = 'tray'
path = os.path.join(out_dir(), 'egg-flat.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT',
                          export_cameras=False, export_lights=False, export_animations=False)
tris, size = stats()
print('KELO_MODEL egg-flat tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (tris, size.x, size.y, size.z, os.path.getsize(path) / 1024))
render_check('egg-flat', size)
