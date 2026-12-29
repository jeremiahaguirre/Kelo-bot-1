# The tables he eats at in LA (js/lacoast.js laTables): the picnic tables at the park's food trucks, the round tables of the cafe, the ice cream shop and
# the boardwalk's food stalls. Original work, CC0. Run: blender -b --python tools/blender/buildings/la_tables.py -> assets/models/la-stands/{picnic,cafe}-table.glb
#
# Real size: a common 6 ft timber picnic table (published plans: top 72 x 28 in, 30 in high, benches 72 x 11 in and 18 in high, 60 in over both benches, 2x4 and 2x6
# timber); a cafe table 0.875 m across and 0.75 m high (est., 30 in is the usual height) on a cast foot 0.5 m across, a hole in its middle for the umbrella's pole.
# Origin: the middle, on the ground; the picnic table lies along x. Free under the top: 0.69 m, and at the benches' ends, where he gets in (nothing within 0.3 m).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-stands'))
SHOT = lambda n: os.environ.get('KELO_SHOTS') and os.path.join(os.environ['KELO_SHOTS'], n + '.png')

def picnic():
    kb.reset(1.0); B = lambda *a, **k: kb.box('table', *a, **k)
    wood = [kb.mat('TableWood' + 'ABC'[i], c, 0.8) for i, c in enumerate((0xd0b692, 0xc7ab85, 0xd9c2a0))]; under = kb.mat('TableFrame', 0xb39468, 0.85); bolt = kb.mat('TableBolt', 0x9aa1a8, 0.4, 0.8)
    L, t = 1.829, 0.038
    for i in range(5): B(L, t, 0.136, 0, 0.762 - t / 2, (i - 2) * 0.1438, wood[(i * 2) % 3])          # top: five boards, 6 mm apart
    for s in (-1, 1):
        for i in range(2): B(L, t, 0.136, 0, 0.457 - t / 2, s * (0.622 + (i - 0.5) * 0.142), wood[(i + (s > 0)) % 3])   # benches: two boards
    for sx in (-1, 1):
        x = sx * 0.56
        B(t, 0.089, 0.68, x, 0.762 - t - 0.0445, 0, under); B(t, 0.089, 1.50, x + sx * t, 0.457 - t - 0.0445, 0, under)      # the bearer under the top, the one the benches lie on
        y1 = 0.762 - t - 0.005; z0, z1 = 0.60, 0.24; ln = math.hypot(z0 - z1, y1); an = math.atan2(z0 - z1, y1)
        for s in (-1, 1):
            B(t, ln - 0.045, 0.089, x, y1 / 2, s * (z0 + z1) / 2, under, rx=-s * an)
            for y in (0.375, 0.68):
                z = s * (z0 - (z0 - z1) * y / y1)
                for dz in (-0.018, 0.018): kb.cyl('table', 0.009, 0.012, x + sx * (0.063 if y < 0.5 else 0.025), y, z + dz, bolt, axis='x', verts=8)
        B(0.50, 0.075, t, sx * 0.30, 0.55, 0, under, rz=sx * 0.62)                                       # the brace down to the bearer
    B(t, 0.075, 0.62, 0, 0.762 - t - 0.0375, 0, under)                                                      # a batten under the middle of the top
    kb.finish(os.path.join(OUT, 'picnic-table.glb'), meta={'prop': 'picnic-table', 'units_per_model': 1.0, 'top_m': 0.762, 'bench_m': 0.457, 'bench_z_m': 0.622, 'half_top_m': 0.3556}, render=SHOT('picnic-table'))

def cafe():
    kb.reset(1.0); C = lambda *a, **k: kb.cyl('table', *a, **k)
    top = kb.mat('TableTop', 0xf1f2f4, 0.45); rim = kb.mat('TableRim', 0xb8bec6, 0.35, 0.8); leg = kb.mat('TableLeg', 0x4b5563, 0.5, 0.6)
    C(0.4375, 0.022, 0, 0.739, 0, top, verts=28); C(0.441, 0.014, 0, 0.737, 0, rim, verts=28, cap=False)
    C(0.13, 0.02, 0, 0.717, 0, leg, verts=10); C(0.032, 0.68, 0, 0.37, 0, leg, verts=8)
    C(0.25, 0.018, 0, 0.009, 0, leg, verts=20, cap=False); C(0.25, 0.03, 0, 0.033, 0, leg, verts=20, r2=0.05)
    kb.finish(os.path.join(OUT, 'cafe-table.glb'), meta={'prop': 'cafe-table', 'units_per_model': 1.0, 'top_m': 0.75, 'half_top_m': 0.441}, render=SHOT('cafe-table'))

picnic(); cafe()
for n in ('picnic-table', 'cafe-table'): os.remove(os.path.join(OUT, n + '.footprint.json'))   # (the town's buildings want one, these do not)
