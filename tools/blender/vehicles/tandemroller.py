# The tandem vibratory asphalt roller (js/roadworks.js rwRollerModel(true), kind 'tandemroller').
# blender -b --python tools/blender/vehicles/tandemroller.py  ->  assets/models/vehicles/tandemroller.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Cat CB2.7 utility compactor (cat.com: drums 1200 mm wide;
# Hawthorne Cat: drums 720 mm across; Warren Cat CB2.7 GC: wheelbase 70.9 in = 1.80 m; Cat dealers: 2.52-2.60 m
# long, 1.31 m wide, GC ROPS 2.595 m). Real size: drums 0.72 m across on pivots 1.80 m apart, 2.56 m over the
# drum frames, 1.31 m over the drum frames (it was 3.4 m x 1.42 m with 0.775 m drums 2.5 m apart). The canopy's
# underside stays at 2.72 m (2.80 m top, 0.2 m over the real ROPS) so seated adult Kelo fits (est.).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vkit import *
import math

U = 1.6
reset()
paint = mat('paint_yellow', 0xf2b705, metal=0.12, rough=0.38)
dark = mat('frame_dark', 0x1f2937, metal=0.3, rough=0.6)
drumm = mat('drum_steel', 0x9ca3af, metal=0.75, rough=0.35)
water = mat('water_tank', 0x3b82f6, metal=0.1, rough=0.4)
steel = mat('steel', 0x6b7280, metal=0.7, rough=0.4)
black = mat('black', 0x15171a, rough=0.7)
seatm = mat('seat', 0x26292e, rough=0.85)
lamp = mat('lamp_white', 0xfff6d8, rough=0.2, emit=0xfff0c8, emit_strength=0.6)
amber = mat('lamp_amber', 0xf59e0b, rough=0.3, emit=0xf59e0b, emit_strength=0.6)
red = mat('lamp_red', 0xd81e1e, rough=0.3, emit=0xef4444, emit_strength=0.5)

DX, DR, DW = 0.9, 0.36, 1.2   # pivots 1.80 m apart (wheelbase), 0.72 m across
body = empty('body')

for name, x in (('drum_F', DX), ('drum_R', -DX)):
    e = empty(name, (x, DR, 0))
    cyl(name + '_shell', DR, DW, (0, 0, 0), drumm, 'z', e, 36)
    for s in (-1, 1):
        cyl(name + '_cap%d' % s, DR * 0.5, 0.05, (0, 0, s * (DW / 2 + 0.02)), dark, 'z', e, 16)
        cyl(name + '_edge%d' % s, DR * 1.004, 0.03, (0, 0, s * (DW / 2 - 0.015)), steel, 'z', e, 36)
        for i in range(5):
            a = 2 * math.pi * i / 5
            box(name + '_web%d_%d' % (s, i), (0.03, DR * 0.35, 0.02), (math.cos(a) * DR * 0.7, math.sin(a) * DR * 0.7, s * (DW / 2 + 0.005)), dark, e, rot=(0, 0, a))
    # the drum's frame: side plates, top, scrapers, the water spray bar
    sgn = 1 if x > 0 else -1
    for s in (-1, 1):
        profile(name + '_yoke%d' % s, [(x - 0.3, 0.18), (x + 0.3, 0.18), (x + 0.36, 0.45), (x + 0.3, 0.82), (x - 0.3, 0.82), (x - 0.36, 0.45)], 0.03, paint, body, zc=s * (DW / 2 + 0.035), bevel=0.01)
        cyl(name + '_mount%d' % s, 0.12, 0.03, (x, DR, s * (DW / 2 + 0.04)), dark, 'z', body, 14)
    box(name + '_top', (0.72, 0.12, DW + 0.1), (x, 0.84, 0), paint, body, bevel=0.03)
    box(name + '_scraper', (0.04, 0.05, DW), (x + sgn * 0.365, 0.3, 0), dark, body, rot=(0, 0, sgn * 0.6))
    cyl(name + '_spraybar', 0.02, DW, (x + sgn * 0.31, 0.62, 0), water, 'z', body, 8)
    for s in (-1, 1):
        box(name + '_lamp%d' % s, (0.03, 0.06, 0.1), (x + sgn * 0.33, 0.86, s * 0.5), lamp if sgn > 0 else red, body)

# the main frame between the drums, the engine bay (rear) and the water tank, the articulation joint
box('mainframe', (0.9, 0.5, 0.9), (0, 0.82, 0), paint, body, bevel=0.05)
box('engine_cover', (0.9, 0.45, 1.05), (-0.55, 1.3, 0), paint, body, bevel=0.06)
for i in range(5):
    box('louvre%d' % i, (0.5, 0.01, 0.05), (-0.55, 1.527, -0.3 + i * 0.15), black, body)
