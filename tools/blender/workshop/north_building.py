# The north building's structure (Kelo-1 workshop, original work, CC0): the walls with their door and window
# openings, the decks of floors 2-4, the columns, the 20 t freight lift (shaft walls, guide rails, drive,
# counterweight and the moving car) and the NW stair (flights, landings, stringers, rails).
# Sizes come from the game itself (north_building.json, written by north_building_spec.cjs from js/workshopbuilding.js
# NORTH_BUILDING and js/workshopnorth.js), so the model and the game's layout are one: the walls 16.6 x 25 m (26.5 x
# 40 units) and 16.5 m to the eaves, floors at 0.075 / 4.5 / 8.5 / 12.5 m, the lift car 3.75 x 4.5 m.
# The frame: metres, the building's own (x east, y up, z south), the origin on the pad at its middle.
#   node tools/blender/workshop/north_building_spec.cjs && blender -b --python tools/blender/workshop/north_building.py
#   -> assets/models/workshop/north_building.glb
# Top-level Empties are pieces "<group>__<name>" (groups walls_front/back/west/east, deck2-4, frame, lift, stair);
# a name ending "_solid" blocks walking and driving, its collider taken by the game from that piece's real bounds.
# The lift's car is the Empty "lift_car" (it moves up and down; its parts lift_car_platform, _posts, _roof).
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import reset, mat, empty, box, rod, join_parts, export

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, 'north_building.json')))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'workshop', 'north_building.glb'))
U = 1.6
B, W, CAR, ST = S['B'], S['walls'], S['car'], S['stair']
m = lambda v: v / U

reset()
clad = mat('clad', 0xd3d8de, metal=0.22, rough=0.5)
concrete = mat('deck_concrete', 0xb9bab5, rough=0.55)
navy = mat('frame_navy', 0x1e3a5f, metal=0.3, rough=0.5)
steel = mat('steel', 0x9aa3a8, metal=0.7, rough=0.35)
dark = mat('dark_steel', 0x2b2f33, metal=0.6, rough=0.5)
yellow = mat('safety_yellow', 0xf2bf26, rough=0.5)
tread = mat('tread_anthracite', 0x3a3f44, metal=0.3, rough=0.7)

def ubox(name, w, h, d, x, y0, z, material, parent):
    """A box w x h x d in game units, its bottom centre at (x, y0, z) units."""
    return box(name, (m(w), m(h), m(d)), (m(x), m(y0 + h / 2), m(z)), material, parent)

# --- Walls: each side split at its openings into vertical strips; a strip's part from the floor up is a
# collider piece (its bounds block the way), the parts over doors and between windows are not
# (the one-storey bay at the back, NORTH_BUILDING.bay, the same way: groups walls_bay_back/west/east)
t = W['t']
for side, sd, WH in [(k, v, W['h']) for k, v in W['sides'].items()] + [(k, v, S['bay']['h']) for k, v in S['bay']['sides'].items()]:
    edges = sorted({sd['a'], sd['b'], *[o['c'] - o['w'] / 2 for o in sd['open']], *[o['c'] + o['w'] / 2 for o in sd['open']]})
    k = 0
    for a, b in zip(edges, edges[1:]):
        if b - a < 1e-6:
            continue
        mid = (a + b) / 2
        holes = sorted((o['y0'], o['y0'] + o['h']) for o in sd['open'] if o['c'] - o['w'] / 2 < mid < o['c'] + o['w'] / 2)
        y, parts = 0.0, []
        for h0, h1 in holes:
            if h0 > y + 1e-6:
                parts.append((y, h0))
            y = max(y, h1)
        if WH > y + 1e-6:
            parts.append((y, WH))
        for y0, y1 in parts:
            solid = y0 < 1e-6
            p = empty('walls_%s__%s%d%s' % (side, 'low' if solid else 'up', k, '_solid' if solid else ''))
            k += 1
            if sd['axis'] == 'x':
                ubox('wall', b - a, y1 - y0, t, mid, y0, sd['fixed'], clad, p)
            else:
                ubox('wall', t, y1 - y0, b - a, sd['fixed'], y0, mid, clad, p)

# --- Decks (floors 2-4, 0.3 units thick under each floor's top), open over the lift shaft and the stairwell
for i, y in enumerate(B['floors'][1:]):
    p = empty('deck%d__slab' % (i + 2))
    for d in S['decks']:
        ubox('slab', d['w'], 0.3, d['d'], d['x'], y - 0.3, d['z'], concrete, p)

# --- Columns under the decks (0.36 units square, to floor 4's deck)
for i, (x, z) in enumerate(S['cols']):
    ubox('column', 0.36, B['floors'][-1] - 0.3, 0.36, x, B['floors'][0], z, navy, empty('frame__col%d_solid' % i))

# --- The beams on the column rows under each deck: slim-floor beams, their bottom plates 0.08 units under the slab
for i, y in enumerate(B['floors'][1:]):
    p = empty('frame__beams%d' % (i + 2))
    for b in S['beams']:
        ubox('beam', b['w'], b['t'], b['z1'] - b['z0'], b['x'], y - 0.3 - b['t'], (b['z0'] + b['z1']) / 2, navy, p)

