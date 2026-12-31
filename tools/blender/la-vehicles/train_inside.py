# The inside of the LA line's cars (js/latrain.js laBuildCar). blender -b --python tools/blender/la-vehicles/train_inside.py -> assets/models/la-vehicles/train-inside.glb
#
# After the inside of a Stadler FLIRT regional unit (the car's size: js/latrain.js). Coach seats in pairs, 0.475 m from middle to middle, cushion 0.43 m up and
# 0.43 m deep, back to 1.06 m with a head cushion (EN and UIC 567 seats are 0.42 to 0.45 m high; shapes est. from pictures); the backs lean clear of Kelo-1's
# backpack, which reaches 0.20 m behind the middle of his seat (measured in the game). Folding tables on wall brackets, luggage racks of bars on brackets, grab
# rails held from the ceiling, poles in their flanges, lamp strips with diffusers, door frames with their yellow sill line, door leaves with real panes.
#
# Everything here is written in the game's units (1.6 a metre) from the top of the floor (y 0), x along the car, z across; U1 makes metres of it. Parts:
#   seat    a pair, x forward, its middle at 0; drawn many times (js/latrain.js)
#   cabin   all that stands still in a car whose cab is at +x (the other car is this one turned half round)
#   leaf    a door leaf from the middle of its foot, +z outside
#   seat_far, cabin_far    the same in a few plain shapes, for seats further down the car and for a car seen from outside, through its windows
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
look.BITS = re.compile('^$'); look.INTO.clear(); look.COLOURED.clear(); SAME.clear()
look.COLOURED['tr_trim'] = .6; look.INTO.append((re.compile('^c_'), 'tr_trim'))      # (small dull things of any colour: one mesh a part, coloured at its corners)
for n, c, r in (('dark', 0x2b2f35, .6), ('shell', 0x4a5059, .6), ('grey', 0x9aa3ad, .6), ('panel', 0xc2c9d1, .6), ('pad', 0x8fa3bd, .7), ('table', 0xd9d4c8, .5), ('yellow', 0xf2c230, .6), ('red', 0xc62828, .5), ('green', 0x2fae5f, .5), ('black', 0x121418, .5), ('white', 0xf3f4f6, .5), ('blue', 0x1d4ed8, .5), ('amber', 0xffb020, .5)): colour('c_' + n, c, 0, r)
colour('tr_cloth', 0x234a8c, 0, .9); colour('tr_metal', 0xb8bec6, .85, .3); colour('tr_wall', 0xdfe4ea, .05, .6); colour('tr_lamp', 0xffffff, 0, .4); colour('tr_pole', 0xf2c230, .05, .72)
colour('tr_body', 0xe9edf1, .35, .32); mat('tr_glass', 0x23323f, metal=.2, rough=.08, alpha=.42)
BAYS = [-16.0, -13.5, -5.6, -2.8, 0, 2.8, 5.6, 13.5, 16.0]; HALF, W, H, DOOR, DW, DH, SILL, HEAD = 17.9, 4.64, 3.5, 10.4, 2.24, 3.1, 1.2, 2.75; SEAT = .69
BACK, CAB = -HALF + .35, HALF - 2.6; HW = W/2; Z = HW - .06 - .069      # (Z: the wall's lining)
X0, X1 = BACK + .149, CAB - .06                                         # the end wall's lining, the cab wall
start = begin(); mat('tr_glass', 0x23323f, metal=.2, rough=.08, alpha=.42)
U1 = Matrix.Scale(1/1.6, 4)
@contextmanager
def units():
    look._stack.append(look._stack[-1] @ U1)
    try: yield
    finally: look._stack.pop()

def loop(x0, x1, y0, y1, r, n=4):
    """A rectangle with round corners, against the clock."""
    out = []
    for cx, cy, a in ((x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180), (x1-r, y0+r, 270)): out += [(cx + r*math.cos(math.radians(a + 90*i/n)), cy + r*math.sin(math.radians(a + 90*i/n))) for i in range(n+1)]
    return out
def frame(x0, x1, y0, y1, r, sec, m, n=4):
    """A frame round an opening: sec [(how far outside the opening's edge, z)], a closed outline."""
    rows = [loop(x0-o, x1+o, y0-o, y1+o, max(.004, r+o), n) for o, z in sec]
    R = [[(rows[k][i][0], rows[k][i][1], sec[k][1]) for k in range(len(sec))] for i in range(len(rows[0]))]; loft(R + R[:1], m, cap=False)
