# NetNode Cyber Cafe (js/scene.js buildNetNode3D, js/interiors.js INTERIOR_SPECS.cyber). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/netnode.py
#
# Sizes: drawn in model units, scaled by TOWN_BLDG_SCALE = 2.4 at 1.6 units a metre, so 1 unit = 1.5 m.
# Walls 4.2 x 3.0 x 2.5 units = 6.3 m x 4.5 m, 3.75 m to the roof (one storey, 3-4.6 m). Glass front
# 3.6 x 1.85 units = 5.4 m x 2.8 m. The entry bay at the door spot (x 1.3, 0.8 units = 1.2 m wide,
# 1.5 units = 2.25 m high) is open behind the game's own sliding door, so his walk-in path at x 1.3
# goes through a real opening. Walls 0.12 units = 0.18 m.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(2.4 / 1.6)
W, D, H, T = 4.2, 3.0, 2.5, 0.12

clad = kb.mat('fin:cladding', 0x111827, 0.3, 0.55)
slate = kb.mat('fin:painted', 0x1e293b, 0.35, 0.45)
cyan = kb.mat('nn_led', 0x06b6d4, 0.2, 0.0, emit=0x22d3ee, emit_k=1.0)
dark = kb.mat('bld:darkMetal', 0x30353b, 0.42, 0.7)
conc = kb.mat('bld:concrete', 0xa7a39b, 0.95)
glass = kb.mat('bld:litGlass', 0x8fa3ad, 0.08, 0.25)
front_glass = kb.mat('nn_glass', 0x67e8f9, 0.05, 0.25, emit=0x0891b2, emit_k=0.22, alpha=0.55)
sky = kb.mat('nn_skylight', 0x38bdf8, 0.1, 0.0, emit=0x0891b2, emit_k=0.35, alpha=0.7)
antenna_m = kb.mat('nn_mast', 0x94a3b8, 0.4, 0.7)
membrane = kb.mat('nn_membrane', 0x2a2f36, 0.9)

F = kb.face('front', W, D)
# --- Walls ----------------------------------------------------------------------------------------
# Front: the glazing (x -1.8..0.9 and 1.7..1.8, sill 0.075, head 1.925) and the open entry bay 0.9..1.7
kb.wall('front', W, H, T, [{'x': -0.45, 'w': 2.7, 'y0': 0.075, 'y1': 1.925},
                           {'x': 1.3, 'w': 0.8, 'y0': 0.0, 'y1': 1.925},
                           {'x': 1.75, 'w': 0.1, 'y0': 0.075, 'y1': 1.925}], clad, F, zc=-T / 2)
kb.wall('body', W, H, T, [{'x': 0.0, 'w': 1.8, 'y0': 1.05, 'y1': 1.85}], clad, kb.face('back', W, D), zc=-T / 2)
for side in ('left', 'right'):
    kb.wall('body', D - 2 * T, H, T, [{'x': 0.0, 'w': 1.5, 'y0': 1.025, 'y1': 1.875}], clad, kb.face(side, W, D), zc=-T / 2)
kb.box('body', W + 0.1, 0.2, D + 0.1, 0, 0.04, 0, dark)        # plinth, its top the 0.14 floor line

# --- Front: curtain wall, transom over the entry, frame and mullions, blades with LED strips --------
kb.box('front', 2.7, 1.85, 0.05, -0.45, 1.0, 0.02, front_glass, F)
kb.box('front', 0.1, 1.85, 0.05, 1.75, 1.0, 0.02, front_glass, F)
kb.box('front', 0.8, 0.375, 0.05, 1.3, 1.7375, 0.02, front_glass, F)
kb.box('front', 0.8, 0.05, 0.07, 1.3, 1.55, 0.04, dark, F)      # transom bar, the door head: 2.1 m clear over the floor
for dx, dy, bw, bh in ((0, 1.0 + 0.925 + 0.04, 3.76, 0.08), (0, 1.0 - 0.925 - 0.04, 3.76, 0.08),
                       (-1.84, 1.0, 0.08, 1.85), (1.84, 1.0, 0.08, 1.85)):
    kb.box('front', bw, bh, 0.07, dx, dy, 0.05, dark, F)
