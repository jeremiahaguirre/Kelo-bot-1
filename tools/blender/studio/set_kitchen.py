"""The kitchen of the Sunny Crunch advert (js/lastudio.js laStageSet 'kitchen'). blender -b -P tools/blender/studio/set_kitchen.py
Sizes after EN 1116 kitchen units: base 600 deep, worktop at 900 (est. 40 thick), wall units 330 deep and 720 high from 1450 on; the table 720 high."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set
S = Set()
WALL, UNIT, UNIT2, WOOD, STEEL, BRASS, WHITE, RED = 0xe2bd62, 0xd8ccb2, 0xc9bb9d, 0x9a6536, 0xb9bfc5, 0xc79a3f, 0xe6e2d8, 0xb02f25
H = 3.6

def front(x, y, z, w, h, c=UNIT, knob=None, bar=None):
    """a framed door or drawer front, 20 mm thick, its panel let in 8 mm; z: the carcass' face"""
    S.box(x, y, z + 0.006, w, h, 0.012, UNIT2)
    r = 0.06 if h > 0.25 else 0.035
    for s in (-1, 1):
        S.box(x + s * (w / 2 - r / 2), y, z + 0.016, r, h, 0.008, c, 'satin', b=0.002); S.box(x, y if s < 0 else y + h - r, z + 0.016, w - 2 * r, r, 0.008, c, 'satin', b=0.002)
    if knob: S.push(knob[0], knob[1], z + 0.02, rx=math.pi / 2); S.turn([(0.006, 0), (0.006, 0.015), (0.016, 0.02), (0.014, 0.03)], BRASS, 'metal', n=10); S.pop()
    if bar: S.rod((x - 0.07, y + h / 2, z + 0.045), (x + 0.07, y + h / 2, z + 0.045), 0.006, BRASS); [S.rod((x + s * 0.055, y + h / 2, z + 0.02), (x + s * 0.055, y + h / 2, z + 0.045), 0.005, BRASS) for s in (-1, 1)]

def base(x0, x1, drawer=True):
    w, x = x1 - x0, (x0 + x1) / 2
    S.box(x, 0.1, 0.29, w - 0.002, 0.76, 0.56, UNIT); S.box(x, 0, 0.26, w, 0.1, 0.5, 0x3b352c)
    n = 2 if w > 0.65 else 1; dw = w / n
    for i in range(n):
        c = x0 + dw * (i + 0.5); top = 0.68 if drawer else 0.85
        front(c, 0.115, 0.57, dw - 0.006, top - 0.12, knob=(c + (dw / 2 - 0.05) * (1 if i == 0 else -1), top - 0.09))
        if drawer: front(c, 0.69, 0.57, dw - 0.006, 0.16, bar=True)

def wall_unit(x0, x1, y=1.45, h=0.72):
    w, x = x1 - x0, (x0 + x1) / 2; S.box(x, y, 0.155, w - 0.002, h, 0.31, UNIT); S.box(x, y + h, 0.17, w + 0.05, 0.05, 0.37, UNIT, 'satin', b=0.012)
    n = 2 if w > 0.65 else 1; dw = w / n
    for i in range(n): c = x0 + dw * (i + 0.5); front(c, y + 0.004, 0.31, dw - 0.006, h - 0.008, knob=(c + (dw / 2 - 0.05) * (1 if i == 0 else -1), y + 0.07))

# --- the flats: back with its window, two sides; from behind one sees the frames, braces and sandbags
WX0, WX1, WY0, WY1 = -0.75, 1.05, 1.1, 2.35
S.flat(-5, 5, H, 0, WALL, holes=[(WX0, WX1, WY0, WY1)])
for x in (-4.2, -1.6, 1.9, 4.2): S.brace(x, -0.06)
for s in (-1, 1):
    S.push(s * 5, 0, 2.2, ry=-s * math.pi / 2); S.flat(-2.2, 2.2, H, 0, WALL); [S.brace(q, -0.06, back=0.9) for q in (-1.5, 1.4)]
    S.box(0, 0, 0.008, 4.36, 0.12, 0.016, WHITE, 'satin'); S.box(0, 2.45, 0.012, 4.36, 0.05, 0.024, WHITE, 'satin', b=0.006); S.pop()
