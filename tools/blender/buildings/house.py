# Kelo-1's house (js/house.js buildKeloHouse3D). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/house.py
#
# The house is drawn straight in world units (HOUSE in js/house.js, not scaled), 1.6 units a metre, so
# this model is the same lines divided by 1.6: walls 8.4 x 6.3 units = 5.25 m x 3.94 m, 0.2 units =
# 0.125 m thick, 4.8 units = 3.0 m to the roof (a real storey), the double door 1.8 x 3.36 units =
# 1.125 m x 2.1 m (the standard door height), window heads in line with it, the porch guard rail
# 1.7 units = 1.06 m. Every opening, floor line, porch post and rail is the drawn one, so his walk in,
# the bed, couch and desk spots and the porch stay the same.
#
# Materials named 'house:*' are the house's own material instances in the game (js/buildingmodels.js
# swaps them in), so the cutaway roof, the fading front wall and the windows that glow at night work
# as before. Parts: 'body' (walls, windows, chimney, porch rails) and 'roof' (cutaway with the roof).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
from kb import Frame

kb.reset(1 / 1.6)
w, d, wallH, floorY, doorW, doorH = 8.4, 6.3, 4.8, 0.70, 1.8, 3.36
FOOT = -0.2   # HOUSE_FOOT_Y: the chimney and the raised planters go down to here (the floor is 0.7 units up,
              # three 0.175 m steps over the ground at the porch steps' foot)
t, sill, head = 0.2, 0.45, 3.36
ridgeY = floorY + wallH

wall = kb.mat('house:wall', 0xf1f5f9, 0.78)
fwall = kb.mat('house:frontWall', 0xf1f5f9, 0.78)
trim = kb.mat('house:trim', 0x1e293b, 0.35, 0.55)
lwood = kb.mat('house:lightWood', 0xc28550, 0.6)
dwood = kb.mat('house:darkWood', 0x3b2a20, 0.65)
stone = kb.mat('house:stone', 0x64748b, 0.85)
glass = kb.mat('house:glass', 0xbae6fd, 0.06, 0.25, alpha=0.36)
roofm = kb.mat('house:roof', 0x1e293b, 0.45, 0.45)
rtrim = kb.mat('house:roofTrim', 0xc28550, 0.65)
sky = kb.mat('house:sky', 0xbae6fd, 0.15, 0.2, alpha=0.55)
solar = kb.mat('house:solar', 0x0f172a, 0.2, 0.7)
grass = kb.mat('house:grass', 0x3f8f4b, 0.85)
cell = kb.mat('house_solarcell', 0x1d3a6b, 0.15, 0.6)

# --- Walls: houseWallWithOpenings' pieces, the same openings --------------------------------------
front_open = [{'x': 0, 'w': doorW, 'y0': 0, 'y1': doorH}, {'x': -2.85, 'w': 2.0, 'y0': sill, 'y1': head}, {'x': 2.85, 'w': 2.0, 'y0': sill, 'y1': head}]
back_open = [{'x': -2.1, 'w': 1.8, 'y0': 1.85, 'y1': 3.1}, {'x': 3.1, 'w': 1.2, 'y0': 1.95, 'y1': 3.1}]
kb.wall('body', w, wallH, t, front_open, fwall, Frame(0, d / 2 - t / 2), y0=floorY)
kb.wall('body', w, wallH, t, back_open, wall, Frame(0, -d / 2 + t / 2), y0=floorY)
kb.wall('body', d - 2 * t, wallH, t, [{'x': 1.2, 'w': 1.8, 'y0': sill, 'y1': head}], wall, Frame(-w / 2 + t / 2, 0, -math.pi / 2), y0=floorY)
kb.wall('body', d - 2 * t, wallH, t, [{'x': -1.6, 'w': 1.8, 'y0': sill, 'y1': head}], wall, Frame(w / 2 - t / 2, 0, math.pi / 2), y0=floorY)
# Cedar panels by the door, a skirting inside the back wall, steel corner posts and the head bands
for cx in (-1.35, 1.35):
    kb.box('body', 0.75, wallH, 0.05, cx, floorY + wallH / 2, d / 2 + 0.025, lwood)
    for k in range(1, 5):
        kb.box('body', 0.012, wallH, 0.01, cx - 0.375 + k * 0.15, floorY + wallH / 2, d / 2 + 0.052, dwood)
kb.box('body', w - 2 * t, 0.1, 0.02, 0, floorY + 0.05, -d / 2 + t + 0.01, trim)
for sx, sz in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
    kb.box('body', 0.24, wallH, 0.24, sx * (w / 2), floorY + wallH / 2, sz * (d / 2), trim)
