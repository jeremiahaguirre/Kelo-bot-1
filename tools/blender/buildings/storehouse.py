# The Storehouse (js/storehouse.js buildStorehouse3D). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/storehouse.py
#
# The Storehouse is drawn in metres and scaled 1.6 into the world (STOREHOUSE_SCALE, 1.6 units a metre),
# so this model is the drawn lines as they are: walls 5.2 x 3.6 m, 2.6 m high, 0.15 m thick on the
# drawn wall lines; the bay door opening 2.6 m wide and 2.1 m high (under the 0.5 m header), where the
# roller shutter runs. Only the shell is here: the floor with its lift hole, the racking, the stacker
# crane, the shutter, bollards, apron, beacon, lights, sign and every obstacle stay the game's own.
# Materials named 'sh:*' are the Storehouse's own instances in the game (its cutaway roof keeps working).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
w, d, wallH, T = 5.2, 3.6, 2.6, 0.15

clad = kb.mat('sh:wall', 0x27303f, 0.42, 0.45)
trim = kb.mat('sh:trim', 0xcbd5e1, 0.3, 0.65)
cyan = kb.mat('sh:cyan', 0x0ea5e9, 0.25, 0.0, emit=0x0284c7, emit_k=0.65)
roofm = kb.mat('sh:roof', 0x1e293b, 0.45, 0.55)
sky = kb.mat('sh:sky', 0xbae6fd, 0.15, 0.0, alpha=0.55)
steel = kb.mat('sh:steel', 0x8d959e, 0.4, 0.7)
dark = kb.mat('bld:darkMetal', 0x30353b, 0.42, 0.7)
glass = kb.mat('bld:litGlass', 0x8fa3ad, 0.08, 0.25)
bulb = kb.mat('bld:bulb', 0xfff4dc, 0.3)

# --- Walls on the drawn lines (each 0.15 m thick, centred on the line) ----------------------------
kb.box('body', w, wallH, T, 0, wallH / 2, -d / 2, clad)
side_open = [{'x': 0.0, 'w': 1.8, 'y0': 2.05 - 0.275, 'y1': 2.05 + 0.275}]
kb.wall('body', d, wallH, T, side_open, clad, kb.Frame(-w / 2, 0, -1.5707963267948966))
kb.wall('body', d, wallH, T, side_open, clad, kb.Frame(w / 2, 0, 1.5707963267948966))
fp = (w - 2.6) / 2
kb.box('body', fp, wallH, T, -w / 2 + fp / 2, wallH / 2, d / 2, clad)
kb.box('body', fp, wallH, T, w / 2 - fp / 2, wallH / 2, d / 2, clad)
kb.box('body', w, 0.5, 0.17, 0, wallH - 0.25, d / 2, clad)
# Standing ribs on the cladding (outside faces) every 0.6 m
for i in range(1, 9):
    x = -w / 2 + i * 0.58
    kb.box('body', 0.03, wallH - 0.25, 0.02, x, (wallH - 0.25) / 2 + 0.2, -d / 2 - T / 2 - 0.01, clad)
for sx in (-1, 1):
    for i in range(1, 6):
        z = -d / 2 + i * 0.6
        if abs(z) < 1.0:
            continue
        kb.box('body', 0.02, wallH - 0.25, 0.03, sx * (w / 2 + T / 2 + 0.01), (wallH - 0.25) / 2 + 0.2, z, clad)
# The cyan band across the front and down the sides, the plinth and steel corners
kb.box('body', w + 0.08, 0.07, 0.04, 0, wallH - 0.58, d / 2 + 0.09, cyan)
for sx in (-1, 1):
    for z0, z1 in ((-d / 2 + 0.15, -1.0), (1.0, d / 2 - 0.15)):    # broken round the side window
        kb.box('body', 0.04, 0.06, z1 - z0, sx * (w / 2 + 0.04 + T / 2 - 0.075), wallH - 0.58, (z0 + z1) / 2, cyan)
kb.box('body', w + 0.1, 0.2, d + 0.1, 0, 0.04, 0, dark)
for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    kb.box('body', 0.12, wallH, 0.12, sx * (w / 2 + 0.01 - 0.06 + 0.03), wallH / 2, sz * (d / 2 + 0.01 - 0.06 + 0.03), trim)
# Side windows (bldWindow 1.8 x 0.55 at 2.05) through the side walls
for side in ('left', 'right'):
    f = kb.face(side, w, d)
    kb.window('body', f, 0, 2.05, 1.8, 0.55, dark, glass, T)
# Front: the shutter's drum and guide rails, threshold and the door lamp
kb.cyl('body', 0.2, 2.7, 0, wallH - 0.72, d / 2 - 0.2, steel, verts=16, axis='x')
for x in (-1.33, 1.33):
    kb.box('body', 0.06, wallH - 0.7, 0.08, x, (wallH - 0.7) / 2, d / 2 - 0.12, steel)
F = kb.face('front', w, d)
kb.box('body', 2.6, 0.06, 0.08, 0, 0.04, 0.02, trim, F)
for x in (-1.75, 1.75):
    kb.lamp('body', F, x, wallH - 0.85, dark, bulb)    # either side of the bay, on the wall
# a steel downpipe at each back corner
for sx in (-1, 1):
    kb.cyl('body', 0.04, wallH, sx * (w / 2 - 0.25), wallH / 2, -d / 2 - T / 2 - 0.05, trim, verts=8)

# --- Roof (cutaway): slab with a fascia, the monitor with clerestory glass and its skylight ---------
kb.box('roof', w + 0.65, 0.22, d + 0.75, 0, wallH + 0.11, 0.08, roofm)
kb.box('roof', w * 0.65, 0.36, d * 0.45, 0, wallH + 0.4, -0.1, roofm)
kb.box('roof', w * 0.65 - 0.3, 0.16, 0.02, 0, wallH + 0.4, -0.1 + d * 0.225 + 0.005, sky)
kb.box('roof', w * 0.55, 0.06, d * 0.32, 0, wallH + 0.59, -0.1, sky)
kb.box('roof', w + 0.69, 0.05, 0.05, 0, wallH + 0.245, 0.08 + (d + 0.75) / 2, trim)
kb.box('roof', w + 0.69, 0.05, 0.05, 0, wallH + 0.245, 0.08 - (d + 0.75) / 2, trim)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'storehouse.glb')
kb.finish(os.path.abspath(out), meta={'building': 'storehouse', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