S.box(0, 2.45, 0.012, 9.96, 0.05, 0.024, WHITE, 'satin', b=0.006); S.box(0, H - 0.09, 0.03, 9.96, 0.09, 0.06, WHITE, 'satin', b=0.02)
# --- the window: frame, bars, sill; a painted morning on a board behind it
for x in (WX0, (WX0 + WX1) / 2, WX1): S.box(x, WY0, 0, 0.06, WY1 - WY0, 0.07, WHITE, 'satin', b=0.008)
for y in (WY0 - 0.03, (WY0 + WY1) / 2 - 0.02, WY1 - 0.03): S.box((WX0 + WX1) / 2, y, 0, WX1 - WX0 + 0.06, 0.05, 0.065, WHITE, 'satin', b=0.008)
S.box((WX0 + WX1) / 2, WY0 - 0.05, 0.1, WX1 - WX0 + 0.24, 0.035, 0.24, WHITE, 'satin', b=0.01)
SKY = [0x6fa3cf, 0x8fbadb, 0xb5d2e2, 0xdfe3d0, 0xf0dcae]
B0, B1, BZ = -1.7, 2.0, -0.9
for i in range(4): S.quad((B0, 2.9 - i * 0.3, BZ), (B0, 2.6 - i * 0.3, BZ), (B1, 2.6 - i * 0.3, BZ), (B1, 2.9 - i * 0.3, BZ), SKY[i], 'glow')
def hills(y, a, f, p, c, z, k='glow', foot=0.7):
    n = 28; X = [B0 + (B1 - B0) * i / n for i in range(n + 1)]; Y = [y + a * math.sin(f * x + p) + a * 0.4 * math.sin(2.7 * f * x + p * 2) for x in X]
    for i in range(n): S.quad((X[i], Y[i], z), (X[i], foot, z), (X[i + 1], foot, z), (X[i + 1], Y[i + 1], z), c, k)
hills(1.74, 0.09, 2.1, 0.4, 0x8fa9ae, BZ + 0.01); hills(1.58, 0.07, 1.7, 1.9, 0x7d9a62, BZ + 0.02); hills(1.42, 0.05, 1.3, 3.2, 0x5f8544, BZ + 0.03)
for x, y, r in ((-0.95, 1.55, 0.13), (-0.7, 1.5, 0.1), (0.75, 1.48, 0.14), (1.35, 1.52, 0.11)):   # (painted trees)
    S.quad((x - 0.015, y, BZ + 0.035), (x - 0.015, y - 0.22, BZ + 0.035), (x + 0.015, y - 0.22, BZ + 0.035), (x + 0.015, y, BZ + 0.035), 0x5b4630, 'glow')
    S.put([(x, y + 0.06, BZ + 0.04)] + [(x + r * math.cos(t * 0.628) * (1 + 0.12 * (t % 2)), y + 0.06 + r * math.sin(t * 0.628), BZ + 0.04) for t in range(10)], [(0, 1 + t, 1 + (t + 1) % 10) for t in range(10)], 0x44702f, 'glow')
