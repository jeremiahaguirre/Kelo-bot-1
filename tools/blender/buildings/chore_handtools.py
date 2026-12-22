# The hand tools of his chores and his book (js/chores.js, js/reading.js). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/chore_handtools.py   (writes the GLBs below)
#
# Model units are metres (the game scales by 1.6). None of them blocks his way (no footprint boxes).
#   Book: a trade hardback, 140 x 216 mm pages (5.5 x 8.5 in, the standard US trade size), 27 mm thick (est.).
#     Held open toward the reader: x to the right, y up the page, z out of the page. half_l and half_r turn
#     about the y axis (+90 and -90 degrees = shut), leaf turns from 0 to -180 degrees (one page over).
#   Snow shovel: an 18 in (457 mm) poly scoop on a 1.27 m shaft with a D grip (the common 18 in push/lift
#     shovel; length est.). Its origin is the middle of the blade's edge, the shaft runs up y, the scoop faces z.
import math, os, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'buildings'))


def put(*a, **k):
    return kb.walk_through(kb.box(*a, **k))


def book():
    kb.reset(1.0)
    cloth = kb.mat('bk_cloth', 0x1f4e5f, 0.85)
    gold = kb.mat('bk_gold', 0xc9a24b, 0.4, 0.6)
    paper = kb.mat('bk_paper', 0xf1e9d6, 0.95)
    edge = kb.mat('bk_edge', 0xd9cfb8, 0.95)
    ink = kb.mat('bk_ink', 0x3a3733, 0.95)
    W, H, T = 0.140, 0.216, 0.011          # a page, and half of the pages' thickness
    CW, CH, CT = 0.146, 0.224, 0.0025      # a cover board (3 mm past the pages on the three open sides)

    def lines(part, s, z, seed, back=False):
        # 24 lines of type, 18 mm margins; the last of a paragraph is short. The leaf carries the same type as
        # the pages it leaves and lands on, so it can start again at 0 after a turn and nothing changes
        for i in range(24):
            n = (i * 7 + seed) % 11
            w = 0.104 * (0.45 if n == 3 else 1.0)
            x = s * W / 2 + (0.104 - w) / 2 * (1 if back else -1)
            put(part, w, 0.0016, 0.0003, x, H / 2 - 0.022 - i * 0.0072, z, ink)

    for part, s in (('half_l', -1), ('half_r', 1)):
        put(part, W, H, T, s * W / 2, 0, -T / 2, edge)
        put(part, W - 0.001, H - 0.001, 0.0004, s * W / 2, 0, 0.0000, paper)
        put(part, CW, CH, CT, s * CW / 2, 0, -T - CT / 2, cloth)
        lines(part, s, 0.0003, 1 if s < 0 else 4)
    put('leaf', W - 0.002, H - 0.002, 0.0003, W / 2, 0, 0.0008, paper)
    lines('leaf', 1, 0.00105, 4)
    lines('leaf', 1, 0.00055, 1, True)
    put('spine', 2 * (T + CT), CH, CT, 0, 0, 0, cloth)
    put('spine', 0.016, 0.004, 0.0006, 0, 0.085, -CT / 2, gold)
    put('spine', 0.016, 0.004, 0.0006, 0, -0.085, -CT / 2, gold)
    put('spine', 0.012, 0.075, 0.0006, 0, 0.02, -CT / 2, gold)
    kb.finish(os.path.join(OUT, 'chore-book.glb'), meta={'prop': 'chore_book', 'units_per_model': 1.0, 'page': [W, H], 'thick': 2 * (T + CT)})


def shovel():
    kb.reset(1.0)
    poly = kb.mat('sv_poly', 0x1d5fa8, 0.5)
    steel = kb.mat('sv_steel', 0xb9c0c7, 0.35, 0.8)
    shaft = kb.mat('sv_shaft', 0x2a2d31, 0.55)
    grip = kb.mat('sv_grip', 0x16181b, 0.85)
    W, BH = 0.457, 0.35
    # the scoop: a shallow curve of eight slats, its edge at the origin, its hollow toward +z
    n, pts = 8, []
    for i in range(n + 1):
        a = i / n
        pts.append((a * BH, -0.075 * math.sin(a * math.pi * 0.5) + 0.075 * a * a))
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        L = math.hypot(y1 - y0, z1 - z0)
        put('shovel', W, L + 0.004, 0.005, 0, (y0 + y1) / 2, (z0 + z1) / 2, poly, rx=math.atan2(z1 - z0, y1 - y0))
    for s in (-1, 1):       # the turned-in sides
        put('shovel', 0.005, BH * 0.86, 0.05, s * (W / 2 - 0.003), BH * 0.52, 0.0, poly)
    put('shovel', W - 0.01, 0.030, 0.004, 0, 0.012, 0.001, steel)
    put('shovel', 0.05, 0.20, 0.03, 0, 0.28, -0.045, poly)
    kb.walk_through(kb.cyl('shovel', 0.0145, 0.95, 0, 0.70, -0.05, shaft))
    for s in (-1, 1):       # the D grip
        put('shovel', 0.016, 0.105, 0.024, s * 0.055, 1.215, -0.05, grip)
    put('shovel', 0.126, 0.018, 0.026, 0, 1.165, -0.05, grip)
    kb.walk_through(kb.cyl('shovel', 0.015, 0.126, 0, 1.262, -0.05, grip, axis='x'))
    kb.finish(os.path.join(OUT, 'chore-snowshovel.glb'), meta={'prop': 'chore_snowshovel', 'units_per_model': 1.0, 'grip': [0, 1.262, -0.05], 'low': [0, 0.62, -0.05]})


book()
shovel()
