# The concrete plant: a mobile central-mix plant after the MEKA MB-100M: one chassis carrying four in-line
# aggregate bins, the weighing/transfer belt, a 2.0 m3 twin-shaft mixer and its cement and water weigh hoppers;
# beside it two 75 t cement silos with D273 screws, a water tank, admixture totes and a control cabin. The concrete
# is mixed in the plant's twin-shaft mixer and drops into the truck from 4.3 m.
# blender -b --python tools/blender/plant/batch.py  ->  assets/models/plant/batch.glb, batch-far.glb, batch.solids.json
#
# Published figures (MEKA MB-100M brochure and datasheets, and dealer sheets (Galadari), as quoted in search results;
# the maker's pages could not be opened from here):
#   transport size 18.71 m long, 3.10 m wide, 4.54 m high        2.0 m3 twin-shaft mixer, 2 x 37 kW
#   83-94 m3/h compacted concrete                                 aggregate bins 4 x 15 m3
#   aggregate weighing/transfer belt 1.0 m x 15.63 m             cement weigh hopper 1000 kg, water 700 kg
#   cement screws D 273 mm, 1-4 silos of 50-250 t                concrete discharge height 4.3 m
# Estimates (est.), no published figure found: the front support portal that lets trucks drive under the mixer
# (legs 2.75 m each side of the lane's middle), the bins' folding extensions (3.5 m wide, 5.0 m top), the mixer
# trough 3.0 x 1.9 x 1.6 m, the 75 t silos 3.0 m across and 14 m tall, the water tank 2.5 m x 2.4 m (11,800 L),
# the control cabin 2.44 x 6.06 m (a 20 ft container). The admixture totes are standard 1000 L IBCs.
#
# Layout: the chassis runs north-south; its raised front end with the mixer is over the load lane, the mixer's
# discharge over the lane's middle (the origin); a mixer truck driving east along the lane stops under it.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pkit import *

reset()
white = mat('plant_white', 0xe9ebee, metal=0.3, rough=0.45)
blue = mat('plant_blue', 0x1f4f8f, metal=0.35, rough=0.45)
dark = mat('frame_dark', 0x2b3036, metal=0.5, rough=0.5)
galv = mat('galv', 0xaab1b8, metal=0.7, rough=0.35)
yellow = mat('rail_yellow', 0xf2c230, rough=0.5)
rubber = mat('rubber', 0x1c1d20, rough=0.85)
beltm = mat('belt', 0x2a2c30, rough=0.8)
grey = mat('plant_grey', 0x7b8188, metal=0.4, rough=0.5)
conc = mat('tex:concrete_floor_worn_001', 0xd6d3cc, rough=0.9)
cladm = mat('tex:corrugated_iron', 0xdfe3e6, metal=0.4, rough=0.5)
glass = mat('glass', 0x3b5566, metal=0.1, rough=0.1)
poly = mat('poly_tank', 0x2f6db5, rough=0.55)
ibc = mat('ibc_tote', 0xe8e4d8, rough=0.6, alpha=0.85)
sand = mat('fill_sand', 0xc9a66b, rough=1.0)
stone = mat('fill_stone', 0x8b8b88, rough=1.0)
green = mat('beacon_green', 0x16a34a, emit=0x22c55e, emit_strength=0.0)
amber = mat('beacon_amber', 0xd97706, emit=0xf59e0b, emit_strength=0.0)

CH_L, CH_W, CH_H = 18.71, 3.10, 4.54       # transport size
DIS_Y = 4.3                                 # concrete discharge height
BELT_L, BELT_W = 15.63, 1.0
Z_F = 1.2                                   # the chassis' front end (south, over the lane)
Z_R = Z_F - CH_L                            # its rear end (-17.51)
DECK = 1.2                                  # the deck behind the raised front
FRONT_Y = 4.75                              # the raised front deck (mixer frame) underside
MIX_Z = 0.0
SCREW_R = 0.273 / 2