kb.box('body', w + 0.1, 0.16, 0.06, 0, floorY + wallH - 0.08, -d / 2 - 0.03, trim)
kb.box('body', w + 0.1, 0.16, 0.06, 0, floorY + wallH - 0.08, d / 2 + 0.03, fwall)

# --- Windows: slim steel frames through the wall, glass, a mullion on the wide ones, sills ----------
def window(wWin, hWin, x, y, z, ry):
    fr = Frame(x, z, ry, y=floorY + y)
    kb.box('body', wWin - 0.02, hWin - 0.02, 0.04, 0, 0, 0, glass, fr)
    f = 0.07
    for bx, by, bw, bh in ((0, hWin / 2, wWin + f, f), (0, -hWin / 2, wWin + f, f), (-wWin / 2, 0, f, hWin), (wWin / 2, 0, f, hWin)):
        kb.box('body', bw, bh, 0.24, bx, by, 0, trim, fr)
    if wWin >= 1.6:
        kb.box('body', 0.04, hWin, 0.22, 0, 0, 0, trim, fr)
    kb.box('body', wWin + 0.16, 0.06, 0.34, 0, -hWin / 2 - 0.04, 0.05, trim, fr)

window(2.0, head - sill, -2.85, (sill + head) / 2, d / 2 - t / 2, 0)
window(2.0, head - sill, 2.85, (sill + head) / 2, d / 2 - t / 2, 0)
window(1.8, 1.25, -2.1, 2.48, -d / 2 + t / 2, math.pi)
window(1.2, 1.15, 3.1, 2.52, -d / 2 + t / 2, math.pi)
window(1.8, head - sill, -w / 2 + t / 2, (sill + head) / 2, 1.2, -math.pi / 2)
window(1.8, head - sill, w / 2 - t / 2, (sill + head) / 2, 1.6, math.pi / 2)

# --- Concrete planters with ornamental grass under the front windows ------------------------------
for px in (-2.85, 2.85):
    pz = d / 2 + 0.32
    kb.box('body', 1.9, floorY + 0.36 - FOOT, 0.38, px, (floorY + 0.36 + FOOT) / 2, pz, stone)
    for k in range(-3, 4):
        hh = 0.45 + (abs(k) % 2) * 0.14
        kb.cyl('body', 0.09, hh, px + k * 0.24, floorY + 0.36 + hh / 2, pz, grass, verts=5, r2=0.0)

# --- Door frame round the double door (the sliding leaves stay the game's own) ---------------------
z = d / 2 - t / 2
kb.box('body', 0.1, doorH + 0.06, 0.28, -doorW / 2 - 0.05, floorY + (doorH + 0.06) / 2, z, trim)
kb.box('body', 0.1, doorH + 0.06, 0.28, doorW / 2 + 0.05, floorY + (doorH + 0.06) / 2, z, trim)
kb.box('body', doorW + 0.24, 0.12, 0.3, 0, floorY + doorH + 0.06, z, trim)
kb.walk_through(kb.box('body', doorW, 0.03, 0.28, 0, floorY + 0.015, z, trim))   # the threshold: stepped over

# --- Chimney: board-formed concrete stack, steel cap and flue ------------------------------------
chimX, chimZ = -w / 2 - 0.42, -1.6
hch = ridgeY + 1.25 - FOOT
kb.box('body', 0.82, hch, 0.92, chimX, (ridgeY + 1.25 + FOOT) / 2, chimZ, stone)
for i in range(1, int(hch / 0.3)):
    kb.box('body', 0.83, 0.012, 0.93, chimX, FOOT + i * 0.3, chimZ, trim) if i % 4 == 0 else None
kb.box('body', 0.9, 0.12, 1.0, chimX, ridgeY + 1.3, chimZ, trim)
kb.box('body', 0.24, 0.28, 0.24, chimX, ridgeY + 1.48, chimZ, trim)
kb.box('body', 0.3, 0.03, 0.3, chimX, ridgeY + 1.63, chimZ, trim)

# --- Porch: rail posts, glass balustrade, pergola posts (the deck and steps stay the game's own) ----
porchD, porchW, railH = 1.6, 4.2, 1.7
pz0, pz1 = d / 2, d / 2 + porchD - 0.06
half, gap = porchW / 2 - 0.07, 0.95
for x, zz in ((-half, pz0 + 0.07), (-half, pz1), (-gap, pz1), (gap, pz1), (half, pz1), (half, pz0 + 0.07)):
    kb.box('body', 0.1, railH + 0.06, 0.1, x, floorY + (railH + 0.06) / 2, zz, trim)
