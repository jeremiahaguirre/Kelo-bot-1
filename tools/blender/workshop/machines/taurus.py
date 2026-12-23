# Haas GM-2-5AX (key taurus): 5-axis gantry mill. Haas: table 3.66 x 1.83 m, travels 3683 x 2222 x 998 mm, 1.905 m between the columns, a guard
# that travels with the bridge, 30 + 1 tools on a side-mount changer, 10 t; 5.74 x 3.63 x 3.48 m is its shipping size. The maker's pictures are
# blocked here: the shapes of the bridge, head, guard, cabinet, auger and all smaller things are est. Numbers as js/machinemodels.js GM2.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
L, D, H, T, tz, BY, BH, hx = 5.74, 3.63, 3.48, .80, .22, 2.30, .52, -2.12
zf, zb, dc, F, sx = tz+.9525+.15, tz-.9525-.15, .43, D/2, hx+.62
# --- the bed: a welded frame on pads, the table on it with nine T-slots, chip troughs each side with an auger
for x in [-2.7+i*1.08 for i in range(6)]:
    for z in (tz-.86, tz+.86): cyl((x, 0, z), (x, .02, z), .07, 'steel', seg=16, bev=.004); cyl((x, .015, z), (x, .09, z), .02, 'steel', seg=10, fine=False)
box(-L/2+.02, L/2-.02, .08, .20, tz-.95, tz+.95, 'anthracite', .010)
for z in (tz-.80, tz, tz+.80): box(-1.80, 1.80, .19, T-.17, z-.05, z+.05, 'haas', .008)
for x in [-1.75+i*.70 for i in range(6)]: box(x-.04, x+.04, .19, T-.17, tz-.78, tz+.78, 'haas', .006)
box(-1.83, 1.83, T-.18, T-.028, tz-.915, tz+.915, 'castIron', .008, 2)
n = 9
for i in range(n+1):
    a = tz-.915+(.018+i*.18-.099 if i else 0); c = tz-.915+(i*.18+.081 if i < n else 1.83)
    if i == 0: a = tz-.915; c = tz-.915+.081
    else: a = tz-.915+.081+(i-1)*.18+.018*1; c = tz-.915+.081+i*.18 if i < n else tz+.915
    box(-1.828, 1.828, T-.03, T, a+(.0 if i else .002), c-(0 if i < n else .002), 'castIron', .001)
for s in (-1, 1):
    z = tz+s*.905   # (the trough and auger lie under the table's edge, inside the rails)
    box(-1.95, 2.45, .20, .215, z-.10, z+.10, 'steel', 0); cyl((-1.95, .29, z), (2.45, .29, z), .022, 'steel', seg=10, fine=False)
    for k in range(29): 
        x = -1.9+k*.15
        with at(x, .29, z, rz=18): cyl((-.004, 0, 0), (.004, 0, 0), .068, 'castIron', seg=14, fine=False)
    for x in (-1.96, 2.45): box(x-.02, x+.02, .19, .38, z-.10, z+.10, 'haas', .004)
# the fixture plates each side of the casting, their clamps' studs
for s in (-1, 1):
    x = .45+s*.92; box(x-.06, x+.06, T-.002, T+.03, tz-.70, tz+.70, 'steel', .004)
    for z in (tz-.55, tz-.18, tz+.18, tz+.55): cyl((x, T+.028, z), (x, T+.075, z), .012, 'steel', seg=8, fine=False); cyl((x, T+.028, z), (x, T+.046, z), .022, 'dark', seg=6, fine=False)
# the way up to the table at its open end, inside the rails: four rises of 20 cm (est.), tread plate on a frame, a yellow edge to each (js/gmcasting.js GM_STEPS)
for i, (x0, x1) in enumerate(((2.60, 2.84), (2.36, 2.60), (2.12, 2.36), (1.86, 2.12))):
    y = .20*(i+1); box(x0-.004, x1+.012, y-.030, y, tz-.34, tz+.34, 'castIron', .003); box(x1-.022, x1+.014, y-.032, y+.002, tz-.34, tz+.34, 'yellow', .003, fine=False)
    box(x1-.012, x1-.004, y-.20+(.0 if i else .01), y-.028, tz-.33, tz+.33, 'anthracite', 0)
    for s in (-1, 1): box(x0, x1, .02, y-.028, *sorted((tz+s*.325, tz+s*.34)), 'anthracite', .002)
