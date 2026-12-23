# The asphalt plant: a highly portable counter-flow drum-mix plant after the Astec Vantage (V140): cold-feed bins,
# a collecting belt and an inclined charging belt with a scalping screen, a Double Barrel drum with its burner,
# a pulse-jet baghouse with its fan and stack, a control cab on the chassis, a drag slat up to a heated storage
# silo over the load lane, and a heated bitumen (asphalt cement) tank with its hot-oil heater.
# blender -b --python tools/blender/plant/asphalt.py  ->  assets/models/plant/asphalt.glb, asphalt-far.glb, asphalt.solids.json
#
# Published figures (Astec Vantage brochure 2021 and product page, as quoted in search results; the maker's pages
# could not be opened from here):
#   140 t/h (154 short t/h) at 3 % moisture, up to 50 % RAP       Double Barrel drum 1.52 m (5 ft) across, 5 ft x 30 ft
#   modular cold-feed bins 2.9 m x 3.0 m (9.5 x 10 ft), up to four  pulse-jet baghouse, 260 bags, about 21,000 CFM
#   control cab on the plant chassis                               90 t silo (optional)
# Bitumen tank: Heatec Heli-tank (Astec) portable tanks run 10,000-35,000 gal; no size is published for them, so
# the 30,000 gal tank here takes the size of a published 30,000 gal portable tank (Hy-Way CTT-30: 55 ft 4 in long,
# 10 ft 10 in wide, 13 ft 4 in high = 16.87 x 3.30 x 4.06 m) (est. for this tank).
# Estimates (est.), no published figure found: the silo 3.66 m across with 4.3 m to its gate (90 t of hot mix
# at about 1.9 t/m3 is about 47 m3), the drag slat 1.1 m wide at about 36 degrees, the baghouse 7.3 x 2.6 x 4.6 m
# with its hoppers, the stack 0.9 m across and 12 m tall, the control cab 2.4 x 2.4 x 2.3 m, the bins' loading
# height 3.9 m, the chassis 15.5 x 3.05 m, the burner diesel tank 1.2 m x 3.6 m (4,000 L).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pkit import *

reset()
orange = mat('plant_orange', 0xd9631e, metal=0.3, rough=0.5)
grey = mat('plant_grey', 0x6b7178, metal=0.4, rough=0.5)
dark = mat('frame_dark', 0x2b3036, metal=0.5, rough=0.5)
galv = mat('galv', 0xaab1b8, metal=0.7, rough=0.35)
yellow = mat('rail_yellow', 0xf2c230, rough=0.5)
rubber = mat('rubber', 0x1c1d20, rough=0.85)
beltm = mat('belt', 0x2a2c30, rough=0.8)
drum_paint = mat('drum_paint', 0x3a3f45, metal=0.45, rough=0.55)
conc = mat('tex:concrete_floor_worn_001', 0xd6d3cc, rough=0.9)
clad = mat('tex:corrugated_iron', 0xd5d9dc, metal=0.5, rough=0.45)
white = mat('plant_white', 0xe9ebee, metal=0.3, rough=0.45)
glass = mat('glass', 0x3b5566, metal=0.1, rough=0.1)
stone = mat('fill_stone', 0x8b8b88, rough=1.0)
chips = mat('fill_chips', 0x77756f, rough=1.0)
sand = mat('fill_sand', 0xc9a66b, rough=1.0)
glow_m = mat('glow', 0x7c2d12, emit=0xff7a1a, emit_strength=0.0)
flame_m = mat('flame', 0xffb347, emit=0xffa040, emit_strength=4.0, alpha=0.75)
green = mat('beacon_green', 0x16a34a, emit=0x22c55e, emit_strength=0.0)
amber = mat('beacon_amber', 0xd97706, emit=0xf59e0b, emit_strength=0.0)

DRUM_D, DRUM_L = 1.52, 9.14
BIN_W, BIN_D, BIN_H = 2.9, 3.0, 3.9
SILO_R, GATE_Y = 1.83, 4.3
TANK_L, TANK_W, TANK_H = 16.87, 3.30, 4.06
CZ = -17.0                         # the drum chassis' middle (z)
DECK = 1.15