for x in (B0 + 0.05, B1 - 0.05): S.box(x, 0, BZ - 0.03, 0.045, 2.9, 0.045, 0xb08a58)
S.brace(0.15, BZ - 0.02, 2.2, 0.8)
# curtains: two drawn aside and a short one over the top, on a brass rod
S.rod((WX0 - 0.25, WY1 + 0.12, 0.1), (WX1 + 0.25, WY1 + 0.12, 0.1), 0.012, BRASS)
for a, b in ((WX0 - 0.2, WX0 + 0.22), (WX1 - 0.22, WX1 + 0.2)): S.cloth(a, b, WY0 + 0.06, WY1 + 0.11, 0.1, 0xb9402f, 6, 0.022, gather=0.25, c2=0xe3d9c4)
S.cloth(WX0 - 0.2, WX1 + 0.2, WY1 - 0.2, WY1 + 0.115, 0.115, 0xb9402f, 24, 0.02, c2=0xe3d9c4)
# --- the row of units
base(-2.98, -2.18); base(-2.18, -1.38); base(-1.38, -0.78); base(-0.78, 1.08, drawer=False); base(1.08, 1.68); base(2.6, 3.4)
# worktop in oak, open where the sink is
def top(x0, x1, z0=0.0, z1=0.62): S.box((x0 + x1) / 2, 0.86, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0, WOOD, 'satin', b=0.005)
SX0, SX1 = -0.28, 0.58
top(-2.98, SX0); top(SX1, 1.68); top(2.6, 3.4); top(SX0, SX1, 0, 0.09); top(SX0, SX1, 0.52, 0.62)
S.box(0.15, 0.68, 0.305, 0.84, 0.012, 0.42, 0xdedbd2, 'satin')   # (the sink's bottom and sides: white enamel)
for x, w, z, d in ((SX0 + 0.01, 0.02, 0.305, 0.43), (SX1 - 0.01, 0.02, 0.305, 0.43)): S.box(x, 0.68, z, w, 0.225, d, 0xdedbd2, 'satin')
for z in (0.1, 0.51): S.box(0.15, 0.68, z, 0.86, 0.225, 0.02, 0xdedbd2, 'satin')
S.turn([(0.028, 0), (0.024, 0.03), (0.012, 0.05), (0.012, 0.24)], STEEL, 'metal', 0.15, 0.9, 0.055, 12)
S.rope([(0.15, 1.14, 0.055), (0.15, 1.19, 0.08), (0.15, 1.21, 0.14), (0.15, 1.19, 0.2), (0.15, 1.13, 0.215)], 0.011, STEEL, 'metal', 8)
for s in (-1, 1): S.turn([(0.02, 0), (0.016, 0.05), (0.03, 0.055), (0.026, 0.075)], STEEL, 'metal', 0.15 + s * 0.12, 0.9, 0.055, 10)
# tiles between worktop and wall units: 100 x 100, each a little different, on grey joints
S.box(-0.665, 0.9, 0.002, 4.65, 0.2, 0.004, 0x9c968a); S.box(-1.87, 1.1, 0.002, 2.22, 0.35, 0.004, 0x9c968a); S.box(1.37, 1.1, 0.002, 0.6, 0.35, 0.004, 0x9c968a); S.box(2.53, 0.9, 0.002, 1.75, 0.55, 0.004, 0x9c968a)
TILES = [0x9fc4c0, 0x94bab7, 0xa9cbc5, 0x9abfbc]; seed = 7
for i in range(64):
    x = -2.93 + i * 0.1
    for j in range(5):
        y = 0.905 + j * 0.108
        if WX0 - 0.14 < x < WX1 + 0.14 and j > 0: continue
        seed = (seed * 1103515245 + 12345) & 0x7fffffff
        S.quad((x - 0.046, y + 0.1, 0.008), (x - 0.046, y, 0.008), (x + 0.046, y, 0.008), (x + 0.046, y + 0.1, 0.008), TILES[(seed >> 16) % 4], 'satin')