# --- Chassis: deck, rear tri-axle, jacks; the raised front with the mixer frame --------------------------
ch = piece('chassis', 'Plant chassis (MEKA MB-100M type, 18.71 m)', 'solid')
for x in (-1.1, 1.1):
    box('main_beam', (0.25, 0.45, -3.1 - Z_R), (x, DECK - 0.22, (Z_R - 3.1) / 2), dark, ch)
    beam('gooseneck', (x, DECK - 0.1, -3.1), (x, FRONT_Y - 0.1, -2.6), 0.25, 0.45, dark, ch)
for i in range(14):
    detail(box('cross_member', (2.2, 0.15, 0.12), (0, DECK - 0.3, -3.6 - i * 1.0), dark, ch))
for z in (-13.9, -15.2, -16.5):
    box('axle', (CH_W - 0.3, 0.12, 0.12), (0, 0.5, z), dark, ch)
    for x in (-1.4, -1.0, 1.0, 1.4):
        cyl('tyre', 0.5, 0.3, (x * (CH_W / 2 - 0.15) / 1.4, 0.5, z), rubber, 'x', ch, 20)
        cyl('hub', 0.28, 0.32, (x * (CH_W / 2 - 0.15) / 1.4, 0.5, z), galv, 'x', ch, 12)
for (x, z) in ((-1.35, -3.4), (1.35, -3.4), (-1.35, Z_R + 0.5), (1.35, Z_R + 0.5)):
    box('jack', (0.2, DECK, 0.2), (x, DECK / 2, z), blue, ch)
    tbox('jack_pad', (0.4, 0.06, 0.4), (x, 0.03, z), conc, ch, tile=1.0)
fd = piece('front_deck', 'Mixer frame (the chassis\' raised front end)')
for x in (-1.1, 1.1):
    box('front_beam', (0.25, 0.4, Z_F + 2.6), (x, FRONT_Y + 0.2, (Z_F - 2.6) / 2), dark, fd)
box('front_deck_plate', (CH_W, 0.08, Z_F + 2.6), (0, FRONT_Y + 0.44, (Z_F - 2.6) / 2), grey, fd)

# --- The front support portal: trucks drive through under the mixer --------------------------------------
for i, (x, z) in enumerate(((-1.75, -2.75), (1.75, -2.75), (-1.75, 2.75), (1.75, 2.75))):
    pl = piece('portal_leg%d' % (i + 1), 'Mixer support leg (%s side of the load lane)' % ('north' if z < 0 else 'south'), 'solid')
    box('leg', (0.3, FRONT_Y, 0.3), (x, FRONT_Y / 2, z), blue, pl)
    tbox('footing', (0.8, 0.2, 0.8), (x, 0.1, z), conc, pl, tile=1.0)
    box('guard', (0.36, 1.6, 0.36), (x, 0.8, z), yellow, pl)
po = piece('portal', 'Mixer support portal')
for z in (-2.75, 2.75):
    beam('portal_tie', (-1.75, FRONT_Y - 0.15, z), (1.75, FRONT_Y - 0.15, z), 0.3, 0.3, blue, po)
for x in (-1.75, 1.75):
    beam('portal_beam', (x, FRONT_Y - 0.15, -2.75), (x, FRONT_Y - 0.15, 2.75), 0.25, 0.3, blue, po)
    # (knee braces up in the corners. One long brace from the north leg's foot to the beam's middle stood across the trucks' way:
    # the mixer truck's drum, 1.35 m to the side, went through it)
    for s in (-1, 1):
        detail(beam('portal_brace', (x, FRONT_Y - 1.1, s * 2.75), (x, FRONT_Y - 0.25, s * 1.9), 0.1, 0.1, blue, po))
mark('bay', 0, 0, 0, 'drive: a mixer truck stops here, its hopper under the mixer\'s chute')