# --- Storage silo over the load lane (4 legs straddling it) -------------------------------------------------
SCONE0, SCONE1, SCYL1 = 4.55, 6.15, 10.15
for i, (x, z) in enumerate(((-2.0, -2.75), (2.0, -2.75), (-2.0, 2.75), (2.0, 2.75))):
    lg = piece('silo_leg%d' % (i + 1), 'Hot storage silo leg (%s side of the load lane)' % ('north' if z < 0 else 'south'), 'solid')
    box('leg', (0.3, 6.6, 0.3), (x, 3.3, z), orange, lg)
    tbox('footing', (0.8, 0.2, 0.8), (x, 0.1, z), conc, lg, tile=1.0)
    box('guard', (0.36, 1.6, 0.36), (x, 0.8, z), yellow, lg)
sb = piece('silo', 'Hot storage silo (90 t, heated, insulated)')
tcyl('silo_shell', SILO_R, SCYL1 - SCONE1, (0, (SCONE1 + SCYL1) / 2, 0), clad, 'y', sb, 28)
cyl('silo_cone', SILO_R, SCONE1 - SCONE0, (0, (SCONE0 + SCONE1) / 2, 0), orange, 'y', sb, 28, r2=0.4)
cyl('silo_roof', SILO_R + 0.05, 0.3, (0, SCYL1 + 0.15, 0), orange, 'y', sb, 28, r2=SILO_R - 0.4)
box('silo_batcher', (1.4, 1.0, 1.4), (0, SCYL1 + 0.8, -0.3), orange, sb)
for z in (-2.75, 2.75):
    beam('silo_ring', (-2.0, 6.3, z), (2.0, 6.3, z), 0.3, 0.35, orange, sb)
for x in (-2.0, 2.0):
    beam('silo_ring', (x, 6.3, -2.75), (x, 6.3, 2.75), 0.3, 0.35, orange, sb)
platform(sb, -1.6, 1.6, -1.6, 1.6, SCYL1 + 0.3, galv, yellow, gap=('e', -0.3, 0.3))
# the clamshell gate: two leaves on hinges across x, swinging open about x
for s, nm in ((-1, 'gate_silo_n'), (1, 'gate_silo_s')):
    g = node(nm, (0, SCONE0, s * 0.42), sb, 'Silo discharge gate (clamshell)')
    box('leaf', (0.8, 0.25, 0.42), (0, -0.12, -s * 0.21), dark, g)
detail(cyl('gate_ram', 0.06, 0.9, (0.65, SCONE0 + 0.2, 0), galv, 'z', sb, 8))
mark('gate', 0, GATE_Y, 0, 'fx: hot mix drops from the gate (4.3 m over the lane)')
mark('bay', 0, 0, 0, 'drive: a truck stops here, its box under the gate')
mark('silo_top', 0, SCYL1 + 1.4, 0, 'fx: blue smoke from the silo top')
sl = piece('silo_ladder', 'Silo ladder')
foot, top = ladder('silo_ladder', 2.45, -2.75, 0.0, SCYL1 + 0.3, 'e', yellow, sl)
mark('ladder_silo_foot', *foot, 'climb: up the silo')
mark('ladder_silo_top', 1.0, SCYL1 + 0.3, 0.6, 'climb: the silo roof (batcher, level sensors)')
mark('silo', foot[0] + 0.6, 0.0, foot[2] - 0.6, 'work: the silo (ladder foot)')

# --- Drag slat from the drum's discharge up to the silo top -------------------------------------------------
SA, SB = (0, 1.5, -14.2), (0, 11.1, -0.75)
sl = piece('drag_slat', 'Drag slat conveyor (hot mix up to the silo)')
beam('slat_housing', (SA[0], SA[1] - 0.45, SA[2]), (SB[0], SB[1] - 0.45, SB[2]), 1.1, 0.8, orange, sl)
bs = node('belt_slat', (0, 0, 0), sl, 'Drag slat conveyor (hot mix up to the silo)')
beam('slat_chain', SA, SB, 0.95, 0.04, beltm, bs, uv_along=0.5)
for s in (-1, 1):
    detail(rod('slat_rail', (s * 0.6, SA[1] + 0.9, SA[2]), (s * 0.6, SB[1] + 0.9, SB[2]), 0.025, yellow, sl, 6))