def pads(xy, z0, z1, m, r=.05, b=0):
    """A cushion: the outline [(x, y)] across from z0 to z1, its two ends drawn in and rounded."""
    cx, cy = sum(p[0] for p in xy)/len(xy), sum(p[1] for p in xy)/len(xy); ring = lambda z, k: [(cx + (x-cx)*(1-k*r/.2), cy + (y-cy)*(1-k*r/.12), z) for x, y in xy]
    loft([ring(z0, .45), ring(z0 + r*.4, .13), ring(z0 + r, 0), ring(z1 - r, 0), ring(z1 - r*.4, .13), ring(z1, .45)] if r > .02 else [ring(z0, .45), ring(z0 + r, 0), ring(z1 - r, 0), ring(z1, .45)], m)

# --- A pair of coach seats -----------------------------------------------------------------------------------------------------------------------
with on(empty('seat', (0, 0, 10))), units():
    for s in both():
        a, b = .035, .700                       # one seat: from the middle armrest to the outer one
        pads([(-.36, .55), (.20, .525), (.305, .54), (.338, .60), (.325, .655), (.27, .688), (.05, SEAT), (-.36, SEAT-.012)], a, b, 'tr_cloth')
        for z in (a + .035, b - .035): pads([(-.30, .66), (.26, .66), (.285, .69), (.20, .712), (-.28, .712)], z - .034, z + .034, 'tr_cloth', .012)       # the raised sides
        # the back: small of the back, shoulders, all of it behind his backpack
        pads([(-.345, .67), (-.338, .84), (-.350, 1.06), (-.385, 1.30), (-.430, 1.48), (-.485, 1.49), (-.465, 1.06), (-.430, .67)], a, b, 'tr_cloth')
        for z in (a + .035, b - .035): pads([(-.335, .76), (-.318, .90), (-.335, 1.16), (-.385, 1.40), (-.42, 1.40), (-.37, 1.06), (-.36, .76)], z - .030, z + .030, 'tr_cloth', .012)
        pads([(-.425, 1.495), (-.408, 1.53), (-.405, 1.59), (-.415, 1.65), (-.435, 1.69), (-.465, 1.70), (-.495, 1.685), (-.510, 1.65), (-.495, 1.50)], a + .06, b - .06, 'c_pad', .06)                    # the head cushion
        # the shell behind it, a pocket on it, the pan under the cushion
        prism([(-.425, .50), (-.462, 1.06), (-.488, 1.52), (-.505, 1.62), (-.545, 1.62), (-.545, 1.50), (-.510, 1.06), (-.470, .50)], .012, .722, 'c_shell', b=.012)
        with at(-.497, .86, 0, rz=5.5): box(-.034, .0, -.13, .13, .12, .62, 'c_dark', .008); box(-.040, -.030, .118, .135, .11, .63, 'c_grey', .003)
        prism([(-.40, .555), (-.44, .50), (-.30, .455), (.22, .470), (.30, .535), (.20, .545)], .02, .715, 'c_shell', b=.01)
        # the outer armrest: a pad on its bracket, folded down
        box(-.40, .06, .862, .905, .708, .748, 'c_dark', .014, 2); prism([(-.485, .84), (-.36, .84), (-.34, .872), (-.485, .892)], .700, .742, 'c_shell', b=.004)
        # the handle at the back's upper corner for whoever walks by
        rail([(-.525, 1.30, .728), (-.545, 1.36, .732), (-.580, 1.56, .732), (-.555, 1.655, .70), (-.525, 1.63, .62)], .016, 'c_yellow', .05, 5, 1)
        # the frame: a leg with its foot on the floor, two beams along the pair
        box(-.30, .26, 0, .026, .405, .465, 'c_grey', .008); box(-.13, .01, .02, .49, .415, .455, 'c_shell', .010)
        prism([(-.30, .026), (-.13, .13), (-.13, .026)], .428, .442, 'c_shell', b=0); prism([(.01, .026), (.01, .13), (.26, .026)], .428, .442, 'c_shell', b=0)
    box(-.38, .05, .862, .905, -.020, .020, 'c_dark', .014, 2); prism([(-.485, .84), (-.35, .84), (-.33, .872), (-.485, .892)], -.020, .020, 'c_shell', b=.004)       # the armrest between them
    for x in (-.24, .16): box(x-.03, x+.03, .435, .485, -.70, .70, 'c_grey', .008)