# --- the rails: ground beams with linear ways, racks and bellows' end plates; yellow stops
for z, s in ((zf, 1), (zb, -1)):
    box(-L/2, L/2, 0, .26, z-.15, z+.15, 'haas', .010, 2); box(-L/2+.04, L/2-.04, .255, .285, z-.11, z+.11, 'castIron', .003)
    for q in (-.075, .075): box(-L/2+.06, L/2-.06, .28, .325, z+q-.018, z+q+.018, 'steel', .004)
    box(-L/2+.06, L/2-.06, .28, .305, z-.012, z+.012, 'castIron', .002)
    for e in (-1, 1): a, b = sorted((e*(L/2-.05), e*(L/2-.002))); box(a, b, .25, .42, z-.13, z+.13, 'yellow', .006); cyl((e*(L/2-.05), .36, z), (e*(L/2-.11), .36, z), .03, 'rubber', seg=14)
    for x in [-2.5+i*.625 for i in range(9)]: box(x-.004, x+.004, .03, .235, z+s*.146, z+s*.152, 'dark', 0, fine=True)
    box(s*0-L/2+.02, L/2-.02, .10, .20, *sorted((z+s*.005, z-s*.17)), 'haas', .004)
# cross ties at the ends, the bed to the beams
for x in (-2.72, 2.72): box(x-.07, x+.07, .08, .24, zb+.1, zf-.1, 'haas', .008)
# the cable chain along the back rail's outside, in its tray
box(-L/2+.10, L/2-.10, .02, .06, zb-.42, zb-.17, 'steel', .003); [box(-L/2+.10+k*.055, -L/2+.146+k*.055, .06, .115, zb-.35, zb-.24, 'plasticDark', .004) for k in range(52)]
box(-L/2+.10, L/2-.10, .02, .24, zb-.435, zb-.42, 'haas', .003)
for x in (-2.5, -1.2, .1, 1.4, 2.6): box(x-.04, x+.04, .02, .14, zb-.42, zb-.13, 'dark', .003)
# at the north end behind: the electrical cabinet and the coolant tank stand inside the footprint
box(1.62, 2.84, .06, 1.95, -F, -F+.47, 'haas', .012, 2); box(1.64, 2.82, 0, .07, -F+.03, -F+.44, 'dark', .004)
for a, b in ((1.65, 2.226), (2.234, 2.81)): box(a, b, .10, 1.91, -F+.462, -F+.482, 'haas', .008, 2); louvre((a+b)/2, .36, -F+.482, .36, .24, 8); 
for x in (2.17, 2.29): box(x-.014, x+.014, .95, 1.13, -F+.478, -F+.505, 'black', .004)
label('volt', 1.80, 1.62, -F+.4835, .13, .13); label('plate', 2.60, 1.62, -F+.4835, .20, .13); cbox(2.0, 1.62, -F+.488, .10, .10, .014, 'yellow', .003); cyl((2.0, 1.62, -F+.49), (2.0, 1.62, -F+.515), .03, 'red', seg=16, bev=.004)
box(1.95, 2.55, 1.945, 2.22, -F+.05, -F+.42, 'lightGrey', .010, 2); louvre(2.25, 2.08, -F+.42, .46, .18, 6)
tube([(1.75, .10, -F+.40), (1.70, .10, zb-.36), (1.5, .09, zb-.30)], .035, 'cable', 10, .05, .02, False)
# --- the bridge
with part('gantry'):
    for z, s in ((zf, 1), (zb, -1)):
        box(hx-dc, hx+dc, .345, .60, z-.15, z+.15, 'anthracite', .012, 2)          # the carriage on four blocks
        for x in (hx-.33, hx+.33):
            for q in (-.075, .075): box(x-.07, x+.07, .30, .352, z+q-.035, z+q+.035, 'dark', .004)
        for x in (hx-dc, hx+dc): box(x-.012, x+.012, .29, .40, z-.12, z+.12, 'rubber', .003)
        prism([(hx-.41, .595), (hx+.41, .595), (hx+.34, 1.25), (hx+.27, BY+.01), (hx-.36, BY+.01), (hx-.38, 1.25)], z-.135, z+.135, 'haas', 'z', .018, 2)
        box(hx-.24, hx+.18, .78, 1.55, *sorted((z+s*.130, z+s*.146)), 'haas', .008, 2); [cyl((x, y, z+s*.140), (x, y, z+s*.150), .008, 'steel', seg=6) for x in (hx-.21, hx+.15) for y in (.82, 1.51)]
        cyl((hx-.30, .47, z+s*.14), (hx-.30, .47, z+s*.02), .07, 'dark', seg=20)
    # the beam: a box casting with ribs, two ways and the ball screw on its front, end caps, the name on the outside
    box(hx-.34, hx+.24, BY, BY+BH, zb-.15, zf+.15, 'haas', .020, 2)
    for z in (zb-.152, zf+.152): box(hx-.31, hx+.21, BY+.03, BY+BH-.03, z-.008, z+.008, 'anthracite', .010, 2)
    for y in (.075, BH-.075): box(hx+.235, hx+.262, BY+y-.030, BY+y+.030, zb+.02, zf-.02, 'steel', .003); box(hx+.260, hx+.285, BY+y-.016, BY+y+.016, zb+.03, zf-.03, 'groundSteel', .003)
    cyl((hx+.262, BY+BH/2, zb+.05), (hx+.262, BY+BH/2, zf-.05), .016, 'chrome', seg=12, fine=False); [box(hx+.235, hx+.30, BY+BH/2-.05, BY+BH/2+.05, z-.04, z+.04, 'castIron', .005) for z in (zb+.06, zf-.06)]
    cyl((hx+.262, BY+BH/2, zb+.03), (hx+.262, BY+BH/2, zb-.24), .055, 'dark', seg=20)
    for k in range(6): z = zb+.15+k*(zf-zb-.3)/5; box(hx-.352, hx-.335, BY+.05, BY+BH-.05, z-.012, z+.012, 'haas', .004)
    # the cable chain on top of the beam, its tray
    box(hx-.30, hx-.08, BY+BH-.002, BY+BH+.012, zb+.05, zf-.05, 'steel', .002); [box(hx-.26, hx-.12, BY+BH+.010, BY+BH+.070, zb+.10+k*.055, zb+.146+k*.055, 'plasticDark', .004) for k in range(36)]
    # the guard that goes along, on his side: a framed screen with a big window, its foot on the carriage, the name over it
    g0, g1 = hx-dc, hx+dc+.35
    box(g0, g1, .48, .98, F-.05, F-.004, 'haas', .010, 2); box(g0, g1, 1.76, 2.02, F-.05, F-.004, 'haas', .010, 2); box(g0, g0+.12, .975, 1.765, F-.05, F-.005, 'haas', 0); box(g1-.12, g1, .975, 1.765, F-.05, F-.005, 'haas', 0)
    box(g0+.11, g1-.11, .97, 1.77, F-.032, F-.022, 'smoked', 0); frame(g0+.10, g1-.10, .965, 1.775, F-.012, F, .030, 'black', .004)
    box(g0+.02, g1-.02, 1.79, 1.99, F-.006, F-.001, 'anthracite', .002, fine=False); label('name-gm2', (g0+g1)/2, 1.89, F+.0002, .76, .19); label('hand', g0+.20, .84, F-.0025, .13, .13); label('mask', g0+.36, .84, F-.0025, .12, .12); label('laser', g0+.52, .84, F-.0025, .13, .13)
    box(g0+.01, g1-.01, .62, .64, F-.006, F+.0, 'haasRed', .001, fine=False)
    for x in (hx-.30, hx+.30): box(x-.04, x+.04, .50, .56, zf+.13, F-.04, 'anthracite', .006); box(x-.03, x+.03, 1.80, 1.86, zf+.10, F-.04, 'anthracite', .006)
    # the back column's: tool changer, a housing with the carousel seen through its opening, the double arm
    a, b = hx-dc+.04, hx+dc-.04; c0, c1 = -F, zb-.13
    box(a, b, .90, 1.96, c0, c0+.03, 'haas', .010, 2); box(a, b, 1.93, 1.96, c0, c1+.02, 'haas', .006); box(a, b, .90, .93, c0, c1+.02, 'haas', .006); box(a, a+.03, .90, 1.96, c0, c1+.02, 'haas', .006); box(b-.03, b, .90, 1.50, c0, c1+.02, 'haas', .006)
    louvre((a+b)/2, 1.20, c0, .40, .30, 8, '-z'); label('hand', b-.14, 1.70, c0-.0014, .12, .12, '-z')
    cy, cz = 1.42, (c0+c1)/2+.02
    cyl((hx-.10, cy, cz), (hx+.12, cy, cz), .06, 'steel', seg=18); cyl((hx+.10, cy, cz), (hx+.13, cy, cz), .30, 'anthracite', seg=36, bev=.006)
    for k in range(15):
        t = k*2*math.pi/15; y, z = cy+.262*math.cos(t), cz+.262*math.sin(t); cyl((hx+.12, y, z), (hx+.20, y, z), .024, 'dark', seg=12, fine=False); cyl((hx+.19, y, z), (hx+.27, y, z), .012, 'steel', seg=10, fine=False)
    box(hx-.30, hx-.08, cy-.10, cy+.10, cz-.10, cz+.10, 'anthracite', .010, 2); box(a+.02, hx-.29, cy-.05, cy+.05, cz-.05, cz+.05, 'haas', .006)
    # the pendant on an arm at the guard's edge: screen, keys, jog wheel, stop
    px, pz, py = g1-.17, F-.085, 1.30
    box(px-.17, px+.17, py-.24, py+.24, pz-.02, pz+.035, 'anthracite', .012, 2)
    with at(px, py, pz+.035):
        quad(-.02, .115, .0015, .25, .18, 'hmi'); frame(-.155, .115, .015, .215, -.002, .006, .009, 'black', .002)
        for r in range(5):
            for c in range(10):
                if c != 7: x = -.145+c*.0255; box(x-.0095, x+.0095, -.018-r*.026-.009, -.018-r*.026+.009, -.002, .005, 'haasRed' if (r, c) == (0, 9) else 'lightGrey' if c < 7 else 'plasticGrey', .001, fine=True)
        estop(.138, .185, 0, .015); cyl((.128, -.17, -.002), (.128, -.17, .014), .028, 'black', seg=22, bev=.003)
        for k, m in ((0, 'lampGreen'), (1, 'red')): cyl((-.13+k*.045, -.195, -.003), (-.13+k*.045, -.195, .010), .013, m, seg=14)
