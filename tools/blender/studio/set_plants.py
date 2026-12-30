"""Boughs, young conifers and grass for the film sets (set_forest.py, set_indie_star.py)."""
import math, random
PI = math.pi; GREEN = (0x2f5a34, 0x3b6b3a, 0x274b30, 0x4a7a3f)


def bough(S, R, x, y, z, a, L, droop=0.35, green=GREEN):
    """a branch: its stalk, flat sprays of needles to both sides, hanging a little"""
    ca, sa = math.cos(a), math.sin(a); at = lambda t: (x + ca * L * t, y - droop * L * t * t, z + sa * L * t); S.rope([at(t / 4) for t in range(5)], 0.012, 0x4a3020, n=5)
    for i in range(1, 15):
        t = i / 14; p = at(t); w = 0.34 * L * (1.12 - t) + 0.04
        for sd in (-1, 1):
            e = (p[0] + (ca * 0.45 - sd * sa * 0.9) * w, p[1] - 0.1 * w - 0.03, p[2] + (sa * 0.45 + sd * ca * 0.9) * w); g = R.choice(green); d = 0.036 * L
            S.both([(p[0] - ca * d, p[1], p[2] - sa * d), (e[0] - ca * d * 0.6, e[1], e[2] - sa * d * 0.6), e, (p[0] + ca * d, p[1], p[2] + sa * d)], [(0, 1, 2, 3)], g)


def pine(S, R, x, y0, z, h, seed, bark=0x5c3a24, green=GREEN, bare=0.0):
    """a young one: whorls of boughs from bare (share of its height) up"""
    S.rod((x, y0 - 0.02, z), (x, y0 + h, z), 0.035 * h / 2, bark, 'matte', 7, 0.006); n = int(h * 5 * (1 - bare))
    for i in range(n):
        t = bare + (1 - bare) * (i + 0.5) / n; [bough(S, R, x, y0 + 0.18 + (h - 0.2) * t, z, 2 * PI * j / 6 + i * 0.9 + seed, (1 - t) * h * 0.34 + 0.08, 0.45, green) for j in range(6)]


def tuft(S, R, x, y, z, h, c, n=9):
    """a tuft of dry grass"""
    for i in range(n):
        a = R.uniform(0, 2 * PI); l = h * R.uniform(0.6, 1.1); dx, dz = math.cos(a), math.sin(a); w = 0.006; b = R.uniform(0.15, 0.5) * l
        S.both([(x - dz * w, y, z + dx * w), (x + dz * w, y, z - dx * w), (x + dx * b * 0.5 + dz * w * 0.7, y + l * 0.6, z + dz * b * 0.5 - dx * w * 0.7), (x + dx * b, y + l, z + dz * b), (x + dx * b * 0.5 - dz * w * 0.7, y + l * 0.6, z + dz * b * 0.5 + dx * w * 0.7)], [(0, 1, 2, 3, 4)], R.choice(c) if isinstance(c, tuple) else c)
