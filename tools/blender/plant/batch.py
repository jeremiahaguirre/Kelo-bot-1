# The concrete plant: a portable transit-mix (dry batch) plant after the RexCon Mobile 12 SE-TM (Astec), with
# the optional self-erecting auxiliary cement silo, a water tank, admixture totes and a control room.
# blender -b --python tools/blender/plant/batch.py  ->  assets/models/plant/batch.glb, batch-far.glb, batch.solids.json
#
# Published figures (RexCon Mobile 12 SE brochure, 2021, as quoted by Closner and Van Keppel dealer pages; the
# maker's pages could not be opened from here):
#   operating length (SE-TM) 60 ft 3 5/16 in = 18.37 m      total height 29 ft 3 in = 8.92 m
#   aggregate bin height 17 ft 3 9/16 in = 5.27 m           grade to steel charge chute 14 ft 0 in = 4.27 m
#   66 t four-compartment aggregate bin, 12 yd3 batcher     48 in (1.22 m) batch belt, 680 ft/min
#   cement: two compartments of 150 bbl (28 t), two 12 in (0.30 m) screws; optional 600 bbl auxiliary silo
# Estimates (est.), no published figure found: trailer width 3.66 m (12 ft); the auxiliary silo 3.66 m across,
# 12.9 m tall (600 bbl at 4 ft3 a barrel = 68 m3); the water tank 3.05 m x 3.6 m (26,000 L); the control room
# 2.44 x 6.10 m (an 8 x 20 ft site office); the admixture totes are standard 1000 L IBCs (1.20 x 1.00 x 1.16 m).
#
# Layout: the trailer runs north-south with its head over the load lane; the charge chute's spout is over the
# lane's middle (the origin) and a mixer truck driving east along the lane stops with its hopper under it. The
# head's legs stand 2.75 m each side of the lane's middle, clear of a 2.5 m truck.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pkit import *

reset()
white = mat('plant_white', 0xe9ebee, metal=0.3, rough=0.45)
blue = mat('plant_blue', 0x2f5d9e, metal=0.35, rough=0.45)
dark = mat('frame_dark', 0x2b3036, metal=0.5, rough=0.5)
galv = mat('galv', 0xaab1b8, metal=0.7, rough=0.35)
yellow = mat('rail_yellow', 0xf2c230, rough=0.5)
rubber = mat('rubber', 0x1c1d20, rough=0.85)
beltm = mat('belt', 0x2a2c30, rough=0.8)
conc = mat('tex:concrete_floor_worn_001', 0xd6d3cc, rough=0.9)
cladm = mat('tex:corrugated_iron', 0xdfe3e6, metal=0.4, rough=0.5)
glass = mat('glass', 0x3b5566, metal=0.1, rough=0.1)
poly = mat('poly_tank', 0x2f6db5, rough=0.55)
ibc = mat('ibc_tote', 0xe8e4d8, rough=0.6, alpha=0.85)
sand = mat('fill_sand', 0xc9a66b, rough=1.0)
stone = mat('fill_stone', 0x8b8b88, rough=1.0)
green = mat('beacon_green', 0x16a34a, emit=0x22c55e, emit_strength=0.0)
amber = mat('beacon_amber', 0xd97706, emit=0xf59e0b, emit_strength=0.0)

L_OP, H_TOT, BIN_H, CHUTE_Y = 18.37, 8.92, 5.27, 4.27
TW = 3.66                      # trailer width (est.)
Z_S = 0.42                     # the spout's south edge: the operating length runs from here north
Z_N = Z_S - L_OP               # the aggregate bin's north face (-18.0)
DECK = 1.2                     # trailer deck
BELT_W = 1.22                  # 48 in batch belt

# --- Trailer chassis, wheels, levelling jacks ---------------------------------------------------------------
ch = piece('chassis', 'Plant trailer chassis (RexCon Mobile 12 SE type)', 'solid')
for x in (-1.15, 1.15):
    box('main_beam', (0.25, 0.45, -3.1 - (Z_N + 0.4)), (x, DECK - 0.22, (Z_N + 0.4 - 3.1) / 2), dark, ch)