wall_unit(-2.98, -2.18); wall_unit(-2.18, -1.38); wall_unit(2.6, 3.4)
# two open shelves right of the window, with what stands on them
for y in (1.45, 1.8): S.box(1.36, y, 0.13, 0.52, 0.025, 0.24, WOOD, 'satin', b=0.004); [S.box(1.36 + s * 0.2, y - 0.1, 0.05, 0.02, 0.1, 0.08, BRASS, 'metal') for s in (-1, 1)]
def jar(x, y, z, c, r=0.045, h=0.14): S.turn([(r * 0.92, 0), (r, 0.01), (r, h * 0.8), (r * 0.8, h * 0.88)], c, 'satin', x, y, z, 14); S.turn([(r * 0.86, 0), (r * 0.86, 0.022), (r * 0.7, 0.03)], RED, 'satin', x, y + h * 0.87, z, 14)
for i, c in enumerate((0xc9a15a, 0x7a4a28, 0xd8c79c, 0x8a2f22)): jar(1.17 + i * 0.125, 1.475, 0.13, c, 0.045, 0.13 + 0.03 * (i % 2))
def cup(x, y, z, c): S.turn([(0.028, 0), (0.04, 0.02), (0.042, 0.085), (0.036, 0.083), (0.03, 0.02)], c, 'satin', x, y, z, 14); S.rope([(x + 0.04, y + 0.07, z), (x + 0.066, y + 0.06, z), (x + 0.066, y + 0.035, z), (x + 0.04, y + 0.025, z)], 0.005, c, 'satin', 6)
for i, c in enumerate((RED, 0xd9b13b, 0x3f7d8c, WHITE)): cup(1.16 + i * 0.125, 1.825, 0.13, c)
# --- the stove (900 wide, 600 deep) with four rings and its oven, the hood over it
S.box(2.14, 0.1, 0.3, 0.9, 0.8, 0.6, RED, 'satin', b=0.012); S.box(2.14, 0, 0.28, 0.86, 0.1, 0.52, 0x22242a)
S.box(2.14, 0.9, 0.31, 0.9, 0.012, 0.6, 0x1d1f24, 'satin'); S.box(2.14, 0.9, 0.02, 0.9, 0.14, 0.03, STEEL, 'metal', b=0.006)
S.box(2.14, 0.2, 0.605, 0.76, 0.46, 0.02, 0x23262c, 'satin', b=0.008); S.box(2.14, 0.27, 0.617, 0.56, 0.26, 0.006, 0x0d1015, 'glass'); S.rod((1.82, 0.62, 0.645), (2.46, 0.62, 0.645), 0.01, STEEL); [S.rod((2.14 + s * 0.28, 0.62, 0.61), (2.14 + s * 0.28, 0.62, 0.645), 0.007, STEEL) for s in (-1, 1)]
for i in range(5): S.push(1.84 + i * 0.15, 0.78, 0.6, rx=math.pi / 2); S.turn([(0.024, 0), (0.022, 0.022), (0.017, 0.026)], 0x1b1d22, 'satin', n=12); S.pop()
for x in (1.92, 2.36):
    for z in (0.18, 0.45):
        S.turn([(0.06, 0), (0.055, 0.012)], 0x3a3d44, 'metal', x, 0.912, z, 14)
        for t in range(4): S.box(x + 0.06 * math.cos(t * 1.571), 0.915, z + 0.06 * math.sin(t * 1.571), 0.09, 0.02, 0.01, 0x17181c, ry=-t * 1.571)