box('slat_head', (1.3, 1.1, 1.2), (0, SB[1] + 0.2, SB[2] + 0.2), orange, sl)
sf = piece('slat_foot', 'Drag slat boot (under the drum discharge)', 'solid')
box('boot', (1.4, 1.4, 1.6), (0, 0.7, SA[2] - 0.3), orange, sf)
t = 0.45
p = [SA[i] + (SB[i] - SA[i]) * t for i in range(3)]
sp = piece('slat_bent', 'Drag slat support', 'solid')
for x in (-0.8, 0.8):
    box('bent_leg', (0.25, p[1] - 0.9, 0.25), (x, (p[1] - 0.9) / 2, p[2]), orange, sp)
    tbox('bent_footing', (0.6, 0.15, 0.6), (x, 0.075, p[2]), conc, sp, tile=1.0)
beam('bent_cap', (-0.8, p[1] - 0.85, p[2]), (0.8, p[1] - 0.85, p[2]), 0.25, 0.25, orange, sp)

# --- The drum chassis: frame, wheels, landing legs -----------------------------------------------------------
CX0, CX1 = -2.8, 12.7
ch = piece('drum_chassis', 'Plant chassis (drum, burner and control cab)', 'solid')
for z in (CZ - 1.1, CZ + 1.1):
    box('chassis_beam', (CX1 - CX0, 0.45, 0.25), ((CX0 + CX1) / 2, DECK - 0.22, z), dark, ch)
for i in range(16):
    detail(box('cross_member', (0.12, 0.15, 2.3), (CX0 + 0.5 + i, DECK - 0.3, CZ), dark, ch))
for x in (9.4, 10.7, 12.0):
    box('axle', (0.12, 0.12, 2.9), (x, 0.5, CZ), dark, ch)
    for dz in (-1.4, -1.0, 1.0, 1.4):
        cyl('tyre', 0.5, 0.3, (x, 0.5, CZ + dz), rubber, 'z', ch, 20)
        cyl('hub', 0.28, 0.32, (x, 0.5, CZ + dz), galv, 'z', ch, 12)
for x in (CX0 + 0.4, 7.6):
    for dz in (-1.3, 1.3):
        box('landing_leg', (0.22, DECK, 0.22), (x, DECK / 2, CZ + dz), orange, ch)
        tbox('leg_pad', (0.6, 0.06, 0.6), (x, 0.03, CZ + dz), conc, ch, tile=1.0)

# --- The drum: a Double Barrel (inner drum turns; the outer mixing shell stands still) ---------------------
DX = 3.6                                     # the drum's middle (x)
dr = node('drum', (DX, 2.75, CZ), ch, 'Drum dryer (Double Barrel, 5 ft x 30 ft)', rz=-0.035)
spin = node('drum_spin', (0, 0, 0), dr, 'Drum dryer (Double Barrel, 5 ft x 30 ft)')
cyl('drum_shell', DRUM_D / 2, DRUM_L, (0, 0, 0), drum_paint, 'x', spin, 28)
for k in range(4):                           # weld seams you can see turning
    a = k * math.pi / 2
    box('drum_seam', (DRUM_L - 0.4, 0.03, 0.05), (0, math.sin(a) * 0.755, math.cos(a) * 0.755), grey, spin, rot=(a, 0, 0))
for x in (-3.95, 3.0):
    cyl('riding_ring', 0.86, 0.22, (x, 0, 0), dark, 'x', spin, 28)
cyl('girth_gear', 0.9, 0.12, (1.9, 0, 0), dark, 'x', spin, 28)
cyl('mixing_shell', 1.02, 4.4, (-1.2, 0, 0), orange, 'x', dr, 28)
for x in (-3.95, 3.0):
    for dz in (-0.6, 0.6):
        cyl('trunnion', 0.25, 0.3, (x, -0.935, dz), galv, 'x', dr, 14)          # (the riding ring rolls on them)
    box('trunnion_frame', (0.5, 0.8, 2.3), (x, -1.5, 0), dark, dr)               # (over both chassis beams)
