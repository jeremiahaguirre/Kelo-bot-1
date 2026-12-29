# Kelo-1 — tools/blender/items/food_lib.py
# Food that is eaten bite by bite: one model file holds the same piece whole and after each bite, as nodes bite0 (whole),
# bite1, ... The game shows one of them at a time (js/bites.js); a node with another name (a carrot's greens) stays all the time. Bites are cut out of the piece, so the flesh shows.
import random
from kelo_lib import *
from kelo_lib import _finish

def only(o):
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)

def bitten(o, bites, flesh, seed=1):
    """A copy of o with a mouthful out at each of bites: [(x, y, z, radius)]; every bite is a few overlapping scoops, as teeth leave it."""
    rnd = random.Random(seed)
    c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c)
    if flesh.name not in [m.name for m in c.data.materials]: c.data.materials.append(flesh)
    for (x, y, z, r) in bites:
        for k in range(3):
            j = [(rnd.random() - 0.5) * r * 0.7 for _ in range(3)] if k else (0, 0, 0)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r * (1 if not k else 0.72), location=(x + j[0], y + j[1], z + j[2]))
            t = bpy.context.object; t.data.materials.append(flesh)
            m = c.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; m.use_self = True
            try: m.material_mode = 'TRANSFER'
            except Exception: pass
            only(c); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(t, do_unlink=True)
    return c

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); shade_smooth(o, 50); return o

def export_states(file_base):
    """All objects as they are, each its own node; the size is that of bite0."""
    path = os.path.join(out_dir(), file_base + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False,
                              export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
    d = bpy.data.objects['bite0'].dimensions
    print('KELO_MODEL %s size=%.4f,%.4f,%.4f tris=%s kb=%.1f' % (file_base, d.x, d.y, d.z, [sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sorted(bpy.data.objects, key=lambda o: o.name)], os.path.getsize(path) / 1024))