box('water_tank', (0.62, 0.32, 1.0), (-0.40, 1.69, 0), water, body, bevel=0.06)   # front face at x -0.09, behind the seat back
cyl('tank_cap', 0.08, 0.05, (-0.40, 1.87, 0.3), black, 'y', body, 12)
cyl('articulation', 0.1, 0.4, (0.5, 0.7, 0), steel, 'y', body, 12)
cyl('exhaust', 0.045, 0.55, (-0.9, 1.75, 0.38), steel, 'y', body, 10)
# --- The driver's place. Cat CB2.7 layout (est. from Cat CB2.7 pictures; no dimensioned sheet): an open platform under
# a two-post-a-side ROPS canopy (no glass), a 15 in wheel on a narrow steering pedestal at the front (his knees go either
# side of it), the propel lever (vibration switch on its handle) and the throttle switch on the right armrest, the
# park-brake knob on the pedestal; no foot pedals (hydrostatic drive). The cushion is 0.40 m over the 1.23 m platform
# (it was 0.19 m) and its back stands clear of the water tank (it cut 0.07 m into it); seated adult Kelo's head is at
# about 2.66 m, the canopy's underside at 2.72 m (CB2.7 GC ROPS height 2.595 m per Cat dealers; this frame is the
# canopy is 0.2 m over the real one so he fits, est.).
FLOOR = 1.23
SX, CUSH = 0.45 / U, 2.61 / U
HX, HY, HZ = SX - 0.1, CUSH + 0.1, 0.0
box('platform', (1.2, 0.06, 1.1), (0.4, FLOOR - 0.03, 0), dark, body)
box('seat_cushion', (0.45, 0.12, 0.45), (SX, CUSH - 0.06, 0), seatm, body, bevel=0.05)
box('seat_back', (0.1, 0.5, 0.45), (SX - 0.25, CUSH + 0.28, 0), seatm, body, bevel=0.04, rot=(0, 0, 0.12))
box('seat_base', (0.32, CUSH - 0.12 - FLOOR, 0.32), (SX, (FLOOR + CUSH - 0.12) / 2, 0), dark, body)
box('armrest_R', (0.42, 0.12, 0.13), (SX + 0.02, CUSH + 0.08, 0.33), dark, body, bevel=0.02)
box('armrest_pad', (0.24, 0.03, 0.1), (SX - 0.06, CUSH + 0.155, 0.33), seatm, body)
A = math.radians(55)
SWX, SWY, SWZ, WRIM = HX + 0.45, HY + 0.38, HZ, 0.19
sw = empty('ctl_steering', (SWX, SWY, SWZ), rz=-A)
torus('rim', WRIM, 0.016, (0, 0, 0), black, axis='x', parent=sw, major=24, minor=6)
for ang in (90, 210, 330):
    rod('spoke%d' % ang, (0, 0, 0), (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), 0.012, black, sw)
cyl('hub', 0.05, 0.05, (0.01, 0, 0), black, 'x', sw, 14)
rod('column', (0.04, 0, 0), (0.33, 0, 0), 0.03, black, sw)   # into the pedestal top
for nm, ang in (('grip_L', 150), ('grip_R', 30)):
    empty('mark_' + nm, (0, WRIM * math.sin(math.radians(ang)), WRIM * math.cos(math.radians(ang))), parent=sw)
# the steering pedestal under the column's lower end, a small display on its rear face
PX, PT = SWX + 0.33 * math.cos(A), SWY - 0.33 * math.sin(A) + 0.03
box('pedestal', (0.26, PT - FLOOR, 0.2), (PX + 0.03, (FLOOR + PT) / 2, 0), dark, body, bevel=0.02)
box('display', (0.02, 0.1, 0.14), (PX - 0.11, PT - 0.12, 0), mat('screen', 0x0b1220, rough=0.2), body)
pl = empty('ctl_propel', (SX + 0.2, CUSH + 0.14, 0.33))
rod('propel_stalk', (0, 0, 0), (0, 0.08, 0), 0.012, steel, pl)
box('propel_grip', (0.09, 0.06, 0.05), (0.01, 0.11, 0), black, pl, bevel=0.012)
box('vibe_switch', (0.025, 0.012, 0.025), (0.035, 0.145, 0), mat('switch_yellow', 0xf2c200, rough=0.4), pl)
empty('mark_propel_grip', (0.01, 0.11, 0), parent=pl)
tq = empty('ctl_throttle', (SX + 0.12, CUSH + 0.14, 0.38))
box('throttle_rocker', (0.04, 0.02, 0.025), (0, 0.01, 0), mat('button', 0x9aa4ab, rough=0.4), tq)
pb = empty('ctl_parkbrake', (PX - 0.1, PT - 0.25, 0.08))
box('parkbrake_knob', (0.04, 0.04, 0.04), (-0.02, 0, 0), mat('knob_yellow', 0xf2c200, rough=0.4), pb)
# two steps a side, side rails (grab handles), a grab handle outside the front-left post, the ROPS and two mirrors
for s in (-1, 1):
    box('step%d' % s, (0.3, 0.04, 0.14), (0.2, 0.55, s * 0.58), steel, body)   # between the drum frames, inside the 1.31 m
    box('step2%d' % s, (0.3, 0.04, 0.14), (0.2, 0.89, s * 0.58), steel, body)
    box('step_hanger%d' % s, (0.04, 0.68, 0.04), (0.37, 0.87, s * 0.62), black, body)
    box('handrail%d' % s, (0.7, 0.03, 0.03), (0.35, FLOOR + 0.42, s * 0.58), black, body)
    for x in (0.03, 0.67):
        rod('handrail_post%d_%.2f' % (s, x), (x, FLOOR, s * 0.58), (x, FLOOR + 0.405, s * 0.58), 0.012, black, body)