# --- The freight lift (NORTH_BUILDING.lift): shaft walls north and south, a guide rail on each at the car's
# middle, the drive on top of the shaft, the counterweight against the west wall, the car open to the east
L = B['lift']
lx0, lx1, lz0, lz1 = L['x'] - L['w'] / 2, L['x'] + L['w'] / 2, L['z'] - L['d'] / 2, L['z'] + L['d'] / 2
shaftH = B['floors'][-1] + 4.0
ubox('wall', L['w'] + 0.3, shaftH, 0.2, L['x'] - 0.15, 0.12, lz0 - 0.1, steel, empty('lift__shaft_wall_n_solid'))
ubox('wall', L['w'] + 0.3, shaftH, 0.2, L['x'] - 0.15, 0.12, lz1 + 0.1, steel, empty('lift__shaft_wall_s_solid'))
ubox('rail', 0.2, shaftH, 0.14, CAR['cx'], 0.12, lz0 + 0.07, dark, empty('lift__rail_n'))
ubox('rail', 0.2, shaftH, 0.14, CAR['cx'], 0.12, lz1 - 0.07, dark, empty('lift__rail_s'))
drv = empty('lift__drive')
ubox('machine', 1.6, 1.1, 2.0, lx0 + 1.2, shaftH + 0.12, L['z'], navy, drv)
ubox('sheave', 0.9, 0.5, 0.9, lx0 + 1.2, shaftH + 1.22, L['z'], steel, drv)
ubox('weight', L['cw'] - 0.1, 1.6 * 1.6, 1.4, lx0 + L['cw'] / 2, B['floors'][-1] + 0.6, L['z'], dark, empty('lift__counterweight'))
ubox('header', 0.3, 0.6, L['d'] + 0.3, lx1 + 0.15, B['floors'][0] + 5.0, L['z'], navy, empty('lift__header'))
car = empty('lift_car', (m(CAR['cx']), m(0.12), m(L['z'])))
plat, posts, roof = empty('lift_car_platform', parent=car), empty('lift_car_posts', parent=car), empty('lift_car_roof', parent=car)
ubox('platform', CAR['w'], 0.08, CAR['d'], 0, 0, 0, dark, plat)
for sx in (-1, 1):
    for sz in (-1, 1):
        ubox('post', 0.14, CAR['h'], 0.14, sx * (CAR['w'] / 2 - 0.07), 0.08, sz * (CAR['d'] / 2 - 0.07), yellow, posts)
ubox('roof', CAR['w'], 0.16, CAR['d'], 0, 0.08 + CAR['h'], 0, steel, roof)

# --- The NW stair (js/workshopnorth.js northStairGeom): per storey the west flight up to the half landing and
# the east flight up to the next floor's landing; the flights and half landings are one collider piece
fl, rails = empty('stair__flights_solid'), empty('stair__rails')
G = ST
for st in G['storeys']:
    yh = st['y0'] + st['n'] * st['riser']
    for i in range(1, st['n']):
        ubox('tread', G['fw'], st['riser'], G['tread'], G['westX'], st['y0'] + (i - 1) * st['riser'], G['landZ'] - (i - 0.5) * G['tread'], tread, fl)
        ubox('tread', G['fw'], st['riser'], G['tread'], G['eastX'], yh + (i - 1) * st['riser'], st['half'] + (i - 0.5) * G['tread'], tread, fl)
    ubox('half_landing', G['x1'] - G['x0'], 0.2, st['half'] - G['z0'], (G['x0'] + G['x1']) / 2, yh - 0.2, (G['z0'] + st['half']) / 2, tread, fl)
    t2 = G['tread'] / 2
    # stringers under the flights' outer edges and handrails 1.0 m over the nosings (rods along the slope)
    for x, ya, za, yb, zb in ((G['x0'] + 0.05, st['y0'] + 0.1, G['landZ'] + t2, yh - 0.2, st['half'] - t2),
                              (G['x1'] - 0.05, yh - 0.2, st['half'] - t2, st['y1'] - 0.2, G['landZ'] + t2)):
        rod('stringer', (m(x), m(ya), m(za)), (m(x), m(yb), m(zb)), m(0.08), steel, rails, 6)
    for x, ya, za, yb, zb in ((G['x0'] + G['fw'], st['y0'] + 1.6, G['landZ'] + t2, yh + 1.6, st['half'] - t2),
                              (G['x1'] - G['fw'], yh + 1.6, st['half'] - t2, st['y1'] + 1.6, G['landZ'] + t2),
                              (G['x1'] - 0.05, yh + 1.6, st['half'] - t2, st['y1'] + 1.6, G['landZ'] + t2)):
        rod('handrail', (m(x), m(ya), m(za)), (m(x), m(yb), m(zb)), m(0.04), yellow, rails, 6)
for y in B['floors'][1:]:
    ubox('guard', 0.06, 1.1, G['landZ'] - G['z0'], G['x1'] + 0.05, y, (G['z0'] + G['landZ']) / 2, yellow, rails)

join_parts()
export(OUT)
