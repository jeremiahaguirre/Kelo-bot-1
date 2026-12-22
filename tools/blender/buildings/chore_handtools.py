# The hand tools of his chores and his book (js/chores.js, js/reading.js). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/chore_handtools.py   (writes the GLBs below)
#
# Model units are metres (the game scales by 1.6). None of them blocks his way (no footprint boxes).
#   Book: a trade hardback, 140 x 216 mm pages (5.5 x 8.5 in, the standard US trade size), 27 mm thick (est.).
#     Held open toward the reader: x to the right, y up the page, z out of the page. half_l and half_r turn
#     about the y axis (+90 and -90 degrees = shut), leaf turns from 0 to -180 degrees (one page over).
#   Snow shovel: an 18 in (457 mm) poly scoop on a 1.27 m shaft with a D grip (the common 18 in push/lift
#     shovel; length est.). Its origin is the middle of the blade's edge, the shaft runs up y, the scoop faces z.
#   Roof kit (js/solarwork.js): what he washes the solar panel with. y runs up each of them.
#     chore-ladder: a 20 ft aluminium extension ladder, two 10 ft (3.05 m) sections, 0.43 m and 0.37 m wide,
#       D rungs 12 in (305 mm) apart (ANSI A14.2), hinged feet. 'base' stands on its origin, 'fly' slides up in it;
#       its rungs' tops are on z 0 and he climbs on the +z side.
#     chore-brushpole: a 7 ft (2.13 m) flow-through wash pole with a 16 in (406 mm) soft brush (est.). Its
#       origin is the swivel: 'head' turns on it, the bristles' tips 0.10 m under it; 'pole' runs up y from it to
#       the hose coupling at its butt.
#     chore-hosereel: a wall hose hanger with 15 m of coiled 5/8 in hose, its back on z 0, and the garden
#       standpipe it is fed from (part 'tap', its foot on the ground at the origin, 0.9 m to the handle).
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


RUNG = 0.3048


def ladder():
    kb.reset(1.0)
    alu = kb.mat('ld_alu', 0xc9cdd0, 0.45, 0.35)
    rub = kb.mat('ld_rubber', 0x1b1c1e, 0.9)
    red = kb.mat('ld_end', 0xb3261e, 0.6)
    H = 10 * RUNG
    for part, w, z in (('base', 0.43, 0.0), ('fly', 0.37, 0.036)):
        for s in (-1, 1):
            put(part, 0.026, H - 0.06, 0.066 if part == 'base' else 0.05, s * w / 2, H / 2 + 0.02, z, alu)
            put(part, 0.030, 0.03, 0.070 if part == 'base' else 0.054, s * w / 2, H - 0.01, z, red)
        for i in range(10):
            y = (i + 0.5) * RUNG
            kb.walk_through(kb.cyl(part, 0.016, w - 0.02, 0, y, z, alu, axis='x'))
    for s in (-1, 1):
        put('base', 0.05, 0.05, 0.10, s * 0.215, 0.025, 0.0, rub)
        put('fly', 0.03, 0.05, 0.03, s * 0.165, 0.10, 0.02, red)      # the rung locks
    kb.finish(os.path.join(OUT, 'chore-ladder.glb'), meta={'prop': 'chore_ladder', 'units_per_model': 1.0, 'rung': RUNG, 'section': H})


def brushpole():
    kb.reset(1.0)
    alu = kb.mat('bp_alu', 0xc4c9cd, 0.4, 0.35)
    blk = kb.mat('bp_black', 0x17191c, 0.7)
    blue = kb.mat('bp_bristle', 0x2f6fb3, 0.95)
    brass = kb.mat('bp_brass', 0xc9a24b, 0.35, 0.8)
    put('head', 0.406, 0.060, 0.075, 0, -0.070, 0, blue)
    put('head', 0.406, 0.026, 0.080, 0, -0.027, 0, blk)
    put('head', 0.050, 0.030, 0.050, 0, -0.004, 0, blk)
    kb.walk_through(kb.cyl('pole', 0.020, 0.10, 0, 0.055, 0, blk))
    kb.walk_through(kb.cyl('pole', 0.0145, 2.00, 0, 1.08, 0, alu))
    kb.walk_through(kb.cyl('pole', 0.018, 1.00, 0, 1.55, 0, blk))
    kb.walk_through(kb.cyl('pole', 0.016, 0.05, 0, 2.105, 0, brass))
    kb.finish(os.path.join(OUT, 'chore-brushpole.glb'), meta={'prop': 'chore_brushpole', 'units_per_model': 1.0, 'len': 2.13})


def hosereel():
    kb.reset(1.0)
    steel = kb.mat('hr_steel', 0x3b4147, 0.5, 0.6)
    hose = kb.mat('hr_hose', 0x2e7d4f, 0.7)
    brass = kb.mat('hr_brass', 0xc9a24b, 0.35, 0.8)
    red = kb.mat('hr_red', 0xb3261e, 0.6)
    put('reel', 0.10, 0.26, 0.008, 0, 0, 0.004, steel)
    put('reel', 0.20, 0.012, 0.13, 0, 0.115, 0.065, steel)
    put('reel', 0.20, 0.05, 0.008, 0, 0.135, 0.132, steel)
    n = 20
    for ring, (r, z) in enumerate(((0.19, 0.030), (0.205, 0.052), (0.19, 0.074), (0.205, 0.096), (0.172, 0.052), (0.172, 0.085))):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5) / n
            L = 2 * r * math.tan(math.pi / n) * 1.04
            put('reel', L, 0.019, 0.019, r * math.sin(a), -0.075 + r * math.cos(a), z, hose, rz=-a)
    kb.walk_through(kb.cyl('tap', 0.017, 0.98, 0, 0.36, 0, steel))          # 0.13 m of it in the ground
    kb.walk_through(kb.cyl('tap', 0.022, 0.05, 0, 0.845, 0, brass))
    kb.walk_through(kb.cyl('tap', 0.012, 0.09, 0, 0.840, 0.045, brass, axis='z'))
    kb.walk_through(kb.cyl('tap', 0.014, 0.055, 0, 0.818, 0.088, brass))
    kb.walk_through(kb.cyl('tap', 0.006, 0.04, 0, 0.885, 0, brass))
    kb.walk_through(kb.cyl('tap', 0.030, 0.012, 0, 0.905, 0, red))
    kb.finish(os.path.join(OUT, 'chore-hosereel.glb'), meta={'prop': 'chore_hosereel', 'units_per_model': 1.0})


book()
shovel()
ladder()
brushpole()
hosereel()
