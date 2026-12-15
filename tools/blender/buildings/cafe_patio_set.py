# Bean & Byte Cafe patio set: a bistro table under a market umbrella, the two out front of the cafe
# (js/scene.js buildCafe3D draws the fallback). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/cafe_patio_set.py
#
# Real size (est., typical cafe furniture): a 24 in (0.6 m) round bistro table 29 in (0.74 m) high on a
# pedestal; a 9 ft (2.74 m) market umbrella through the table, its canopy's edge 2.0 m up (head room) and
# its top 2.45 m. In metres. Colliders: the table (the canopy is above head height, the foot is stepped on).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
top = kb.mat('cafe_table_top', 0xf8fafc, 0.5)
metal = kb.mat('cafe_patio_metal', 0x334155, 0.45, 0.5)
canvas = kb.mat('cafe_canvas_orange', 0xea580c, 0.92)

kb.cyl('set', 0.22, 0.03, 0, 0.015, 0, metal, verts=16)                  # pedestal foot
kb.cyl('set', 0.035, 0.69, 0, 0.03 + 0.345, 0, metal, verts=10)         # pedestal column
kb.cyl('set', 0.3, 0.03, 0, 0.725, 0, top, verts=24)                    # table top, 0.74 m
kb.cyl('set', 0.019, 2.45, 0, 1.225, 0, metal, verts=8)                 # umbrella pole
kb.cyl('set', 1.37, 0.4, 0, 2.2, 0, canvas, verts=8, r2=0.06)           # canopy: edge 2.0 m, 2.74 m across
kb.cyl('set', 0.05, 0.1, 0, 2.45, 0, metal, verts=8, r2=0.01)           # finial

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'cafe-patio-set.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'cafe_patio_set', 'units_per_model': 1.0})