box('drive_motor', (0.8, 0.6, 0.7), (1.9, -1.1, 1.0), grey, dr)
box('drive_stand', (0.6, 0.5, 0.5), (1.9, -1.55, 1.1), dark, dr)
cyl('drive_pinion', 0.16, 0.14, (1.9, -0.80, 0.69), galv, 'x', dr, 14)          # (in the girth gear)
mark('drum', DX, 0.0, CZ + 2.3, 'work: the drum (riding rings, trunnions, flights)')
# the feed and exhaust breeching at the west end, the discharge chute to the slat boot
bc = piece('breeching', 'Feed and exhaust breeching (aggregate in, exhaust out to the baghouse)')
box('breeching', (1.5, 2.6, 2.1), (DX - DRUM_L / 2 - 0.85, 2.9, CZ), orange, bc)
beam('discharge_chute', (0.3, 1.9, CZ + 0.9), (0.0, 1.6, SA[2] - 0.5), 0.6, 0.5, orange, bc)
# the exhaust duct to the baghouse
beam('exhaust_duct', (DX - DRUM_L / 2 - 0.85, 4.1, CZ - 0.5), (DX - DRUM_L / 2 - 0.85, 4.6, -20.3), 1.0, 1.0, grey, bc)
beam('exhaust_duct', (DX - DRUM_L / 2 - 0.85, 4.6, -20.3), (0.3, 4.6, -20.3), 1.0, 1.0, grey, bc)

# --- Burner at the east end ------------------------------------------------------------------------------------
BX = DX + DRUM_L / 2
bu = piece('burner', 'Burner (oil or gas, at the drum\'s hot end)')
cyl('burner_housing', 0.55, 1.3, (BX + 0.95, 2.7, CZ), grey, 'x', bu, 20)
cyl('burner_throat', 0.42, 0.3, (BX + 0.2, 2.72, CZ), dark, 'x', bu, 20)
box('blower', (1.0, 1.1, 1.0), (BX + 2.1, 1.85, CZ), grey, bu)
cyl('blower_inlet', 0.35, 0.2, (BX + 2.1, 1.95, CZ - 0.6), dark, 'z', bu, 16)
detail(rod('fuel_line', (BX + 1.5, 1.3, CZ - 1.0), (13.5, 0.6, -19.5), 0.04, galv, bu, 6))
gl = node('glow', (BX + 0.05, 2.72, CZ), bu, 'Burner (oil or gas, at the drum\'s hot end)')
cyl('glow_disc', 0.5, 0.06, (0, 0, 0), glow_m, 'x', gl, 20)
fl = node('flame', (BX - 0.05, 2.72, CZ), bu, 'Burner flame')
fl['nofar'] = 1
cyl('flame_outer', 0.45, 1.6, (-0.8, 0, 0), flame_m, 'x', fl, 16, r2=0.08)
mark('burner_light', BX + 0.2, 2.7, CZ + 1.2, 'fx: the burner\'s light')
mark('burner', BX + 1.4, 0.0, CZ + 2.4, 'work: the burner (nozzle, blower, fuel train)')
dt = piece('diesel_tank', 'Burner diesel tank (4,000 L)', 'solid')
cyl('diesel', 0.6, 3.6, (15.3, 0.9, -19.6), white, 'x', dt, 20)
for x in (14.0, 16.6):
    box('saddle', (0.25, 0.45, 1.0), (x, 0.225, -19.6), dark, dt)

# --- Baghouse, fan and stack, north of the drum ----------------------------------------------------------
HX0, HX1, HZ0, HZ1 = 0.3, 7.6, -21.6, -19.0
hb = piece('baghouse', 'Baghouse dust collector (pulse jet, 260 bags, about 21,000 CFM)', 'solid')
box('bag_body', (HX1 - HX0, 2.8, HZ1 - HZ0), ((HX0 + HX1) / 2, 4.6, (HZ0 + HZ1) / 2), grey, hb)
box('plenum', (HX1 - HX0, 0.6, HZ1 - HZ0), ((HX0 + HX1) / 2, 6.3, (HZ0 + HZ1) / 2), dark, hb)
for i in range(3):
    xc = HX0 + (HX1 - HX0) * (i + 0.5) / 3
    frustum('hopper', ((HX1 - HX0) / 3, HZ1 - HZ0), (0.4, 0.4), 1.4, (xc, 2.5, (HZ0 + HZ1) / 2), grey, hb)
for x in (HX0, HX1):
    for z in (HZ0, HZ1):
        box('bag_leg', (0.25, 3.2, 0.25), (x, 1.6, z), grey, hb)