# the lights on the bridge's front corner
top = BY+BH
with part('gantry'): cyl((hx-.2, top-.01, zf), (hx-.2, top+.02, zf), .05, 'black', seg=16)
with part('gantry'): cyl((hx-.2, top+.01, zf), (hx-.2, 3.17, zf), .013, 'steel', seg=10, fine=False); tower(hx-.2, 3.16, zf, H, .028)
# --- the cross slide with its blocks, the ram's two ways and motor
with part('slide'):
    x0 = hx+.27
    box(x0+.03, x0+.15, BY-.02, top+.04, tz-.27, tz+.27, 'haas', .012, 2)
    for y in (.075, BH-.075):
        for z in (tz-.19, tz+.19): box(x0+.0, x0+.05, BY+y-.05, BY+y+.05, z-.06, z+.06, 'dark', .004)
    box(x0-.02, x0+.04, BY+BH/2-.05, BY+BH/2+.05, tz-.06, tz+.06, 'castIron', .005)
    for s in (-1, 1): box(x0+.148, x0+.175, BY-.01, top+.03, tz+s*.205-.022, tz+s*.205+.022, 'steel', .003)
    tube([(hx+.34, top+.03, tz-.17), (hx+.32, top+.20, tz-.16), (hx+.05, top+.22, tz-.13), (hx-.17, top+.075, tz-.10)], .030, 'cable', 10, .05, .02, False)
