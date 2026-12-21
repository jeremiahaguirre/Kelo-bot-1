# 24 in beach cruiser (the youth size that fits a 1.34 m rider): 24 x 2.125 in balloon tyres (0.61 m across),
# 1.06 m wheelbase, about 1.62 m long, 0.64 m swept handlebar, saddle top 0.80 m, bar grips 0.98 m (est., typical
# 24 in cruiser listings). Standing on its tyres (z = 0), front to +x.
# Moving parts are separate named nodes: FrontWheel, RearWheel (spin about their hubs), Steer (fork + bars, turns
# about the head tube), Crank (pedals), SeatPost (post + saddle, slides along the seat tube: saddle top 0.67-0.86 m,
# est.; exported at 0.80 m), Frame (the rest). Each node's origin is its pivot (SeatPost's: the seat tube top).
# The seat tube ends 0.56 m up (est., a low youth frame) so the post can go down far enough for a 1.49 m rider
# with short legs (Kelo, js/lacoast.js laCruiseFit) to keep both feet on the pedals through the stroke.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
import bpy
from mathutils import Vector
reset()
paint = mat('paint', (0.06, 0.65, 0.7), metal=0.3, rough=0.35)
chrome = mat('chrome', (0.85, 0.86, 0.88), metal=0.9, rough=0.2)
tyre = mat('tyre', (0.08, 0.08, 0.08), rough=0.85)
wall = mat('whitewall', (0.92, 0.9, 0.84), rough=0.7)
seat = mat('saddle', (0.35, 0.2, 0.12), rough=0.7)
R, WB = 0.305, 1.06
RX, FX = -WB / 2, WB / 2
parts = {}
def part(name, objs, pivot):
    parts[name] = (objs, pivot)
def wheel(x, name):
    objs = [torus(R - 0.027, 0.027, loc=(x, 0, R), m=tyre, rot=(math.pi / 2, 0, 0), maj=36, mn=8),
            torus(R - 0.05, 0.006, loc=(x, 0, R), m=wall, rot=(math.pi / 2, 0, 0), maj=36, mn=4),
            torus(R - 0.06, 0.008, loc=(x, 0, R), m=chrome, rot=(math.pi / 2, 0, 0), maj=36, mn=4),
            cyl(0.025, 0.1, loc=(x, 0, R), m=chrome, rot=(math.pi / 2, 0, 0))]
    for k in range(12):
        a = 2 * math.pi * k / 12
        objs.append(strut((x, 0, R), (x + (R - 0.06) * math.cos(a), 0, R + (R - 0.06) * math.sin(a)), 0.0015, chrome, verts=4))
    part(name, objs, (x, 0, R))
wheel(RX, 'RearWheel'); wheel(FX, 'FrontWheel')
# frame: the head tube leans back 20 degrees; a low curved top tube (cruiser style), down tube, seat tube, stays
head_top, head_bot = Vector((FX - 0.20, 0, 0.84)), Vector((FX - 0.15, 0, 0.68))
bb = Vector((-0.02, 0, 0.27)); seat_line = Vector((RX + 0.30, 0, 0.74))   # the seat tube's line (bb to here, 65.9 deg)
axis = (seat_line - bb).normalized()
seat_top = bb + axis * ((0.56 - bb.z) / axis.z)   # where the seat tube ends (the post's collar)
fr = [strut(head_bot, head_top, 0.022, paint),
      strut(head_top + Vector((0, 0, -0.04)), Vector((0.05, 0, 0.62)), 0.017, paint), strut(Vector((0.05, 0, 0.62)), seat_top - axis * 0.06, 0.017, paint),
      strut(head_bot, bb, 0.02, paint), strut(bb, seat_top, 0.017, paint),
      strut(seat_top, Vector((RX, 0.05, R)), 0.009, paint), strut(seat_top, Vector((RX, -0.05, R)), 0.009, paint),
      strut(bb, Vector((RX, 0.05, R)), 0.009, paint), strut(bb, Vector((RX, -0.05, R)), 0.009, paint),
      cyl(0.02, 0.03, loc=tuple(seat_top - axis * 0.015), m=chrome),   # seat collar
      box((0.42, 0.11, 0.008), loc=(RX + 0.06, 0, R + 0.06), m=paint),   # rear fender (flat)
      cyl(0.09, 0.008, loc=(bb.x, 0.05, bb.z), m=chrome, rot=(math.pi / 2, 0, 0))]   # chainring
part('Frame', fr, (0, 0, 0))
# seat post and saddle: the post runs down inside the tube (0.12 m inserted at the top setting), the saddle on its clamp
clamp = seat_top + axis * ((0.77 - seat_top.z) / axis.z)
sp = [strut(seat_top - axis * 0.12, clamp, 0.012, chrome),
      box((0.26, 0.2, 0.06), loc=(clamp.x - 0.006, 0, 0.80 - 0.03), m=seat, bevel=0.02)]
part('SeatPost', sp, tuple(seat_top))
# steer: fork from the head tube down to the front hub, stem, swept bars with grips
st = [strut(head_bot, Vector((FX, 0.05, R)), 0.01, chrome), strut(head_bot, Vector((FX, -0.05, R)), 0.01, chrome),
      strut(head_top, head_top + Vector((-0.02, 0, 0.08)), 0.012, chrome)]
bt = head_top + Vector((-0.02, 0, 0.08))
for y in (-1, 1):
    st.append(strut(bt, Vector((bt.x - 0.16, y * 0.30, 0.97)), 0.011, chrome))
    st.append(strut(Vector((bt.x - 0.16, y * 0.30, 0.97)), Vector((bt.x - 0.25, y * 0.32, 0.98)), 0.016, seat))
part('Steer', st, tuple(head_bot))
# crank: arms and pedals about the bottom bracket
cr = [strut(bb + Vector((0, 0.07, 0)), bb + Vector((0.165, 0.07, 0)), 0.008, chrome),
      strut(bb + Vector((0, -0.07, 0)), bb + Vector((-0.165, -0.07, 0)), 0.008, chrome),
      box((0.09, 0.08, 0.02), loc=(bb.x + 0.165, 0.12, bb.z), m=tyre), box((0.09, 0.08, 0.02), loc=(bb.x - 0.165, -0.12, bb.z), m=tyre)]
part('Crank', cr, tuple(bb))
tris, size = stats()
# join each part into one named node whose origin is its pivot
bpy.ops.object.select_all(action='DESELECT')
for name, (objs, pivot) in parts.items():
    for o in objs: apply(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = name
    bpy.context.scene.cursor.location = pivot
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    shade_smooth(o)
path = os.path.join(out_dir(), 'beach-cruiser.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False,
                          export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
print('KELO_MODEL beach-cruiser tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (tris, size.x, size.y, size.z, os.path.getsize(path) / 1024))
render_check('beach-cruiser', size)
