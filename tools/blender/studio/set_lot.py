"""The studio lot's working buildings, furnished for what they are (js/lastudiolot.js LA_HOUSES). PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_lot.py -- stage1|scenic|props ...
Metres, y up, the origin on the floor in the middle of the front, the room at -z, x to the right as one looks out. The shell is the building's (laShopShell).
Real sizes: flat 1.2 wide, stair 180 / 270, scaffold 2.5 x 1.3 with lifts of 2.0, table saw 860 high, panel saw 3.4 x 2.2, pallet rack 2.7 x 1.0 with its first beam at 1.4 (est.), workbench 900."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lot_lib import *


# --- how the walls are lined --------------------------------------------------------------------------------
def wool(S, at, a, b, y0, y1, i, j):
    """an old stage: mineral wool in fields behind wire netting, held by battens"""
    c = (0xa99c7c, 0xb3a585, 0x9d9173, 0xaea07a)[(i * 7 + j * 3) % 4]; e = 0.05; vs = [at(a + (b - a) * p, y0 + (y1 - y0) * q, 0.09 if 0 < m < 2 and 0 < n < 3 else 0.03) for m, p in enumerate((0.02, 0.5, 0.98)) for n, q in enumerate((0.01, 0.3, 0.7, 0.99))]
    S.put(vs, [(m * 4 + n, (m + 1) * 4 + n, (m + 1) * 4 + n + 1, m * 4 + n + 1) for m in range(2) for n in range(3)], c, 'baked', True)
    S.quad(at(a - e, y0, 0.11), at(a + e, y0, 0.11), at(a + e, y1, 0.11), at(a - e, y1, 0.11), 0x7b6344); S.quad(at(a, y0 - e, 0.105), at(b, y0 - e, 0.105), at(b, y0 + e, 0.105), at(a, y0 + e, 0.105), 0x866c4b)
def steel(S, at, a, b, y0, y1, i, j):
    """a shop: ribbed steel sheets on girts"""
    n = 5; c = (0xb4b9b8, 0xacb1b0)[i % 2]
    for k in range(n):
        u = a + (b - a) * k / n; w = (b - a) / n
        for p, q, o0, o1, m in ((0, 0.6, 0.0, 0.0, 0), (0.6, 0.7, 0.0, 0.04, 0.12), (0.7, 0.9, 0.04, 0.04, 0), (0.9, 1.0, 0.04, 0.0, 0.12)): S.quad(at(u + w * p, y0, o0), at(u + w * q, y0, o1), at(u + w * q, y1, o1), at(u + w * p, y1, o0), mix(c, 0, m))
    S.quad(at(a, y0 - 0.07, 0.12), at(b, y0 - 0.07, 0.12), at(b, y0 + 0.07, 0.12), at(a, y0 + 0.07, 0.12), 0x8d5b3a); S.quad(at(a, y0 + 0.07, 0.12), at(b, y0 + 0.07, 0.12), at(b, y0 + 0.07, 0.04), at(a, y0 + 0.07, 0.04), 0x9d6b48)


# --- Stage 1: a set being built -----------------------------------------------------------------------------
def stage1():
    S = Hall(11); R = S.R; HW, D, H = 16.62, 37.4, 12.18; DX0, DX1 = -2.19, 4.69   # (the big door, js/lastudio.js)
    S.rest = 0.17; [S.bay(x, 8.6, z, 10.3, 0.78, 5.4) for x in (-11.5, 0.5, 11.5) for z in (-6, -14.5, -23, -31.5)]
    S.lamps += [(-3.0, 5.0, -10.5, 0.75, 5.5, False), (7.5, 4.6, -11.5, 0.6, 5.0, False)]   # (two work lamps on stands, turned to the set)
    S.floor(-HW, HW, -D, -0.32, lambda x, y, z: mix(0x4a4640, 0x5d564c, 0.5 + 0.3 * math.sin(x * 0.9 + z * 0.4) + 0.2 * math.sin(x * 2.3 - z * 1.7)))
    S.walls(HW, D, H, wool, 1.2, [(DX0 - 0.1, DX1 + 0.1, 0, 7.55), (-5.75, -4.25, 0, 2.45)])
    S.deck(HW, D, H, (0x6a5236, 0x624b31)); S.R.seed(5)
    # timber trusses, bolted, 5.3 m apart; planked walks hung under them, a rail on each side
    for t in range(7):
        z = -2.8 - t * 5.3
        for y, h in ((10.4, 0.28), (11.95, 0.24)): S.box(0, y, z, 2 * HW, h, 0.2, (0x7d6039, 0x755935)[t % 2])
        for i in range(8): x0 = -HW + i * HW / 4; m = x0 + HW / 8; S.box((x0 + m) / 2, 11.18, z, 0.15, math.hypot(1.35, HW / 8), 0.12, 0x6f5432, rz=math.atan2(-HW / 8, 1.35)) if False else (S.rod((x0, 11.95, z), (m, 10.6, z), 0.075, 0x6f5432, 'matte', 4), S.rod((m, 10.6, z), (x0 + HW / 4, 11.95, z), 0.075, 0x6f5432, 'matte', 4))
    for x in (-13.6, -5.2, 5.2, 13.6):
        for i in range(12): z = -1.0 - i * 3.0; S.box(x, 9.6, z - 1.5, 0.95, 0.05, 2.97, (0x8a6d47, 0x7a5f3c)[i % 2]); [S.rod((x + q * 0.48, 9.6, z), (x + q * 0.48, 10.7, z), 0.025, 0x7d6039, 'matte', 4) for q in (-1, 1)]
        for q in (-1, 1): S.box(x + q * 0.48, 10.15, -18.8, 0.05, 0.09, 35.6, 0x8a6d47)
    # --- the set: the hall of a town house, 13 x 8.6 and two storeys, its left half papered and painted, the right one bare ply and frame
    S.push(0.2, 0, -21.5); W, P1, P2, TR = 6.5, 0x2f5a4a, 0x274c3f, 0xe9e2d0; HH = 6.4
    door, arch, win = (-5.2, -4.0, 0, 2.3), (-1.4, 1.4, 0, 3.0), (3.6, 5.2, 1.0, 2.8); up = [(-4.9, -3.7, 3.5, 5.6), (-0.6, 0.6, 3.5, 5.6), (3.8, 5.0, 3.5, 5.6)]
    S.flat(-W, 1.8, HH, 0, P1, holes=[door, arch, up[0], up[1]]); S.flat(1.8, W, HH, 0, PLY, holes=[win, up[2]])
    for x in range(-13, 4):   # (the paper's stripe, a panelled foot under it)
        u = x * 0.48 + 0.1
        if not any(h[0] - 0.12 < u < h[1] + 0.12 for h in (door, arch, up[0], up[1])): S.box(u, 1.05, 0.002, 0.1, HH - 1.1, 0.004, P2)
    for a, b in ((-W, -5.2), (-4.0, -1.4), (1.4, 1.8)): S.box((a + b) / 2, 0, 0.012, b - a, 1.0, 0.024, TR, 'satin'); S.box((a + b) / 2, 1.0, 0.03, b - a, 0.07, 0.06, TR, 'satin'); [S.box(a + (b - a) * (k + 0.5) / max(1, round((b - a) / 0.6)), 0.2, 0.03, (b - a) / max(1, round((b - a) / 0.6)) - 0.14, 0.66, 0.012, mix(TR, 0, 0.08), 'satin', b=0.005) for k in range(max(1, round((b - a) / 0.6)))]
    for a, b, y0, y1 in (door, up[0], up[1]): [S.box(q, y0, 0.03, 0.13, y1 - y0 + 0.13, 0.05, TR, 'satin') for q in (a - 0.06, b + 0.06)]; S.box((a + b) / 2, y1, 0.035, b - a + 0.36, 0.16, 0.08, TR, 'satin')
    [S.box(q, 0, 0.05, 0.24, 3.0, 0.1, TR, 'satin') or S.box(q, 2.86, 0.07, 0.34, 0.16, 0.16, TR, 'satin') for q in (-1.52, 1.52)]; S.box(0, 3.0, 0.05, 3.5, 0.3, 0.1, TR, 'satin'); S.box(0, 3.3, 0.09, 3.7, 0.08, 0.2, TR, 'satin')
    S.push(-5.2, 0, 0, ry=1.1); S.box(0.6, 0.01, 0, 1.18, 2.27, 0.045, WALNUT, 'satin', b=0.004); [S.box(0.6 + q * 0.27, y, 0.025, 0.4, h, 0.012, mix(WALNUT, OAK, 0.3), 'satin', b=0.004) for q in (-1, 1) for y, h in ((0.2, 0.7), (1.05, 1.0))]; S.turn([(0.03, 0), (0.035, 0.03), (0.02, 0.06)], BRASS, 'metal', 1.1, 1.0, 0.03, 10); S.pop()
    S.push(-W, 0, 4.1, ry=PI / 2); S.flat(-4.1, 4.1, HH, 0, P1, holes=[(-1.0, 1.0, 1.0, 2.9)]); S.pane(-1.0, 1.0, 1.0, 2.9, -0.02, TR, (2, 3)); S.box(0, 0, 0.012, 8.2, 1.0, 0.024, TR, 'satin'); S.box(0, 1.0, 0.03, 8.2, 0.07, 0.06, TR, 'satin'); S.pop()
    S.push(W, 0, 2.4, ry=-PI / 2); S.flat(-2.4, 2.4, HH, 0, PLY, holes=[(-0.6, 0.6, 0, 2.3)]); S.pop(); [S.brace(x, -0.06, 4.2, 1.9) for x in (-6.0, -2.7, 2.6, 6.0)]
    # the gallery along the back, on posts; its stair, one flight up the left, one bare
    G = 3.3; S.box(0, G - 0.2, 1.0, 13.0, 0.2, 1.9, [PINE, PINE, PINE, 0x8a6238, PINE, PINE]); S.box(-2.4, G - 0.24, 1.96, 8.2, 0.3, 0.06, TR, 'satin')
    for x in (-6.3, -2.2, 2.2, 6.3): S.box(x, 0, 1.85, 0.16, G - 0.2, 0.16, TR if x < 0 else PINE, 'satin'); x < 0 and S.box(x, 0, 1.85, 0.26, 0.3, 0.26, TR, 'satin')
    n = 18; rise = G / n; run = 0.27; Z0 = 1.95 + n * run
    for i in range(n):
        z, y = Z0 - i * run, (i + 1) * rise; S.box(-4.6, y - 0.04, z - run / 2, 1.9, 0.04, run + 0.03, WALNUT, 'satin'); S.box(-4.6, y - rise, z - 0.012, 1.86, rise - 0.03, 0.02, TR, 'satin'); S.box(-4.6, y - 0.002, z - run / 2, 0.85, 0.008, run + 0.032, 0x8a2f35)
        for q in (-1,) if i > 11 else (-1, 1): S.turn([(0.02, 0), (0.032, 0.1), (0.018, 0.2), (0.03, 0.55), (0.018, 0.75), (0.02, 0.86)], TR, 'satin', -4.6 + q * 0.88, y, z - run / 2, 10)
    for q in (-1, 1): S.push(-4.6 + q * 0.95, 0, 0); S.put([(0, 0, Z0 + 0.02), (0, G - 0.25, 1.95), (0, G + 0.02, 1.95), (0, 0.24, Z0 + 0.02)], [(0, 1, 2, 3), (3, 2, 1, 0)], TR, 'satin'); S.pop(); m = 11 if q > 0 else 17; S.rod((-4.6 + q * 0.88, rise + 0.9, Z0 - run / 2), (-4.6 + q * 0.88, rise * (m + 1) + 0.9, Z0 - run * (m + 0.5)), 0.035, WALNUT, 'satin', 8); S.box(-4.6 + q * 0.88, 0, Z0 + 0.06, 0.15, 1.2, 0.15, TR, 'satin', b=0.01); S.turn([(0.05, 0), (0.09, 0.07), (0.07, 0.14), (0.001, 0.17)], TR, 'satin', -4.6 + q * 0.88, 1.2, Z0 + 0.06, 12)
    for i in range(27): x = -3.45 + i * 0.18; x < 0.6 and S.turn([(0.02, 0), (0.032, 0.1), (0.018, 0.2), (0.03, 0.55), (0.018, 0.75), (0.02, 0.86)], TR, 'satin', x, G, 1.88, 10)
    S.rod((-3.55, G + 0.9, 1.88), (0.75, G + 0.9, 1.88), 0.035, WALNUT, 'satin', 8); [S.box(x, G, 1.88, 0.045, 1.0, 0.09, PINE) for x in (1.6, 3.2, 4.8, 6.4)]; [S.box(4.0, G + y, 1.92, 4.9, 0.09, 0.03, PINE) for y in (0.5, 0.95)]
    S.box(-1.0, 0.006, 3.4, 5.4, 0.012, 2.9, 0x3a2f28); [S.box(-3.4 + (k % 9) * 0.6, 0.018, 2.25 + (k // 9) * 0.6, 0.59, 0.006, 0.59, (0xe6e0d2, 0x33302d)[(k % 9 + k // 9) % 2], 'satin') for k in range(45)]; [S.box(2.2 + 0.03 * k, 0.012 + 0.012 * k, 4.2, 0.59, 0.01, 0.59, (0xe6e0d2, 0x33302d)[k % 2], 'satin', ry=0.05 * k) for k in range(9)]
    S.pop()
    # --- what builds it: towers, benches, stacks
    S.scaffold(4.6, -17.6, 0, 1); S.scaffold(-8.6, -17.2, PI / 2, 2); [S.can(4.0 + 0.24 * k, 2.23, -17.75, c) for k, c in enumerate((P1, 0xe9e2d0, 0x9c3b2e))]; S.ladder(2.6, -18.6, 0.3, 2.7); S.ladder(-1.0, -15.2, 1.1, 2.0, 0xc9ccd0)
    S.trestle(7.6, -8.8, 0.12, 2.44, 1.22); S.push(7.6, 0.78, -8.8, 0.12); S.box(0.2, 0, 0.1, 1.3, 0.012, 0.9, PAPER); [S.box(-0.3 + 0.13 * k, 0.012, 0.1 + 0.2 * math.sin(k), 0.012, 0.002, 0.4, NAVY) for k in range(9)]; S.box(-0.8, 0, -0.2, 0.42, 0.2, 0.2, RED, 'satin', b=0.01); S.rod((-1.0, 0.24, -0.2), (-0.6, 0.24, -0.2), 0.012, STEEL); S.turn([(0.045, 0), (0.045, 0.1)], YEL, 'satin', -0.9, 0, 0.35, 12); S.pop()
    [S.horse(x, z, a) for x, z, a in ((10.9, -11.6, 0.1), (10.7, -13.6, 0.05))]; S.box(10.8, 0.76, -12.6, 1.2, 0.05, 3.0, [PINE, PLY, PLY, PLY, PINE, PINE], ry=0.07); S.box(10.7, 0.81, -12.9, 0.26, 0.17, 0.2, YEL, 'satin', b=0.02, ry=0.5); S.push(10.7, 0.86, -12.9, 0.5, 0, PI / 2); S.turn([(0.09, -0.02), (0.09, 0.02)], STEEL, 'metal', n=18); S.pop()
    S.lumber(13.3, -7.4, PI / 2, 4.2, 9, 6); S.lumber(13.4, -12.8, PI / 2, 3.6, 8, 3, 0xc7a06a); S.box(13.4, 0, -17.4, 1.24, 0.09, 2.4, mix(PINE, 0, 0.3)); [S.box(13.4 + R.uniform(-0.02, 0.02), 0.09 + k * 0.019, -17.4, 1.22, 0.018, 2.44, mix(PLY, 0x8a6238, 0.3 * (k % 3))) for k in range(26)]
    S.push(-HW + 0.75, 0, -14, ry=PI / 2); S.leaning(0, 0, 0, [(1.2, 3.6, P1, False), (1.2, 3.6, PLY, True), (1.2, 3.0, 0xcfc6b2, False)]); S.leaning(1.9, 0, 0, [(1.8, 3.6, PLY, True), (1.8, 3.6, 0x8a4a3a, False)]); S.leaning(-2.2, 0, 0, [(1.2, 4.2, 0xb9b09c, False), (1.2, 4.2, PLY, True), (1.2, 4.2, PLY, True), (1.2, 3.0, 0x5d7186, False)]); S.pop()
    S.box(-9.6, 0.006, -9.2, 3.4, 0.012, 2.4, KRAFT, ry=0.06); S.trestle(-9.6, -9.4, 0.06, 2.0, 0.7)   # (the painters' corner: paper on the floor, cans, trays)
    for k in range(17): S.can(-10.9 + 0.23 * (k % 9) + R.uniform(-0.04, 0.04), 0.02 if k > 8 else 0.76, -8.5 + 0.2 * (k // 9) if k > 8 else -9.45 + 0.12 * (k % 2), (P1, 0xe9e2d0, 0x9c3b2e, 0xd19a35, 0x5d7186, 0xcfc6b2)[k % 6], lid=k % 3 > 0)
    S.box(-8.3, 0.02, -8.3, 0.3, 0.05, 0.4, 0x9aa0a4, 'satin', b=0.01); S.box(-8.3, 0.06, -8.33, 0.25, 0.012, 0.28, P1); S.rod((-8.32, 0.1, -8.2), (-8.1, 1.3, -8.9), 0.012, PINE, 'matte', 6)
    for x, z, a, h in ((-3.0, -10.5, PI + 0.5, 3.6), (7.5, -11.5, PI - 0.7, 3.4)): S.cstand(x, z, h, a); S.fresnel(x, h + 0.1, z, a, 0.15, 0.2, 0x2b3138, True); S.rope([(x, 0.3, z), (x + 0.5, 0.02, z + 0.7), (x + 0.6, 0.02, z + 3), (x + 1.4, 0.02, z + 5)], 0.013, BLACK, 'matte', 5)
    # a run of truss let down on its chains to be hung with lamps
    T0, T1, TZ, TY = 7.2, 14.4, -26.5, 1.35
    for q, r in ((-0.15, 0), (0.15, 0), (0, 0.26)): S.rod((T0, TY + r, TZ + q), (T1, TY + r, TZ + q), 0.025, STEEL, 'metal', 6)
    for i in range(18): a = T0 + i * 0.4; [S.rod((a, TY + r0, TZ + q0), (a + 0.4, TY + r1, TZ + q1), 0.01, STEEL, 'metal', 4) for q0, r0, q1, r1 in ((-0.15, 0, 0, 0.26), (0, 0.26, 0.15, 0), (0.15, 0, -0.15, 0))]
    for x in (8.0, 13.6): S.rope([(x, TY + 0.28, TZ), (x, 10.4, TZ)], 0.012, STEEL, 'metal', 4); S.box(x, 9.7, TZ, 0.24, 0.5, 0.2, YEL, 'satin', b=0.02)
    for i in range(5): S.fresnel(8.4 + i * 1.2, TY - 0.32, TZ, 0.2 * (i % 2), 0.9, 0.16, (0x2b3138, 0x8a3a2c)[i % 2])
    for x, z, a in ((9.0, -28.6, 0.2), (9.7, -28.7, 0.1), (11.6, -28.4, -0.2)): S.case(x, 0, z, a, 0.8, 0.6, 0.55)
    S.case(9.1, 0.6, -28.6, 0.3); S.case(11.6, 0.6, -28.4, 0); S.coil(10.7, 0, -28.2, 0.28, 6); S.coil(-4.4, 0, -7.6, 0.26, 5, 0xc2571a)
    for x, z, y, a in ((-13.0, -22, 0, 0.1), (-13.1, -23.2, 0, 0.0), (-12.9, -24.5, 0, -0.1), (-13.1, -22.6, 0.6, 0.0)): S.case(x, y, z, a, 1.0, 0.6, 0.7, (0x26282d, 0x3a3f45)[int(z) % 2])
    [S.barrel(x, z, c) for x, z, c in ((6.2, -5.4, 0x3a5f7a), (-6.4, -12.6, 0x55606a))]; [S.rod((6.2 + dx, 0.3, -5.4), (6.2 + dx * 2.4, 1.5 + dx, -5.3), 0.02, PINE, 'matte', 4) for dx in (-0.12, 0.03, 0.14)]
    # by the big door: the plans of the set on a board, the model on its table, the power box, the hydrant
    S.push(6.9, 0, -2.6, -0.5); [S.box(q * 0.8, 0, 0, 0.06, 1.95, 0.06, PINE) for q in (-1, 1)]; [S.box(q * 0.8, 0, 0, 0.06, 0.05, 0.6, PINE) for q in (-1, 1)]; S.box(0, 0.85, 0.03, 1.8, 1.1, 0.02, KRAFT); [S.box(-0.55 + k * 0.56, 1.0 + 0.0 * k, 0.045, 0.48, 0.8, 0.004, (PAPER, 0x3b6aa0, PAPER)[k]) for k in range(3)]; [S.box(-0.55 + k * 0.56 + 0.08 * (r % 3) - 0.08, 1.1 + r * 0.1, 0.049, 0.22, 0.012, 0.002, (NAVY, WHITE, NAVY)[k]) for k in range(3) for r in range(6)]; S.pop()
    S.trestle(9.6, -3.6, -0.3, 1.6, 0.8); S.push(9.6, 0.76, -3.6, -0.3); S.box(0, 0, 0, 1.2, 0.02, 0.66, WHITE); S.box(0, 0.02, -0.3, 1.0, 0.36, 0.01, P1); S.box(-0.5, 0.02, 0, 0.01, 0.36, 0.6, P1); [S.box(-0.36, 0.02 + k * 0.02, 0.22 - k * 0.04, 0.14, 0.02, 0.04, WALNUT) for k in range(9)]; S.box(0.05, 0.19, -0.22, 0.95, 0.012, 0.15, WHITE); S.pop()
    S.push(-7.6, 0, -0.42, PI); S.box(0, 0.5, 0, 0.9, 1.5, 0.25, 0x5f676e, 'satin', b=0.01); [S.box(-0.25 + 0.25 * k, 1.5 - r * 0.3, 0.13, 0.16, 0.2, 0.02, (BLACK, 0x8a2f2a)[k == 0], 'satin') for k in range(3) for r in range(3)]; S.pop(); [S.rope([(-7.4 - 0.1 * k, 0.6, -0.6), (-7.5 - 0.2 * k, 0.03, -1.3), (-7.0 - 0.3 * k, 0.03, -5), (-7.6 - 0.15 * k, 0.03, -11), (-6.9, 0.03, -16)], 0.018, BLACK, 'matte', 5) for k in range(3)]
    S.push(-5.0, 0, -0.36, PI); S.box(0, 0, 0, 1.38, 2.4, 0.07, 0x59636c, 'satin', b=0.006); [S.box(q, 0, 0, 0.1, 2.5, 0.14, 0x2f343a) for q in (-0.74, 0.74)]; S.box(0, 2.4, 0, 1.58, 0.1, 0.14, 0x2f343a); S.rod((-0.55, 1.02, 0.09), (0.55, 1.02, 0.09), 0.02, STEEL); S.box(0, 2.62, 0, 0.42, 0.17, 0.05, 0x1f7a45); S.text('EXIT', 0, 2.655, 0.026, 0.1, 0xeafff0, 'glow', 0.003); S.pop()
    S.shutter(DX0, DX1, 4.5, 7.5)
    S.export('lot-stage1')


# --- the scenic shop: where flats are sawn, joined and painted ------------------------------------------------
def scenic():
    S = Hall(12); R = S.R; HW, D, H = 9.78, 12.2, 7.82; DX0, DX1 = -4.375, 0.625
    S.rest = 0.2; [S.bay(x, 5.2, z, 7.9, 0.72, 3.6, 0x4a5a66, 0.24) for x in (-7.2, -2.4, 2.4, 7.2) for z in (-3.0, -7.4)]; S.lamps += [(x, 6.6, -9.3, 0.5, 3.4, True) for x in (-1.0, 3.0, 7.0)]
    spots = [(R.uniform(1, 9), R.uniform(-11.5, -7.5), R.uniform(0.02, 0.09) * R.choice((1, 1, 1, 2)), R.choice((0x5f86a8, 0xd9b26a, 0x7a9a62, 0xe6dfd0, 0x9c4a3a))) for _ in range(150)]
    S.floor(-HW, HW, -D, -0.32, lambda x, y, z: mix(0x8d8a83, 0x9b978f, 0.5 + 0.5 * math.sin(x * 1.3 + z * 0.8)), 0.4); [S.spill(*q) for q in spots]; S.walls(HW, D, H, steel, 1.2, [(DX0 - 0.1, DX1 + 0.1, 0, 4.6)], (1.2, 1.7)); S.deck(HW, D, H, (0xb9bdbb, 0xb1b5b3), 8, 6)
    for z in (-1.2, -4.4, -7.6, -10.8):
        for y in (6.6, 7.7): S.box(0, y, z, 2 * HW, 0.12, 0.12, 0x7f4a35)
        for i in range(10): x = -HW + i * HW / 5; S.rod((x, 7.7, z), (x + HW / 10, 6.7, z), 0.03, 0x7f4a35, 'satin', 4); S.rod((x + HW / 10, 6.7, z), (x + HW / 5, 7.7, z), 0.03, 0x7f4a35, 'satin', 4)
    # the paint frame along the back: a cloth 9 x 5 of hills and sky, laid on in fields, its right third only drawn; before it the bridge's rail and buckets
    PX0, PX1, PZ = -0.2, 9.2, -11.55; E9 = 6.3   # (E9: as far as it is laid on)
    S.sheet(PX0, PX1, 0.55, 5.75, PZ, 0xe9e2cf, 12, 6, 'baked'); S.sheet(PX0, E9, 0.55, 5.75, PZ + 0.004, lambda x, y, z: mix(0xf3d3a0, 0x6f9fce, max(0, min(1, (y - 2.6) / 2.6))), 12, 14, 'baked')
    hills = ((lambda x: 2.95 + 0.42 * math.sin(x * 0.9) + 0.12 * math.sin(x * 2.9), 0x8fa6b4, 0x7f97a6), (lambda x: 2.2 + 0.32 * math.sin(x * 1.3 + 2) + 0.07 * math.sin(x * 4.3), 0x5b7c5e, 0x7b9a6f), (lambda x: 1.35 + 0.14 * math.sin(x * 2.1), 0x6d8a4c, 0x93a95a))
    for i, (h, c1, c2) in enumerate(hills):
        S.ridge(PX0, E9 - 0.5 * i, 0.55, h, PZ + 0.008 + 0.004 * i, lambda x, y, z, c1=c1, c2=c2: mix(c2, c1, min(1, max(0, (y - 0.55) / 1.6))), 70, 'baked')
        S.put([(x, h(x) + q, PZ + 0.02) for x in [E9 - 0.5 * i + 0.06 * k for k in range(int((PX1 - E9 + 0.5 * i) / 0.06))] for q in (-0.012, 0.012)], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(int((PX1 - E9 + 0.5 * i) / 0.06) - 1)], 0x5d5850)
    [S.box(x, 0.4, PZ - 0.06, 0.09, 5.5, 0.09, PINE) for x in (PX0, 3.0, 6.1, PX1)]; [S.box((PX0 + PX1) / 2, y, PZ - 0.03, PX1 - PX0 + 0.1, 0.1, 0.09, PINE) for y in (0.44, 5.74)]; [S.rod((x, 5.8, PZ), (x, 7.6, PZ), 0.012, STEEL) for x in (0.5, 4.5, 8.5)]
    S.ladder(4.9, -10.6, 0.1, 2.7); S.push(2.4, 0, -10.6); S.box(0, 0.62, 0, 1.2, 0.04, 0.55, PLY); [S.box(a * 0.55, 0.08, b * 0.22, 0.04, 0.55, 0.04, PINE) for a in (-1, 1) for b in (-1, 1)]; S.box(0, 0.16, 0, 1.12, 0.03, 0.5, PLY); [S.turn([(0.045, 0), (0.045, 0.03)], BLACK, 'satin', a * 0.5, 0.03, b * 0.2, 8) for a in (-1, 1) for b in (-1, 1)]
    for k in range(10): S.can(-0.45 + 0.22 * (k % 5), 0.66 if k < 5 else 0.19, -0.1 + 0.18 * (k % 2), (0x6f9fce, 0xf3d3a0, 0x7f97a6, 0x5b7c5e, 0x6d8a4c)[k % 5], lid=k > 4)
    S.pop()
    for x, z, c in ((6.7, -10.3, 0xe6dfd0), (7.3, -10.0, 0x6f9fce), (3.7, -10.2, 0x5b7c5e)): S.turn([(0.13, 0), (0.16, 0.3), (0.165, 0.3), (0.14, 0.27)], 0xe8e8e4, 'satin', x, 0, z, 16, close=False); S.turn([(0.15, 0.25), (0.001, 0.25)], c, 'satin', x, 0, z, 14, close=False); S.rod((x, 0.2, z), (x + 0.12, 1.2, z - 0.1), 0.013, PINE, 'matte', 6)
    # the paint kitchen on the right wall: a sink, shelves of cans with their colour on the lid, brushes hung in a row
    S.push(HW - 0.3, 0, -6.0, ry=-PI / 2)
    for r in range(4): S.box(0, 0.9 + r * 0.42, 0, 3.2, 0.03, 0.34, PINE); [S.can(-1.5 + 0.2 * k, 0.93 + r * 0.42, R.uniform(-0.03, 0.05), R.choice((0x5f86a8, 0xd9b26a, 0x7a9a62, 0xe6dfd0, 0x9c4a3a, 0x3c4046, 0xc77a3a, 0x7a4a6a))) for k in range(16) if R.random() < 0.9]
    [S.box(q, 0.0, 0, 0.05, 2.6, 0.34, PINE) for q in (-1.62, 0, 1.62)]; S.box(0, 0.0, 0.0, 3.2, 0.08, 0.34, PINE); [S.turn([(0.15, 0), (0.15, 0.36), (0.14, 0.37)], (0xe8e8e4, 0x3a5f7a)[k % 2], 'satin', -1.3 + 0.37 * k, 0.08, 0.02, 14) for k in range(8)]
    S.box(2.6, 0, 0.1, 1.3, 0.86, 0.6, 0x9aa3a8, 'satin'); S.box(2.6, 0.87, 0.1, 1.34, 0.03, 0.64, STEEL, 'metal'); S.box(2.6, 0.9, 0.12, 1.0, 0.004, 0.42, 0x4b5358); S.rope([(2.6, 0.9, -0.14), (2.6, 1.25, -0.14), (2.6, 1.3, -0.02), (2.6, 1.2, 0.06)], 0.014, STEEL, 'metal', 6); [S.rod((2.1 + k * 0.11, 1.75, -0.2), (2.1 + k * 0.11, 1.5, -0.2), 0.01, PINE, 'matte', 5) or S.box(2.1 + k * 0.11, 1.38, -0.2, 0.07, 0.12, 0.03, (0x2a2622, 0xc9b28a)[k % 2]) for k in range(9)]; S.box(2.55, 1.76, -0.22, 1.2, 0.05, 0.03, PINE); S.pop()
    # --- the carpenters' side: the panel saw on the left wall, the table saw with its run-off table, band saw, mitre bench, the rack of timber
    S.push(-HW + 0.42, 0, -8.7, ry=PI / 2); [S.rod((x, 0.0, 0.35), (x, 2.3, -0.2), 0.03, 0x3a6ea5, 'satin', 6) for x in (-1.7, 0, 1.7)]; [S.rod((-1.7, y, 0.36 - y * 0.24), (1.7, y, 0.36 - y * 0.24), 0.025, 0x3a6ea5, 'satin', 6) for y in (0.42, 1.1, 2.25)]; [S.turn([(0.05, -0.02), (0.05, 0.02)], BLACK, 'satin', -1.5 + 0.5 * k, 0.5, 0.32, 10) for k in range(7)]
    S.push(0.2, 0.47, 0.29, 0, -0.235); S.box(0, 0, 0, 2.44, 1.22, 0.018, PLY); S.box(0.35, 0, 0.012, 0.006, 1.22, 0.004, 0x4a3826); S.pop(); [S.rod((0.4 + q * 0.12, 0.35, 0.36), (0.4 + q * 0.12, 2.45, -0.14), 0.022, STEEL, 'metal', 6) for q in (-1, 1)]; S.box(0.55, 1.35, 0.16, 0.36, 0.3, 0.24, 0x24272c, 'satin', b=0.03, rx=-0.235); S.pop()
    S.push(-5.0, 0, -6.4); S.box(0, 0, 0, 0.62, 0.62, 0.62, 0x3c4a45, 'satin', b=0.01); S.box(0, 0.8, 0, 1.1, 0.045, 0.75, STEEL, 'metal'); S.box(0, 0.62, 0, 0.8, 0.2, 0.66, 0x3c4a45, 'satin'); S.box(0.95, 0.81, 0, 0.8, 0.03, 0.75, PLY, 'satin'); S.box(1.2, 0, 0.3, 0.05, 0.81, 0.05, DARK); S.box(1.2, 0, -0.3, 0.05, 0.81, 0.05, DARK); S.box(0.42, 0.845, 0, 0.05, 0.07, 0.86, 0xd9902f, 'satin'); S.push(0, 0.845, 0.02, 0, 0, PI / 2); S.turn([(0.11, -0.0015), (0.11, 0.0015)], 0xd5dade, 'metal', n=24); S.pop(); S.box(0, 0.98, -0.02, 0.06, 0.05, 0.36, YEL, 'satin', b=0.01); S.box(0, 0.35, 0.33, 0.16, 0.12, 0.05, RED, 'satin'); S.pop()
    S.trestle(-5.0, -7.75, 0, 1.8, 1.4, 0.84); S.box(-5.2, 0.85, -7.7, 1.2, 0.02, 0.6, PLY, ry=0.1)
    S.push(-7.9, 0, -4.6, 0.6); S.box(0, 0, 0, 0.6, 0.5, 0.5, 0x3c4a45, 'satin', b=0.01); S.box(-0.22, 0.5, 0, 0.14, 1.35, 0.3, 0x3c4a45, 'satin', b=0.01); S.box(0.02, 0.92, 0.02, 0.62, 0.035, 0.52, STEEL, 'metal'); [S.push(0.02, y, 0, 0, PI / 2) or S.turn([(0.27, -0.08), (0.28, -0.07), (0.28, 0.07), (0.27, 0.08)], 0x3c4a45, 'satin', n=22) or S.pop() for y in (0.66, 1.66)]; S.box(0.28, 0.95, 0, 0.012, 0.45, 0.004, 0xd5dade, 'metal'); S.pop()
    S.push(-6.9, 0, -0.85, PI); S.box(0, 0.84, 0, 4.4, 0.06, 0.75, OAK, 'satin'); [S.box(x, 0, 0, 0.09, 0.84, 0.66, PINE) for x in (-2.1, -0.7, 0.7, 2.1)]; S.box(0, 0.25, 0, 4.2, 0.03, 0.66, PLY); S.box(-0.6, 0.9, 0, 0.5, 0.08, 0.45, STEEL, 'metal'); S.push(-0.6, 1.17, 0.0, 0.0, 0, PI / 2); S.turn([(0.15, -0.012), (0.15, 0.012)], YEL, 'satin', n=20); S.pop(); S.box(-0.48, 1.16, -0.08, 0.2, 0.13, 0.13, DARK, 'satin', b=0.03)
    S.box(-1.55, 0.9, 0.2, 0.14, 0.13, 0.26, 0x3a6ea5, 'satin', b=0.01); [S.case(-1.6 + 0.75 * k, 0.28, 0, 0, 0.5, 0.26, 0.4, (0xd19a35, 0x2f6d70, 0x9c3b2e)[k % 3]) for k in range(5)]; S.box(1.0, 1.35, -0.33, 2.2, 1.0, 0.02, KRAFT)
    for k in range(9): x = 0.05 + 0.23 * k; S.box(x, 1.62, -0.31, 0.03, 0.26, 0.02, (PINE, RED, 0x3a6ea5)[k % 3]); S.box(x, 1.88, -0.31, 0.03 if k % 2 else 0.12, 0.2 if k % 2 else 0.05, 0.02, STEEL, 'metal')
    S.pop()
    S.push(-HW + 0.5, 0, -3.1, PI / 2)   # (the timber on arms, by the door)
    for x in (-1.5, 0, 1.5): S.box(x, 0, -0.2, 0.1, 3.0, 0.1, 0x3a6ea5, 'satin'); [S.box(x, 0.4 + r * 0.6, 0.1, 0.07, 0.07, 0.6, 0x3a6ea5, 'satin') for r in range(5)]
    for r in range(5): [S.box(R.uniform(-0.2, 0.2), 0.47 + r * 0.6 + 0.046 * (i // 5), -0.1 + 0.1 * (i % 5), 4.0, 0.044, 0.092, mix(PINE, 0xe6c896, R.random() * 0.6)) for i in range(R.randrange(5, 12))]
    S.pop()
    # the pipe that carries off the dust: a trunk under the trusses, a drop to every saw
    S.rod((-8.6, 5.9, -9.2), (-3.4, 5.9, -9.2), 0.15, 0xb9bfc4, 'metal', 14); S.rod((-5.0, 5.9, -9.2), (-5.0, 5.9, -6.9), 0.1, 0xb9bfc4, 'metal', 12); S.rod((-5.0, 5.9, -6.9), (-5.0, 1.7, -6.9), 0.08, 0xb9bfc4, 'metal', 12); S.turn([(0.26, 1.55), (0.08, 1.75)], 0xb9bfc4, 'metal', -5.0, 0, -6.9, 14, close=False); S.rod((-8.6, 5.9, -9.2), (-8.6, 2.7, -9.2), 0.1, 0xb9bfc4, 'metal', 12); S.push(-3.1, 0, -11.3); [S.box(a * 0.4, 0, b * 0.4, 0.06, 2.0, 0.06, IRON) for a in (-1, 1) for b in (-1, 1)]; S.turn([(0.16, 1.1), (0.55, 2.4), (0.55, 4.2), (0.2, 4.5), (0.2, 5.9)], 0xb9bfc4, 'metal', n=20); S.turn([(0.3, 0), (0.3, 0.9), (0.18, 1.1)], 0x3a5f7a, 'satin', n=16); S.pop(); S.rod((-3.4, 5.9, -9.2), (-3.1, 5.9, -11.3), 0.15, 0xb9bfc4, 'metal', 14)
    # in the middle a brick front being joined on the low table, a column and a stone lion's plinth cast in foam, flats in the dock by the door
    S.push(-1.4, 0, -5.4, 0.05); [S.box(x, 0, z, 0.08, 0.42, 0.08, PINE) for x in (-1.7, 0, 1.7) for z in (-1.0, 1.0)]; S.box(0, 0.42, 0, 3.7, 0.05, 2.4, PLY); S.push(0, 0.47, 0, 0, -PI / 2); S.push(0, -1.1, 0.075); S.flat(-1.6, 1.6, 2.2, 0, 0x8a4a3a, holes=[(-0.45, 0.45, 0.7, 1.9)]); [S.box(-1.6 + 0.115 + 0.23 * c + 0.115 * (r % 2), 0.02 + r * 0.09, 0.006, 0.2, 0.075, 0.012, mix(0x9c4f3c, 0x7a3a2c, R.random())) for r in range(24) for c in range(13) if not (-0.55 < -1.6 + 0.115 + 0.23 * c + 0.115 * (r % 2) < 0.55 and 0.6 < 0.02 + r * 0.09 < 1.95) and (c < 9 or r < 9)]; S.pop(); S.pop(); S.pop()
    for x, z, h, c in ((2.6, -3.4, 2.7, 0xefece4), (3.6, -3.1, 1.5, 0xe4dfd2)): S.box(x, 0, z, 0.62, 0.14, 0.62, c); S.turn([(0.28, 0.14), (0.29, 0.2), (0.23, 0.26), (0.21, h - 0.24), (0.25, h - 0.18), (0.29, h - 0.1)], c, 'matte', x, 0, z, 26); S.box(x, h - 0.1, z, 0.62, 0.1, 0.62, c)
    S.push(8.3, 0, -1.15, PI); S.leaning(0, 0, 0, [(1.2, 3.6, 0x5d7186, False), (1.2, 3.6, PLY, True), (1.2, 3.0, 0xcfc6b2, False)]); S.leaning(1.5, 0, 0, [(1.2, 3.6, PLY, True), (1.2, 3.0, 0x2f5a4a, False), (1.2, 3.6, PLY, True)]); S.leaning(3.2, 0, 0, [(1.6, 2.4, 0x8a4a3a, False), (1.6, 2.4, PLY, True)]); S.pop(); S.trestle(6.2, -4.6, 0.2, 2.0, 0.9); S.papers(6.0, 0.75, -4.6, 4); S.can(6.6, 0.75, -4.5, 0x9c4a3a); S.barrel(4.6, -1.0, 0x55606a); S.coil(-2.0, 0, -8.4, 0.24, 4, 0xc2571a); S.ladder(1.8, -7.6, 1.2, 2.1)
    S.shutter(DX0, DX1, 4.5, 4.6)
    S.export('lot-scenic')


# --- the prop store: racks to the roof with the things of a hundred films ---------------------------------------
def props():
    S = Hall(13); R = S.R; HW, D, H = 4.78, 9.72, 5.32
    S.rest = 0.22; [S.bay(x, 4.3, z, 5.3, 0.62, 2.7, 0x3c5548, 0.2) for x in (-1.0, 1.0) for z in (-2.0, -5.0, -8.0)]
    S.floor(-HW, HW, -D, -0.32, lambda x, y, z: mix(0x7f7b74, 0x8b8780, 0.5 + 0.5 * math.sin(x * 1.7 + z)), 0.35); S.walls(HW, D, H, steel, 1.2, [(-1.7, 1.7, 0, 3.4)], (1.2, 2.1)); S.deck(HW, D, H, (0xb9bdbb, 0xb1b5b3), 4, 5); [S.box(0, 5.05, z, 2 * HW, 0.2, 0.12, 0x7f4a35) for z in (-1.6, -4.0, -6.4, -8.8)]
    # each thing: its width, its height, how it is made (x, y, z its foot; facing +z)
    C = lambda *c: R.choice(c)
    def vase(x, y, z): a = R.uniform(0.8, 1.2); S.turn([(0.07 * a, 0), (0.13 * a, 0.14), (0.12 * a, 0.24), (0.05 * a, 0.33), (0.07 * a, 0.4)], C(TEAL, RUST, 0xe6dfd0, NAVY, MUST), 'satin', x, y, z, 16)
    def globe(x, y, z): S.turn([(0.1, 0), (0.1, 0.02), (0.02, 0.05), (0.02, 0.12)], WALNUT, 'satin', x, y, z, 14); S.turn([(0.15 * math.sin(PI * i / 8) + 0.001, 0.28 - 0.15 * math.cos(PI * i / 8)) for i in range(9)], [*lin(0x4f86a8)], 'satin', x, y, z, 18); S.box(x + 0.02, y + 0.26, z + 0.135, 0.12, 0.1, 0.03, 0xc9a86a, b=0.012)
    def tv(x, y, z): c = C(WALNUT, 0xc9c2b2, 0x9c3b2e); S.box(x, y + 0.04, z, 0.56, 0.42, 0.36, c, 'satin', b=0.02); S.box(x - 0.06, y + 0.1, z + 0.182, 0.36, 0.3, 0.012, 0x2b3a38, 'satin', b=0.005); [S.turn([(0.02, 0), (0.02, 0.02)], BRASS, 'metal', x + 0.2, y + 0.3 - q * 0.08, z + 0.18, 8) for q in range(2)]; S.rod((x, y + 0.46, z), (x - 0.18, y + 0.8, z), 0.005, STEEL, 'metal', 4); S.rod((x, y + 0.46, z), (x + 0.16, y + 0.82, z), 0.005, STEEL, 'metal', 4)
    def lamp(x, y, z): c = C(TEAL, RUST, BRASS, 0xe6dfd0); S.turn([(0.09, 0), (0.09, 0.02), (0.05, 0.05), (0.09, 0.18), (0.03, 0.32), (0.012, 0.42)], c, 'satin', x, y, z, 14); S.turn([(0.2, 0.4), (0.12, 0.66)], C(CREAM, 0xd8b98a, 0x9c5a4a), 'matte', x, y, z, 16, close=False); S.turn([(0.12, 0.66), (0.001, 0.661)], CREAM, 'matte', x, y, z, 12, close=False)
    def bag(x, y, z): c = C(0x7a4a2a, 0x3f5a45, 0x24344f, 0x9a6a3a); w = R.uniform(0.5, 0.7); S.box(x, y, z, w, 0.42, 0.2, c, 'satin', b=0.02); [S.box(x + q * w * 0.28, y, z, 0.035, 0.425, 0.21, mix(c, 0, 0.4), 'satin') for q in (-1, 1)]; S.box(x, y + 0.42, z, 0.14, 0.03, 0.03, DARK, 'satin'); [S.box(x + q * w * 0.28, y + 0.3, z + 0.106, 0.04, 0.05, 0.01, BRASS, 'metal') for q in (-1, 1)]
    def crate(x, y, z): w, h = R.uniform(0.5, 0.7), R.uniform(0.35, 0.5); c = mix(PINE, 0x8a6238, R.random()); [S.box(x, y + h * k / 4, z + q * 0.24, w, h / 4 - 0.012, 0.018, c) for k in range(4) for q in (-1, 1)]; [S.box(x + q * (w / 2 - 0.01), y + h * k / 4, z, 0.018, h / 4 - 0.012, 0.47, c) for k in range(4) for q in (-1, 1)]; [S.box(x + a * (w / 2 - 0.04), y, z + 0.255, 0.06, h, 0.016, mix(c, 0, 0.15)) for a in (-1, 1)]; S.box(x, y + h - 0.06, z, w - 0.04, 0.04, 0.45, 0xd8c79a)
    def radio(x, y, z): c = C(WALNUT, 0xb0502f, 0xd8cdb5); S.box(x, y, z, 0.42, 0.28, 0.2, c, 'satin', b=0.025); S.box(x - 0.07, y + 0.05, z + 0.1, 0.22, 0.18, 0.01, 0xcab98f); [S.box(x - 0.16 + 0.045 * k, y + 0.05, z + 0.108, 0.01, 0.18, 0.004, mix(c, 0, 0.3)) for k in range(5)]; [S.push(x + 0.13, y + 0.1 + 0.1 * k, z + 0.1, 0, PI / 2) or S.turn([(0.025, 0), (0.02, 0.02)], BRASS, 'metal', n=10) or S.pop() for k in range(2)]
    def bust(x, y, z): c = C(0xeeeae0, 0x6f7a62, 0xc9a86a); S.turn([(0.1, 0), (0.1, 0.05), (0.05, 0.09), (0.05, 0.13)], c, 'matte', x, y, z, 14); S.turn([(0.06, 0.13), (0.17, 0.2), (0.16, 0.27), (0.06, 0.33), (0.055, 0.38), (0.085, 0.44), (0.09, 0.52), (0.06, 0.6), (0.001, 0.62)], c, 'matte', x, y, z, 16); S.box(x, y + 0.45, z + 0.085, 0.022, 0.06, 0.03, c, b=0.006)
    def clock(x, y, z): S.box(x, y, z, 0.3, 0.06, 0.14, WALNUT, 'satin'); S.push(x, y + 0.2, z - 0.05, 0, PI / 2); S.turn([(0.15, 0), (0.15, 0.1), (0.13, 0.11)], C(WALNUT, BRASS, RED), 'satin', n=20); S.turn([(0.128, 0.111), (0.001, 0.112)], WHITE, 'satin', n=18, close=False); S.pop(); S.box(x, y + 0.2, z + 0.065, 0.01, 0.1, 0.004, DARK); S.box(x + 0.035, y + 0.195, z + 0.065, 0.07, 0.01, 0.004, DARK)
    def guitar(x, y, z): S.push(x, y, z, 0, -0.18); c = C(0xc47a3a, 0x7a3020); [S.push(0, h, 0, 0, PI / 2) or S.turn([(r, -0.05), (r, 0.05)], c, 'satin', n=20) or S.pop() for h, r in ((0.2, 0.2), (0.42, 0.15))]; S.push(0, 0.33, 0.052, 0, PI / 2); S.turn([(0.05, 0), (0.001, 0.001)], BLACK, 'satin', n=12, close=False); S.pop(); S.box(0, 0.5, 0.045, 0.055, 0.5, 0.025, WALNUT, 'satin'); S.box(0, 1.0, 0.04, 0.08, 0.14, 0.02, DARK, 'satin'); S.pop()
    def plant(x, y, z): S.plant(x, z, 0.95, C(TEAL, RUST, MUST), y)
    def phone(x, y, z): S.phone(x - 0.1, y, z, 0.1, C(DARK, RED, 0xe6dfd0)); S.phone(x + 0.16, y, z, -0.1, C(DARK, GREEN, 0xe6dfd0))
    def type9(x, y, z): S.writer(x, y, z, 0, C(TEAL, DARK, 0xb0502f, GREY))
    def helm(x, y, z): c = C(STEEL, BRASS); S.turn([(0.14, 0), (0.15, 0.12), (0.13, 0.24), (0.07, 0.31), (0.001, 0.33)], c, 'metal', x, y, z, 16); S.box(x, y + 0.12, z + 0.135, 0.18, 0.03, 0.03, BLACK); S.box(x, y + 0.28, z, 0.02, 0.1, 0.26, RED, b=0.008)
    def books(x, y, z): w = 0.5; S.push(x, 0, z); Room.books(S, y, w, 0.34, 0.3, 0); S.pop()
    small = ((0.36, vase), (0.36, globe), (0.46, lamp), (0.46, radio), (0.42, bust), (0.38, clock), (0.6, phone), (0.44, type9), (0.36, helm), (0.56, books)); big = ((0.66, tv), (0.76, bag), (0.78, crate), (0.46, guitar), (0.7, plant))
    def rack(x, z, ry, n=3, tops=(0.12, 1.42, 2.72), two=False):
        w, d = 2.7, 0.95; S.push(x, 0, z, ry)
        for i in range(n + 1):
            X = (i - n / 2) * w; [S.box(X, 0, q * (d / 2 - 0.04), 0.09, 3.6, 0.07, 0x2f5f9a, 'satin') for q in (-1, 1)]; [S.rod((X, 0.3 + k * 0.6, -d / 2 + 0.04), (X, 0.9 + k * 0.6, d / 2 - 0.04) if k % 2 else (X, 0.3 + k * 0.6, d / 2 - 0.04), 0.014, 0x2f5f9a, 'satin', 4) for k in range(5)]
        for y in tops:
            for i in range(n): X = (i - (n - 1) / 2) * w; [S.box(X, y - 0.12, q * (d / 2 - 0.03), w - 0.09, 0.11, 0.05, 0xd0702a, 'satin') for q in (-1, 1)]; S.box(X, y - 0.012, 0, w - 0.09, 0.02, d - 0.05, PLY); S.box(X - 1.0, y - 0.105, d / 2 + 0.0, 0.22, 0.075, 0.006, PAPER)
            for side in ((1, -1) if two else (1,)):
                e = -n * w / 2 + 0.1
                while e < n * w / 2 - 0.5:
                    W9, f = R.choice(big if R.random() < 0.42 else small)
                    m = (e + W9 / 2 + n * w / 2) % w   # (none of them in an upright)
                    if m < W9 / 2 + 0.05 or m > w - W9 / 2 - 0.05: e += 0.08; continue
                    S.push(e + W9 / 2, 0, 0, 0 if side > 0 else PI); f(0, y + 0.008, 0.2 if two else 0.12); S.pop(); e += W9 + R.uniform(0.0, 0.1)
        S.pop()
    rack(-HW + 0.62, -5.2, PI / 2); rack(HW - 0.62, -5.2, -PI / 2); S.push(0, 0, 0); rack(0, -HW * 0 - 9.05, 0, 2); S.pop()
    # on the floor in the middle what is out for tomorrow: a settee, a hat stand, a gramophone on its table, a rolled carpet; the clerk's desk by the door
    S.sofa(-0.6, -6.6, 0, 1.9, 0x8a2f35); S.rug(-0.6, -5.4, 2.0, 1.2, 0x5b2f45, CREAM); S.turn([(0.2, 0), (0.2, 0.03), (0.025, 0.06), (0.02, 1.7), (0.03, 1.75)], WALNUT, 'satin', 1.2, 0, -7.0, 14); [S.rod((1.2, 1.62, -7.0), (1.2 + 0.2 * math.cos(k * 1.57), 1.78, -7.0 + 0.2 * math.sin(k * 1.57)), 0.012, WALNUT, 'satin', 5) for k in range(4)]; S.turn([(0.17, 0), (0.1, 0.01), (0.09, 0.12), (0.001, 0.13)], 0x4a3a2a, 'matte', 1.2, 1.76, -7.0, 16)
    S.box(1.0, 0.0, -4.7, 0.55, 0.6, 0.55, WALNUT, 'satin', b=0.01); S.box(1.0, 0.6, -4.7, 0.42, 0.14, 0.42, OAK, 'satin', b=0.01); S.turn([(0.15, 0), (0.15, 0.008)], BLACK, 'satin', 1.0, 0.745, -4.66, 20); S.push(0.98, 0.95, -4.86, 0, 0.9); S.turn([(0.02, -0.15), (0.04, 0.05), (0.1, 0.22), (0.26, 0.38)], BRASS, 'metal', n=18, close=False); S.turn([(0.255, 0.378), (0.095, 0.22), (0.035, 0.05)], mix(BRASS, 0, 0.35), 'metal', n=18, close=False); S.pop()
    S.push(2.75, 0, -1.35, PI); S.desk(0, 0, 0, 1.4, 0.7, OAK); S.lamp(-0.5, 0.74, 0, GREEN); S.papers(0.05, 0.74, 0.05, 4); S.phone(0.5, 0.74, 0, 0.1); S.pop(); S.swivel(2.75, -2.05, 0, TEAL); [S.cabinet(-2.3 - k * 0.5, -0.8, PI, 4, (GREY, 0x7a8a7c)[k % 2]) for k in range(3)]
    for x, z in ((0, -3.4), (0, -7.6)):   # (chandeliers hung from the beams)
        S.rod((x, 4.0, z), (x, 5.1, z), 0.01, BRASS); S.turn([(0.03, 3.65), (0.08, 3.75), (0.03, 3.9), (0.02, 4.0)], BRASS, 'metal', x, 0, z, 12)
        for k in range(6): a = k * PI / 3; P = [(x + r * math.cos(a), y, z + r * math.sin(a)) for r, y in ((0.04, 3.75), (0.2, 3.66), (0.36, 3.72), (0.4, 3.84))]; S.rope(P, 0.01, BRASS, 'metal', 5); S.turn([(0.03, 0), (0.012, 0.01), (0.012, 0.09)], CREAM, 'satin', P[-1][0], 3.84, P[-1][2], 8)
    S.shutter(-1.625, 1.625, 3.2, 3.3); S.export('lot-props')


ALL = {f.__name__: f for f in (stage1, scenic, props)}
if __name__ == '__main__':
    for n in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ALL: ALL[n]()