# --- Twin-shaft mixer (2.0 m3, 2 x 37 kW), discharge gate and chute ---------------------------------------
MY0 = FRONT_Y + 0.5
MX, MW, MH = 3.0, 1.9, 1.6
mx = piece('mixer', 'Twin-shaft mixer (2.0 m³, 2 x 37 kW)')
box('mixer_trough', (MX, MH, MW), (0, MY0 + MH / 2, MIX_Z), white, mx, bevel=0.12, segs=3)
box('mixer_cover', (MX + 0.1, 0.12, MW + 0.1), (0, MY0 + MH + 0.06, MIX_Z), grey, mx)
box('inspection_hatch', (0.9, 0.05, 0.7), (-0.6, MY0 + MH + 0.14, MIX_Z + 0.3), dark, mx)
for s in (-1, 1):
    box('gearbox', (0.5, 0.6, 0.55), (s * (MX / 2 + 0.3), MY0 + MH * 0.45, MIX_Z + s * 0.45), dark, mx)
    cyl('gear_shaft', 0.12, 0.2, (s * (MX / 2 + 0.03), MY0 + MH * 0.45, MIX_Z + s * 0.45), galv, 'x', mx, 12)
    box('mixer_motor', (0.8, 0.5, 0.5), (s * (MX / 2 + 0.95), MY0 + MH * 0.45, MIX_Z + s * 0.45), blue, mx)
frustum('discharge_hopper', (1.0, 0.7), (0.6, 0.45), 0.35, (0, MY0 - 0.18, MIX_Z), grey, mx)
for n, s in ((1, -1), (2, 1)):
    # each shaft's Empty: its local x is the shaft (js/plantmodels.js turns rotation.x); the drive coupling shows it
    sh = node('mixer_shaft_%d' % n, (0, MY0 + MH * 0.45, MIX_Z + s * 0.45), mx, 'Twin-shaft mixer (2.0 m³, 2 x 37 kW)')
    cyl('coupling', 0.2, 0.12, (-s * (MX / 2 + 0.06), 0, 0), yellow, 'x', sh, 12)
    box('coupling_mark', (0.13, 0.4, 0.06), (-s * (MX / 2 + 0.06), 0, 0), dark, sh)
gt = node('gate_chute', (0, MY0 - 0.36, MIX_Z), mx, 'Mixer discharge chute (concrete to the truck, 4.3 m)')
frustum('chute', (0.55, 0.42), (0.7, 0.55), MY0 - 0.36 - DIS_Y, (0, -(MY0 - 0.36 - DIS_Y) / 2, 0), rubber, gt, open_top=True, open_bottom=True)
mark('chute', 0, DIS_Y, MIX_Z, 'fx: where the concrete leaves the chute (4.3 m over the lane)')
mark('plume_mix', 0, MY0 + MH + 0.4, MIX_Z, 'fx: dust and vapour from the mixer')
# weigh hoppers over the mixer: cement (1000 kg), water (700 kg); the belt's head chute
wh = piece('weigh_hoppers', 'Batching: cement (1000 kg) and water (700 kg) weigh hoppers')
WY = MY0 + MH + 0.55
for (x, r, lab) in ((-0.75, 0.62, 'cement'), (0.75, 0.55, 'water')):
    cyl('hopper_' + lab, r, 1.0, (x, WY + 0.75, MIX_Z - 0.25), white if lab == 'cement' else poly, 'y', wh, 18)
    cyl('hopper_cone_' + lab, r, 0.4, (x, WY + 0.05, MIX_Z - 0.25), white if lab == 'cement' else poly, 'y', wh, 18, r2=0.15)
    for dx in (-0.45, 0.45):
        detail(box('load_cell', (0.12, 0.25, 0.12), (x + dx, WY + 1.35, MIX_Z - 0.25), galv, wh))
box('hopper_frame', (2.6, 0.15, 1.5), (0, WY + 1.4, MIX_Z - 0.25), blue, wh)
for (x, z) in ((-1.25, -0.95), (1.25, -0.95), (-1.25, 0.45), (1.25, 0.45)):
    box('frame_post', (0.12, WY + 1.4 - (MY0 + MH), 0.12), (x, (WY + 1.4 + MY0 + MH) / 2, MIX_Z + z), blue, wh)