detail(beam('fines_screw', (HX0 + 1.0, 1.7, (HZ0 + HZ1) / 2), (DX - 1.0, 2.3, CZ - 1.0), 0.3, 0.3, galv, hb))
platform(hb, HX0, HX1, HZ0, HZ1, 6.6, galv, yellow, gap=('n', 3.3, 3.9))
hl = piece('baghouse_ladder', 'Baghouse ladder')
foot, top = ladder('bag_ladder', 3.6, HZ0 - 0.05, 0.0, 6.6, 'n', yellow, hl)
mark('ladder_baghouse_foot', *foot, 'climb: onto the baghouse')
mark('ladder_baghouse_top', 3.6, 6.6, HZ0 + 0.6, 'climb: the baghouse roof (bag rows, pulse valves)')
mark('baghouse', foot[0] - 0.8, 0.0, foot[2] - 0.4, 'work: the baghouse (ladder foot, hopper doors)')
fs = piece('fan_stack', 'Exhaust fan and stack', 'round')
cyl('fan_housing', 0.95, 0.9, (8.5, 1.3, -20.3), grey, 'z', fs, 22)
box('fan_motor', (0.9, 0.7, 0.7), (8.5, 0.6, -19.1), dark, fs)
box('fan_skid', (1.3, 0.26, 1.9), (8.5, 0.13, -19.75), dark, fs)
box('fan_foot', (1.2, 0.3, 0.7), (8.5, 0.39, -20.3), dark, fs)
box('fan_belt_guard', (0.4, 1.1, 0.12), (8.5, 0.95, -19.5), yellow, fs)
cyl('fan_shaft', 0.06, 0.45, (8.5, 1.3, -19.7), galv, 'z', fs, 10)
beam('fan_duct', (HX1, 5.0, -20.3), (8.5, 2.2, -20.3), 0.8, 0.8, grey, fs)
cyl('stack', 0.45, 10.6, (9.6, 6.9, -20.6), galv, 'y', fs, 18)
beam('stack_duct', (8.9, 1.6, -20.3), (9.6, 1.9, -20.6), 0.7, 0.7, grey, fs)
mark('stack_top', 9.6, 12.4, -20.6, 'fx: steam from the stack')

# --- Cold-feed bins, collecting belt, charging belt and scalping screen -------------------------------------
BZC = -15.0
fills = [('coarse', 'Cold feed bin: 19 mm crushed stone', stone), ('chips', 'Cold feed bin: 10 mm chips', chips),
         ('fine', 'Cold feed bin: manufactured sand', sand), ('coarse', 'Cold feed bin: 19 mm crushed stone', stone)]
for i, (key, lab, fm) in enumerate(fills):
    xc = -22.6 + BIN_W * (i + 0.5)
    b = piece('coldbin%d' % (i + 1), lab + ' (2.9 x 3.0 m)', 'solid')
    frustum('bin_hopper', (BIN_W, BIN_D), (0.9, 0.7), 1.0, (xc, 1.9, BZC), orange, b, open_top=True)
    for (w, d, y, h) in ((BIN_W, BIN_D, 2.9, 1.0),):
        for s in (-1, 1):
            box('bin_wall', (w, h, 0.08), (xc, y, BZC + s * d / 2), orange, b)
            box('bin_wall', (0.08, h, d), (xc + s * w / 2, y, BZC), orange, b)
    frustum('bin_extension', (BIN_W + 0.4, BIN_D + 0.5), (BIN_W, BIN_D), 0.5, (xc, BIN_H - 0.25, BZC), orange, node('coldbin%d_ext' % (i + 1), (0, 0, 0), b), open_top=True, open_bottom=True)
    for (dx, dz) in ((-1.35, -1.4), (1.35, -1.4), (-1.35, 1.4), (1.35, 1.4)):
        box('bin_leg', (0.2, 2.45, 0.2), (xc + dx, 1.225, BZC + dz), dark, b)   # (up to the walls: they ended in the air beside the hopper)
    f = node('fill_%s_%d' % (key, i + 1), (xc, 3.2, BZC), b, lab)
    f['fillDrop'] = 1.6
    f['nofar'] = 1
    frustum('heap', (0.6, 0.6), (BIN_W - 0.08, BIN_D - 0.08), 0.6, (0, 0, 0), fm, f)
fd = piece('feeders', 'Cold feed: feeder belts and the collecting conveyor')
for i in range(4):
    xc = -22.6 + BIN_W * (i + 0.5)
    conveyor('feeder%d' % (i + 1), 'Variable-speed feeder belt', (xc - 0.7, 1.15, BZC), (xc + 0.7, 1.15, BZC), 0.8, dark, beltm, fd, idlers=False)