for z in range(0, 15):
    detail(box('cross_member', (2.3, 0.15, 0.12), (0, DECK - 0.3, -3.3 - z * 1.0), dark, ch))
for z in (-14.2, -15.5, -16.8):            # tri-axle bogie under the bin end
    box('axle', (2.6, 0.12, 0.12), (0, 0.5, z), dark, ch)
    for x in (-1.45, -1.05, 1.05, 1.45):
        cyl('tyre', 0.5, 0.3, (x, 0.5, z), rubber, 'x', ch, 20)
        cyl('hub', 0.28, 0.32, (x, 0.5, z), galv, 'x', ch, 12)
for (x, z) in ((-1.7, -3.3), (1.7, -3.3), (-1.7, Z_N + 0.6), (1.7, Z_N + 0.6)):
    box('jack', (0.2, DECK, 0.2), (x, DECK / 2, z), blue, ch)
    tbox('jack_pad', (0.6, 0.06, 0.6), (x, 0.03, z), conc, ch, tile=1.0)
mark('ladder_deck_foot', 1.95, 0.0, -6.2, 'climb: deck steps')

# --- Aggregate bin: four compartments, gates onto the batch belt --------------------------------------------
fills = [('sand', 'Sand bin (washed concrete sand)', sand), ('stone', 'Gravel bin (20 mm stone)', stone),
         ('stone10', 'Crushed stone bin (10 mm)', stone), ('sand', 'Sand bin (coarse sand)', sand)]
BZ0, BZ1 = Z_N, -11.0             # the bin's north and south faces
cw = (BZ1 - BZ0) / 4
for i, (key, lab, fm) in enumerate(fills):
    zc = BZ0 + cw * (i + 0.5)
    b = piece('aggbin%d' % (i + 1), lab + ' (aggregate bin compartment, 66 t bin)', 'solid')
    # the box (y 3.27..5.27) and the hopper down to the gate over the belt
    box('bin_wall', (TW, 2.0, 0.08), (0, BIN_H - 1.0, zc - cw / 2), white, b)
    box('bin_wall', (TW, 2.0, 0.08), (0, BIN_H - 1.0, zc + cw / 2), white, b)
    for x in (-TW / 2, TW / 2):
        box('bin_side', (0.08, 2.0, cw), (x, BIN_H - 1.0, zc), white, b)
    frustum('bin_hopper', (TW, cw), (0.6, 0.5), 1.6, (0, BIN_H - 2.8, zc), white, b, open_top=True)
    box('bin_gate', (0.6, 0.35, 0.5), (0, BIN_H - 3.75, zc), dark, b)
    detail(cyl('gate_ram', 0.05, 0.7, (0.55, BIN_H - 3.7, zc), galv, 'x', b, 8))
    for x in (-1.75, 1.75):
        box('bin_leg', (0.2, BIN_H - 2.0 - DECK, 0.2), (x, DECK + (BIN_H - 2.0 - DECK) / 2, zc), blue, b)
    f = node('fill_%s_%d' % (key, i + 1), (0, BIN_H - 0.25, zc), b, lab)
    f['fillDrop'] = 2.6
    f['nofar'] = 1
    frustum('heap', (0.5, 0.4), (TW - 0.2, cw - 0.12), 0.5, (0, 0, 0), fm, f)
for x in (-TW / 2 - 0.02, TW / 2 + 0.02):        # the top rim and loading flare
    detail(box('bin_rim', (0.1, 0.12, BZ1 - BZ0), (x, BIN_H + 0.06, (BZ0 + BZ1) / 2), blue, None))
bt = piece('bin_walkway', 'Aggregate bin walkway')
platform(bt, TW / 2, TW / 2 + 0.75, BZ0, BZ1, BIN_H - 0.9, galv, yellow, sides=('e', 'n', 's'))
for x in (TW / 2 + 0.1, TW / 2 + 0.65):
    for z in (BZ0 + 0.3, BZ1 - 0.3):
        box('walk_post', (0.1, BIN_H - 0.9 - DECK, 0.1), (x, DECK + (BIN_H - 0.9 - DECK) / 2, z), dark, bt)
