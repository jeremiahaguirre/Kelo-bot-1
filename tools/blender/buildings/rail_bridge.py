# The road bridge over the LA railway and the ends of its two platforms at z -94 (Jeremiah, 2026-12-15:
# site A, "the bridge pass over pass road"; js/railbridge.js, SITE.railBridge in js/sitedata.js). LA only.
# Original work, CC0. Run: blender -b --python tools/blender/buildings/rail_bridge.py
#
# Model units are metres (the game scales the group by 1.6). x east along the road, z south, y up.
# The origin is the middle of the deck at its road surface, so everything below head height over the
# road (the parapets and their rails) is the collider and the deck, piers and abutments below it are not.
# Sizes (units in SITE.railBridge / 1.6):
#   road 6.5 m (two 3.25 m lanes, as Helipad Lane), a 0.5 m concrete parapet each side, 0.8 m high
#   with a steel rail on posts to 1.1 m (est.: a common road-bridge parapet height), deck 7.5 m wide;
#   deck 1.0 m deep (Jeremiah); deck x -13.125 .. +13.125 m over two abutments (2.5 m) and two wall
#   piers (0.75 m thick, 6.0 m wide, a 1.0 x 7.0 x 0.6 m cap) beside the rail corridor; the road
#   surface 8.5 m (13.6 units) over the ground, so the deck's underside is 7.5 m up, 6.2 m or more
#   over the rail top under it (the test measures it from the railway's own profile).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
PU = 1.6
TOP = 13.6 / PU            # road surface over the ground at the bridge (the ground there is ~0.05 units)
MID_X = 116.2              # game x of the origin (units): the rail's x 116 is 0.2 west of it
def mx(u): return (u - MID_X) / PU   # game x (units) -> model x (m)

ROAD_W, PAR_W, PAR_H, RAIL_H = 6.5, 0.5, 0.8, 1.1
DECK_W = ROAD_W + 2 * PAR_W                       # 7.5 m
DECK_D = 1.0
X0, X1 = mx(95.2), mx(137.2)                    # abutment backs: the ramps start here
D0, D1 = mx(99.2), mx(133.2)                    # the deck's ends on the abutments
PIERS = (mx(104.8), mx(127.2))
PIER_T, PIER_W, CAP_T, CAP_W, CAP_H = 0.75, 6.0, 1.0, 7.0, 0.6
BASE = -TOP - 0.1                                 # 0.1 m into the ground

conc = kb.mat('bridge_concrete', 0xb5b0a8, 0.9)
conc_dark = kb.mat('bridge_concrete_dark', 0x9a958d, 0.92)
# the abutments' faces: precast panels like the ramps' walls they meet (the game gives each concrete its baked
# texture by name, tools/blender/buildings/bridge_concrete_textures.py and js/railbridge.js)
panel = kb.mat('bridge_panel', 0xb5b0a8, 0.9)
asphalt = kb.mat('bridge_asphalt', 0x3a3d42, 0.95)
paint = kb.mat('bridge_line', 0xf1f5f9, 0.7)
steel = kb.mat('bridge_rail', 0x8a929c, 0.45, 0.6)

# Deck: a 1.0 m concrete slab (its top 0.08 m under the road surface) with the asphalt on it, D0..D1
L = D1 - D0
kb.box('deck', L, DECK_D - 0.08, DECK_W, (D0 + D1) / 2, -0.08 - (DECK_D - 0.08) / 2, 0, conc)
kb.box('deck', L, 0.08, ROAD_W, (D0 + D1) / 2, -0.04, 0, asphalt)
# a drip edge along each side
for sz in (-1, 1):
    kb.box('deck', L, 0.12, 0.12, (D0 + D1) / 2, -DECK_D + 0.06, sz * (DECK_W / 2 - 0.06), conc_dark)

# Abutments: solid concrete from the ground to the road surface, the full deck width, with the asphalt on
# top; the ramps' retained fill starts at their backs (X0, X1)
for a0, a1 in ((X0, D0), (D1, X1)):
    kb.box('abutments', a1 - a0, -BASE - 0.08, DECK_W, (a0 + a1) / 2, (BASE - 0.08) / 2, 0, panel)
    kb.box('abutments', a1 - a0, 0.08, ROAD_W, (a0 + a1) / 2, -0.04, 0, asphalt)

# Piers: a wall pier with a cap under the deck at each side of the rail corridor
for px in PIERS:
    h = -DECK_D - CAP_H - BASE
    kb.box('piers', PIER_T, h, PIER_W, px, BASE + h / 2, 0, conc)
    kb.box('piers', CAP_T, CAP_H, CAP_W, px, -DECK_D - CAP_H / 2, 0, conc_dark)

# Road markings: edge lines and a dashed centre line, X0..X1
RL = X1 - X0
for sz in (-1, 1):
    kb.box('deck', RL, 0.004, 0.1, (X0 + X1) / 2, 0.002, sz * (ROAD_W / 2 - 0.2), paint)
x = X0 + 0.5
while x + 3.0 <= X1:
    kb.box('deck', 3.0, 0.004, 0.1, x + 1.5, 0.002, 0, paint)
    x += 7.5

# Railings: a concrete parapet each side over the whole length, a steel rail on posts every 2 m
for sz in (-1, 1):
    zc = sz * (ROAD_W / 2 + PAR_W / 2)
    kb.box('railings', RL, PAR_H, PAR_W, (X0 + X1) / 2, PAR_H / 2, zc, conc)
    kb.box('railings', RL, 0.06, 0.08, (X0 + X1) / 2, RAIL_H - 0.03, zc, steel)
    n = int(RL // 2.0)
    for i in range(n + 1):
        kb.box('railings', 0.06, RAIL_H - PAR_H, 0.06, X0 + 0.1 + i * (RL - 0.2) / n, PAR_H + (RAIL_H - PAR_H) / 2, zc, steel)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'rail-bridge.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'rail_bridge', 'units_per_model': 1.0, 'top_units': 13.6, 'mid_x_units': MID_X},
          render=os.environ.get('KELO_RENDER'))
