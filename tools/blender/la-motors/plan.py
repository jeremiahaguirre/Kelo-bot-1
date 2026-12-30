"""Pacific Motors: the plan both files are built by (js/lamotors.js LA_MOTORS holds the same numbers; tests/pacific-motors.test.js compares). Metres in the lot's frame:
x from its west edge east, z from Ocean Avenue's edge south, y up. The rooms are read off sheet A-102 in its own pixels: its 75'-0" workshop is 765 of them."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'studio'))
OUT = os.path.join(HERE, '..', '..', '..', 'assets', 'models', 'la-motors')
K, X0, Z0 = 22.86 / 765, 9.0, 1.5
def X(px): return X0 + (px - 150) * K
def Z(py): return Z0 + (1862 - py) * K
H, HS, HP = 4.7, 5.5, 2.75                       # showroom and offices, workshop and parts, the partitions
WEST, SHOP, OFF, SERV, EAST = X(150), X(320), X(690), X(1085), X(1385)       # walls running south
FRONT, OFRONT, REAR, MID, PARTS = Z(1862), Z(1805), Z(1080), Z(1450), Z(1577)  # walls running east
DOOR = (X(474) - 0.95, X(474) + 0.95)           # the automatic doors to Ocean Avenue, 1.9 m
BAYS = [(X(a), X(b)) for a, b in ((363, 472), (500, 608), (637, 745), (775, 885), (915, 1025))]
MIDS = [X(p) for p in (418, 555, 692, 829, 970)]
W, D = 78.525, 91.44
LOT = dict(x0=1.2, x1=50.9, x2=56.4, z0=32.2, z1=90.0)   # the car lot's fence; x2 its edge behind the delivery yard (z 63.6 on)
YARD = dict(x0=51.2, x1=75.5, z0=32.2, z1=63.6)
EQUIP = dict(x0=56.4, x1=75.5, z0=63.6, z1=77.0)
WASH = dict(x0=56.6, x1=64.9, z0=77.0, z1=90.0)
STAFF = dict(x0=65.2, x1=75.5, z0=79.2, z1=90.0)
STALL, DEEP, AISLE = 2.743, 5.486, 7.315        # 9 ft, 18 ft, 24 ft
GATE = (7.85, 12.85)                            # the two manual gates of the car lot, before its west aisle
SLIDE = ((LOT['x1'], 40.0, 48.0), (LOT['x2'], 66.0, 72.0))   # sliding gates: to the delivery yard, to the equipment yard (x, z0, z1)
ROWS = (14.005, 32.295)                         # where the two double rows begin (x), two stalls deep
RZ, RN, CAP = 46.9, 10, 1.4                     # the double rows: first stall's z, stalls, the green end
def stalls():
    """every painted bay: (kind, middle x, middle z, 'x' or 'z' its long way, a vehicle in it 1 or 0)"""
    S, h = [], DEEP / 2
    S += [('new', LOT['x0'] + h, 40.0 + (i + 0.5) * STALL, 'x', int(i not in (1, 9))) for i in range(15)]
    S += [('new', 14.5 + (i + 0.5) * STALL, LOT['z1'] - 0.1 - h, 'z', int(i not in (1, 2, 3, 4))) for i in range(14)]
    S += [('new', 15.5 + (i + 0.5) * STALL, LOT['z0'] + 0.2 + h, 'z', 1) for i in range(12)]
    for x in ROWS: S += [('new', x + (j + 0.5) * DEEP, RZ + (i + 0.5) * STALL, 'x', 1) for j in (0, 1) for i in range(RN)]
    S += [('access', 1.2 + h, 16.64 + 1.3715, 'x', 0)] + [('visit', 1.2 + h, 19.383 + (i + 0.5) * STALL, 'x', i) for i in range(2)]
    S += [('access', 50.4 + 1.3715, 2.0 + h, 'z', 0)] + [('visit', 53.143 + (i + 0.5) * STALL, 2.0 + h, 'z', int(i in (1, 2, 5, 6))) for i in range(7)] + [('visit', 50.4 + (i + 0.5) * STALL, 14.8 + h, 'z', int(i in (0, 2, 3, 6))) for i in range(8)]
    S += [('yard', EQUIP['x1'] - h, 66.0 + (i + 0.5) * STALL, 'x', 1) for i in range(3)] + [('staff', 66.0 + (i + 0.5) * STALL, STAFF['z1'] - h, 'z', int(i != 1)) for i in range(3)]
    return S
ANGLED = ((4.6, 85.3, 0.55), (9.6, 86.9, 1.15))  # the two at the cut corner (x, z, turned)
def green():
    """what is planted: x0, x1, z0, z1"""
    G = [(0, 1.0, 13.9, 24.6), (0, 1.0, 32.6, W * 0 + D), (1.0, 56.4, 90.2, D), (75.7, W, 32.6, D), (65.0, 75.7, 90.2, D), (47.9, W, 0, 1.6), (47.9, 71.6, 20.7, 24.6), (51.3, 56.2, 73.4, 84.0), (1.3, 6.9, 32.5, 38.4), (13.4, 15.3, 32.5, 37.9), (48.6, 50.7, 32.5, 37.9)]
    for x in ROWS: G += [(x, x + 2 * DEEP, RZ - CAP, RZ), (x, x + 2 * DEEP, RZ + RN * STALL, RZ + RN * STALL + CAP)]
    return G
def shrubs():
    """middle x, z and size of every shrub"""
    P = [(77.1, 33.8 + i * 3.05, 1.0 + 0.45 * ((i * 7) % 3) / 2) for i in range(19)] + [(0.5, 15.0 + i * 3.1, 0.55) for i in range(4)] + [(0.5, 34.0 + i * 4.7, 0.5) for i in range(12)]
    P += [(66.4 + i * 2.2, 90.8, 0.6) for i in range(5)] + [(2.6 + i * 1.7, 34.6 + (i % 2) * 1.6, 0.8) for i in range(3)] + [(53.0 + (i % 2) * 1.7, 74.8 + i * 1.7, 0.95) for i in range(5)] + [(49.5 + i * 2.6, 22.6, 0.75) for i in range(9)]
    P += [(49.6 + i * 2.35, 0.8, 0.5) for i in range(12)] + [(6 + i * 5.0, 90.8, 0.5) for i in range(10)] + [(14.3, 34.6, 0.6), (49.6, 34.6, 0.6)]
    for x in ROWS: P += [(x + 1.3 + i * 2.8, z, 0.5) for i in range(4) for z in (RZ - CAP / 2, RZ + RN * STALL + CAP / 2)]
    return P
LAMPS = [(ROWS[0] + DEEP, RZ - CAP / 2), (ROWS[1] + DEEP, RZ - CAP / 2), (ROWS[0] + DEEP, RZ + RN * STALL + CAP / 2), (ROWS[1] + DEEP, RZ + RN * STALL + CAP / 2), (0.6, 62.0), (76.4, 48.0), (60.0, 22.6), (76.4, 70.0)]
if __name__ == '__main__':
    import json
    out = dict(H=H, HS=HS, walls=dict(west=WEST, shop=SHOP, off=OFF, serv=SERV, east=EAST, front=FRONT, ofront=OFRONT, rear=REAR, mid=MID, parts=PARTS), door=DOOR, mids=MIDS, W=W, D=D, lot=LOT, yard=YARD, equip=EQUIP, wash=WASH, staff=STAFF, gate=GATE, slide=SLIDE, rows=ROWS, rz=RZ, rn=RN, cap=CAP, angled=ANGLED, stalls=stalls(), green=green(), shrubs=shrubs(), lamps=LAMPS)
    r = lambda v: round(v, 3) if isinstance(v, float) else {k: r(q) for k, q in v.items()} if isinstance(v, dict) else [r(q) for q in v] if isinstance(v, (list, tuple)) else v
    open(os.path.join(HERE, 'plan.json'), 'w').write(json.dumps(r(out)) + '\n'); print(len(stalls()), 'bays', sum(s[4] for s in stalls()) + len(ANGLED), 'vehicles in them')