# --- All that stands still in the car -------------------------------------------------------------------------------------------------------------
kept = [c for c in BAYS if abs(c) + 1.4 <= (min(CAB - .3, HALF - .4) if c > 0 else HALF - .4)]
SPANS = [(BACK + .1, -DOOR - DW/2), (-DOOR + DW/2, DOOR - DW/2), (DOOR + DW/2, HALF - .1)]
def windows():
    for a, b in SPANS:
        n = max(1, round((b - a)/2.6)); st = (b - a)/n
        for k in range(n): yield a + k*st + .13, a + (k+1)*st - .13
with on(empty('cabin')), units():
    for s in both():
        for a, b in windows():
            x0, x1 = max(a, X0 + .0), min(b, X1)
            if x1 - x0 < .5: continue
            frame(x0, x1, SILL, HEAD, .07, [(0, Z + .062), (.004, Z - .018), (.065, Z - .018), (.070, Z + .004)], 'c_grey', 2)
            # the ledge under it
            prism([(Z + .004, SILL - .085), (Z - .055, SILL - .080), (Z - .060, SILL - .060), (Z + .004, SILL - .045)], x0 - .06, x1 + .06, 'tr_metal', 'x', b=0)
        for a, b in SPANS:
            a, b = max(a, X0), min(b, X1)
            # below: panels with their joints, the heater's long cover with its slots
            n = max(1, round((b - a)/2.0)); st = (b - a)/n
            for k in range(n): box(a + k*st + .008, a + (k+1)*st - .008, .30, SILL - .10, Z - .014, Z + .004, 'c_panel', .006)
            prism([(Z + .004, 0), (Z - .13, 0), (Z - .13, .20), (Z - .10, .27), (Z + .004, .30)], a + .02, b - .02, 'c_grey', 'x', b=0)
            for k in range(int((b - a)/.5)):
                x = a + .25 + k*.5
                for y in (.07, .11, .15): flat([(x - .19, y, Z - .132), (x - .19, y + .018, Z - .132), (x + .19, y + .018, Z - .132), (x + .19, y, Z - .132)], 'c_dark')
            # the luggage rack: bars on brackets, a rail along its edge
            r0, r1 = a + .22, b - .22; n = max(2, round((r1 - r0)/1.33)); y = HEAD + .13
            for k in range(n + 1):
                x = r0 + .06 + (r1 - r0 - .12)*k/n
                prism([(Z + .004, y + .15), (Z + .004, y - .10), (Z - .03, y - .10), (Z - .20, y - .045), (Z - .46, y - .005), (Z - .46, y + .045), (Z - .05, y + .005), (Z - .025, y + .15)], x - .014, x + .014, 'c_shell', 'x', b=0)
                box(x - .035, x + .035, y - .12, y + .17, Z - .010, Z + .004, 'c_shell', 0)
            for q in range(5): z = Z - .085 - q*.074; box(r0, r1, y + .008, y + .020, z - .021, z + .021, 'tr_metal', 0)
            cyl((r0 - .02, y + .055, Z - .455), (r1 + .02, y + .055, Z - .455), .026, 'tr_metal', seg=8)
            for x in (r0 - .02, r1 + .02): ball(x, y + .055, Z - .455, .032, 'c_shell', 8)
        # the cove between wall and ceiling, the whole car long
        prism([(Z + .004, DH + .11), (Z + .004, H - .02), (Z - .46, H - .02), (Z - .43, H - .075), (Z - .10, DH + .13), (Z - .04, DH + .11)], X0, X1, 'tr_wall', 'x', b=0)
        prism([(Z - .035, DH + .105), (Z - .015, DH + .085), (Z + .004, DH + .085), (Z + .004, DH + .115), (Z - .035, DH + .118)], X0, X1, 'tr_metal', 'x', b=0)
        # lamp strips: a tray, diffusers with joints between them
        prism([(.73, H - .02), (.755, H - .075), (1.045, H - .075), (1.07, H - .02)], X0 + .3, X1 - .2, 'c_panel', 'x', b=0)
        n = 14; st = (X1 - X0 - .6)/n
        for k in range(n):
            a = X0 + .36 + k*st
            loft([[(x, H - .078, .782), (x, H - .108, .812), (x, H - .116, .90), (x, H - .108, .988), (x, H - .078, 1.018)] for x in (a, a + st - .05)], 'tr_lamp')
        # the grab rail: along the car, held from the ceiling
        cyl((X0 + .25, H - .5, 1.0), (X1 - .15, H - .5, 1.0), .033, 'tr_metal', seg=10)
        for x in (X0 + .25, X1 - .15): ball(x, H - .5, 1.0, .036, 'c_shell', 8)
        n = 11
        for k in range(n + 1):
            x = X0 + .5 + (X1 - X0 - .9)*k/n
            rail([(x, H - .5, 1.0), (x, H - .33, 1.07), (x, H - .22, 1.17), (x, H - .02, 1.17)], .018, 'tr_metal', .08, 5, 1)
            lathe([(.045, -.035), (.045, .035)], 'c_shell', 'x', x, H - .5, 1.0, 7); lathe([(.055, 0), (.050, -.016), (.018, -.026)], 'c_shell', 'y', x, H - .02, 1.17, 7, cap=False)
        for d in (-DOOR, DOOR):
            # the doorway: posts and header, the closing lamp and the red handle over it, the yellow line and the ribbed sill
            for o in (-1, 1): box(d + o*(DW/2 + .045) - .055, d + o*(DW/2 + .045) + .055, 0, DH + .09, Z - .035, Z + .098, 'tr_metal', .010)
            box(d - DW/2 - .10, d + DW/2 + .10, DH - .01, DH + .10, Z - .040, Z + .098, 'tr_metal', .010)
            box(d - .30, d + .30, DH + .16, DH + .27, Z - .135, Z - .085, 'c_black', .008); box(d - .035, d + .035, DH + .185, DH + .245, Z - .145, Z - .13, 'c_amber', .006)
            box(d + .52, d + .72, DH + .15, DH + .28, Z - .140, Z - .08, 'c_red', .008); rail([(d + .56, DH + .19, Z - .135), (d + .56, DH + .19, Z - .17), (d + .68, DH + .19, Z - .17), (d + .68, DH + .19, Z - .135)], .010, 'c_white', .02, 4, 1)
            box(d - DW/2, d + DW/2, 0, .008, Z - .27, Z - .15, 'c_yellow', 0)
            box(d - DW/2, d + DW/2, 0, .012, Z - .13, Z + .055, 'tr_metal', 0)
            for k in range(3): box(d - DW/2 + .02, d + DW/2 - .02, .012, .020, Z - .11 + k*.05, Z - .09 + k*.05, 'c_dark', 0)
            # the button on the post
            for o in (-1, 1):
                x = d + o*(DW/2 + .19); box(x - .07, x + .07, 1.28, 1.52, Z - .045, Z + .004, 'c_shell', .012)
                with at(x, 1.42, Z - .045, rx=180): lathe([(.046, 0), (.046, .012), (.038, .014)], 'c_white', seg=14, cap=False); lathe([(.038, .010), (.030, .022), (0, .024)], 'c_green', seg=14, cap=False)
        # folding tables under the windows: the top with its rim, hinge, wall plate, two arms
        for c in kept:
            y = .90; x0, x1, z0, z1 = c - .33, c + .33, Z - .50, Z - .045
            loft([[(x, h, z) for x, z in loop(x0 + e, x1 - e, z0 + e, z1 - e, .07 - e*.5, 3)] for h, e in ((y - .022, .008), (y + .012, 0), (y + .018, .010), (y + .010, .024))], 'c_table')
            with at(c + .20, y + .0105, Z - .36): lathe([(.062, 0), (.060, .004), (.050, .001)], 'c_grey', 'y', seg=12, cap=False)
            box(c - .30, c + .30, y - .20, y + .03, Z - .022, Z + .004, 'c_shell', .008); cyl((c - .30, y - .012, Z - .040), (c + .30, y - .012, Z - .040), .016, 'tr_metal', seg=5)
            for o in (-1, 1):
                x = c + o*.24; box(x - .035, x + .035, .52, .66, Z - .028, Z - .008, 'c_shell', 0); loft([[(x + e, y - .030, Z - .36), (x + e, y - .060, Z - .36), (x + e, .565, Z - .030), (x + e, .605, Z - .030)] for e in (-.012, .012)], 'tr_metal')
                cyl((x - .02, y - .045, Z - .355), (x + .02, y - .045, Z - .355), .020, 'c_shell', seg=6); cyl((x - .02, .585, Z - .040), (x + .02, .585, Z - .040), .022, 'c_shell', seg=6)
    # the poles by the doors, in their flanges
    for d in (-DOOR, DOOR):
        for o in (-1, 1):
            x, z = d + o*1.45, .55*o; cyl((x, .01, z), (x, H - .03, z), .036, 'tr_pole', seg=12, cap=False)
            for y, k in ((0, 1), (H - .02, -1)): lathe([(.085, 0), (.085, k*.012), (.060, k*.022), (.050, k*.075), (.036, k*.080)], 'tr_metal', 'y', x, y, z, 14, cap=False)
            lathe([(.036, -.02), (.044, -.016), (.044, .016), (.036, .02)], 'tr_metal', 'y', x, 1.55, z, 12, cap=False)
    # the ceiling: its joints, the air's long slots down the middle
    n = 13; st = (X1 - X0)/n
    for k in range(n):
        a = X0 + k*st
        if k: box(a - .010, a + .010, H - .050, H - .040, -.70, .70, 'c_grey', 0)
        box(a + .30, a + st - .30, H - .060, H - .040, -.17, .17, 'c_panel', .006)
        for z in (-.075, 0, .075): flat([(a + .36, H - .0615, z - .012), (a + st - .36, H - .0615, z - .012), (a + st - .36, H - .0615, z + .012), (a + .36, H - .0615, z + .012)], 'c_dark')
    # the two ends: a door with its window and handle in a frame; the line's name over it
    for x, f in ((X0, 'x'), (X1, '-x')):
        with wall(x, 0, 0, f):
            box(-.70, .70, 0, 2.62, -.004, .030, 'c_panel', .008); frame(-.64, .64, .11, 2.56, .05, [(0, .028), (0, .055), (.03, .060), (.10, .050), (.10, 0), (.05, 0)], 'c_grey')
            frame(-.30, .30, 1.25, 2.25, .08, [(0, .028), (.004, .042), (.035, .044), (.05, .030)], 'c_dark'); flat([(u, v, .037) for u, v in loop(-.30, .30, 1.25, 2.25, .08, 3)], 'c_black')
            rail([(.50, 1.00, .030), (.50, 1.00, .085), (.50, 1.36, .085), (.50, 1.36, .030)], .014, 'tr_metal', .03); box(-.62, .62, .13, .30, .028, .034, 'tr_metal', .002)
            box(-.95, .95, 2.76, 3.04, -.004, .050, 'c_black', .012)
            with at(0, 2.90, .050): text('VALLEY - LA LINE', .13, 'c_amber')
    # an extinguisher on the cab wall, by its door
    with wall(X1, 0, 1.12, '-x'):
        box(-.09, .09, .55, 1.12, -.004, .016, 'c_white', .006); lathe([(0, .50), (.066, .505), (.074, .53), (.074, .86), (.055, .92), (.026, .95), (.026, .99), (0, .99)], 'c_red', 'y', 0, 0, .092, 14)
        box(-.05, .05, .985, 1.01, .05, .14, 'c_black', .004); hose([(.03, .98, .10), (.085, .90, .11), (.088, .72, .10)], .010, 'c_black', 5, 3); box(-.082, .082, .70, .725, .0, .17, 'c_shell', .004)