foot, top = ladder('bin_ladder', TW / 2 + 0.45, BZ1 + 0.6, 0.0, BIN_H - 0.9, 's', yellow, bt)
mark('ladder_bin_foot', *foot, 'climb: aggregate bin walkway')
mark('bin_walk', TW / 2 + 0.4, BIN_H - 0.9, (BZ0 + BZ1) / 2, 'work: look into the aggregate bin, free a gate')
mark('bins', -TW / 2 - 4.0, 0.0, (BZ0 + BZ1) / 2, 'work: load the aggregate bin with the loader (west side)')
mark('stockpile', -TW / 2 - 9.0, 0.0, (BZ0 + BZ1) / 2 - 2.0, 'work: aggregate stockpiles for the bin')

# --- The batch belt: under the bin, then up to the head ------------------------------------------------------
BELT_A = (0, 1.45, Z_N + 0.6)
BELT_K = (0, 1.45, BZ1 + 0.2)
BELT_B = (0, 7.30, -1.15)
bl = piece('batch_belt', 'Batch belt conveyor (aggregate, 48 in, 680 ft/min)')
conveyor('weigh', 'Aggregate batch belt (on load cells, under the bin)', BELT_A, BELT_K, BELT_W, blue, beltm, bl)
conveyor('incline', 'Inclined batch belt (aggregate up to the charge chute)', BELT_K, BELT_B, BELT_W, blue, beltm, bl, cover=galv)
# the incline's support bents stand on the deck
for t in (0.33, 0.66):
    p = [BELT_K[i] + (BELT_B[i] - BELT_K[i]) * t for i in range(3)]
    for x in (-0.95, 0.95):
        box('belt_bent', (0.15, p[1] - 0.45 - DECK, 0.15), (x, DECK + (p[1] - 0.45 - DECK) / 2, p[2]), blue, bl)
# a catwalk with a rail along the incline (east side)
beam('incline_walk', (0.95, 1.5, BZ1), (0.95, 7.0, -1.9), 0.6, 0.05, galv, bl)
detail(rod('incline_rail', (1.25, 2.6, BZ1), (1.25, 8.1, -1.9), 0.025, yellow, bl, 6))
mark('belt_walk', 0.95, 4.2, -6.5, 'work: walk the incline belt, check the idlers and the splice')

# --- Cement: two 150 bbl compartments over the belt, screws to the cement batcher ---------------------------
cs = piece('cement_bin', 'Cement silo 1 (plant cement bin, 2 x 150 bbl / 28 t compartments)', 'solid')
for (z0, z1, yb) in ((-10.6, -7.65, 5.0), (-7.55, -4.6, 6.2)):
    zc = (z0 + z1) / 2
    box('cement_body', (TW - 0.2, H_TOT - 0.25 - (yb + 0.9), z1 - z0), (0, (H_TOT - 0.25 + yb + 0.9) / 2, zc), white, cs)
    frustum('cement_cone', (TW - 0.2, z1 - z0), (0.4, 0.4), 0.9, (0, yb + 0.45, zc), white, cs)
    detail(cyl('fill_pipe', 0.065, 1.2, (TW / 2 - 0.05, H_TOT - 1.0, zc), galv, 'y', cs, 10))
    cyl('bin_vent', 0.4, 0.25, (0, H_TOT - 0.125, zc), galv, 'y', cs, 14)
for x in (-1.72, 1.72):
    for z in (-10.5, -7.6, -4.7):
        box('cement_leg', (0.22, 5.0 - DECK, 0.22), (x, DECK + (5.0 - DECK) / 2, z), blue, cs)
