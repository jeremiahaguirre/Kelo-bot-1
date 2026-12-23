# The North Yard fuel depot (js/fueldepot.js FUEL_DEPOT): a 12 x 8 m concrete bund with 0.6 m walls, two
# horizontal double-walled 30,000 L tanks on saddles (diesel, gasoline), a site dispenser for each on the
# apron in front, the pipe from each tank's end over to its dispenser, and the gravel apron the trucks stand on.
# Original work, CC0. Run: blender -b --python tools/blender/buildings/fuel_depot.py
#
# Metres, origin at the depot's middle on the ground (the game puts it at FUEL_DEPOT.x/z, scale 1.6);
# x east, z south. Sizes (est., a typical bunded site depot, no one maker's sheet): each tank 3.0 m across
# and 4.4 m long over the shell (pi x 1.5^2 x 4.4 = 31.1 m3 shell, 30,000 L working), on two saddles
# 0.5 m high; bund wall 0.25 m thick; dispenser cabinet 0.9 x 1.9 x 0.5 m (a common site-pump size).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
BW, BD, WALL_H, WALL_T, SLAB = 12.0, 8.0, 0.6, 0.25, 0.156
TANK_R, TANK_L = 1.5, 4.4
TANKS = {'diesel': (-2.5, 0xfacc15), 'gasoline': (2.5, 0xdc2626)}
PUMP_Z = -4.75
conc = kb.mat('depot_concrete', 0xa8a29e, 0.92)
gravel = kb.mat('depot_apron', 0x78716c, 0.95)
steel = kb.mat('depot_tank', 0xe5e7eb, 0.45, 0.55)
dark = kb.mat('depot_dark', 0x1f2937, 0.6, 0.4)
hose = kb.mat('depot_hose', 0x111827, 0.9)

# the bund: slab and four walls (the walls are what he can't walk through)
kb.box('depot', BW, SLAB, BD, 0, SLAB / 2, 0, conc)
# (the long walls in two 6 m pours each: one 12 m piece reads as walkable floor to kb's footprint, 3.0 m2 at 0.6 m)
for sz in (-1, 1):
    for sx in (-1, 1):
        kb.box('depot', BW / 2, WALL_H, WALL_T, sx * BW / 4, WALL_H / 2, sz * (BD / 2 - WALL_T / 2), conc)
kb.box('depot', WALL_T, WALL_H, BD - 2 * WALL_T, -BW / 2 + WALL_T / 2, WALL_H / 2, 0, conc)
kb.box('depot', WALL_T, WALL_H, BD - 2 * WALL_T, BW / 2 - WALL_T / 2, WALL_H / 2, 0, conc)
# the apron north of it (low and wide: walked and driven over)
kb.box('depot', BW, 0.075, 7.5, 0, 0.0375, -BD / 2 - 3.75, gravel)

for fuel, (tx, col) in TANKS.items():
    band = kb.mat('depot_band_' + fuel, col, 0.5)
    cab = kb.mat('depot_pump_' + fuel, col, 0.55)
    cy = SLAB + 0.5 + TANK_R
    for oz in (-TANK_L * 0.3, TANK_L * 0.3):
        kb.box('depot', TANK_R * 1.6, 0.5, 0.3, tx, SLAB + 0.25, oz, dark)
    kb.cyl('depot', TANK_R, TANK_L, tx, cy, 0, steel, verts=32, axis='z')
    for s in (-1, 1):   # dished ends, 0.33 m deep
        for i, (k, d) in enumerate(((0.98, 0.11), (0.85, 0.11), (0.55, 0.11))):
            kb.cyl('depot', TANK_R * k, d, tx, cy, s * (TANK_L / 2 + d * (i + 0.5)), steel, verts=32, axis='z')
    kb.cyl('depot', TANK_R * 1.01, 0.5, tx, cy, 0, band, verts=32, axis='z')
    kb.box('depot', 0.6, 0.25, 0.6, tx, cy + TANK_R + 0.1, TANK_L * 0.2, dark)       # manway
    kb.box('depot', 0.08, 1.32, 0.08, tx + 0.4, cy + TANK_R + 0.54, -TANK_L * 0.25, dark)  # vent
    # the dispenser, its hose reel and nozzle, and the pipe from the tank's end
    kb.box('depot', 0.9, 1.9, 0.5, tx, 0.95, PUMP_Z, cab)
    kb.cyl('depot', 0.3, 0.14, tx + 0.5, 1.0, PUMP_Z, hose, verts=20, axis='x')
    kb.box('depot', 0.06, 0.06, 0.34, tx + 0.53, 0.72, PUMP_Z - 0.28, dark)
    pipe_len = abs(PUMP_Z) - TANK_L / 2 - 0.25
    kb.box('depot', 0.1, 0.1, pipe_len, tx, 0.4, -TANK_L / 2 - 0.25 / 2 - pipe_len / 2 + 0.125, dark)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'fuel-depot.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'fuel_depot', 'units_per_model': 1.0, 'tank_r': TANK_R, 'tank_l': TANK_L})
