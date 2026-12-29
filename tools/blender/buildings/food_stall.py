# The pier's stands and the boardwalk's food stalls (js/lacoast.js laStallModel): timber kiosks with a real serving hatch. Original work, CC0.
# Run: blender -b --python tools/blender/buildings/food_stall.py   -> assets/models/la-stands/{pier-stand,tackle-stand,food-stall}.glb
#
# Real size (est., a boardwalk concession kiosk): 5.0 x 2.8 m on the pier, 6.25 x 3.1 m on the boardwalk, 3.0 and 3.1 m high; the hatch from 0.95 m to 2.15 m,
# its counter 36 in (0.92 m) high and 0.5 m deep outside, 0.9 m worktops inside, a service door 0.81 x 2.03 m on the right end, a striped awning 1.1 m out.
# Origin: the middle of the box on the ground; the counter looks to +z. StallColour is painted by the game, StallGlow and StallInside are its lamps' light.
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-stands'))

def stall(name, W, D, H, kind):
    kb.reset(1.0); random.seed(4)
    part = ['stall']   # ('fit': what is small and inside, drawn from near only)
    B = lambda w, h, d, x, y, z, m, **k: kb.box(part[0], w, h, d, x, y, z, m, **k)
    C = lambda r, h, x, y, z, m, **k: kb.cyl(part[0], r, h, x, y, z, m, **k)
    white = kb.mat('StallWhite', 0xf4f1ea, 0.75); line = kb.mat('StallJoint', 0xc9c4b8, 0.85); col = kb.mat('StallColour', 0xef4444, 0.6); ins = kb.mat('StallInside', 0xf3e6cd, 0.8)
    steel = kb.mat('StallSteel', 0xb8bec6, 0.35, 0.8); glow = kb.mat('StallGlow', 0xfff3d6, 0.4); wood = kb.mat('StallWood', 0x9a6b42, 0.7); dark = kb.mat('StallDark', 0x2b2f36, 0.6)
    red = kb.mat('StallRed', 0xc62f2f, 0.5); yel = kb.mat('StallYellow', 0xeab52e, 0.5); grn = kb.mat('StallGreen', 0x3f8a4d, 0.5); paper = kb.mat('StallPaper', 0xfbf8f0, 0.9); blue = kb.mat('StallBlue', 0x2f6fae, 0.5)
    t = 0.09; zf, zb = D / 2, -D / 2; sill, head, post = 0.95, 2.15, 0.32; ow = W - 2 * post
    # the shell: floor, back, ends, the front round its hatch; boards 0.2 m wide outside, plain inside
    B(W, 0.08, D, 0, 0.04, 0, wood); B(W, H, t, 0, H / 2, zb + t / 2, white)
    dz = -0.35; dw, dh = 0.81, 2.03
    B(t, H, D - 2 * t, -W / 2 + t / 2, H / 2, 0, white)
    a, b = dz - dw / 2, dz + dw / 2; B(t, H, a - zb - t, W / 2 - t / 2, H / 2, (a + zb + t) / 2, white); B(t, H, zf - t - b, W / 2 - t / 2, H / 2, (zf - t + b) / 2, white); B(t, H - dh - 0.08, dw, W / 2 - t / 2, (H + dh + 0.08) / 2, dz, white)
    B(W, sill, t, 0, sill / 2, zf - t / 2, white); B(W, H - head, t, 0, (H + head) / 2, zf - t / 2, white)
    for s in (-1, 1): B(post, head - sill, t, s * (W / 2 - post / 2), (sill + head) / 2, zf - t / 2, white)
    y = 0.28
    while y < H - 0.05:
        B(W + 0.006, 0.008, 0.006, 0, y, zb - 0.002, line); B(0.006, 0.008, D, -W / 2 - 0.002, y, 0, line)
        for z0, z1 in ((zb, a - 0.07), (b + 0.07, zf)) if y < dh + 0.14 else ((zb, zf),): B(0.006, 0.008, z1 - z0, W / 2 + 0.002, y, (z0 + z1) / 2, line)
        if y > head + 0.05: B(W, 0.008, 0.006, 0, y, zf + 0.002, line)
        elif y > sill:
            for s in (-1, 1): B(post, 0.008, 0.006, s * (W / 2 - post / 2), y, zf + 0.002, line)
        y += 0.2
    for sx in (-1, 1):
        for sz in (-1, 1): B(0.1, H, 0.1, sx * (W / 2 - 0.03), H / 2, sz * (D / 2 - 0.03), col)
    # the lining, the hatch's frame, the service door
    B(W - 2 * t, H - 0.2, 0.01, 0, H / 2, zb + t + 0.005, ins)
    B(0.01, H - 0.2, D - 2 * t, -W / 2 + t + 0.005, H / 2, 0, ins); B(0.01, H - 0.2, D - 2 * t, W / 2 - t - 0.005, H / 2, 0, ins); B(W - 2 * t, 0.02, D - 2 * t, 0, H - 0.1, 0, ins)
    for s in (-1, 1): B(0.07, head - sill, 0.13, s * (ow / 2 + 0.01), (sill + head) / 2, zf - t / 2, col)
    B(ow + 0.09, 0.07, 0.13, 0, head + 0.01, zf - t / 2, col)
    B(0.05, dh, dw, W / 2 - 0.05, dh / 2 + 0.08, dz, col); C(0.012, 0.14, W / 2 + 0.03, 1.02, a + 0.09, steel, axis='z'); B(0.012, 0.03, 0.03, W / 2 - 0.005, 1.02, a + 0.09, steel)
    for s in (-1, 1): B(0.03, dh + 0.12, 0.07, W / 2 + 0.005, dh / 2 + 0.1, dz + s * (dw / 2 + 0.035), line)
    B(0.03, 0.07, dw + 0.14, W / 2 + 0.005, dh + 0.13, dz, line); B(0.3, 0.08, dw, W / 2 + 0.15, 0.04, dz, wood)
    # the counter outside on its painted front, a rail for bags under it, and the worktop inside
    B(ow + 0.2, 0.045, 0.62, 0, 0.92, zf + 0.12, wood); B(ow + 0.24, 0.02, 0.02, 0, 0.92, zf + 0.435, steel)
    B(ow + 0.05, 0.89, 0.05, 0, 0.445, zf + 0.10, col); n = int(ow / 0.62)
    for i in range(n + 1): B(0.05, 0.86, 0.025, -ow / 2 + i * ow / n, 0.45, zf + 0.135, white)
    B(ow, 0.10, 0.03, 0, 0.06, zf + 0.135, dark)
    B(W - 2 * t - 0.06, 0.04, 0.6, 0, 0.90, zb + t + 0.31, steel); B(W - 2 * t - 0.06, 0.8, 0.52, 0, 0.48, zb + t + 0.27, white);
    part[0] = 'fit'; n = int(W / 0.7)
    for i in range(n): x = -W / 2 + t + 0.03 + (i + 0.5) * (W - 2 * t - 0.06) / n; B(0.008, 0.74, 0.006, x + 0.33, 0.48, zb + t + 0.535, line); B(0.14, 0.014, 0.02, x, 0.78, zb + t + 0.54, steel)
    part[0] = 'stall'
    # roof with its painted edge, the lamps under it, the awning's bars and stripes
    B(W + 0.36, 0.12, D + 0.36, 0, H + 0.06, 0, col); B(W + 0.30, 0.05, D + 0.30, 0, H + 0.145, 0, line)
    B(ow - 0.4, 0.04, 0.10, 0, H - 0.15, zf - 0.55, glow); B(ow, 0.045, 0.06, 0, head + 0.12, zf + 0.05, glow)
    k = 10; aw = W - 0.1; out, drop = 1.1, 0.42; L = math.hypot(out, drop); an = math.atan2(drop, out); ya = H - 0.22
    for i in range(k):
        x = -aw / 2 + (i + 0.5) * aw / k; m = col if i % 2 == 0 else white
        B(aw / k, 0.018, L, x, ya - drop / 2, zf + out / 2, m, rx=an); B(aw / k - 0.004, 0.15, 0.012, x, ya - drop - 0.07, zf + out, m)
    for s in (-1, 1): kb.box('stall', 0.025, 0.025, 1.02, s * (aw / 2 - 0.05), ya - drop - 0.17, zf + 0.52, steel, rx=-0.32)
    part[0] = 'fit'
    # what stands inside: shelves on the back wall, and what each is for
    shelf = lambda x0, x1, y: (B(x1 - x0, 0.03, 0.26, (x0 + x1) / 2, y, zb + t + 0.14, wood), [B(0.025, 0.14, 0.2, x, y - 0.08, zb + t + 0.11, steel) for x in (x0 + 0.15, x1 - 0.15)])
    zs = zb + t + 0.14; zw = zb + t + 0.32; hw = W / 2 - t
    if kind == 'tackle':
        B(hw * 1.5, 0.95, 0.02, -0.2, 1.62, zb + t + 0.02, wood)
        for i in range(9):   # rods upright in a rack, a reel on each
            x = -hw * 0.9 + i * 0.17; C(0.007, 1.75, x, 1.80 + 0.03 * (i % 2), zb + t + 0.09, dark, verts=6, r2=0.003); C(0.013, 0.32, x, 1.08, zb + t + 0.09, wood, verts=8); C(0.032, 0.05, x, 1.26, zb + t + 0.13, (red, steel, blue)[i % 3], verts=12, axis='x')
        for r in range(3):
            for i in range(9): B(0.075, 0.13, 0.012, 0.42 + i * 0.105, 1.30 + r * 0.24, zb + t + 0.045, (yel, red, paper, grn, blue)[(i + r * 2) % 5]); B(0.02, 0.05, 0.012, 0.42 + i * 0.105, 1.30 + r * 0.24, zb + t + 0.055, steel)
        for i, x in enumerate((-1.5, -1.05, -0.6)): B(0.36, 0.17, 0.2, x, 1.01, zw, (red, blue, grn)[i]); B(0.37, 0.03, 0.21, x, 1.10, zw, dark); B(0.14, 0.02, 0.02, x, 1.145, zw, steel)
        for i in range(4): C(0.12, 0.24, 0.35 + i * 0.32, 1.04, zw, (white, yel)[i % 2], r2=0.14, verts=18); C(0.142, 0.015, 0.35 + i * 0.32, 1.165, zw, dark, verts=18)
    else:
        shelf(-hw + 0.05, hw - 0.05, 1.62); shelf(-hw + 0.05, hw - 0.05, 2.02)
        x = -hw + 0.18; i = 0
        while x < hw - 0.12:   # stacks of cups, jars and bottles
            if i % 4 == 0: C(0.045, 0.34, x, 1.805, zs, paper, r2=0.05, verts=14)
            elif i % 4 == 1: C(0.05, 0.17, x, 1.72, zs, (yel, red)[(i // 4) % 2], verts=14); C(0.052, 0.025, x, 1.815, zs, steel, verts=14)
            elif i % 4 == 2: B(0.17, 0.2, 0.16, x, 1.735, zs, (paper, wood)[(i // 4) % 2])
            else: C(0.032, 0.17, x, 1.72, zs, (red, yel, grn)[(i // 4) % 3], verts=12); C(0.012, 0.07, x, 1.835, zs, white, r2=0.006, verts=8)
            if i % 3 != 2: B(0.2, 0.15 + 0.05 * (i % 2), 0.18, x, 2.11 + 0.025 * (i % 2), zs, (paper, col, wood)[i % 3])
            x += 0.23; i += 1
        # the warm cabinet, the drinks tank, the fryer or griddle under its hood
        x = -hw + 0.55; B(0.7, 0.06, 0.42, x, 0.95, zw, steel); B(0.7, 0.05, 0.42, x, 1.44, zw, steel); B(0.68, 0.44, 0.01, x, 1.2, zw - 0.2, glow)
        for s in (-1, 1): B(0.025, 0.46, 0.42, x + s * 0.338, 1.2, zw, steel)
        for r in range(2): B(0.66, 0.012, 0.38, x, 1.07 + r * 0.17, zw, steel); [B(0.09, 0.05, 0.16, x - 0.26 + q * 0.13, 1.10 + r * 0.17, zw + 0.04, wood) for q in range(5)]
        x = hw - 0.5; C(0.15, 0.36, x, 1.17, zw, yel, verts=22); C(0.16, 0.05, x, 0.955, zw, steel, verts=22); C(0.16, 0.04, x, 1.37, zw, steel, verts=22); B(0.03, 0.05, 0.08, x, 1.01, zw + 0.17, dark)
        x = 0.35 if W < 5.5 else 0.6; B(0.62, 0.22, 0.5, x, 1.03, zw - 0.02, steel); B(0.54, 0.012, 0.36, x, 1.146, zw - 0.02, dark); [C(0.018, 0.03, x - 0.2 + q * 0.13, 1.03, zw + 0.245, dark, axis='z', verts=10) for q in range(4)]
    # napkins, sauces and a tip jar at the end of the counter; the board with what there is
    x = ow / 2 - 0.22; B(0.13, 0.12, 0.13, x, 1.0, zf + 0.08, steel); B(0.1, 0.02, 0.1, x, 1.065, zf + 0.08, paper)
    if kind != 'tackle':
        for q, m in enumerate((red, yel)): C(0.027, 0.15, x - 0.17 - q * 0.075, 1.018, zf + 0.08, m, verts=12); C(0.010, 0.05, x - 0.17 - q * 0.075, 1.115, zf + 0.08, m, r2=0.003, verts=8)
    C(0.045, 0.13, -ow / 2 + 0.2, 1.008, zf + 0.08, paper, verts=16)
    x = -ow / 2 + 0.42; B(0.5, 0.36, 0.02, x, 1.93, zf - t - 0.03, dark)
    for q in range(5): B(0.26 - 0.04 * (q % 3), 0.018, 0.006, x - 0.07, 2.05 - q * 0.058, zf - t - 0.017, paper); B(0.06, 0.018, 0.006, x + 0.18, 2.05 - q * 0.058, zf - t - 0.017, yel)
    kb.finish(os.path.join(OUT, name + '.glb'), meta={'prop': name, 'units_per_model': 1.0, 'hatch_m': [ow, sill, head], 'counter_m': 0.92}, render=os.environ.get('KELO_SHOTS') and os.path.join(os.environ['KELO_SHOTS'], name + '.png'))

stall('pier-stand', 5.0, 2.8125, 3.0, 'food')
stall('tackle-stand', 5.0, 2.8125, 3.0, 'tackle')
stall('food-stall', 6.25, 3.125, 3.125, 'food')
for n in ('pier-stand', 'tackle-stand', 'food-stall'): os.remove(os.path.join(OUT, n + '.footprint.json'))   # (the town's buildings want one, these do not)