mark('plume_silo1', 0, H_TOT + 0.3, -9.1, 'fx: cement dust from the bin vent')
# the two 12 in screws, compartment cones to the cement batcher
SCREW_R = 0.1524
for n, (zb, yb), x in ((1, (-9.1, 5.0), -1.0), (2, (-6.1, 6.2), 1.0)):
    a = Vector((x, yb - 0.1, zb)); b = Vector((x * 0.4, 7.05, -1.6))
    d = b - a
    # the screw's Empty is turned so its local y runs along the screw; its _spin child turns about that y
    import math as _m
    ry = 0.0
    rx = -_m.atan2(-d.z, d.y)          # tilt toward -z (north) / +z
    rz = -_m.atan2(d.x, _m.hypot(d.y, d.z))
    s = node('screw_%d' % n, tuple(a), None, 'Screw conveyor %d (12 in, cement to the batcher)' % n, rx=rx, rz=rz)
    sp = node('screw_%d_spin' % n, (0, 0, 0), s)
    ln = d.length
    cyl('screw_tube', SCREW_R + 0.02, ln, (0, ln / 2, 0), galv, 'y', s, 14)
    cyl('drive_coupling', 0.22, 0.12, (0, -0.06, 0), yellow, 'y', sp, 10)
    box('coupling_mark', (0.44, 0.13, 0.06), (0, -0.06, 0), dark, sp)
    box('screw_motor', (0.35, 0.45, 0.35), (0, -0.4, 0), blue, s)

# --- The head: cement batcher, belt discharge, charge chute over the lane -----------------------------------
hd = piece('head', 'Charge chute head (cement batcher and belt discharge, 14 ft 0 in to steel)')
HZ0, HZ1 = -2.55, -0.35
box('head_floor', (TW, 0.2, HZ1 - HZ0 + 0.6), (0, 7.65, (HZ0 + HZ1) / 2 + 0.3), dark, hd)
cyl('cement_batcher', 1.05, 1.5, (0, 6.15, -1.55), white, 'y', hd, 18, r2=0.3)
box('batcher_frame', (2.6, 0.2, 2.2), (0, 6.95, -1.55), blue, hd)
for (x, z) in ((-1.2, -2.5), (1.2, -2.5), (-1.2, -0.6), (1.2, -0.6)):
    detail(box('load_cell', (0.15, 0.2, 0.15), (x, 6.75, z), galv, hd))
box('belt_hood', (1.7, 1.2, 1.4), (0, 7.35, -0.8), blue, hd)
cyl('charge_collector', 0.85, 1.3, (0, 5.25, -0.35), white, 'y', hd, 16, r2=0.45)
# the head frame: two columns each side of the lane to the floor, braces to the cantilevered spout
for x in (-1.75, 1.75):
    beam('head_beam', (x, 7.62, -2.95), (x, 7.62, 2.95), 0.2, 0.25, blue, hd)
    detail(beam('head_brace', (x, 4.9, -2.75), (x, 7.6, 0.2), 0.12, 0.12, blue, hd))
platform(hd, -TW / 2, TW / 2, HZ0 - 0.4, 0.4, 7.8, galv, yellow, sides=('e', 'w', 's'))
mark('chute_top', 1.2, 7.8, -0.8, 'work: on the head, check the batcher gates and the belt discharge')
mark('plume_mix', 0, 4.8, 0, 'fx: dust while charging the truck')
# the spout: a boot from the collector down to 4.27 m; the gate is the boot's tip, which swings to open
gt = node('gate_chute', (0, 4.6, 0), hd, 'Charge chute boot (rubber, swings to load the truck)')
cyl('boot', 0.42, 0.66, (0, 0.0, 0), rubber, 'y', gt, 16, r2=0.32)
mark('chute', 0, CHUTE_Y, 0, 'fx: where the concrete ingredients leave the chute (steel 4.27 m over the lane)')
mark('bay', 0, 0, 0, 'drive: a mixer truck stops here, hopper under the chute')
for i, (x, z) in enumerate(((-1.75, -2.75), (1.75, -2.75), (-1.75, 2.75), (1.75, 2.75))):
    hl = piece('head_col%d' % (i + 1), 'Head column (%s side of the load lane)' % ('north' if z < 0 else 'south'), 'solid')
    box('head_col', (0.3, 7.6, 0.3), (x, 3.8, z), blue, hl)
    tbox('col_footing', (0.8, 0.2, 0.8), (x, 0.1, z), conc, hl, tile=1.0)
    box('col_guard', (0.36, 1.6, 0.36), (x, 0.8, z), yellow, hl)
for z in (-2.75, 2.75):
    beam('head_tie', (-1.75, 7.45, z), (1.75, 7.45, z), 0.25, 0.3, blue, hd)