conveyor('collect', 'Collecting conveyor (cold feed)', (-22.8, 0.75, BZC + 0.0), (-11.0, 0.75, BZC), 0.76, orange, beltm, fd)
mark('bins', -16.8, 0.0, BZC - BIN_D / 2 - 3.0, 'work: load the cold-feed bins with the loader (north side)')
mark('stockpile', -27.0, 0.0, BZC + 1.0, 'work: aggregate stockpiles for the cold feed')
INC_A, INC_B = (-11.0, 0.95, BZC), (-3.4, 4.0, -16.5)
ic = piece('charging_belt', 'Inclined charging conveyor')
conveyor('incline', 'Inclined charging conveyor', INC_A, INC_B, 0.76, orange, beltm, ic)
p = [INC_A[i] + (INC_B[i] - INC_A[i]) * 0.55 for i in range(3)]
ib = piece('charging_bent', 'Charging conveyor support', 'solid')
for dz in (-0.6, 0.6):
    box('bent_leg', (0.2, p[1] - 0.4, 0.2), (p[0], (p[1] - 0.4) / 2, p[2] + dz), orange, ib)
sc = node('screen', (-2.6, 4.25, -16.6), ic, 'Scalping screen (vibrating, takes out oversize)')
box('screen_box', (1.6, 0.6, 1.3), (0, 0, 0), orange, sc)
box('screen_deck', (1.5, 0.05, 1.2), (0, 0.15, 0), galv, sc)
for (dx, dz) in ((-0.7, -0.55), (0.7, -0.55), (-0.7, 0.55), (0.7, 0.55)):
    detail(cyl('spring', 0.08, 0.3, (dx, -0.4, dz), yellow, 'y', sc, 8))
box('screen_stand', (1.6, 0.4, 1.3), (-2.6, 3.5, -16.6), dark, ic)
beam('feed_chute', (-1.9, 4.1, -16.6), (DX - DRUM_L / 2 - 1.2, 3.9, CZ), 0.6, 0.5, orange, ic)
mark('screen', -2.6, 0.0, -18.6, 'work: the scalping screen and the charging belt\'s head')

# --- Control cab on the chassis (south side), beacons on its roof -------------------------------------------
KX, KZ, KW, KD, KH = 6.2, -14.3, 2.4, 2.4, 2.3
cc = piece('control', 'Asphalt plant control house (control cab on the chassis)', 'solid')
tbox('cab_walls', (KW, KH, KD), (KX, DECK + 0.1 + KH / 2, KZ), clad, cc)
box('cab_roof', (KW + 0.2, 0.12, KD + 0.2), (KX, DECK + 0.1 + KH + 0.06, KZ), dark, cc)
box('cab_floor', (KW + 0.2, 0.2, KD + 0.2), (KX, DECK, KZ), dark, cc)
box('cab_window', (KW - 0.4, 0.9, 0.05), (KX, DECK + 1.7, KZ + KD / 2 + 0.02), glass, cc)
box('cab_window', (0.05, 0.9, 1.6), (KX - KW / 2 - 0.02, DECK + 1.7, KZ), glass, cc)
box('cab_door', (0.9, 2.0, 0.05), (KX + 0.5, DECK + 0.1 + 1.0, KZ + KD / 2 + 0.03), dark, cc)
stair('cab_steps', KX + 0.5, KZ + KD / 2 + 1.3, KZ + KD / 2 + 0.1, 0.0, DECK, 0.9, galv, cc)
box('cab_support', (KW, DECK - 0.1, 0.2), (KX, (DECK - 0.1) / 2, KZ + KD / 2 - 0.2), dark, cc)
for i, (m, nm) in enumerate(((green, 'beacon_green'), (amber, 'beacon_amber'))):
    bnode = node(nm, (KX - 0.6 + i * 0.6, DECK + KH + 0.34, KZ), cc, 'Running light' if i == 0 else 'Service light (baghouse bags or burner)')
    cyl('beacon', 0.12, 0.25, (0, 0, 0), m, 'y', bnode, 12)
# (in the middle between the steps and the tank: closer to either he found no way out again)
# (he works the plant from the panel at the foot of the steps: from there he looks to the silo and the lane)
red = mat('panel_red', 0xb91c1c, rough=0.45)
control_panel('panel', 'Plant panel (burner, feeders, drum, silo gate)', KX - 1.0, KZ + KD / 2 + 2.95, math.pi / 2,
              dict(body=white, dark=dark, galv=galv, glass=glass, green=green, amber=amber, red=red, yellow=yellow))