# --- A door leaf ----------------------------------------------------------------------------------------------------------------------------------
with on(empty('leaf', (0, 0, -10))), units():
    w, x, y0, y1 = .55, .41, 1.17, 2.67
    for z0, z1, m in ((0, .035, 'tr_body'), (-.040, 0, 'tr_wall')):
        for q in ((-w, -x, 0, DH), (x, w, 0, DH), (-x - .01, x + .01, 0, y0), (-x - .01, x + .01, y1, DH)): box(*q, z0, z1, m, 0)
    box(-w + .015, w - .015, .90, 1.0, .034, .040, 'c_blue', 0)
    quad(-x, x, y0, y1, 0, 'tr_glass')
    frame(-x, x, y0, y1, .09, [(-.022, -.030), (-.022, .030), (-.010, .046), (.022, .046), (.022, -.050), (-.010, -.050)], 'c_black')
    for s in (-1, 1): box(s*w - .012, s*w + .010, .01, DH - .01, -.046, .038, 'c_black', 0)
    rail([(x + .07, 1.30, -.036), (x + .07, 1.30, -.085), (x + .07, 1.75, -.085), (x + .07, 1.75, -.036)], .014, 'c_grey', .03)
    box(-.36, .36, .10, .13, -.046, -.038, 'c_grey', 0)