with part('ram'):
    box(sx-.20, sx+.17, BY-.02, H-.20, tz-.17, tz+.17, 'haas', .016, 2)
    for s in (-1, 1): box(sx-.185, sx-.03, BY-.01, H-.24, *sorted((tz+s*.165, tz+s*.186)), 'steel', .003)
    box(sx+.166, sx+.180, BY+.12, H-.32, tz-.12, tz+.12, 'anthracite', .006); label('name-gm2', sx+.1815, BY+.45, tz, .22, .055, 'x')
    cyl((sx-.02, H-.21, tz), (sx-.02, H-.08, tz), .075, 'dark', seg=22, bev=.006); box(sx-.10, sx+.06, H-.21, H-.19, tz-.10, tz+.10, 'anthracite', .004)
    cyl((sx, BY-.02, tz), (sx, BY-.0, tz), .150, 'steel', seg=32)
# --- the 5-axis head: the turning ring, the fork, the tilting spindle with its nose, coolant nozzles on it
with part('head'):
    cyl((sx, BY-.02, tz), (sx, BY-.075, tz), .152, 'castIron', seg=36, bev=.006); cyl((sx, BY-.07, tz), (sx, BY-.145, tz), .140, 'haas', seg=36, bev=.008)
    box(sx-.075, sx+.075, BY-.19, BY-.13, tz-.198, tz+.198, 'haas', .012, 2)
    for s in (-1, 1):
        a, b = sorted((tz+s*.135, tz+s*.200)); prism([(sx-.075, BY-.14), (sx+.075, BY-.14), (sx+.085, BY-.30), (sx+.05, BY-.385), (sx-.05, BY-.385), (sx-.085, BY-.30)], a, b, 'haas', 'z', .010, 2)
        cyl((sx, BY-.30, tz+s*.196), (sx, BY-.30, tz+s*.214), .062, 'anthracite', seg=26, bev=.004); [cyl((sx+.045*math.cos(q), BY-.30+.045*math.sin(q), tz+s*.212), (sx+.045*math.cos(q), BY-.30+.045*math.sin(q), tz+s*.218), .006, 'steel', seg=6) for q in [k*math.pi/3 for k in range(6)]]