mp = piece('mixer_platform', 'Mixer platform')
platform(mp, -CH_W / 2 - 0.4, CH_W / 2 + 0.4, MIX_Z - 1.4, MIX_Z + 1.2, MY0 + MH + 0.12, galv, yellow, sides=('e', 'w', 's'))
foot, top = ladder('mixer_ladder', 2.15, -2.75, 0.0, MY0 + MH + 0.12, 'e', yellow, mp)
mark('ladder_mixer_foot', *foot, 'climb: up to the mixer platform')
mark('ladder_mixer_top', *top, 'climb: the mixer platform')
mark('mixer_top', 1.1, MY0 + MH + 0.12, MIX_Z + 0.6, 'work: the mixer (inspection hatch, paddles and liners)')
mark('mixer', foot[0] + 0.4, 0.0, foot[2] - 0.8, 'work: the twin-shaft mixer (ladder foot)')

# --- Aggregate bins: four in-line, over the weighing/transfer belt ------------------------------------------
BELT_A = (0, 1.25, -17.0)
dzb = math.sqrt(BELT_L ** 2 - (6.6 - 1.25) ** 2)
BELT_B = (0, 6.6, BELT_A[2] + dzb)
belt_y = lambda z: BELT_A[1] + (BELT_B[1] - BELT_A[1]) * (z - BELT_A[2]) / (BELT_B[2] - BELT_A[2])
BIN_TOP, BIN_FLARE = 5.0, 3.5
BZ0, BZ1 = Z_R, -9.9
cw = (BZ1 - BZ0) / 4
fills = [('sand', 'Sand bin (washed concrete sand)', sand), ('stone', 'Gravel bin (20 mm stone)', stone),
         ('stone10', 'Crushed stone bin (10 mm)', stone), ('sand', 'Sand bin (coarse sand)', sand)]
for i, (key, lab, fm) in enumerate(fills):
    zc = BZ0 + cw * (i + 0.5)
    gy = belt_y(zc) + 0.35                  # the gate's underside, just over the belt
    b = piece('aggbin%d' % (i + 1), lab + ' (15 m³ compartment)', 'solid')
    frustum('bin_hopper', (CH_W, cw), (0.6, 0.45), BIN_TOP - 1.2 - gy, (0, (BIN_TOP - 1.2 + gy) / 2, zc), white, b, open_top=True)
    for s in (-1, 1):
        box('bin_wall', (0.08, 0.7, cw), (s * CH_W / 2, BIN_TOP - 0.85, zc), white, b)
        box('bin_divider', (CH_W, 0.7, 0.08), (0, BIN_TOP - 0.85, zc + s * cw / 2), white, b)
    frustum('bin_flare', (BIN_FLARE, cw), (CH_W, cw), 0.5, (0, BIN_TOP - 0.25, zc), blue, node('aggbin%d_ext' % (i + 1), (0, 0, 0), b), open_top=True, open_bottom=True)
    box('bin_gate', (0.6, 0.3, 0.5), (0, gy + 0.15, zc), dark, b)
    detail(cyl('gate_ram', 0.05, 0.7, (0.55, gy + 0.2, zc), galv, 'x', b, 8))
    for x in (-1.45, 1.45):
        box('bin_post', (0.18, BIN_TOP - 1.2 - DECK, 0.18), (x, (BIN_TOP - 1.2 + DECK) / 2, zc), blue, b)
    f = node('fill_%s_%d' % (key, i + 1), (0, BIN_TOP - 0.3, zc), b, lab)
    f['fillDrop'] = min(2.2, BIN_TOP - 0.3 - gy - 0.5)
    f['nofar'] = 1
    frustum('heap', (0.5, 0.4), (CH_W - 0.08, cw - 0.08), 0.5, (0, 0, 0), fm, f)
for zb in (BZ0, BZ1):
    box('bin_end', (CH_W, BIN_TOP - 1.2 - DECK, 0.08), (0, (BIN_TOP - 1.2 + DECK) / 2, zb), white, piece('bin_end_%d' % int(-zb), 'Aggregate bin end wall'))
