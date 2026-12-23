# Outside egg tray of a roll-away nest-box bank: the eggs roll out through a slot at the bottom of the nests into it and are gathered from outside. Galvanised, 2.30 m long for ten nests,
# 0.17 m wide, its front lip 0.05 m high (est. from roll-away nests with a front tray); twenty eggs, each a node of its own (egg_00 to egg_19). Its back is at y 0, against the bank.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
galv = mat('galv', (0.62, 0.64, 0.65), metal=0.7, rough=0.42)
felt = mat('liner', (0.20, 0.33, 0.24), rough=0.95)
shell = mat('shell', (0.71, 0.44, 0.28), rough=0.55)
W, D = 2.30, 0.17
parts = [box((W, D, 0.004), loc=(0, -D / 2, 0.012), m=galv, rot=(0.06, 0, 0)), box((W - 0.01, D - 0.01, 0.004), loc=(0, -D / 2, 0.016), m=felt, rot=(0.06, 0, 0)), box((W, 0.004, 0.05), loc=(0, -D, 0.029), m=galv),
         cyl(0.005, W, loc=(0, -D, 0.055), m=galv, rot=(0, math.pi / 2, 0), verts=8), box((W, 0.004, 0.09), loc=(0, -0.002, 0.05), m=galv)]
for s in (-1, 1): parts.append(box((0.004, D, 0.06), loc=(s * W / 2, -D / 2, 0.034), m=galv))
for s in (-0.9, 0, 0.9): parts.append(strut((s, -0.004, -0.12), (s, -D * 0.8, 0.004), 0.006, m=galv))
egg = sphere(1, m=shell, seg=10, rings=7, name='egg_00')
for v in egg.data.vertices: v.co = (v.co.x * 0.0285, v.co.y * 0.0215, v.co.z * 0.0215)
egg.scale = (1, 1, 1)
for n in range(20):   # (one mesh, twenty times; they lie against the lip, a little apart and not in a row)
    o = egg if n == 0 else bpy.data.objects.new('egg_%02d' % n, egg.data)
    if n: bpy.context.scene.collection.objects.link(o)
    o.location = (-W / 2 + 0.10 + n * (W - 0.2) / 19, -D + 0.027 + 0.05 * ((n * 7) % 3) / 2, 0.036)
    o.rotation_euler = (0, 0, 0.5 * math.sin(n * 2.3))
for o in bpy.data.objects: o.select_set(o in parts)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
parts[0].name = 'tray'
path = os.path.join(out_dir(), 'nest-egg-tray.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT',
                          export_cameras=False, export_lights=False, export_animations=False)
tris, size = stats()
print('KELO_MODEL nest-egg-tray tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (tris, size.x, size.y, size.z, os.path.getsize(path) / 1024))
render_check('nest-egg-tray', size)