# --- Bitumen tank and its hot-oil heater (south-east, beside the lane) --------------------------------------
TX0, TZ = 4.0, -7.0
TR = 1.55
tk = piece('ac_tank', 'Bitumen tank (heated, 30,000 gal / 113,600 L)', 'solid')
tcyl('tank_barrel', TR, TANK_L - 1.47, (TX0 + (TANK_L - 1.47) / 2, TANK_H - TR, TZ), clad, 'x', tk, 28)
for x in (TX0 + 0.05, TX0 + TANK_L - 1.47 - 0.05):
    cyl('tank_head', TR + 0.02, 0.1, (x, TANK_H - TR, TZ), orange, 'x', tk, 28)
for z in (TZ - 1.0, TZ + 1.0):
    box('tank_beam', (TANK_L - 0.4, 0.35, 0.22), (TX0 + TANK_L / 2, 0.9, z), dark, tk)
for x in (TX0 + 1.2, TX0 + 4.6, TX0 + 8.0, TX0 + 11.4, TX0 + 14.4):   # (the barrel lies in its saddles)
    box('tank_saddle', (0.25, 0.4, 2.2), (x, 1.2, TZ), dark, tk)
for x in (TX0 + TANK_L - 4.2, TX0 + TANK_L - 3.0):
    box('axle', (0.12, 0.12, 2.9), (x, 0.5, TZ), dark, tk)
    for dz in (-1.4, -1.0, 1.0, 1.4):
        cyl('tyre', 0.5, 0.3, (x, 0.5, TZ + dz), rubber, 'z', tk, 20)
for dz in (-1.2, 1.2):
    box('landing_leg', (0.22, 0.9, 0.22), (TX0 + 1.2, 0.45, TZ + dz), orange, tk)
box('walkway', (TANK_L - 2.0, 0.05, 0.45), (TX0 + (TANK_L - 1.47) / 2, TANK_H - TR + 0.6, TZ - TANK_W / 2 + 0.22), galv, tk)
detail(cyl('manway', 0.3, 0.12, (TX0 + 3.0, TANK_H - 0.04, TZ), orange, 'y', tk, 16),
       cyl('vent', 0.08, 0.3, (TX0 + 8.0, TANK_H - 0.1, TZ), galv, 'y', tk, 8))
mark('tank_vent', TX0 + 8.0, TANK_H + 0.3, TZ, 'fx: the tank vent')
ht = piece('heater', 'Hot-oil heater (for the bitumen tank)', 'solid')
box('heater_box', (1.47, 2.4, TANK_W - 0.3), (TX0 + TANK_L - 0.735, 2.3, TZ), grey, ht)
cyl('flue', 0.15, 1.0, (TX0 + TANK_L - 0.7, TANK_H - 0.5, TZ), galv, 'y', ht, 10)
mark('heater_flue', TX0 + TANK_L - 0.7, TANK_H + 0.1, TZ, 'fx: the heater\'s exhaust')
mark('heater', TX0 + TANK_L - 0.7, 0.0, TZ - TANK_W / 2 - 1.0, 'work: the hot-oil heater and the tank\'s valves')
detail(rod('ac_line', (TX0 + 0.5, 1.7, TZ - 1.2), (TX0 + 0.5, 1.2, TZ - 1.2), 0.05, galv, None, 8),
       rod('ac_line', (TX0 + 0.5, 1.2, TZ - 1.2), (2.4, 1.2, -14.0), 0.05, galv, None, 8),
       rod('ac_line', (2.4, 1.2, -14.0), (2.4, 2.4, CZ + 0.85), 0.05, galv, None, 8))

finish('asphalt', {
    'source': 'Astec Vantage (V140) brochure 2021 / product page; tank size from Hy-Way CTT-30 (est.); est. where noted',
    'drum_dia_m': DRUM_D, 'drum_len_m': DRUM_L, 'bin_w_m': BIN_W, 'bin_d_m': BIN_D, 'bins': 4,
    'tank_m_est': [TANK_L, TANK_W, TANK_H], 'silo_dia_m_est': 2 * SILO_R, 'gate_clearance_m_est': GATE_Y,
    'bin_height_m_est': BIN_H, 'stack_top_m_est': 12.2})