mark('bins', -CH_W / 2 - 4.5, 0.0, (BZ0 + BZ1) / 2, 'work: load the aggregate bins with the loader (west side)')
mark('stockpile', -CH_W / 2 - 9.0, 0.0, (BZ0 + BZ1) / 2 - 2.0, 'work: aggregate stockpiles for the bins')
bw = piece('bin_walkway', 'Aggregate bin walkway')
platform(bw, CH_W / 2 + 0.2, CH_W / 2 + 0.95, BZ0 + 0.2, BZ1, BIN_TOP - 1.1, galv, yellow, sides=('e', 'n', 's'))
for z in (BZ0 + 0.4, BZ1 - 0.3):
    box('walk_post', (0.1, BIN_TOP - 1.1 - DECK, 0.1), (CH_W / 2 + 0.6, (BIN_TOP - 1.1 + DECK) / 2, z), dark, bw)
foot, top = ladder('bin_ladder', CH_W / 2 + 0.6, BZ1 + 0.5, 0.0, BIN_TOP - 1.1, 's', yellow, bw)
mark('ladder_bin_foot', *foot, 'climb: the aggregate bin walkway')
mark('bin_walk', CH_W / 2 + 0.6, BIN_TOP - 1.1, (BZ0 + BZ1) / 2, 'work: look into the bins, free a gate')

# --- The aggregate weighing/transfer belt (1.0 x 15.63 m) up to the mixer ---------------------------------
bl = piece('agg_belt', 'Aggregate weighing and transfer belt (1.0 x 15.63 m)')
conveyor('weigh', 'Aggregate weighing and transfer belt conveyor (1.0 x 15.63 m)', BELT_A, BELT_B, BELT_W, blue, beltm, bl, cover=galv)
for t in (0.55, 0.8):
    p = [BELT_A[i] + (BELT_B[i] - BELT_A[i]) * t for i in range(3)]
    box('belt_cap', (2.05, 0.12, 0.15), (0, p[1] - 0.42, p[2]), blue, bl)
    for x in (-0.95, 0.95):   # (on the chassis beams)
        box('belt_bent', (0.15, p[1] - 0.45 - DECK, 0.15), (x, DECK + (p[1] - 0.45 - DECK) / 2, p[2]), blue, bl)
beam('belt_head_chute', (0, BELT_B[1] + 0.1, BELT_B[2] + 0.4), (0, MY0 + MH + 0.1, MIX_Z - 0.6), 0.8, 0.6, grey, bl)
beam('belt_walk', (0.95, belt_y(-8.0) + 0.1, -8.0), (0.95, BELT_B[1] - 0.2, BELT_B[2] - 0.2), 0.6, 0.05, galv, bl)
detail(rod('belt_rail', (1.25, belt_y(-8.0) + 1.2, -8.0), (1.25, BELT_B[1] + 0.9, BELT_B[2] - 0.2), 0.025, yellow, bl, 6))
for i in range(6):   # (the walk's brackets on the belt frame, its rail's posts)
    t = 0.03 + 0.94 * i / 5; z = -8.0 + (BELT_B[2] - 0.2 + 8.0) * t; y = (belt_y(-8.0) + 0.1) * (1 - t) + (BELT_B[1] - 0.2) * t; r = (belt_y(-8.0) + 1.2) * (1 - t) + (BELT_B[1] + 0.9) * t
    detail(rod('belt_walk_bracket', (0.55, belt_y(z) - 0.2, z), (0.9, y, z), 0.035, blue, bl, 6), rod('belt_walk_arm', (0.65, y - 0.04, z), (1.25, y - 0.04, z), 0.03, blue, bl, 6), rod('belt_rail_post', (1.25, y - 0.04, z), (1.25, r, z), 0.02, yellow, bl, 6))
mark('belt_walk', 0.95, belt_y(-5.0) + 0.1, -5.0, 'work: walk the belt, check the idlers and the splice')