S.turn([(0.1, 0), (0.115, 0.02), (0.1, 0.11), (0.05, 0.15), (0.03, 0.155)], 0xd9b13b, 'satin', 2.36, 0.935, 0.18, 18); S.rope([(2.29, 1.05, 0.18), (2.3, 1.17, 0.18), (2.42, 1.17, 0.18), (2.43, 1.05, 0.18)], 0.008, 0x1b1d22, 'satin'); S.rod((2.44, 0.98, 0.2), (2.52, 1.06, 0.23), 0.016, 0xd9b13b, 'satin', 8, 0.009)
S.put([(1.69, 1.55, 0.01), (2.59, 1.55, 0.01), (2.59, 1.55, 0.5), (1.69, 1.55, 0.5), (1.94, 1.95, 0.01), (2.34, 1.95, 0.01), (2.34, 1.95, 0.28), (1.94, 1.95, 0.28)], [(0, 1, 2, 3), (3, 2, 6, 7), (0, 3, 7, 4), (2, 1, 5, 6)], UNIT, 'satin'); S.box(2.14, 1.95, 0.145, 0.4, H - 1.95 - 0.1, 0.27, UNIT, 'satin'); S.box(2.14, 1.5, 0.255, 0.92, 0.055, 0.51, STEEL, 'metal', b=0.008)
# --- the fridge (700 x 700 x 1750, round-shouldered, 1950s) at the left end, a tall larder beside it
FR = 0x8fb8ae
S.box(-4.2, 0.08, 0.35, 0.7, 1.67, 0.62, FR, 'satin', b=0.06); S.box(-4.2, 0.13, 0.69, 0.68, 1.2, 0.05, FR, 'satin', b=0.022); S.box(-4.2, 1.35, 0.69, 0.68, 0.37, 0.05, FR, 'satin', b=0.022); S.box(-4.2, 0, 0.35, 0.6, 0.09, 0.5, 0x22242a)
for y0, y1 in ((0.95, 1.25), (1.4, 1.58)): S.rod((-3.93, y0, 0.755), (-3.93, y1, 0.755), 0.011, STEEL); S.rod((-3.93, y0 + 0.03, 0.71), (-3.93, y0 + 0.03, 0.755), 0.009, STEEL); S.rod((-3.93, y1 - 0.03, 0.71), (-3.93, y1 - 0.03, 0.755), 0.009, STEEL)
for x, y, c, a in ((-4.35, 1.05, 0xe3d9c4, 0.1), (-4.22, 0.9, 0xd9b13b, -0.08), (-4.38, 0.78, 0xc4695a, 0.05)): S.box(x, y, 0.717, 0.1, 0.13, 0.002, c, rz=a)
S.box(-3.4, 0.1, 0.29, 0.6, 2.07, 0.56, UNIT); S.box(-3.4, 0, 0.26, 0.6, 0.1, 0.5, 0x3b352c); front(-3.4, 0.115, 0.57, 0.594, 1.25, knob=(-3.16, 1.1)); front(-3.4, 1.375, 0.57, 0.594, 0.785, knob=(-3.16, 1.5)); S.box(-3.4, 2.17, 0.3, 0.65, 0.05, 0.62, UNIT, 'satin', b=0.012)
# a dresser corner on the right: plate rack with plates, a clock
S.box(4.1, 0.0, 0.25, 1.1, 0.8, 0.44, WOOD, 'satin', b=0.008); [front(4.1 + s * 0.27, 0.1, 0.47, 0.5, 0.62, 0xa06d3d, knob=(4.1 + s * 0.06, 0.6)) for s in (-1, 1)]
for y in (1.2, 1.55, 1.9): S.box(4.1, y, 0.1, 1.05, 0.022, 0.17, WOOD, 'satin'); [(S.push(3.72 + i * 0.25, y + 0.125, 0.06, rx=math.pi / 2 - 0.2), S.turn([(0.05, 0), (0.1, 0.012), (0.098, 0.018), (0.045, 0.006)], (WHITE, 0x9fc4c0, 0xd9b13b)[(i + int(y * 10)) % 3], 'satin', n=20), S.pop()) for i in range(4) if y < 1.9]
for s in (-1, 1): S.box(4.1 + s * 0.53, 0.8, 0.1, 0.022, 1.15, 0.17, WOOD, 'satin')
S.push(-1.07, 2.75, 0.02, rx=math.pi / 2); S.turn([(0.16, 0), (0.16, 0.03), (0.145, 0.04)], RED, 'satin', n=24); S.turn([(0.14, 0.041), (0.001, 0.042)], 0xf0ead8, 'matte', n=24, close=False); S.pop(); S.box(-1.07, 2.75, 0.066, 0.012, 0.1, 0.003, 0x1b1d22); S.box(-1.035, 2.744, 0.066, 0.07, 0.012, 0.003, 0x1b1d22)
# small things along the worktop: bread bin, toaster, spoons in a pot, a plant on the sill, a towel
S.box(-2.55, 0.9, 0.3, 0.38, 0.2, 0.26, 0xd9b13b, 'satin', b=0.05); S.rod((-2.62, 1.03, 0.435), (-2.48, 1.03, 0.435), 0.009, 0x1b1d22, 'satin')
S.box(-1.72, 0.905, 0.3, 0.29, 0.18, 0.17, STEEL, 'metal', b=0.035); [S.box(-1.72, 1.082, 0.3 + s * 0.035, 0.2, 0.005, 0.022, 0x15161a) for s in (-1, 1)]; S.box(-1.565, 0.98, 0.3, 0.03, 0.02, 0.04, 0x15161a)
S.turn([(0.05, 0), (0.06, 0.01), (0.055, 0.14)], 0x3f7d8c, 'satin', -1.1, 0.9, 0.22, 16)
for i in range(4): a = i * 1.6; S.rod((-1.1 + 0.02 * math.cos(a), 0.93, 0.22 + 0.02 * math.sin(a)), (-1.1 + 0.055 * math.cos(a), 1.17 + 0.02 * i, 0.22 + 0.04 * math.sin(a)), 0.006, 0xb98a52, 'matte', 6); S.turn([(0.004, 0), (0.022, 0.02), (0.018, 0.05), (0.004, 0.06)], 0xb98a52, 'matte', -1.1 + 0.055 * math.cos(a), 1.16 + 0.02 * i, 0.22 + 0.04 * math.sin(a), 8)
S.turn([(0.045, 0), (0.065, 0.1), (0.07, 0.1), (0.07, 0.115), (0.055, 0.115)], 0xb5673d, 'matte', 0.78, 1.085, 0.13, 14)
for i in range(11): a = i * 2.4; r = 0.03 + 0.007 * i; S.put([(0.78, 1.19, 0.13), (0.78 + r * math.cos(a) - 0.03 * math.sin(a), 1.27 + 0.012 * (i % 5), 0.13 + r * math.sin(a) + 0.03 * math.cos(a)), (0.78 + 2 * r * math.cos(a), 1.31 + 0.014 * (i % 5), 0.13 + 1.4 * r * math.sin(a)), (0.78 + r * math.cos(a) + 0.03 * math.sin(a), 1.27 + 0.012 * (i % 5), 0.13 + r * math.sin(a) - 0.03 * math.cos(a))], [(0, 1, 2, 3), (3, 2, 1, 0)], 0x4c7f35)
S.rod((-0.62, 0.8, 0.63), (-0.3, 0.8, 0.63), 0.007, BRASS); S.cloth(-0.58, -0.34, 0.42, 0.805, 0.642, 0xe3d9c4, 4, 0.006, c2=0xb9402f)
# --- the table he stands behind (1.5 x 0.7, 0.72 high; middle 0.31, 2.62) with the breakfast on it: the jug and the spoon are his
TX, TZ, TY = 0.3125, 2.62, 0.72
S.box(TX, TY - 0.035, TZ, 1.5, 0.035, 0.7, WOOD, 'satin', b=0.008); S.box(TX, TY - 0.125, TZ, 1.36, 0.09, 0.56, RED, 'satin')
for a in (-1, 1):
    for b in (-1, 1): S.turn([(0.02, 0), (0.026, 0.06), (0.022, 0.1), (0.034, 0.5), (0.036, TY - 0.035)], RED, 'satin', TX + a * 0.66, 0, TZ + b * 0.26, 12)