hl = piece('head_ladder', 'Head ladder')
foot, top = ladder('head_ladder', 2.15, -2.75, 0.0, 7.8, 'e', yellow, hl)
mark('ladder_head_foot', *foot, 'climb: up to the head')
mark('ladder_head_top', *top, 'climb: the head platform')
mark('mixer', foot[0] + 0.4, 0.0, foot[2] - 0.8, 'work: the charge chute head (ladder foot)')

# --- Auxiliary 600 bbl cement silo, west, with its screw to the cement bin ----------------------------------
SX, SZ, SR = -5.6, -9.0, 1.83
SLEG, SCONE, SCYL = 3.6, 2.5, 5.7
ax = piece('aux_silo', 'Cement silo 2 (auxiliary, 600 bbl / 102 t, self-erecting)', 'round')
cyl('silo_shell', SR, SCYL, (SX, SLEG + SCONE + SCYL / 2, SZ), white, 'y', ax, 28)
cyl('silo_cone', SR, SCONE, (SX, SLEG + SCONE / 2, SZ), white, 'y', ax, 28, r2=0.2)
cyl('silo_roof', SR + 0.05, 0.25, (SX, SLEG + SCONE + SCYL + 0.12, SZ), blue, 'y', ax, 28, r2=SR - 0.3)
box('dust_collector', (1.2, 1.1, 1.2), (SX, SLEG + SCONE + SCYL + 0.8, SZ), galv, ax)
for (dx, dz) in ((-1.3, -1.3), (1.3, -1.3), (-1.3, 1.3), (1.3, 1.3)):
    box('silo_leg', (0.25, SLEG + 1.2, 0.25), (SX + dx, (SLEG + 1.2) / 2, SZ + dz), blue, ax)
    tbox('silo_footing', (0.9, 0.25, 0.9), (SX + dx, 0.125, SZ + dz), conc, ax, tile=1.0)
detail(cyl('silo_fill', 0.065, SLEG + SCONE + SCYL, (SX - SR - 0.1, (SLEG + SCONE + SCYL) / 2 + 0.6, SZ), galv, 'y', ax, 10))
STOP = SLEG + SCONE + SCYL + 0.25
sr = piece('aux_silo_top', 'Auxiliary silo roof')
platform(sr, SX - 1.0, SX + 1.0, SZ - 1.0, SZ + 1.0, STOP, galv, yellow, gap=('n', SX - 0.3, SX + 0.3))
foot, top = ladder('silo_ladder', SX, SZ - SR - 0.05, 0.0, STOP, 'n', yellow, sr)
mark('ladder_silo_foot', *foot, 'climb: up the auxiliary silo')
mark('ladder_silo_top', *top, 'climb: the silo roof')
mark('silo', foot[0] + 0.8, 0.0, foot[2] - 0.2, 'work: the auxiliary cement silo (ladder foot, fill pipe)')
mark('plume_silo2', SX, STOP + 1.4, SZ, 'fx: cement dust from the silo filter')
a = Vector((SX + 0.4, SLEG - 0.1, SZ)); b = Vector((-1.4, H_TOT + 0.3, -9.4)); d = b - a
import math as _m
rx = -_m.atan2(-d.z, d.y); rz = -_m.atan2(d.x, _m.hypot(d.y, d.z))
s = node('screw_3', tuple(a), None, 'Screw conveyor 3 (12 in, auxiliary silo to the cement bin)', rx=rx, rz=rz)
sp = node('screw_3_spin', (0, 0, 0), s)
cyl('screw_tube', SCREW_R + 0.02, d.length, (0, d.length / 2, 0), galv, 'y', s, 14)
cyl('drive_coupling', 0.22, 0.12, (0, -0.06, 0), yellow, 'y', sp, 10)
box('coupling_mark', (0.44, 0.13, 0.06), (0, -0.06, 0), dark, sp)
box('screw_motor', (0.35, 0.45, 0.35), (0, -0.4, 0), blue, s)