# --- Two 75 t cement silos, west, with their D273 screws to the cement weigh hopper ------------------------
SR, SLEG, SCONE, SCYL = 1.5, 3.5, 2.5, 7.0
STOP = SLEG + SCONE + SCYL
for n, (sx, sz) in ((1, (-5.0, -5.0)), (2, (-5.0, -10.0))):
    si = piece('silo%d' % n, 'Cement silo %d (75 t, portland cement)' % n, 'round')
    cyl('silo_shell', SR, SCYL, (sx, SLEG + SCONE + SCYL / 2, sz), white, 'y', si, 28)
    cyl('silo_cone', SR, SCONE, (sx, SLEG + SCONE / 2, sz), white, 'y', si, 28, r2=0.18)
    cyl('silo_roof', SR + 0.05, 0.2, (sx, STOP + 0.1, sz), blue, 'y', si, 28, r2=SR - 0.25)
    box('silo_outlet', (0.55, 0.4, 0.5), (sx + 0.12, SLEG + 0.02, sz), galv, si)   # (the screw is fed from it)
    box('silo_filter', (1.0, 0.9, 1.0), (sx, STOP + 0.65, sz), galv, si)
    for (dx, dz) in ((-1.05, -1.05), (1.05, -1.05), (-1.05, 1.05), (1.05, 1.05)):
        box('silo_leg', (0.22, SLEG + 1.0, 0.22), (sx + dx, (SLEG + 1.0) / 2, sz + dz), blue, si)
        tbox('silo_footing', (0.8, 0.25, 0.8), (sx + dx, 0.125, sz + dz), conc, si, tile=1.0)
    detail(cyl('fill_pipe', 0.065, STOP - 0.6, (sx - SR - 0.1, (STOP - 0.6) / 2 + 0.6, sz), galv, 'y', si, 10))
    mark('plume_silo%d' % n, sx, STOP + 1.3, sz, 'fx: cement dust from the silo filter')
    a = Vector((sx + 0.3, SLEG - 0.1, sz)); bpt = Vector((-0.75, WY + 1.6, MIX_Z - 0.25 - (n - 1) * 0.3)); d = bpt - a
    rx = math.atan2(d.z, d.y); rz = -math.atan2(d.x, math.hypot(d.y, d.z))
    s = node('screw_%d' % n, tuple(a), None, 'Screw conveyor %d (D273 mm, cement to the weigh hopper)' % n, rx=rx, rz=rz)
    sp = node('screw_%d_spin' % n, (0, 0, 0), s)
    cyl('screw_tube', SCREW_R, d.length, (0, d.length / 2, 0), galv, 'y', s, 14)
    cyl('drive_coupling', 0.2, 0.12, (0, -0.06, 0), yellow, 'y', sp, 10)
    box('coupling_mark', (0.4, 0.13, 0.06), (0, -0.06, 0), dark, sp)
    box('screw_motor', (0.35, 0.45, 0.35), (0, -0.4, 0), blue, s)
sl = piece('silo_ladder', 'Cement silo ladder')
foot, top = ladder('silo_ladder', -5.0, -5.0 + SR + 0.05, 0.0, STOP + 0.2, 's', yellow, sl)
platform(sl, -6.0, -4.0, -11.0, -4.0, STOP + 0.2, galv, yellow, gap=('s', -5.3, -4.7))
mark('ladder_silo_foot', *foot, 'climb: up the cement silos')
mark('ladder_silo_top', -5.0, STOP + 0.2, -7.5, 'climb: the walkway between the silo tops')
mark('silo', foot[0] + 0.9, 0.0, foot[2] + 0.2, 'work: the cement silos (ladder foot, filters)')

# --- Water tank, pump, admixture totes, east ----------------------------------------------------------------
wt = piece('water_tank', 'Water tank (11,800 L, lake water)', 'round')
cyl('tank', 1.25, 2.4, (4.6, 1.2 + 0.15, -6.0), poly, 'y', wt, 28)
tbox('tank_pad', (2.8, 0.15, 2.8), (4.6, 0.075, -6.0), conc, wt)
detail(cyl('tank_hatch', 0.3, 0.1, (4.6, 2.6, -6.0), poly, 'y', wt, 12))
pm = piece('water_pump', 'Water pump and meter', 'solid')
box('pump', (0.8, 0.7, 0.6), (3.0, 0.35, -4.2), blue, pm)
detail(rod('water_line', (3.0, 0.6, -4.2), (1.9, 0.6, -3.4), 0.05, galv, None, 8),
       rod('water_riser', (1.9, 0.6, -3.4), (1.9, WY + 1.2, -0.6), 0.05, galv, None, 8))