def rail(x0, z0, x1, z1):
    along_x = abs(x1 - x0) > abs(z1 - z0)
    ln = math.hypot(x1 - x0, z1 - z0)
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if along_x:
        kb.box('body', ln, 0.05, 0.08, cx, floorY + railH, cz, trim)
        kb.box('body', max(0.1, ln - 0.1), railH - 0.14, 0.03, cx, floorY + railH / 2, cz, glass)
        kb.box('body', ln, 0.04, 0.05, cx, floorY + 0.06, cz, trim)
    else:
        kb.box('body', 0.08, 0.05, ln, cx, floorY + railH, cz, trim)
        kb.box('body', 0.03, railH - 0.14, max(0.1, ln - 0.1), cx, floorY + railH / 2, cz, glass)
        kb.box('body', 0.05, 0.04, ln, cx, floorY + 0.06, cz, trim)
rail(-half, pz0 + 0.07, -half, pz1)
rail(half, pz0 + 0.07, half, pz1)
rail(-half, pz1, -gap, pz1)
rail(gap, pz1, half, pz1)
pergH = floorY + wallH - 0.12
for px in (-half, half):
    kb.box('body', 0.12, pergH - (floorY + railH), 0.12, px, floorY + railH + (pergH - (floorY + railH)) / 2, pz1, trim)

# --- Roof (it goes see-through with the cutaway): slab, soffit, clerestory with glazing, skylight,
#     solar array on rails, the pergola beam and slats ----------------------------------------------
kb.box('roof', w + 1.3, 0.24, d + 1.4, 0, ridgeY + 0.12, 0.1, roofm)
kb.box('roof', w + 1.1, 0.04, d + 1.2, 0, ridgeY - 0.01, 0.1, rtrim)
kb.box('roof', w + 1.34, 0.06, 0.04, 0, ridgeY + 0.2, 0.1 + (d + 1.4) / 2 + 0.02, trim)
kb.box('roof', w + 1.34, 0.06, 0.04, 0, ridgeY + 0.2, 0.1 - (d + 1.4) / 2 - 0.02, trim)
cw, cd = w * 0.55, d * 0.52
kb.box('roof', cw, 0.42, cd, -0.6, ridgeY + 0.45, -0.3, roofm)
kb.box('roof', cw - 0.3, 0.2, 0.02, -0.6, ridgeY + 0.44, -0.3 + cd / 2 + 0.005, glass)
kb.box('roof', cw - 0.3, 0.2, 0.02, -0.6, ridgeY + 0.44, -0.3 - cd / 2 - 0.005, glass)
kb.box('roof', w * 0.42, 0.06, d * 0.34, -0.6, ridgeY + 0.67, -0.3, sky)
kb.box('roof', w * 0.42 + 0.08, 0.04, d * 0.34 + 0.08, -0.6, ridgeY + 0.65, -0.3, trim)
# solar: frame, cells and two rails it sits on, tilted 0.22 rad like the drawn one, clear of the clerestory (its east
# side is at x 1.71; js/house.js HOUSE_SOLAR, cleaned in js/solarwork.js)
# (its low edge is 4 cm clear of the slab's top at ridgeY + 0.24)
kb.box('roof', 1.8, 0.06, 1.4, 2.7, ridgeY + 0.47, -1.2, solar, rx=0.22)
kb.box('roof', 1.7, 0.01, 1.3, 2.7, ridgeY + 0.502, -1.2 + 0.007, cell, rx=0.22)
for sx in (-0.7, 0.7):
    kb.box('roof', 0.05, 0.05, 1.2, 2.7 + sx, ridgeY + 0.417, -1.2 - 0.012, trim, rx=0.22)
    kb.box('roof', 0.05, 0.30, 0.05, 2.7 + sx, ridgeY + 0.37, -1.2 - 0.55, trim)
    kb.box('roof', 0.05, 0.08, 0.05, 2.7 + sx, ridgeY + 0.26, -1.2 + 0.52, trim)
pergBeamY = pergH + 0.04
kb.box('roof', porchW + 0.3, 0.14, 0.14, 0, pergBeamY, pz1, roofm)
lx = -porchW / 2 + 0.25
while lx <= porchW / 2 - 0.25 + 1e-9:
    kb.box('roof', 0.08, 0.1, porchD + 0.25, lx, pergH + 0.06, d / 2 + porchD / 2, rtrim)
    lx += 0.46

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'house.glb')
kb.finish(os.path.abspath(out), meta={'building': 'house', 'units_per_model': 1 / 1.6}, render=os.environ.get('KELO_RENDER'))