# --- Water tank and admixture totes, east -------------------------------------------------------------------
wt = piece('water_tank', 'Water tank (26,000 L, lake water)', 'round')
cyl('tank', 1.525, 3.6, (5.2, 1.8 + 0.15, -5.0), poly, 'y', wt, 28)
tbox('tank_pad', (3.4, 0.15, 3.4), (5.2, 0.075, -5.0), conc, wt)
detail(cyl('tank_hatch', 0.3, 0.1, (5.2, 3.8, -5.0), poly, 'y', wt, 12))
pm = piece('water_pump', 'Water pump and meter', 'solid')
box('pump', (0.8, 0.7, 0.6), (3.3, 0.35, -4.2), blue, pm)
detail(rod('water_line', (3.3, 0.6, -4.2), (1.9, 0.6, -4.2), 0.05, galv, pm, 8),
       rod('water_riser', (1.9, 0.6, -4.2), (1.9, 7.0, -2.2), 0.05, galv, pm, 8))
mark('water', 3.6, 0.0, -3.4, 'work: the water pump, meter and tank valve')
for i, z in enumerate((-7.7, -9.0)):
    t = piece('admix%d' % (i + 1), 'Admixture tote %d (1000 L IBC)' % (i + 1), 'solid')
    box('tote', (1.0, 1.0, 1.2), (5.0, 0.66, z), ibc, t)
    box('tote_pallet', (1.0, 0.15, 1.2), (5.0, 0.075, z), dark, t)
    for dx in (-0.5, 0.5):
        detail(box('tote_cage', (0.03, 1.0, 1.2), (5.0 + dx, 0.66, z), galv, t))
mark('admix', 4.0, 0.0, -8.35, 'work: the admixture totes and dosing pump')

# --- Control room, east of the bin ---------------------------------------------------------------------------
CX, CZ, CW, CD, CH = 6.3, -14.0, 2.44, 6.10, 2.6
cr = piece('control', 'Batch control room (8 x 20 ft)', 'solid')
tbox('control_base', (CW + 0.4, 0.3, CD + 0.4), (CX, 0.15, CZ), conc, cr)
tbox('control_walls', (CW, CH, CD), (CX, 0.3 + CH / 2, CZ), cladm, cr)
box('control_roof', (CW + 0.3, 0.15, CD + 0.3), (CX, 0.3 + CH + 0.075, CZ), dark, cr)
box('window', (0.06, 1.0, 2.4), (CX - CW / 2 - 0.02, 1.85, CZ + 0.8), glass, cr)
box('door', (0.06, 2.05, 0.9), (CX - CW / 2 - 0.02, 0.3 + 1.025, CZ - 2.0), dark, cr)
box('step', (0.8, 0.3, 1.2), (CX - CW / 2 - 0.45, 0.15, CZ - 2.0), galv, cr)
box('aircon', (0.6, 0.5, 0.9), (CX + CW / 2 + 0.3, 1.9, CZ + 1.5), galv, cr)
for i, (m, nm) in enumerate(((green, 'beacon_green'), (amber, 'beacon_amber'))):
    bnode = node(nm, (CX, 0.3 + CH + 0.3, CZ + 2.2 - i * 0.6), cr, 'Running light' if i == 0 else 'Service light (filters or wear)')
    cyl('beacon', 0.12, 0.25, (0, 0, 0), m, 'y', bnode, 12)
mark('control', CX - CW / 2 - 1.0, 0.0, CZ - 2.0, 'work: the batch control room door')

finish('batch', {
    'source': 'RexCon Mobile 12 SE-TM (Astec) brochure 2021 via Closner / Van Keppel; est. where noted',
    'operating_length_m': L_OP, 'total_height_m': H_TOT, 'bin_height_m': BIN_H, 'chute_clearance_m': CHUTE_Y,
    'belt_width_m': BELT_W, 'screw_dia_m': 0.3048, 'trailer_width_m_est': TW, 'aux_silo_dia_m_est': 2 * SR,
    'aux_silo_height_m_est': round(STOP + 1.4, 2), 'water_tank_dia_m_est': 3.05, 'water_tank_h_m_est': 3.6,
    'control_m_est': [CW, CH, CD], 'ibc_m': [1.0, 1.16, 1.2]})