RY0, RY1 = 1.07, 2.72
for x in (-0.25, 0.85):
    for z in (-0.55, 0.55):
        box('rops%.2f_%.2f' % (x, z), (0.07, RY1 - RY0, 0.07), (x, (RY0 + RY1) / 2, z), black, body)
box('canopy', (1.3, 0.08, 1.3), (0.3, RY1 + 0.04, 0), paint, body, bevel=0.03)
cyl('beacon', 0.06, 0.1, (0.3, RY1 + 0.13, 0), amber, 'y', body, 12)
rod('grab_handle', (0.85, 1.4, -0.62), (0.85, 2.0, -0.62), 0.016, black, body)
for y in (1.4, 2.0):
    rod('grab_post%.2f' % y, (0.85, y, -0.62), (0.85, y, -0.585), 0.012, black, body)
for s in (-1, 1):
    rod('mirror_arm%d' % s, (0.885, RY1 - 0.1, s * 0.55), (0.92, RY1 - 0.1, s * 0.58), 0.012, black, body)
    box('mirror%d' % s, (0.03, 0.15, 0.1), (0.94, RY1 - 0.2, s * 0.59), black, body)   # inside the 1.31 m
# anchors for his body: H-point, eyes, heels, the steps, the grab handles
empty('mark_hpoint', (HX, HY, HZ))
empty('mark_eye', (HX + 0.07, HY + 0.72, HZ))
empty('mark_floor_heel', (HX + 0.5, FLOOR, HZ))
# (his feet on the floor either side of the pedestal: straight ahead of his hips they and his shins stood in it)
for nm, z in (('L', -0.21), ('R', 0.21)):
    empty('mark_foot_' + nm, (HX + 0.56, FLOOR, z))
empty('mark_step_1', (0.2, 0.57, -0.58))
empty('mark_step_2', (0.2, 0.91, -0.58))
empty('mark_grab_L', (0.85, 1.7, -0.62))
empty('mark_rail_L', (0.35, FLOOR + 0.435, -0.58))
empty('mark_rail_R', (0.35, FLOOR + 0.435, 0.58))

empty('seat', (0.45 / U, (2.61 - 0.3) / U, 0))
# nothing in the driver's place cuts anything else (the column into the pedestal, the levers on the armrest are their
# mountings), and nothing but the platform's own fittings is inside the operator's space under the canopy
bpy.context.view_layer.update()
cab = ['seat_cushion', 'seat_back', 'seat_base', 'pedestal', 'display', 'armrest_R', 'armrest_pad', 'platform']
ctls = [o.name for o in bpy.data.objects if o.name.startswith('ctl_')]
assert_apart('steering wheel', ['rim', 'spoke90', 'spoke210', 'spoke330', 'hub'], cab + [c for c in ctls if c != 'ctl_steering'])
assert_apart('steering column', 'column', [c for c in cab if c != 'pedestal'] + [c for c in ctls if c != 'ctl_steering'])
assert_apart('propel', ['ctl_propel', 'ctl_throttle'], ['seat_cushion', 'seat_back', 'armrest_pad', 'pedestal'])
assert_apart('seat', ['seat_cushion', 'seat_back', 'seat_base'], ['water_tank', 'tank_cap', 'engine_cover', 'pedestal', 'armrest_R'])
inside = set(cab + ['ctl_parkbrake'])
ctl = set(m.name for c in ctls for m in meshes_of(c))
others = [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in inside and o.name not in ctl]
space = box('cab_space', (0.84, RY1 - FLOOR - 0.02, 1.0), (0.38, (FLOOR + RY1) / 2, 0), dark)   # seat back to the front posts
assert_apart('operator space', space, others)
bpy.data.objects.remove(space)
join_parts()
export(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../assets/models/vehicles/tandemroller.glb')))
render('/tmp/claude-0/s/295402358821/scratchpad/renders/tandemroller.png', views=('front3q', 'rear3q'))