mark('water', 3.0, 0.0, -3.4, 'work: the water pump, meter and tank valve')
for i, z in enumerate((-8.4, -9.7)):
    t = piece('admix%d' % (i + 1), 'Admixture tote %d (1000 L IBC)' % (i + 1), 'solid')
    box('tote', (1.0, 1.0, 1.2), (4.6, 0.64, z), ibc, t)
    box('tote_pallet', (1.0, 0.15, 1.2), (4.6, 0.075, z), dark, t)
    for dx in (-0.5, 0.5):
        detail(box('tote_cage', (0.03, 1.0, 1.2), (4.6 + dx, 0.64, z), galv, t))
mark('admix', 3.6, 0.0, -9.05, 'work: the admixture totes and dosing pump')

# --- Control cabin (20 ft container), east of the bins ------------------------------------------------------
CX, CZ, CW, CD, CHH = 5.6, -14.6, 2.44, 6.06, 2.6
cr = piece('control', 'Batch control room (20 ft cabin)', 'solid')
tbox('control_base', (CW + 0.4, 0.3, CD + 0.4), (CX, 0.15, CZ), conc, cr)
tbox('control_walls', (CW, CHH, CD), (CX, 0.3 + CHH / 2, CZ), cladm, cr)
box('control_roof', (CW + 0.3, 0.15, CD + 0.3), (CX, 0.3 + CHH + 0.075, CZ), dark, cr)
box('window', (0.06, 1.0, 2.4), (CX - CW / 2 - 0.02, 1.85, CZ + 0.8), glass, cr)
box('door', (0.06, 2.05, 0.9), (CX - CW / 2 - 0.02, 0.3 + 1.025, CZ - 2.0), dark, cr)
box('step', (0.8, 0.3, 1.2), (CX - CW / 2 - 0.45, 0.15, CZ - 2.0), galv, cr)
box('aircon', (0.6, 0.5, 0.9), (CX + CW / 2 + 0.3, 1.9, CZ + 1.5), galv, cr)
for i, (m, nm) in enumerate(((green, 'beacon_green'), (amber, 'beacon_amber'))):
    bnode = node(nm, (CX, 0.3 + CHH + 0.27, CZ + 2.2 - i * 0.6), cr, 'Running light' if i == 0 else 'Service light (filters or mixer wear)')
    cyl('beacon', 0.12, 0.25, (0, 0, 0), m, 'y', bnode, 12)
# (he works the plant from the panel beside the cabin: from there he looks along the belt to the mixer and the truck)
red = mat('panel_red', 0xb91c1c, rough=0.45)
control_panel('panel', 'Batching panel (weigh hoppers, mixer, discharge gate)', 3.15, -14.0, math.pi,
              dict(body=white, dark=dark, galv=galv, glass=glass, green=green, amber=amber, red=red, yellow=yellow))

finish('batch', {
    'source': 'MEKA MB-100M brochure / datasheets and Galadari dealer sheet (as quoted); est. where noted',
    'chassis_length_m': CH_L, 'chassis_width_m': CH_W, 'transport_height_m': CH_H, 'discharge_height_m': DIS_Y,
    'mixer_m3': 2.0, 'belt_m': [BELT_W, BELT_L], 'bins': 4, 'bin_m3': 15, 'screw_dia_m': 0.273,
    'silo_t': 75, 'silo_dia_m_est': 2 * SR, 'silo_height_m_est': round(STOP + 1.1, 2),
    'mixer_trough_m_est': [MX, MH, MW], 'water_tank_m_est': [2.5, 2.4], 'control_m_est': [CW, CHH, CD], 'ibc_m': [1.0, 1.16, 1.2]})