BX, BZ2 = TX - 0.0875, TZ - 0.14
S.turn([(0.04, 0), (0.045, 0.008), (0.085, 0.045), (0.098, 0.072), (0.092, 0.072), (0.078, 0.045), (0.05, 0.02)], 0x3f7d8c, 'satin', BX, TY, BZ2, 24, close=False);
for i in range(26): a, r = i * 2.4, 0.015 * math.sqrt(i); S.box(BX + r * math.cos(a), TY + 0.055, BZ2 + r * math.sin(a), 0.017, 0.012, 0.017, (0xd89a35, 0xc98328, 0xe3b04c)[i % 3], ry=a, rx=0.3, b=0.003)
# the box of Sunny Crunch, its front to the camera: a sun over a bowl
S.push(TX + 0.55, TY, TZ - 0.05, ry=-0.2); S.box(0, 0, 0, 0.2, 0.3, 0.065, 0xe6b422, 'satin', b=0.002)
S.push(0, 0.165, 0.034, rx=math.pi / 2); S.turn([(0.05, 0), (0.05, 0.0015)], 0xf7e3a0, n=24); S.pop()
for i in range(12): a = i * math.pi / 6; S.put([(0.056 * math.cos(a - 0.12), 0.165 + 0.056 * math.sin(a - 0.12), 0.0345), (0.056 * math.cos(a + 0.12), 0.165 + 0.056 * math.sin(a + 0.12), 0.0345), (0.082 * math.cos(a), 0.165 + 0.082 * math.sin(a), 0.0345)], [(0, 1, 2)], 0xd2481f)
S.box(0, 0.245, 0.034, 0.19, 0.042, 0.002, RED); S.pop()
S.turn([(0.07, 0), (0.08, 0.01), (0.14, 0.06), (0.145, 0.075), (0.135, 0.075), (0.075, 0.018)], WHITE, 'satin', TX - 0.5, TY, TZ + 0.16, 22)
for x, y, z, c in ((-0.05, 0.075, 0.02, 0xb02f25), (0.04, 0.07, -0.05, 0xd98324), (0.03, 0.078, 0.05, 0x7d9a2f), (-0.02, 0.07, -0.05, 0xb02f25), (0, 0.13, 0, 0xd98324)): S.turn([(0.004, -0.036), (0.024, -0.03), (0.037, -0.008), (0.037, 0.01), (0.026, 0.03), (0.006, 0.033)], c, 'satin', TX - 0.5 + x, TY + y, TZ + 0.16 + z, 12)
cup(TX + 0.18, TY, TZ + 0.1, WHITE); [S.box(TX - 0.08 + (i - 2.5) * 0.07, TY, BZ2 + 0.01 + (j - 1.5) * 0.075, 0.07, 0.006, 0.075, (0xf0e9d8, 0xc8503f)[(i + j) % 2], 'satin') for i in range(6) for j in range(4)]
# --- his: the jug (origin at the middle of its grip) and the spoon
S.part('Jug'); S.push(0.075, -0.1, 0, ry=math.pi); S.turn([(0.045, 0), (0.052, 0.01), (0.062, 0.07), (0.05, 0.14), (0.043, 0.17), (0.05, 0.2), (0.046, 0.2), (0.039, 0.17), (0.046, 0.14)], 0xe9e4d8, 'satin', n=20); S.turn([(0.044, 0.15), (0.001, 0.151)], 0xf6f3ea, 'satin', n=16, close=False)
S.rope([(0.045, 0.17, 0), (0.08, 0.165, 0), (0.09, 0.13, 0), (0.085, 0.08, 0), (0.06, 0.055, 0)], 0.008, 0xe9e4d8, 'satin', 8); S.put([(-0.045, 0.2, -0.018), (-0.045, 0.2, 0.018), (-0.075, 0.205, 0), (-0.044, 0.165, 0)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 0xe9e4d8, 'satin'); S.pop()
S.part('Spoon'); S.push(ry=math.pi); S.box(0, -0.0015, 0, 0.13, 0.003, 0.009, STEEL, 'metal', b=0.001); S.turn([(0.001, 0), (0.017, 0.004), (0.02, 0.008)], STEEL, 'metal', 0.08, -0.003, 0, 12, close=False); S.pop()
S.export('set-kitchen')