# --- The same, plain ------------------------------------------------------------------------------------------------------------------------------
with on(empty('seat_far', (0, 0, 14))), units():
    prism([(-.36, .54), (.30, .54), (.335, .62), (.27, SEAT), (-.36, SEAT)], -.700, .700, 'tr_cloth', b=0); prism([(-.345, .67), (-.350, 1.06), (-.430, 1.49), (-.485, 1.49), (-.430, .67)], -.700, .700, 'tr_cloth', b=0)
    prism([(-.425, .46), (-.488, 1.52), (-.545, 1.60), (-.510, 1.06), (-.470, .46)], -.722, .722, 'c_shell', b=0); prism([(-.42, .46), (.26, .46), (.30, .545), (-.42, .56)], -.715, .715, 'c_shell', b=0)
    for s in both():
        prism([(-.425, 1.50), (-.408, 1.60), (-.435, 1.69), (-.495, 1.685), (-.495, 1.50)], .095, .640, 'c_pad', b=0); box(-.30, .26, 0, .026, .405, .465, 'c_grey', 0); box(-.13, .01, .02, .47, .415, .455, 'c_shell', 0)
        box(-.49, .06, .855, .905, .700, .748, 'c_dark', 0); box(-.585, -.520, 1.32, 1.60, .700, .740, 'c_yellow', 0)
    box(-.49, .05, .855, .905, -.020, .020, 'c_dark', 0)
