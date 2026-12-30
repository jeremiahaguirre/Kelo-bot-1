"""The studio lot's working buildings, furnished for what they are (js/lastudiolot.js LA_HOUSES). PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_lot.py -- stage1|scenic|props ...
Metres, y up, the origin on the floor in the middle of the front, the room at -z, x to the right as one looks out. The shell is the building's (laShopShell).
Real sizes: flat 1.2 wide, stair 180 / 270, scaffold 2.5 x 1.3 with lifts of 2.0, table saw 860 high, panel saw 3.4 x 2.2, pallet rack 2.7 x 1.0 with its first beam at 1.4 (est.), workbench 900."""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lot_lib import *
from set_street import Street
from mathutils import Matrix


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
    S.floor(-HW, HW, -D, -0.32, None)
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
    # (tape: where the set's walls will stand, marks for its doors, the way kept free; paint and dust under the hands that work)
    S.tape([(-6.6, -21.7), (-6.6, -12.9), (7.0, -12.9), (7.0, -21.0)], 0xe8e4da); [S.tape([(x - 0.18, z), (x + 0.18, z)], c) or S.tape([(x, z - 0.18), (x, z + 0.18)], c) for x, z, c in ((-2.0, -14.2, 0xd9482f), (1.6, -14.6, 0x2f6fb0), (4.4, -13.9, 0xd9482f), (0.2, -16.0, YEL))]; [S.tape([(x, -0.9), (x, -9.4)], YEL, 0.08) for x in (-0.4, 3.0)]
    S.dust(-9.6, -8.6, 2.0, 1.4, (0x2f5a4a, 0xe9e2d0, 0x9c3b2e, 0xcfc6b2), 70, 6); S.dust(10.8, -12.4, 1.2, 1.7, (0xd2b27c, 0xc39d64, 0xdcc292), 110, 7)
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
    S.floor(-HW, HW, -D, -0.32, None, 0.4); [S.spill(*q) for q in spots]; S.walls(HW, D, H, steel, 1.2, [(DX0 - 0.1, DX1 + 0.1, 0, 4.6)], (1.2, 1.7)); S.deck(HW, D, H, (0xb9bdbb, 0xb1b5b3), 8, 6)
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
    S.push(-0.6, 0, -6.1, -0.12); MO = 0xcdc4b2   # (on its foot, braced: its left two thirds have their bricks, set in pale mortar, the rest is still bare ply with the courses drawn on)
    S.flat(-1.7, 0.6, 2.6, 0, MO, holes=[(-1.15, -0.25, 0.75, 1.95)]); S.flat(0.6, 1.7, 2.6, 0, PLY); [S.brace(x, -0.06, 2.1, 1.2) for x in (-1.3, 0.2, 1.4)]
    for r in range(29):
        for c in range(11):
            x = -1.7 + 0.115 + 0.225 * c - 0.1125 * (r % 2); y = 0.012 + r * 0.089; a9, b9 = max(-1.7, x - 0.105), min(0.6 + 0.12 * ((r * 7) % 5), x + 0.105)
            if b9 - a9 > 0.03 and not (y + 0.078 > 0.75 and y < 1.95 and b9 > -1.2 and a9 < -0.2) and not (r > 25 and c > 7): S.box((a9 + b9) / 2, y, 0.007, b9 - a9, 0.074, 0.014, mix(mix(0xa8573f, 0x7a3a2c, R.random()), 0x5a4038, 0.25 * (R.random() > 0.8)))
    S.pane(-1.15, -0.25, 0.75, 1.95, -0.02, 0xe6e2d8, (2, 3)); S.box(-0.7, 0.67, 0.03, 1.08, 0.08, 0.1, 0xd8d0c0, 'satin'); [S.box(1.15, 0.3 + 0.178 * k, 0.001, 1.08, 0.004, 0.002, 0x6d747b) for k in range(13)]; S.pop()
    S.box(1.5, 0, -5.1, 0.9, 0.42, 0.6, PLY); [S.box(1.2 + 0.23 * (k % 3), 0.42 + 0.03 * (k // 6), -5.24 + 0.11 * (k // 3 % 2), 0.21, 0.028, 0.075, mix(0xa8573f, 0x7a3a2c, R.random()), ry=0.04 * (k % 3)) for k in range(15)]; S.can(1.74, 0.42, -4.95, MO, 0.1, 0.2, False); S.rod((1.74, 0.5, -4.95), (1.82, 0.78, -4.93), 0.01, PINE, 'matte', 5)
    S.dust(-6.8, -5.4, 1.3, 1.6, (0xd2b27c, 0xc39d64, 0xdcc292), 120, 4); S.dust(-5.0, -7.2, 1.5, 1.2, (0xd2b27c, 0xc39d64, 0xdcc292), 110, 5)
    for x, z, h, c in ((2.6, -3.4, 2.7, 0xefece4), (3.6, -3.1, 1.5, 0xe4dfd2)): S.box(x, 0, z, 0.62, 0.14, 0.62, c); S.turn([(0.28, 0.14), (0.29, 0.2), (0.23, 0.26), (0.21, h - 0.24), (0.25, h - 0.18), (0.29, h - 0.1)], c, 'matte', x, 0, z, 26); S.box(x, h - 0.1, z, 0.62, 0.1, 0.62, c)
    S.push(8.3, 0, -1.15, PI); S.leaning(0, 0, 0, [(1.2, 3.6, 0x5d7186, False), (1.2, 3.6, PLY, True), (1.2, 3.0, 0xcfc6b2, False)]); S.leaning(1.5, 0, 0, [(1.2, 3.6, PLY, True), (1.2, 3.0, 0x2f5a4a, False), (1.2, 3.6, PLY, True)]); S.leaning(3.2, 0, 0, [(1.6, 2.4, 0x8a4a3a, False), (1.6, 2.4, PLY, True)]); S.pop(); S.trestle(6.2, -4.6, 0.2, 2.0, 0.9); S.papers(6.0, 0.75, -4.6, 4); S.can(6.6, 0.75, -4.5, 0x9c4a3a); S.barrel(4.6, -1.0, 0x55606a); S.coil(-2.0, 0, -8.4, 0.24, 4, 0xc2571a); S.ladder(1.8, -7.6, 1.2, 2.1)
    S.shutter(DX0, DX1, 4.5, 4.6)
    S.export('lot-scenic')


# --- the prop store: racks to the roof with the things of a hundred films ---------------------------------------
def props():
    S = Hall(13); R = S.R; HW, D, H = 4.78, 9.72, 5.32
    S.rest = 0.22; [S.bay(x, 4.3, z, 5.3, 0.62, 2.7, 0x3c5548, 0.2) for x in (-1.0, 1.0) for z in (-2.0, -5.0, -8.0)]
    S.floor(-HW, HW, -D, -0.32, None, 0.35); S.walls(HW, D, H, steel, 1.2, [(-1.7, 1.7, 0, 3.4)], (1.2, 2.1)); S.deck(HW, D, H, (0xb9bdbb, 0xb1b5b3), 4, 5); [S.box(0, 5.05, z, 2 * HW, 0.2, 0.12, 0x7f4a35) for z in (-1.6, -4.0, -6.4, -8.8)]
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


# --- Stage 3: the green stage ----------------------------------------------------------------------------------
def panel9(S, at, a, b, y0, y1, i, j):
    """a new stage: dark perforated sound panels in thin metal joints"""
    e = 0.02; m = (y0 + y1) / 2
    for p, q in ((y0, m), (m, y1)): vs = [at(u, v, o) for u, v, o in ((a + e, p + e, 0.03), (b - e, p + e, 0.03), (b - e, q - e, 0.03), (a + e, q - e, 0.03), (a + 0.09, p + 0.09, 0.075), (b - 0.09, p + 0.09, 0.075), (b - 0.09, q - 0.09, 0.075), (a + 0.09, q - 0.09, 0.075))]; S.put(vs, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], (0x4a5560, 0x434e59, 0x515c67)[(i * 2 + j) % 3])
    S.quad(at(a - 0.02, y0, 0.05), at(a + 0.02, y0, 0.05), at(a + 0.02, y1, 0.05), at(a - 0.02, y1, 0.05), 0x8d969d)
def screen(S, x, y, z, w, h, ry, pic, foot=True):
    """a monitor on its stand"""
    S.push(x, y, z, ry); foot and (S.box(0, 0, 0, w * 0.4, 0.015, 0.18, DARK, b=0.004), S.box(0, 0.01, -0.03, 0.05, 0.13, 0.03, DARK)); y0 = 0.1 if foot else 0; S.box(0, y0, 0, w, h, 0.035, BLACK, b=0.006); S.push(0, y0 + 0.015, 0.019); pic(w - 0.03, h - 0.03); S.pop(); S.pop()
def stage3():
    S = Hall(31); R = S.R; HW, D, H = 16.0, 37.4, 12.18; DX0, DX1 = -2.19, 4.69; KEY = 0x2fae49
    S.rest = 0.15; [S.bay(x, 8.8, z, 10.5, 0.7, 5.2, 0x9aa2a8) for x in (-12.5, 12.5) for z in (-5, -14, -23, -32)]; S.bay(-4.5, 8.8, -7, 10.5, 0.7, 5.2, 0x9aa2a8); S.bay(4.5, 8.8, -7, 10.5, 0.7, 5.2, 0x9aa2a8)
    S.floor(-HW, HW, -D, -0.32, None); S.walls(HW, D, H, panel9, 1.2, [(DX0 - 0.1, DX1 + 0.1, 0, 7.55), (-5.75, -4.25, 0, 2.45)]); S.deck(HW, D, H, (0x4d545b, 0x474e55))
    for t in range(7):
        z = -2.8 - t * 5.3; [S.box(0, y, z, 2 * HW, 0.14, 0.16, 0x8a939a) for y in (10.6, 11.9)]
        for i in range(12): x = -HW + i * HW / 6; S.rod((x, 11.9, z), (x + HW / 12, 10.7, z), 0.04, 0x8a939a, 'satin', 4); S.rod((x + HW / 12, 10.7, z), (x + HW / 6, 11.9, z), 0.04, 0x8a939a, 'satin', 4)
    for x in (-10, -5, 0, 5, 10): S.rod((x, 10.45, -1.5), (x, 10.45, -36), 0.03, 0x8a939a, 'satin', 5)
    # the cyclorama: floor, cove and wall one smooth green, three sides; its back is ply on ribs
    X0, X1, ZB, ZF, CH, r = -8.2, 9.8, -33.0, -17.5, 7.0, 1.3
    prof = [(ZF, 0.02)] + [(ZF + (ZB + r - ZF) * k / 12, 0.02) for k in range(1, 13)] + [(ZB + r - r * math.sin(a), 0.02 + r - r * math.cos(a)) for a in [PI / 2 * k / 7 for k in range(1, 8)]] + [(ZB, r + (CH - r) * k / 6) for k in range(1, 7)]
    nx = 20; S.put([(X0 + (X1 - X0) * i / nx, y, z) for z, y in prof for i in range(nx + 1)], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(len(prof) - 1) for i in range(nx)], KEY, 'baked', True)
    for s, X in ((1, X0), (-1, X1)):
        side = [(X + s * r - s * r * math.sin(a), 0.02 + r - r * math.cos(a)) for a in [PI / 2 * k / 7 for k in range(8)]] + [(X, r + (CH - r) * k / 6) for k in range(1, 7)]; nz = 14; F = [(j * (nz + 1) + i, j * (nz + 1) + i + 1, (j + 1) * (nz + 1) + i + 1, (j + 1) * (nz + 1) + i) for j in range(len(side) - 1) for i in range(nz)]
        S.put([(x, y, ZF + (ZB - ZF) * i / nz) for x, y in side for i in range(nz + 1)], F if s > 0 else [f[::-1] for f in F], KEY, 'baked', True)
        for k in range(8): z = ZF - 0.1 - k * 2.15; S.box(X - s * 0.35, 0, z, 0.6, CH, 0.05, PLY)
        S.push(X - s * 0.05, 0, 0); S.quad(*[(0, y, z) for y, z in (((0, ZF), (0, ZB), (CH, ZB), (CH, ZF)) if s < 0 else ((0, ZB), (0, ZF), (CH, ZF), (CH, ZB)))], PLY); S.pop()
    S.box((X0 + X1) / 2, CH, ZB, X1 - X0, 0.05, 0.1, PINE); [S.box(X, CH, (ZB + ZF) / 2, 0.1, 0.05, ZF - ZB, PINE) for X in (X0, X1)]; S.box((X0 + X1) / 2, 0.012, ZF + 0.03, X1 - X0, 0.01, 0.07, WHITE)
    for i in range(6):
        for j in range(3): x, y = -6.0 + i * 2.7, 1.9 + j * 1.8; [S.box(x, y - h / 2, ZB + 0.012, w, h, 0.006, 0x1d7a31) for w, h in ((0.26, 0.05), (0.05, 0.26))]
    # soft lamps over it in rows, their skirts white; strips of lamps for the wall
    for i in range(4):
        for j in range(3): x, z = -5.4 + i * 4.1, -19.6 - j * 4.6; S.rod((x, 9.3, z), (x, 10.4, z), 0.012, DARK, 'satin', 4); S.turn([(0.55, 8.2), (0.55, 9.1), (0.35, 9.3)], 0xdedad0, 'satin', x, 0, z, 16, close=False); S.turn([(0.001, 8.21), (0.54, 8.215)], 0xfff6e6, 'lit', x, 0, z, 16, close=False); S.lamps.append((x, 8.0, z, 0.42, 4.6, True))
    [S.box(-6.4 + i * 2.4, 7.9, -29.0, 2.0, 0.26, 0.3, DARK) or S.box(-6.4 + i * 2.4, 7.88, -29.05, 1.9, 0.02, 0.2, 0xfff6e6, 'lit') or S.rod((-6.4 + i * 2.4, 8.1, -29.0), (-6.4 + i * 2.4, 10.4, -29.0), 0.012, DARK, 'satin', 4) for i in range(7)]; S.lamps.append((0.8, 7.6, -28.6, 0.5, 5.0, False))
    # on it a slice of an airliner's cabin, open to the lens, on the frame that rocks it
    S.push(0.4, 1.15, -25.2); L, RR = 5.4, 1.95; n = 18; A = [PI + 0.36 - (PI - 0.39) * k / n for k in range(n + 1)]; ring = lambda rad, x: [(x, 1.1 + rad * math.sin(a), rad * math.cos(a)) for a in A]   # (from the floor at the far side over the top)
    for x in range(6): a, b = -L / 2 + x * L / 6, -L / 2 + (x + 1) * L / 6; S.put(ring(RR, a) + ring(RR, b), [(k, k + n + 1, k + n + 2, k + 1) for k in range(n)], 0xdfe3e6, 'satin', True); S.put(ring(RR - 0.11, a) + ring(RR - 0.11, b), [(k + 1, k + n + 2, k + n + 1, k) for k in range(n)], 0xf0ede6, 'satin', True)
    for x in (-L / 2, L / 2): P = ring(RR, x) + ring(RR - 0.11, x); f = [(k, k + 1, k + n + 2, k + n + 1) for k in range(n)]; S.both(P, f, 0xb8a06a)
    S.box(0, 0.36, -0.1, L, 0.1, 3.3, [0x5b6470, 0x39414d, 0x8a939a, 0x8a939a, 0x8a939a, 0x8a939a]); S.box(0, 0.46, 0.0, L - 0.02, 0.006, 0.5, 0x33507a)
    for i in range(6): x = -2.2 + i * 0.88; S.push(x, 1.28, -RR + 0.16); S.box(0, 0, 0, 0.3, 0.42, 0.03, WHITE, b=0.012); S.box(0, 0.05, 0.016, 0.2, 0.32, 0.008, 0x49c062, b=0.003); S.pop()
    S.box(0, 2.15, -1.1, L - 0.04, 0.36, 0.62, 0xe9e6de, 'satin', b=0.05); [S.box(-2.2 + i * 0.88, 2.17, -0.785, 0.02, 0.3, 0.012, GREY) for i in range(6)]
    for i in range(5):
        for z in (-1.35, -0.85, 0.75, 1.25): x = -2.05 + i * 0.86; S.box(x, 0.86, z, 0.46, 0.12, 0.44, 0x2b4a78, b=0.03); S.box(x - 0.24, 0.9, z, 0.1, 0.78, 0.43, 0x34568a, b=0.035, rz=0.14); S.box(x - 0.31, 1.52, z, 0.09, 0.2, 0.28, 0xe8e4d8, b=0.02, rz=0.14); [S.box(x + 0.02, 1.0, z + q * 0.24, 0.36, 0.05, 0.04, 0x9aa2a8, b=0.008) for q in (-1, 1)]; [S.box(x + q * 0.16, 0.46, z, 0.04, 0.4, 0.3, 0x9aa2a8) for q in (-1, 1)]
    for x in (-2.2, 0, 2.2): S.box(x, 0.02, 0, 0.16, 0.34, 3.0, YEL, 'satin')
    [S.box(0, 0.02, z, L, 0.2, 0.16, YEL, 'satin') for z in (-1.3, 1.3)]
    for x in (-2.0, 2.0):
        for z in (-1.2, 1.2): S.turn([(0.3, -1.12), (0.3, -1.08), (0.12, -1.06), (0.12, -0.5), (0.07, -0.5), (0.07, 0.02)], (0x6d747b), 'metal', x, 0, z, 14)
    S.pop(); S.box(4.6, 0, -24.4, 1.4, 0.5, 1.2, 0x5b6470); S.box(4.4, 0.5, -24.4, 1.0, 0.45, 1.2, 0x5b6470); S.box(4.2, 0.95, -24.4, 0.62, 0.5, 1.2, 0x5b6470)   # (steps up to it)
    # the wind machine, the crane with the camera on its track, the lamps before the green
    S.push(-4.9, 0, -20.6, 0.95); [S.rod((a * 0.45, 0.05, b * 0.4), (a * 0.3, 0.6, 0), 0.03, YEL, 'satin', 6) for a in (-1, 1) for b in (-1, 1)]; S.push(0, 1.35, 0, 0, PI / 2); S.turn([(0.78, -0.22), (0.82, 0), (0.78, 0.22)], 0x3a4046, 'satin', n=24, close=False); S.turn([(0.76, 0.22), (0.8, 0), (0.76, -0.22)], 0x24282d, 'satin', n=24, close=False); S.turn([(0.16, -0.2), (0.16, 0.12), (0.05, 0.2)], RED, 'satin', n=14); S.pop()
    [S.push(0, 1.35, 0, 0, 0, k * PI / 3) or S.box(0, 0.12, 0, 0.17, 0.6, 0.02, 0xc9ced2, ry=0.5) or S.pop() for k in range(6)]; [S.push(0, 1.35, 0.2, 0, 0, k * PI / 8) or S.rod((-0.78, 0, 0), (0.78, 0, 0), 0.006, STEEL, 'metal', 4) or S.pop() for k in range(8)]; S.pop()
    TX, TZ = 3.6, -12.6; [S.box(TX, 0.03, TZ + q * 0.42, 8.0, 0.06, 0.05, STEEL, 'metal') for q in (-1, 1)]; [S.box(TX - 3.8 + k * 0.69, 0.012, TZ, 0.1, 0.03, 1.1, PINE) for k in range(12)]
    S.push(TX - 0.6, 0, TZ); S.box(0, 0.2, 0, 1.5, 0.12, 1.0, 0x2b3035, b=0.02); [S.push(a * 0.6, 0.17, b * 0.42, 0, PI / 2) or S.turn([(0.08, -0.04), (0.1, 0), (0.08, 0.04)], BLACK, 'satin', n=12) or S.pop() for a in (-1, 1) for b in (-1, 1)]; S.turn([(0.16, 0.3), (0.13, 1.5), (0.2, 1.55), (0.2, 1.7)], 0x3a4046, 'satin', n=16)
    S.push(0, 1.72, 0, 0.55, 0.2); S.box(0, 0.0, -2.3, 0.2, 0.2, 5.4, 0x2b3035, b=0.012); S.box(0, 0.03, -5.6, 0.13, 0.13, 1.8, STEEL, 'metal'); S.box(0, -0.08, 1.05, 0.42, 0.42, 0.6, 0x4a5058, b=0.02); S.push(0, 0.03, -6.4, 0, -0.2); S.rod((0, 0.1, 0), (0, -0.05, 0), 0.05, STEEL); S.box(0, -0.42, 0, 0.18, 0.24, 0.4, BLACK, b=0.02); S.push(0, -0.3, -0.2, 0, -PI / 2); S.turn([(0.07, 0), (0.075, 0.2), (0.09, 0.24)], DARK, 'satin', n=14); S.pop(); S.box(0, -0.42, -0.46, 0.26, 0.2, 0.06, BLACK); S.pop(); S.pop(); S.pop()
    for x, z, a in ((-7.6, -15.6, PI - 0.4), (8.6, -15.4, PI + 0.35)): S.cstand(x, z, 3.3, a); S.fresnel(x, 3.4, z, a, 0.2, 0.24, 0x2b3138, True)
    # the people's corner: a tent of black cloth over a table with four monitors, seats, the racks that keep the pictures
    def shot(w, h): S.sheet(-w / 2, w / 2, 0, h, 0, 0x37b257, 1, 1, 'glow'); S.box(0, h * 0.25, 0.0, w * 0.6, h * 0.45, 0.002, 0xd9dde0, 'glow'); [S.box(-w * 0.2 + k * w * 0.1, h * 0.42, 0.002, w * 0.05, h * 0.12, 0.001, 0x2b4a78, 'glow') for k in range(5)]
    def bars(w, h): S.sheet(-w / 2, w / 2, 0, h, 0, 0x101820, 1, 1, 'glow'); [S.box(-w * 0.42 + k * w * 0.07, h * 0.1, 0.0, w * 0.04, h * (0.2 + 0.5 * abs(math.sin(k * 1.7))), 0.002, (0x4fc3a1, 0xe0b52c)[k % 2], 'glow') for k in range(13)]
    S.push(-9.6, 0, -9.0, 0.35 + PI / 2); [S.rod((a * 1.9, 0, b * 1.3), (a * 1.9, 2.5, b * 1.3), 0.025, DARK, 'satin', 6) for a in (-1, 1) for b in (-1, 1)]; S.box(0, 2.5, 0, 3.9, 0.03, 2.7, BLACK); S.cloth(-1.9, 1.9, 0.05, 2.5, -1.32, 0x1c1d21, 12, 0.05); S.trestle(0, 0.2, 0, 2.6, 0.75, 0.74, 0x2b2d31)
    [screen(S, x, 0.74, 0.1, 0.6, 0.36, PI + a, p) for x, a, p in ((-0.98, 0.25, shot), (-0.33, 0.08, bars), (0.33, -0.08, shot), (0.98, -0.25, bars))]; [S.box(x, 0.745, -0.02 + 0.45, 0.42, 0.02, 0.14, BLACK) for x in (-0.6, 0.6)]; [S.swivel(x, 0.95, PI, NAVY) for x in (-0.8, 0.5)]; S.pop()
    for k in range(3): S.push(-14.9, 0, -9.0 - k * 0.72, PI / 2); S.box(0, 0.06, 0, 0.62, 1.9, 0.8, 0x24282d, b=0.01); [S.box(0, 0.18 + u * 0.14, 0.405, 0.52, 0.11, 0.012, (0x3a4046, 0x31363c)[u % 2]) or S.box(-0.2, 0.225 + u * 0.14, 0.413, 0.02, 0.012, 0.004, (0x59d98a, 0x5ab4e6)[(u * k) % 2], 'glow') for u in range(12)]; S.pop()
    for x, y, z, a in ((-13.2, 0, -14.0, 0.1), (-13.1, 0.6, -14.0, 0.0), (-13.3, 0, -15.3, -0.1), (12.6, 0, -6.0, 0.2), (13.6, 0, -6.2, 0.0), (13.0, 0.6, -6.1, 0.1), (13.4, 0, -10.4, -0.2)): S.case(x, y, z, a, 0.95, 0.6, 0.6, (0x26282d, 0x3a3f45)[int(x) % 2])
    for k in range(4): S.box(12.9 + (k % 2) * 0.55, (k // 2) * 0.21, -8.2, 0.51, 0.2, 0.3, 0xb99a6a, b=0.008)
    [S.rope([(-9.0 + 0.14 * k, 0.03, -10.6), (-7.0, 0.03, -11.6 - 0.12 * k), (-2.0, 0.03, -11.2 - 0.12 * k), (0.8, 0.03, -11.7 - 0.12 * k)], 0.018, BLACK, 'matte', 5) for k in range(3)]; S.coil(11.6, 0, -12.6, 0.3, 6); [S.sandbag(9.6 + 0.4 * k, 0, -11.0, 0.2 * k) for k in range(3)]
    S.push(7.0, 0, -3.0, -0.6); [S.rod((q * 0.55, 0, 0.25), (q * 0.5, 1.85, 0), 0.02, STEEL) for q in (-1, 1)]; [S.rod((q * 0.55, 0, -0.35), (q * 0.5, 1.85, 0), 0.02, STEEL) for q in (-1, 1)]; S.box(0, 0.8, 0.12, 1.15, 0.85, 0.02, WHITE, rx=-0.14); S.box(0, 1.35, 0.115, 0.85, 0.1, 0.02, KEY, rx=-0.14); [S.box(0, 0.95 + 0.09 * k, 0.165 - 0.013 * k, 0.8, 0.012, 0.01, NAVY, rx=-0.14) for k in range(4)]; S.pop()
    S.push(-5.0, 0, -0.36, PI); S.box(0, 0, 0, 1.38, 2.4, 0.07, 0x59636c, 'satin', b=0.006); [S.box(q, 0, 0, 0.1, 2.5, 0.14, 0x2f343a) for q in (-0.74, 0.74)]; S.rod((-0.55, 1.02, 0.09), (0.55, 1.02, 0.09), 0.02, STEEL); S.box(0, 2.62, 0, 0.42, 0.17, 0.05, 0x1f7a45); S.text('EXIT', 0, 2.655, 0.026, 0.1, 0xeafff0, 'glow', 0.003); S.pop()
    S.shutter(DX0, DX1, 4.5, 7.5); S.export('lot-stage3')


# --- the camera and grip store: what is lent out for a day's work, over a counter ---------------------------------
def camera(S, x, y, z, ry=0):
    """a film camera on its plate, the lens to +z"""
    S.push(x, y, z, ry); S.box(0, 0.0, 0, 0.12, 0.03, 0.28, STEEL, 'metal'); S.box(0, 0.03, -0.02, 0.16, 0.17, 0.3, 0x2b2e33, b=0.015); S.push(0, 0.115, 0.13, 0, PI / 2); S.turn([(0.055, 0), (0.058, 0.13), (0.065, 0.15)], BLACK, 'satin', n=14); S.pop(); S.box(0, 0.035, 0.31, 0.2, 0.16, 0.07, BLACK, b=0.006); S.box(0, 0.2, 0.36, 0.22, 0.004, 0.14, BLACK, rx=0.3); S.rod((0, 0.25, -0.12), (0, 0.25, 0.1), 0.014, DARK, 'satin', 6); [S.rod((0, 0.2, q), (0, 0.25, q), 0.01, DARK, 'satin', 5) for q in (-0.12, 0.1)]; S.box(0.14, 0.16, 0.0, 0.02, 0.1, 0.16, 0x1c2430); S.box(0, 0.05, -0.21, 0.1, 0.12, 0.07, 0x3a3f45, b=0.01); S.pop()
def legs(S, x, z, h=1.25, ry=0.0, c=0xc9a032):
    """a tripod on its spreader, its fluid head"""
    S.push(x, 0, z, ry)
    for k in range(3): a = k * 2.094 + 0.5; f, t = (0.42 * math.cos(a), 0.03, 0.42 * math.sin(a)), (0.07 * math.cos(a), h - 0.14, 0.07 * math.sin(a)); m = [p + (q - p) * 0.5 for p, q in zip(f, t)]; S.rod(f, m, 0.013, STEEL, 'metal', 6); [S.rod([m[0] - q * math.sin(a), m[1] - 0.1, m[2] + q * math.cos(a)], [t[0] - q * math.sin(a), t[1], t[2] + q * math.cos(a)], 0.014, c, 'satin', 6) for q in (-0.03, 0.03)]; S.rod((0, 0.035, 0), f, 0.012, DARK, 'satin', 5)
    S.turn([(0.1, h - 0.16), (0.1, h - 0.1), (0.05, h - 0.08), (0.06, h)], DARK, 'satin', n=14); S.rod((0.05, h - 0.03, -0.03), (0.2, h - 0.2, -0.5), 0.012, DARK, 'satin', 6); S.pop()
def grip():
    S = Hall(41); R = S.R; HW, D, H = 7.52, 12.2, 4.66; DX = 2.1875
    S.rest = 0.22; [S.bay(x, 3.7, z, 4.6, 0.6, 2.6, 0x9aa2a8, 0.2) for x in (-5.0, 0, 5.0) for z in (-2.6, -6.3, -10.0)]
    S.floor(-HW, HW, -D, -0.32, None, 0.4); S.walls(HW, D, H, lambda S, at, a, b, y0, y1, i, j: S.quad(at(a, y0, 0.02), at(b, y0, 0.02), at(b, y1, 0.02), at(a, y1, 0.02), (0xd9d6ce, 0xd4d1c9)[(i + j) % 2]), 1.2, [(-DX - 0.1, DX + 0.1, 0, 3.35)], (1.2, 1.1)); S.deck(HW, D, H, (0xb9bdbb, 0xb1b5b3), 6, 5); [S.box(0, 4.42, z, 2 * HW, 0.2, 0.12, 0x5b6470) for z in (-2.0, -5.0, -8.0, -11.0)]
    # the counter across the hall, its flap at the right open; the day's camera laid out on it with its lenses, the lists
    S.box(-2.2, 0, -5.4, 7.0, 0.98, 0.7, 0x3a4a5c, 'satin', b=0.008); S.box(-2.2, 0.98, -5.38, 7.1, 0.04, 0.82, OAK, 'satin', b=0.008); [S.box(-5.4 + k * 0.92, 0.14, -5.04, 0.8, 0.7, 0.014, 0x46586c, 'satin', b=0.004) for k in range(8)]; camera(S, -2.6, 1.02, -5.35, -0.5); [S.turn([(0.045, 0), (0.05, 0.05), (0.045, 0.11), (0.05, 0.13)], BLACK, 'satin', -2.0 + 0.16 * k, 1.02, -5.45 + 0.05 * (k % 2), 14) for k in range(5)]; S.case(-4.3, 1.02, -5.45, 0.15, 0.6, 0.2, 0.42); S.box(-0.2, 1.02, -5.3, 0.22, 0.012, 0.3, PAPER, ry=0.2); S.papers(0.4, 1.02, -5.4, 3); S.phone(1.0, 1.02, -5.45, 0.2); S.lamp(-5.4, 1.02, -5.45, TEAL)
    S.text('CAMERA', -5.0, 3.0, -11.92, 0.26, NAVY, 'satin', 0.02); S.text('LENSES', 0.2, 3.0, -11.92, 0.26, NAVY, 'satin', 0.02); S.text('GRIP', 5.2, 3.0, -11.92, 0.26, NAVY, 'satin', 0.02)
    # behind: shelves of cases, the cabinet of lenses with glass doors, batteries on their chargers with a small green light each
    def cases(q, y, w, d, h, k): [q.case(-w / 2 + 0.33 + i * 0.66, y, 0, 0, 0.58, min(h - 0.03, (0.34, 0.26, 0.3)[(i + k) % 3]), 0.42, (0x26282d, 0x4b4f55, 0x8a8f94, 0x9c3b2e)[(i * 3 + k) % 4]) for i in range(int(w / 0.66))]
    S.shelf(-5.0, -11.55, 0, 4.2, 2.6, 0.55, 5, IRON, cases)
    def glass9(q, y, w, d, h, k): [q.turn([(0.04 + 0.012 * (i % 3), 0), (0.045 + 0.012 * (i % 3), 0.05), (0.04 + 0.01 * (i % 3), 0.12 + 0.03 * (i % 4)), (0.05 + 0.01 * (i % 3), 0.14 + 0.03 * (i % 4))], (BLACK, 0x34383e)[(i + k) % 2], 'satin', -w / 2 + 0.12 + i * 0.17, y, 0.02, 12) for i in range(int(w / 0.17))]
    S.shelf(0.2, -11.6, 0, 3.2, 2.6, 0.45, 6, 0x4a5560, glass9); [S.box(-1.38 + q * 1.58, 0.05, -11.36, 0.045, 2.6, 0.03, 0x4a5560) for q in (0, 1, 2)]
    S.push(-HW + 0.45, 0, -8.6, PI / 2); S.trestle(0, 0, 0, 3.0, 0.7, 0.9, 0x6d747b); [S.box(-1.2 + 0.4 * k, 0.9, -0.1, 0.34, 0.16, 0.3, DARK, b=0.01) or S.box(-1.28 + 0.4 * k, 1.06, -0.1, 0.12, 0.13, 0.08, 0x3a3f45, b=0.008) or S.box(-1.12 + 0.4 * k, 1.06, -0.1, 0.12, 0.13, 0.08, 0x3a3f45, b=0.008) or S.box(-1.2 + 0.4 * k, 0.97, 0.052, 0.018, 0.018, 0.004, 0x59d98a, 'glow') for k in range(7)]; S.box(0, 1.5, -0.2, 2.6, 0.7, 0.02, KRAFT); [S.box(-1.0 + 0.36 * k, 1.62, -0.18, 0.24, 0.32, 0.004, (PAPER, 0xf3d98a)[k % 2]) for k in range(6)]; S.pop()
    # before the counter: cameras on their legs in a row to be tried, the test chart on the left wall
    for k, z in enumerate((-1.7, -2.9, -4.1)): legs(S, -5.0, z, 1.25, PI / 2 + 0.3 * k); camera(S, -5.0, 1.25, z, -PI / 2)
    S.push(-HW + 0.1, 0, -2.6, PI / 2); S.box(0, 1.0, 0, 1.6, 1.1, 0.03, WHITE); [S.box(-0.6 + 0.3 * k, 1.12, 0.017, 0.24, 0.24, 0.003, mix(BLACK, WHITE, k / 4)) for k in range(5)]; [S.box(-0.6 + 0.1 * k, 1.5, 0.017, 0.012 + 0.004 * (k % 5), 0.22, 0.003, BLACK) for k in range(13)]; [S.push(q * 0.5, 1.9, 0.018, 0, PI / 2) or S.turn([(0.1, 0), (0.085, 0.001)], BLACK, 'satin', n=18, close=False) or S.pop() for q in (-1, 1)]; S.pop()
    # the grips' side: stands on their cart, flags in a rack, apple boxes, track, sandbags, a dolly, lamps on a rail, cable on hooks
    S.push(5.9, 0, -9.6); S.box(0, 0.16, 0, 1.4, 0.05, 0.8, 0xc9a032, 'satin'); [S.turn([(0.07, -0.02), (0.07, 0.02)], BLACK, 'satin', a * 0.6, 0.08, b * 0.32, 10) for a in (-1, 1) for b in (-1, 1)]; [S.box(a * 0.68, 0.2, 0, 0.04, 1.0, 0.76, 0xc9a032, 'satin') for a in (-1, 1)]; [S.rod((-0.56 + 0.12 * (k % 10), 0.21, -0.22 + 0.4 * (k // 10)), (-0.56 + 0.12 * (k % 10), 1.55 + 0.05 * (k % 3), -0.2 + 0.4 * (k // 10)), 0.016, STEEL, 'metal', 6) or S.turn([(0.03, 0.9), (0.03, 0.97)], DARK, 'satin', -0.56 + 0.12 * (k % 10), 0, -0.21 + 0.4 * (k // 10), 8) for k in range(20)]; S.pop()
    S.push(HW - 0.55, 0, -7.0, -PI / 2); [S.box(a * 0.95, 0, 0, 0.05, 1.5, 0.7, PINE) for a in (-1, 1)]; [S.box(0, y, 0, 1.9, 0.05, 0.7, PINE) for y in (0.1, 1.45)]; [S.box(-0.8 + 0.14 * k, 0.16, 0.0, 0.02, 1.2 + 0.12 * (k % 3), 0.62, (BLACK, 0xe8e6de, BLACK, 0x55606a)[k % 4]) for k in range(12)]; S.pop()
    [S.box(HW - 0.55 - (k % 2) * 0.02, 0.0 + 0.2 * k if k < 5 else 0.1 * (k - 5), -4.9 if k < 5 else -4.3, 0.5, 0.195 if k < 5 else 0.095, 0.3, 0xc49a62, b=0.008) for k in range(10)]
    for k in range(5): S.push(3.9 + 0.16 * k, 0, -11.55, 0, -0.12); [S.rod((-0.0, 0.05, q * 0.1), (0.0, 2.4, q * 0.1), 0.02, STEEL, 'metal', 6) for q in (0,)]; S.pop()
    S.push(5.3, 0, -2.6, 0.5); S.box(0, 0.18, 0, 0.75, 0.1, 1.35, 0x2b3035, b=0.02); [S.push(a * 0.36, 0.11, b * 0.55, 0, 0, PI / 2) or S.turn([(0.1, -0.04), (0.11, 0), (0.1, 0.04)], BLACK, 'satin', n=14) or S.pop() for a in (-1, 1) for b in (-1, 1)]; S.turn([(0.15, 0.28), (0.13, 0.95), (0.18, 0.97), (0.18, 1.02)], 0x4a5058, 'satin', n=16); S.box(0, 0.28, -0.48, 0.4, 0.3, 0.34, 0x8a2f2a, b=0.03); S.box(0, 0.62, -0.5, 0.36, 0.07, 0.34, BLACK, b=0.02); S.rod((0, 0.25, -0.66), (0, 1.0, -0.95), 0.018, STEEL); S.rod((-0.22, 1.0, -0.95), (0.22, 1.0, -0.95), 0.018, DARK, 'satin'); S.pop()
    S.push(HW - 0.4, 0, -2.4, -PI / 2); S.rod((-1.6, 2.1, 0.1), (1.6, 2.1, 0.1), 0.024, STEEL); [S.rod((a * 1.6, 2.1, 0.1), (a * 1.6, 2.1, -0.36), 0.02, STEEL) for a in (-1, 1)]; [S.fresnel(-1.3 + 0.52 * k, 1.8, 0.1, 0, 0.5, 0.15, (0x2b3138, 0x8a3a2c, 0x35506e)[k % 3]) for k in range(6)]; [S.sandbag(-1.2 + 0.5 * k, 0.13 * r, 0.1, 0.1 * (k + r)) for k in range(5) for r in range(2)]; S.pop()
    S.push(3.6, 0, -0.38, PI); S.box(0, 1.85, 0, 2.0, 0.09, 0.03, PINE); [S.rod((-0.8 + 0.4 * k, 1.88, 0.0), (-0.8 + 0.4 * k, 1.9, 0.14), 0.01, STEEL) or S.coil(-0.8 + 0.4 * k, 1.88, 0.0, 0.2, 4, (BLACK, 0xc2571a, BLACK, 0x2f5f9a, BLACK)[k], up=True) for k in range(5)]; S.pop()
    S.swivel(-1.6, -6.5, PI, NAVY); [S.case(x, y, z, a, 0.8, 0.55, 0.55) for x, y, z, a in ((-6.6, 0, -5.9, 0.1), (3.0, 0, -8.6, 0.2), (3.1, 0.55, -8.6, 0.1))]
    S.shutter(-DX, DX, 3.25, 3.35); S.export('lot-grip')


# --- what one sees behind Stage 2's big door while it stands half open and nothing is shot: the sound lock, 5 m deep. Only its insides are there (js/lastudiolot.js laLockTick) ---
def stage2():
    S = Hall(57); S.rest = 0.16; S.GRID = 0.8; CX, W, D, H = -1.875, 3.42, 5.0, 5.4; X0, X1 = CX - W, CX + W; QU, WD = 0x8a7a62, 0x9c7b50
    def wall(a, b, c):   # (from a to b, seen from its left)
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n, m = math.ceil(L / 0.7), 8; V = [(a[0] + (b[0] - a[0]) * i / n, H * j / m, a[1] + (b[1] - a[1]) * i / n) for j in range(m + 1) for i in range(n + 1)]
        S.put(V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)], [mix(c, 0, 0.09 * ((i + j) % 2)) for j in range(m) for i in range(n)], 'baked')
    wall((X0, 0.0), (X0, -D), QU); wall((X1, -D), (X1, 0.0), QU); wall((X0, -D), (X1, -D), 0xa58a66); [S.quad((X0 + (X1 - X0) * i / 7, 0.01, -D * (j + 1) / 5), (X0 + (X1 - X0) * i / 7, 0.01, -D * j / 5), (X0 + (X1 - X0) * (i + 1) / 7, 0.01, -D * j / 5), (X0 + (X1 - X0) * (i + 1) / 7, 0.01, -D * (j + 1) / 5), mix(0x8c7759, 0, 0.06 * ((i + j) % 2)), 'baked') for i in range(7) for j in range(5)]
    [S.quad((X0, H, -D * j / 4), (X0, H, -D * (j + 1) / 4), (X1, H, -D * (j + 1) / 4), (X1, H, -D * j / 4), 0x4a4038, 'baked') for j in range(4)]; [S.box(CX, H - 0.3, -0.6 - 1.2 * j, 2 * W, 0.22, 0.12, 0x5a4a38) for j in range(4)]
    S.bay(CX - 1.4, 4.0, -1.9, H, 1.9, 4.2); S.bay(CX + 1.5, 4.0, -2.3, H, 1.9, 4.2)
    # the way on to the stage: double doors of the lock with their bars and the red lamp over them; a rack of flats, a ladder, cases on their cart, stands, a lamp, chairs, cable
    for q in (-1, 1): S.box(CX - 0.7 + q * 0.62, 0.02, -D + 0.06, 1.2, 2.7, 0.08, 0x5f6f62); S.box(CX - 0.7 + q * 0.62, 1.0, -D + 0.13, 0.95, 0.06, 0.05, STEEL); S.box(CX - 0.7 + q * 0.62, 1.6, -D + 0.11, 0.3, 0.6, 0.02, 0xffdf9e, 'lit')
    S.box(CX - 0.7, 2.74, -D + 0.07, 2.7, 0.14, 0.14, DARK); S.box(CX - 0.7, 3.05, -D + 0.1, 0.9, 0.26, 0.1, DARK); S.text('STAGE 2', CX - 0.7, 3.1, -D + 0.152, 0.16, 0xffe0a0, 'lit', 0.002)
    for k in range(4): S.push(X1 - 0.35 - 0.12 * k, 0, -3.1, -PI / 2, -0.09 - 0.012 * k); S.box(0.0, 0, 0, 2.3 - 0.2 * k, 3.4 - 0.32 * k, 0.04, (0xc9b28a, 0x9fb0a8, 0xb98f5c, 0xc78f70)[k]); [S.box((e - 1) * (1.05 - 0.09 * k), 0, 0.045, 0.07, 3.4 - 0.32 * k, 0.05, PINE) for e in range(3)]; [S.box(0, y, 0.045, 2.2 - 0.2 * k, 0.07, 0.05, PINE) for y in (0.02, 1.6, 3.2 - 0.32 * k)]; S.pop()
    S.ladder(CX + 1.35, -D + 0.75, 0.15, 2.4); S.fresnel(CX - 2.3, 2.0, -2.2, 0.9, 0.25, 0.2, on=True); S.cstand(CX - 2.3, -2.2, 1.9, 0.4); S.cstand(CX - 2.75, -3.2, 2.2, 0.9); S.cstand(CX - 1.9, -3.5, 1.8, 0.2, False)
    for x, z, a, l in ((CX + 0.9, -3.3, 0.12, ((1.1, 0.62, 0.62, 0x32363b), (0.9, 0.45, 0.55, 0x7a4a34), (0.6, 0.34, 0.4, 0x4b4f55))), (CX - 2.7, -1.0, 1.4, ((0.8, 0.55, 0.55, 0x3a4550), (0.75, 0.4, 0.5, 0x9c3b2e)))):
        y = 0.03
        for w, h, d, c in l: S.case(x, y, z, a, w, h, d, c); y += h + 0.004
    S.coil(CX - 2.0, 0.02, -0.75, 0.28, 5); S.coil(X1 - 0.2, 2.2, -1.1, 0.24, 5, up=True); S.box(X0 + 0.04, 1.2, -2.6, 0.05, 0.9, 1.3, WALNUT); [S.box(X0 + 0.075, 1.3 + 0.27 * (k // 4), -3.05 + 0.3 * (k % 4), 0.01, 0.2, 0.2, (PAPER, 0xf3e6b0, 0xd7e3ea)[k % 3]) for k in range(12)]
    S.export('lot-stage2')


# --- the gate to the boulevard and one bay of the railing (his drawing la-station-studio-concept.jpg, lower half) ------------
STONE, STONE2, BRONZE = 0xd9c9ab, 0xc6b492, 0x2a2b2e
def pier(S, X, s, room):
    """a gatehouse in the shape of a pier, 3 x 2.2 m and 5.4 high: a body with lower shoulders at its corners, a slab with a tall window and flutes over it on every face to be
    seen, a band and a crown in three steps; s: the side of the drive; room: the guard's, with its door on the side away from the drive, behind the railing"""
    B, D, T, HB, P = 1.4, 0.95, 0.16, 4.75, 0.14; I, J = B - T, D - T; S.push(X, 0, -0.49); y0, y1 = 0.95, 3.05
    def side(half, ry, off, hole):   # (a wall T thick with its opening)
        S.push(0, 0, 0, ry); xs = sorted({-half, half, *(hole or ())[:2]}); ys = sorted({0, HB, *(hole or ())[2:]})
        for a, b in zip(xs, xs[1:]):
            for e, f in zip(ys, ys[1:]):
                if not (hole and hole[0] <= a and b <= hole[1] and hole[2] <= e and f <= hole[3]): S.box((a + b) / 2, e, off - T / 2, b - a, f - e, T, STONE)
        S.pop()
    def face(half, w, ry, off):
        """the slab before a wall, the window in it, a rounded head over that, flutes to the crown"""
        S.push(0, 0, 0, ry); S.push(0, 0, off); q = w + 0.24; z = 0.06
        for e in (-1, 1): S.box(e * (w + 0.12), 0.42, z, 0.24, 4.56, 0.12, STONE, b=0.02)
        S.box(0, 0.42, z, 2 * w, y0 - 0.42, 0.12, STONE); S.box(0, y1, z - 0.02, 2 * w, 4.94 - y1, 0.08, STONE2); S.box(0, y0 - 0.1, 0.12, 2 * w + 0.2, 0.1, 0.18, STONE2, b=0.02)
        S.push(0, y1 + 0.02, 0.02); S.stack[-1] = S.stack[-1] @ Matrix.Diagonal((1, 1, 0.45, 1)); S.turn([(0.001, -0.0), (w + 0.05, 0.0), (w * 0.86, 0.13), (w * 0.5, 0.24), (0.001, 0.28)], STONE, 'matte', n=20, close=False); S.pop()
        n = 5 if w > 0.3 else 4; [S.box((k - (n - 1) / 2) * 2 * w / n, y1 + 0.16, 0.08, w / n * 1.05, 4.98 - y1 - 0.16, 0.12, STONE, b=0.02) for k in range(n)]
        S.pane(-w, w, y0, y1, -0.04, BRONZE, (3 if w > 0.3 else 2, 5), 0.05, 'metal'); S.quad((-w, y0, -0.06), (w, y0, -0.06), (w, y1, -0.06), (-w, y1, -0.06), 0xffe6b0, 'pane'); S.pop(); S.pop()
    for ry, half, off, w in ((0, B, D, 0.38), (PI, B, D, 0.38), (-s * PI / 2, D, B, 0.28)): side(half if half == B else D - T, ry, off, (-w, w, y0, y1)); face(half, w, ry, off)
    dz = (0.02, 0.76) if s > 0 else (-0.76, -0.02); side(D - T, s * PI / 2, B, (*dz, 0, 2.15) if room else None)   # (the door's opening, at the back of that side)
    # the foot; the shoulders round the corners, each with a fluted band under its coping
    for a in (-1, 1): S.box(0, 0, a * (D + 0.07), 2 * B + 0.36, 0.42, 0.32, STONE2, b=0.03); (a != s or not room) and S.box(a * (B + 0.02), 0, 0, 0.3, 0.42, 2 * D + 0.1, STONE2, b=0.03)
    if room: S.box(s * (B + 0.02), 0, 0.5, 0.3, 0.42, 0.9, STONE2, b=0.03)
    for a in (-1, 1):
        for b in (-1, 1):
            S.box(a * (B - 0.125), 0.42, b * (D + P / 2), 0.45, 3.13, P, STONE, b=0.02); S.box(a * (B + 0.045), 0.42, b * (D - 0.12), 0.09, 3.13, 0.32, STONE)
            S.box(a * (B - 0.125), 3.55, b * (D + P / 2 - 0.01), 0.41, 0.07, P + 0.04, STONE2, b=0.02); S.box(a * (B + 0.04), 3.55, b * (D - 0.07), 0.12, 0.07, 0.4, STONE2, b=0.02)
            [S.box(a * (B - 0.29 + 0.082 * k), 3.27, b * (D + P + 0.012), 0.045, 0.24, 0.03, STONE2) for k in range(5)]; [S.box(a * (B + 0.108), 3.27, b * (D - 0.2 + 0.082 * k), 0.03, 0.24, 0.045, STONE2) for k in range(4)]
    # the band of small blocks under the crown, the crown's three steps: the beam lies on the last
    for sg in (-1, 1):
        [S.box(x, 4.42 + 0.13 * (k % 2), sg * (D + 0.03), 0.1, 0.12, 0.06, STONE2) for k in range(27) for x in [-B + 0.1 + (2 * B - 0.2) * k / 26] if abs(x) > 0.66]; [S.box(sg * (B + 0.03), 4.42 + 0.13 * (k % 2), z, 0.06, 0.12, 0.1, STONE2) for k in range(18) for z in [-D + 0.08 + (2 * D - 0.16) * k / 17] if abs(z) > 0.56 or (sg == s and room)]
        [S.box(0, y, sg * (D + 0.02), 2 * B + 0.06, 0.05, 0.05, STONE2) or S.box(sg * (B + 0.02), y, 0, 0.05, 0.05, 2 * D + 0.06, STONE2) for y in (4.34, 4.7)]
    S.box(0, HB, 0, 2 * B + 0.1, 0.25, 2 * D + 0.1, STONE, b=0.04); S.box(0, 5.0, 0, 2 * B - 0.3, 0.22, 2 * D - 0.3, STONE, b=0.04); S.box(0, 5.22, 0, 2 * B - 0.62, 0.16, 2 * D - 0.62, STONE2, b=0.03)
    # inside: floor, a warm ceiling lamp; the guard's desk, his screens, keys and stool
    HC = 3.16; S.box(0, 0.0, 0, 2 * I, 0.04, 2 * J, 0x5b4a3a, 'baked'); S.box(0, HC, 0, 2 * I, 0.04, 2 * J, CREAM, 'baked'); S.box(0, HC - 0.04, 0, 0.5, 0.04, 0.3, 0xfff0cf, 'lit'); WL = 0xe0c48f
    for sg in (-1, 1):   # (the walls' lining beside and over the windows)
        for a, b, e, f in ((-I, -0.38, 0.04, HC), (0.38, I, 0.04, HC), (-0.38, 0.38, 0.04, y0), (-0.38, 0.38, y1, HC)): S.box((a + b) / 2, e, sg * (J - 0.01), b - a, f - e, 0.02, WL, 'baked')
    if room: zd = (-0.76, -0.02); [S.box(s * (I - 0.01), e, (a + b) / 2, 0.02, f - e, b - a, WL, 'baked') for a, b, e, f in ((-J, zd[0], 0.04, HC), (zd[1], J, 0.04, HC), (*zd, 2.15, HC))]
    else: S.box(s * (I - 0.01), 0.04, 0, 0.02, HC - 0.04, 2 * J, WL, 'baked')
    [S.box(-s * (I - 0.01), e, (a + b) / 2, 0.02, f - e, b - a, WL, 'baked') for a, b, e, f in ((-J, -0.28, 0.04, HC), (0.28, J, 0.04, HC), (-0.28, 0.28, 0.04, y0), (-0.28, 0.28, y1, HC))]
    if room:
        S.box(0, 0.72, J - 0.26, 1.7, 0.04, 0.46, WALNUT, 'baked'); [S.box(q * 0.8, 0.04, J - 0.26, 0.04, 0.68, 0.42, WALNUT, 'baked') for q in (-1, 1)]
        for k in range(2): S.push(0.3 + 0.42 * k, 0.76, J - 0.2, PI + 0.15); S.box(0, 0.05, 0, 0.36, 0.24, 0.03, BLACK, 'baked'); S.box(0, 0.06, 0.017, 0.33, 0.21, 0.002, (0x3c6f8a, 0x4d7f5a)[k], 'glow'); S.box(0, 0, 0, 0.14, 0.05, 0.1, BLACK, 'baked'); S.pop()
        S.box(-0.4, 0.76, J - 0.26, 0.24, 0.05, 0.18, DARK, 'baked'); S.box(-0.8, 1.4, -J + 0.04, 0.5, 0.4, 0.03, WALNUT, 'baked'); [S.box(-0.98 + 0.09 * (k % 5), 1.48 + 0.14 * (k // 5), -J + 0.06, 0.02, 0.07, 0.01, BRASS, 'baked') for k in range(10)]; S.turn([(0.16, 0.5), (0.16, 0.54)], 0x2f6d70, 'baked', 0.1, 0, -0.05, 12); S.rod((0.1, 0.04, -0.05), (0.1, 0.5, -0.05), 0.025, STEEL, 'baked', 6); S.turn([(0.15, 0.04), (0.15, 0.06)], DARK, 'baked', 0.1, 0, -0.05, 12)
        S.push(s * (B - 0.04), 0.02, -0.76, ry=-PI * 0.08); S.box(0.37, 0, 0, 0.72, 2.1, 0.045, 0x3a4a40, 'satin', b=0.004); [S.box(0.37, 1.15, 0.025 * q, 0.42, 0.7, 0.004, 0x9fb4b8, 'satin') for q in (-1, 1)]; [S.rod((0.66, 1.0, 0.02 * q), (0.66, 1.0, 0.07 * q), 0.02, BRASS) for q in (-1, 1)]; S.pop()
    else: S.box(-0.3, 0.04, J - 0.25, 1.0, 0.8, 0.36, 0x7a8a7c, 'baked'); [S.box(-0.6 + 0.3 * k, 0.84, J - 0.25, 0.2, 0.22, 0.24, (KRAFT, 0xc9b28a, 0x9c3b2e)[k], 'baked') for k in range(3)]
    S.pop()
def letters(S, t, y, z, h, deep=0.075, face=0xfff2d2, edge=0x3a332c):
    """letters of sheet steel standing free, h high, their foot at y: a pale face, its edges folded back and dark. Only what looks to the front is there: the row on the beam's other side
    stands with its back to this one's, and neither is seen through the other's gaps"""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.align_x = 'CENTER'; cu.size = h / 0.7; cu.resolution_u = 4; cu.space_character = 1.12; cu.offset = 0.034; cu.bevel_depth = 0.03; cu.bevel_resolution = 0
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); lo = min(v.co.y for v in me.vertices); S.push(0, y - lo, z)
    V = [(v.co.x * 0.74, v.co.y, max(0.0, v.co.z) / 0.03 * deep) for v in me.vertices]; F = [f for f in me.polygons if f.normal.z > 0.02]
    S.put(V, [list(f.vertices) for f in F if f.normal.z > 0.9], face, 'lit'); S.put(V, [list(f.vertices) for f in F if f.normal.z <= 0.9], edge, 'satin'); print('LETTERS', min(v[0] for v in V), max(v[0] for v in V), len(F)); S.pop(); bpy.data.objects.remove(o)
def globe9(S, x, y, z, r=0.17): S.turn([(0.07, 0), (0.11, 0.05), (0.06, 0.1)], BRONZE, 'metal', x, y, z, 12); S.turn([(0.06, 0.1)] + [(r * math.sin(a), 0.1 + r - r * math.cos(a)) for a in [PI * k / 9 for k in range(2, 9)]] + [(0.001, 0.1 + 2 * r)], 0xffc873, 'lit', x, y, z, 30, close=False)
def ironwork(S, x0, x1, y0, y1, z, step=0.13, bow=None):
    """round bars with a spear on each, two rails; bow: how the top runs"""
    n = max(2, round((x1 - x0) / step)); top = bow or (lambda x: y1)
    for y in (y0 + 0.08, y1 - 0.32): S.box((x0 + x1) / 2, y, z, x1 - x0, 0.045, 0.03, BRONZE, 'metal')
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; h = top(x); S.rod((x, y0, z), (x, h - 0.1, z), 0.011, BRONZE, 'metal', 4); S.turn([(0.024, h - 0.1), (0.001, h)], BRONZE, 'metal', x, 0, z, 4, close=False)
def leaf(S, L, top, k):
    """one fold of an iron leaf, L long from its hinge: close bars with a spear on each under a top rail that runs in the drawn curve, a band of rings under it, a kick plate"""
    n = round(L / 0.115); m = 7; C = lambda x: top(x) - 0.12
    [S.box(x, 0.06, 0, 0.055, C(x) - 0.02, 0.055, BRONZE, 'metal') for x in (0.03, L - 0.03)]; [S.box(L / 2, y, 0, L, 0.05, 0.035, BRONZE, 'metal') for y in (0.1, 0.62, 1.55)]
    for y9 in (0.0, -0.24): [S.rod((L * i / m, C(L * i / m) + y9, 0), (L * (i + 1) / m, C(L * (i + 1) / m) + y9, 0), 0.024, BRONZE, 'metal', 5) for i in range(m)]
    for i in range(1, n): x = L * i / n; S.box(x, 0.12, 0, 0.018, C(x) - 0.12, 0.018, BRONZE, 'metal'); S.turn([(0.026, C(x) + 0.0), (0.03, C(x) + 0.05), (0.001, C(x) + 0.15)], BRONZE, 'metal', x, 0, 0, 4, close=False); i % 2 and S.box(x + L / n / 2, 0.12, 0, 0.014, 0.52, 0.014, BRONZE, 'metal')
    for i in range(n // 2):   # (the rings between the two curved rails, and in the band under the bars' middle)
        x = L * (2 * i + 1) / n + L / n / 2; y = C(x) - 0.12; P = [(x + 0.085 * math.cos(q * PI / 4), y + 0.085 * math.sin(q * PI / 4), 0) for q in range(9)]; x < L - 0.06 and [S.rod(a, b, 0.008, BRONZE, 'metal', 4) for a, b in zip(P, P[1:])]
class Gate(Street):
    """few meshes: what is painted or of stone, what has its own light, glass"""
    def put(self, vs, fs, c, k='matte', smooth=False): Street.put(self, vs, fs, c, {'satin': 'matte', 'metal': 'matte', 'glow': 'baked', 'lit': 'baked', 'glass': 'pane'}.get(k, k), smooth)
def gate():
    S = Gate(51); S.rest = 1.0; X = 4.35   # (between the piers 5.7 clear, as it was)
    pier(S, -X, -1, False); pier(S, X, 1, True)
    # the beam: rolled steel lying on both crowns, its flanges and a rib along the web, a stiffener over each bearing; the name stands free on it, to the street and to the lot alike
    L, y, z, ST, SD = 2 * X + 1.9, 5.38, -0.49, 0x8d8375, 0x6c6358
    for e, h, d, c in ((0, 0.07, 0.72, ST), (0.07, 0.36, 0.34, SD), (0.19, 0.1, 0.44, ST), (0.43, 0.07, 0.78, ST)): S.box(0, y + e, z, L - (0.0 if h < 0.2 else 0.04), h, d, c, b=0.008)
    [S.box(x, y + 0.07, z, 0.05, 0.36, 0.62, ST) for x in (-L / 2 + 0.03, -X - 0.6, -X + 0.6, X - 0.6, X + 0.6, L / 2 - 0.03)]
    for r in (0, PI): S.push(0, 0, z, r); letters(S, 'THE STUDIO LOT', y + 0.5, 0.1, 0.92); S.pop()
    # its two leaves, each folded in the middle, drawn back behind the piers and standing open to the lot: the drive, the guard's door and his ways stay free
    for s in (-1, 1):
        a, b = 0.52, 0.30; L = 1.32; hx, hz = 3.08, -1.8; curve = lambda x: 2.95 - 0.62 * (1 - math.cos(PI * min(1, x / (2 * L)))) / 2 - 0.0
        S.push(s * hx, 0, hz, PI / 2 - s * a); leaf(S, L, curve, 0); S.pop(); ex, ez = s * (hx + L * math.sin(a)), hz - L * math.cos(a)
        S.push(ex + s * 0.05, 0, ez, -PI / 2 + s * b * -1); leaf(S, L, lambda x: curve(L + x), 1); S.pop()
    S.export('lot-gate')
def rail():
    S = Gate(52); S.rest = 1.0; L = 4.0   # (one bay: the post at its left end, a low wall, the ironwork)
    S.box(0, 0, 0, 0.46, 2.35, 0.46, STONE, b=0.02); S.box(0, 0, 0, 0.56, 0.4, 0.56, STONE2, b=0.02); S.box(0, 2.35, 0, 0.6, 0.12, 0.6, STONE2, b=0.02); globe9(S, 0, 2.47, 0, 0.2); S.box(L / 2, 0, 0, L - 0.46, 0.55, 0.26, STONE, b=0.02); S.box(L / 2, 0.55, 0, L - 0.46, 0.08, 0.34, STONE2, b=0.015); ironwork(S, 0.3, L - 0.3, 0.63, 2.25, 0)
    S.export('lot-rail')


ALL = {f.__name__: f for f in (stage1, stage2, scenic, props, stage3, grip, gate, rail)}
if __name__ == '__main__':
    for n in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ALL: ALL[n]()
