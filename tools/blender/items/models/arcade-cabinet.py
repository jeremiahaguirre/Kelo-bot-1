# Upright arcade cabinet: 0.70 m wide, 1.80 m tall, 0.86 m deep over the control panel (est., from typical upright cabinets of the
# 1980s: 25-28 in wide, 68-72 in tall, 30-36 in deep). The panel's top is 0.95 m up at its front edge. Stick: a 35 mm ball on a
# steel shaft, its pivot at the panel; six 28 mm buttons. Front toward -y in Blender (+z in the game).
# Nodes: Cabinet (its side art in 'paint': each cabinet takes its own colour), Stick (origin at its pivot; it tilts), Buttons.
# The screen glass is drawn by the game (js/lacoast.js), glowing in its own colour, in the recess at 1.31 m.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
black = mat('case', (0.07, 0.07, 0.09), rough=0.55)
art = mat('paint', (1, 1, 1), rough=0.45)
steel = mat('steel', (0.75, 0.77, 0.8), metal=1.0, rough=0.3)
red = mat('ball', (0.75, 0.06, 0.07), rough=0.25)
btn = mat('button', (0.95, 0.75, 0.1), rough=0.35)
W, T = 0.70, 0.02
# side outline as (y forward = -y, z), extruded across x
prof = [(0.34, 0.0), (-0.34, 0.0), (-0.34, 0.80), (-0.52, 0.86), (-0.52, 0.95), (-0.30, 0.99), (-0.20, 1.58), (-0.34, 1.62), (-0.34, 1.80), (0.34, 1.80)]
def side(x, m, k=1.0):
    return extrude_poly([(y, z) for y, z in prof], T, m=m, loc=(x, 0, 0), rot=(math.pi / 2, 0, math.pi / 2))
for s in (-1, 1): side(s * (W / 2 - T / 2), art)
w = W - 2 * T
box((w, 0.60, 0.80), loc=(0, 0.02, 0.40), m=black)                       # the lower case, its front set back from the sides
box((w, 0.10, 0.94), loc=(0, 0.27, 1.27), m=black)                       # back
box((w, 0.60, 0.02), loc=(0, 0.02, 1.785), m=black)                      # top
box((w, 0.02, 0.17), loc=(0, -0.32, 1.705), m=art)                       # marquee
box((w, 0.20, 0.02), loc=(0, -0.24, 1.60), m=black)                      # speaker board
box((w, 0.28, 0.10), loc=(0, -0.38, 0.88), m=black)                      # control box
A = math.atan2(0.04, 0.22)
box((w, 0.235, 0.012), loc=(0, -0.41, 0.966), m=black, rot=(A, 0, 0), bevel=0.003)   # panel, sloping up to the screen
box((w, 0.16, 0.012), loc=(0, -0.235, 0.985), m=black)                    # the shelf under the screen
box((0.26, 0.012, 0.32), loc=(0, -0.286, 0.42), m=steel, bevel=0.004)     # coin door
for s in (-1, 1): box((0.03, 0.01, 0.05), loc=(s * 0.05, -0.294, 0.48), m=red)
def panel_z(y): return 0.972 + (y + 0.41) * math.tan(A)
cab = join_all('Cabinet'); shade_smooth(cab)
def keep(name, make, origin):
    before = set(bpy.data.objects); make(); new = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); shade_smooth(o)
# (his left hand's side as he faces it is -x in the game too: Blender x = game x)
sy = -0.42; sz = panel_z(sy)
def stick():
    cyl(0.026, 0.006, loc=(-0.17, sy, sz + 0.003), m=black)
    cyl(0.005, 0.06, loc=(-0.17, sy, sz + 0.03), m=steel, verts=8)
    sphere(0.0175, loc=(-0.17, sy, sz + 0.07), m=red, seg=14, rings=8)
keep('Stick', stick, (-0.17, sy, sz))
def buttons():
    for i in range(6):
        x = 0.08 + (i % 3) * 0.065; y = -0.45 + (i // 3) * 0.065
        cyl(0.014, 0.014, loc=(x, y, panel_z(y) + 0.005), m=btn, verts=14)
keep('Buttons', buttons, (0, 0, 0))
p = os.path.join(out_dir(), 'arcade-cabinet.glb')
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
tris, size = stats(); print('KELO_MODEL', tris, tuple(size), os.path.getsize(p))
render_check('arcade-cabinet', size)