for x in (-0.9, 0.9, 1.7):
    kb.box('front', 0.05, 1.85, 0.06, x, 1.0, 0.05, dark, F)
kb.box('front', 4.0, 0.1, 0.34, 0, 0.05, 0.17, conc, F)          # entry plinth
for bx in (-1.96, 1.96):
    kb.box('front', 0.14, 2.68, 0.42, bx, 1.34, 1.48 - D / 2, slate, F)
    kb.box('front', 0.05, 2.56, 0.06, bx, 1.34, 1.71 - D / 2, cyan, F)
    kb.light('front', 'nn_blade_led_%s' % ('west' if bx < 0 else 'east'), bx, 1.34, 1.71 - D / 2, F)
kb.box('front', 4.0, 0.09, 0.85, 0, 2.04, 1.88 - D / 2, slate, F)   # canopy
kb.box('front', 3.96, 0.04, 0.06, 0, 2.01, 2.3 - D / 2, cyan, F)
kb.light('front', 'nn_canopy_led', 0, 2.01, 2.3 - D / 2, F)
for i, x in enumerate((-1.2, 0.0, 1.2)):
    kb.box('front', 0.12, 0.012, 0.12, x, 1.99, 0.42, cyan, F)       # downlights under the canopy
    kb.light('front', 'nn_downlight_%d' % (i + 1), x, 1.99, 0.42, F)

# --- Sides and back -------------------------------------------------------------------------------
for side in ('left', 'right'):
    f = kb.face(side, W, D)
    kb.window('body', f, 0, 1.45, 1.5, 0.85, dark, glass, T, sill=False)
    kb.box('body', 2.9, 0.06, 0.04, 0, 2.15, 0.03, cyan, f)
    kb.light('body', 'nn_%s_led' % side, 0, 2.15, 0.03, f)
kb.window('body', kb.face('back', W, D), 0, 1.45, 1.8, 0.8, dark, glass, T, sill=False)
kb.eaves('body', W, D, 2.54, dark, None, overhang=0.08, fh=0.14, gutters=False)
# A steel service door and an AC condenser at the back
B = kb.face('back', W, D)
kb.box('body', 0.55, 1.4, 0.04, 1.45, 0.84, 0.02, slate, B)
kb.box('body', 0.4, 0.45, 0.3, -1.5, 0.37, 0.2, antenna_m, B)

# --- Roof: slab (the interior spec's roofSlab line), membrane, skylight atrium, plant box, mast ----
kb.box('roof', W, 0.08, D, 0, H - 0.04, 0, clad)
kb.box('roof', W - 0.1, 0.02, D - 0.1, 0, H + 0.01, 0, membrane)
kb.box('roof', 2.0, 0.28, 1.2, -0.4, 2.66, 0.1, sky)
kb.box('roof', 2.08, 0.04, 1.28, -0.4, 2.53, 0.1, dark)
kb.box('roof', 0.9, 0.45, 0.7, 0.9, 2.75, -0.7, dark)
kb.cyl('roof', 0.03, 1.5, -1.4, 3.25, -0.6, antenna_m, verts=8, r2=0.04)
# the mast's blinking beacon stays the game's own (js/scene.js buildNetNode3D: it blinks); its place:
kb.light('roof', 'nn_mast_beacon', -1.4, 4.02, -0.6)
kb.box('roof', 0.2, 0.06, 0.2, -1.4, 2.53, -0.6, dark)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'netnode.glb')
kb.finish(os.path.abspath(out), meta={'building': 'cyber', 'units_per_model': 1.5}, render=os.environ.get('KELO_RENDER'))