with part('tilt'):
    py = BY-.30
    lathe([(.060, -.20), (.080, -.18), (.092, -.10), (.098, -.02), (.098, .08), (.080, .10)], sx, tz, 'anthracite', py, 30); cyl((sx, py, tz-.140), (sx, py, tz+.140), .055, 'steel', seg=24)
    cyl((sx, py-.205, tz), (sx, py-.18, tz), .046, 'steel', seg=24, bev=.002)
    for q in (.6, 2.2, 3.8, 5.4): tube([(sx+.082*math.cos(q), py-.13, tz+.082*math.sin(q)), (sx+.078*math.cos(q), py-.20, tz+.078*math.sin(q)), (sx+.060*math.cos(q), py-.245, tz+.060*math.sin(q))], .007, 'blue', 8, .02, fine=False)
with part('cutter'):
    y = py-.20
    cyl((sx, y-.03, tz), (sx, y+.01, tz), .031, 'chrome', seg=22, bev=.002); lathe([(.022, -.075), (.030, -.045), (.030, -.025)], sx, tz, 'steel', y, 22); lathe([(.046, -.155), (.050, -.115), (.030, -.085), (.022, -.070)], sx, tz, 'dark', y, 26)
    for k in range(5): q = k*2*math.pi/5; cbox(sx+.045*math.cos(q), y-.1475, tz+.045*math.sin(q), .014, .025, .014, 'brass', .001, fine=False)
save('taurus')
