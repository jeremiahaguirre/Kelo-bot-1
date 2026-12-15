# Kelo-1 — tools/blender/items/garment_lib.py
# Garments on hangers for the LA clothing store (js/lahollywood.js, Sunset Threads). Kelo's torso is about
# 0.31 m across and 0.87 m round (js/kelo-body.js KELO_SHAPE_CLASSIC, 1.6 units a metre), a youth L (14-16)
# in a standard size chart (est.: chest 0.44-0.46 m flat, body 0.56-0.58 m long), so the store stocks that size,
# on 14 in (0.356 m) kids' hangers.
# Origin: the inside top of the hanger's hook, the point that rests on the rail; the garment hangs below it (-z).
# Two named nodes, so the game can take the garment off the hanger: "Hanger" and "Garment" (material "cloth"
# is recoloured per item in the game).
import math, bpy
from kelo_lib import *

HOOK_H = 0.10            # hook top to the hanger's bar
HALF_HANGER = 0.178      # 14 in hanger, half
SLOPE = 0.06             # the arms drop this much to their ends

def hanger():
    wood = mat('hanger', (0.55, 0.38, 0.22), rough=0.5)
    steel = mat('hook', (0.75, 0.76, 0.78), metal=1.0, rough=0.3)
    # the hook: a half ring and its stem
    torus(0.022, 0.0025, loc=(0, 0, -0.022), m=steel, rot=(math.pi / 2, 0, 0), maj=16, mn=6)
    cyl(0.0025, HOOK_H - 0.02, loc=(0, 0, -0.022 - (HOOK_H - 0.02) / 2 + 0.0), m=steel, verts=6)
    # the two arms, sloping down from the middle, 12 mm thick and 22 mm deep
    L = math.hypot(HALF_HANGER, SLOPE); a = math.atan2(SLOPE, HALF_HANGER)
    for s in (-1, 1):
        box((L, 0.012, 0.022), loc=(s * HALF_HANGER / 2, 0, -HOOK_H - SLOPE / 2), m=wood, rot=(0, s * a, 0), bevel=0.003)
    # the bar under them
    box((2 * HALF_HANGER - 0.03, 0.008, 0.008), loc=(0, 0, -HOOK_H - SLOPE - 0.012), m=wood)

def flat(points, depth, m, y=0.0):
    """A flat garment panel from (x, z) points, `depth` thick front to back."""
    o = extrude_poly(points, depth, m=m, rot=(math.pi / 2, 0, 0))
    o.location.y = y
    apply(o)
    return o

def join_named(name, objs):
    for o in objs: apply(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = name
    shade_smooth(o)
    return o

def export_named(file_base, hanger_objs, garment_objs):
    import os
    join_named('Hanger', hanger_objs); join_named('Garment', garment_objs)
    d = out_dir(); path = os.path.join(d, file_base + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False,
                              export_lights=False, export_animations=False)
    tris, size = stats()
    print('KELO_MODEL %s tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (file_base, tris, size.x, size.y, size.z, os.path.getsize(path) / 1024))
    return path

def objs_after(before):
    return [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name not in before]
