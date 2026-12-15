# The open span that carries the rail bridge's west ramp over Pass Road (Jeremiah, 2026-12-15: site A, "the
# bridge pass over pass road"; js/railbridge.js, SITE.railBridge.spans in js/sitedata.js). LA expansion only.
# Original work, CC0. Run: blender -b --python tools/blender/buildings/pass_road_span.py
#
# Model units are metres (the game scales the group by 1.6). x east along the road, z south, y up. The
# origin is the middle of the span at its road surface (game x 62, over Pass Road's centre line). The span
# carries the ramp's grade: the road rises eastward at SLOPE, the ramp's own (13.6 - 0.2) / 168.2 units
# (the test checks it against the game's ramp). The same section as the rail bridge: a 6.5 m road between
# 0.5 m parapets 0.8 m high with a steel rail to 1.1 m, a 1.0 m deep slab, 7.5 m wide. The deck is 11.0 m
# long (game x 53.2..70.8) on two 1.0 m concrete abutments (x 53.2..54.8 and 69.2..70.8), so the opening
# between their faces is 9.0 m (x 54.8..69.2): Pass Road (6.5 m, x 56.8..67.2) runs under it at full width
# with 1.25 m to each face. Under the lower (west) edge of its lanes the slab is 5.5 m over the road (4.5 m
# or more: a common minimum headroom over a road; the test measures it from the game's ground).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
PU = 1.6
MID_X = 62.0                       # game x of the origin (units)
SURF_MID = 10.95505                # the ramp's road surface at the origin (game y, units)
GROUND = 0.05                      # the drawn ground under the span (game y, units)
SLOPE = 13.4 / 168.2               # the ramp's grade (rise per run)
def mx(u): return (u - MID_X) / PU
def ry(x): return SLOPE * x        # the road surface's height over the origin at model x (m)

ROAD_W, PAR_W, PAR_H, RAIL_H = 6.5, 0.5, 0.8, 1.1
DECK_W = ROAD_W + 2 * PAR_W        # 7.5 m
DECK_D = 1.0
X0, X1 = mx(53.2), mx(70.8)        # the deck's ends = the abutments' backs (the ramp's fill ends here)
O0, O1 = mx(54.8), mx(69.2)        # the abutments' faces: the opening over Pass Road
BASE = (GROUND - SURF_MID) / PU - 0.1   # 0.1 m into the ground
TILT = math.atan(SLOPE)

conc = kb.mat('bridge_concrete', 0xb5b0a8, 0.9)
conc_dark = kb.mat('bridge_concrete_dark', 0x9a958d, 0.92)
# the abutments' faces: precast panels like the ramps' walls they meet (the game gives each concrete its baked
# texture by name, tools/blender/buildings/bridge_concrete_textures.py and js/railbridge.js)
panel = kb.mat('bridge_panel', 0xb5b0a8, 0.9)
asphalt = kb.mat('bridge_asphalt', 0x3a3d42, 0.95)
paint = kb.mat('bridge_line', 0xf1f5f9, 0.7)
steel = kb.mat('bridge_rail', 0x8a929c, 0.45, 0.6)

def slab(part, x0, x1, y_off, h, d, z, m):
    """A piece along the road from x0 to x1, its centre y_off over the road surface, on the grade."""
    xc = (x0 + x1) / 2
    return kb.box(part, (x1 - x0) / math.cos(TILT), h, d, xc, ry(xc) + y_off, z, m, rz=TILT)

# Deck: a 1.0 m concrete slab with the asphalt on it, X0..X1 (walked on: not a collider)
kb.walk_through(slab('deck', X0, X1, -0.08 - (DECK_D - 0.08) / 2, DECK_D - 0.08, DECK_W, 0, conc))
kb.walk_through(slab('deck', X0, X1, -0.04, 0.08, ROAD_W, 0, asphalt))
for sz in (-1, 1):
    kb.walk_through(slab('deck', X0, X1, -DECK_D + 0.06, 0.12, 0.12, sz * (DECK_W / 2 - 0.06), conc_dark))
    kb.walk_through(slab('deck', X0, X1, 0.002, 0.004, 0.1, sz * (ROAD_W / 2 - 0.2), paint))
x = X0 + 0.5
while x + 3.0 <= X1:
    kb.walk_through(slab('deck', x, x + 3.0, 0.002, 0.004, 0.1, 0, paint))
    x += 7.5

# Abutments: solid concrete from the ground up to the slab's underside, the full deck width
for a0, a1 in ((X0, O0), (O1, X1)):
    top = min(ry(a0), ry(a1)) - DECK_D
    kb.box('abutments', a1 - a0, top - BASE, DECK_W, (a0 + a1) / 2, (BASE + top) / 2, 0, panel)

# Railings: a concrete parapet each side over the whole length, a steel rail on posts every 2 m
for sz in (-1, 1):
    zc = sz * (ROAD_W / 2 + PAR_W / 2)
    slab('railings', X0, X1, PAR_H / 2, PAR_H, PAR_W, zc, conc)
    slab('railings', X0, X1, RAIL_H - 0.03, 0.06, 0.08, zc, steel)
    L = X1 - X0
    n = int(L // 2.0)
    for i in range(n + 1):
        px = X0 + 0.1 + i * (L - 0.2) / n
        kb.box('railings', 0.06, RAIL_H - PAR_H, 0.06, px, ry(px) + PAR_H + (RAIL_H - PAR_H) / 2, zc, steel)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'pass-road-span.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'pass_road_span', 'units_per_model': 1.0, 'surf_mid_units': SURF_MID, 'mid_x_units': MID_X, 'slope': SLOPE},
          render=os.environ.get('KELO_RENDER'))