with on(empty('cabin_far', (0, 0, -14))), units():
    for s in both():
        for a, b in windows():
            x0, x1 = max(a, X0), min(b, X1)
            if x1 - x0 > .5: frame(x0, x1, SILL, HEAD, .07, [(0, Z + .062), (.004, Z - .018), (.065, Z - .018), (.070, Z + .004)], 'c_grey', 1)
        for a, b in SPANS:
            a, b = max(a, X0), min(b, X1); quad_ = lambda y0, y1, z, m: flat([(a, y0, z), (a, y1, z), (b, y1, z), (b, y0, z)], m)
            quad_(.30, SILL - .10, Z - .014, 'c_panel'); prism([(Z + .004, 0), (Z - .13, 0), (Z - .13, .20), (Z + .004, .30)], a + .02, b - .02, 'c_grey', 'x', b=0)
            y = HEAD + .13; box(a + .22, b - .22, y + .008, y + .022, Z - .44, Z + .003, 'c_grey', 0); box(a + .20, b - .20, y + .015, y + .08, Z - .48, Z - .43, 'c_grey', 0)
        prism([(Z + .004, DH + .11), (Z + .004, H - .02), (Z - .46, H - .02), (Z - .43, H - .075), (Z - .10, DH + .13)], X0, X1, 'c_white', 'x', b=0)
        prism([(.782, H - .02), (.782, H - .078), (.90, H - .116), (1.018, H - .078), (1.018, H - .02)], X0 + .36, X1 - .3, 'tr_lamp', 'x', b=0)
        cyl((X0 + .25, H - .5, 1.0), (X1 - .15, H - .5, 1.0), .033, 'c_grey', seg=5)
        for k in range(8): x = X0 + 2 + k*4.05; box(x - .02, x + .02, H - .5, H - .02, .99, 1.03, 'c_grey', 0)
        for d in (-DOOR, DOOR):
            for o in (-1, 1): box(d + o*(DW/2 + .045) - .055, d + o*(DW/2 + .045) + .055, 0, DH + .09, Z - .035, Z + .098, 'c_grey', 0)
            box(d - DW/2, d + DW/2, DH - .01, DH + .10, Z - .040, Z + .098, 'c_grey', 0); box(d - DW/2, d + DW/2, 0, .008, Z - .27, Z - .15, 'c_yellow', 0); box(d - DW/2, d + DW/2, 0, .012, Z - .13, Z + .055, 'c_grey', 0)
        for c in kept: box(c - .33, c + .33, .878, .918, Z - .50, Z - .01, 'c_table', 0)
    for d in (-DOOR, DOOR):
        for o in (-1, 1): cyl((d + o*1.45, .01, .55*o), (d + o*1.45, H - .03, .55*o), .036, 'c_yellow', seg=6, cap=False)
    for x, f in ((X0, 'x'), (X1, '-x')):
        with wall(x, 0, 0, f): box(-.70, .70, 0, 2.62, -.004, .030, 'c_panel', 0); quad(-.30, .30, 1.25, 2.25, .0325, 'c_black'); box(-.95, .95, 2.76, 3.04, -.004, .050, 'c_black', 0)
os.environ['DRAFT'] = '1'      # (no scripts/vehicle-budget.mjs: it leaves out what is not seen from outside, and all of this is seen from inside)
finish('train-inside', folder=FOLDER)
