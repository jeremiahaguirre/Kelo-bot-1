# Kelo-1 - the bench of the desktop printers and the six machines on it (CC0, own work, no maker's picture could be opened from here: shapes est. from
# how such machines are built, no badges): a filament printer with a moving bed, three resin printers (a laser one, a projector one, an LCD one), the
# wash with its basket in the alcohol and the UV cure with its turntable.
# The machines stand on the bench: origin its top (y 0), metres at their real size; js/machinelooks.js ML_FIT puts them where the drawn ones stand.
# The working parts rest where js/machinemodels.js has them (fdmPrinterModel, slaPrinterModel, washStationModel, cureStationModel).
#   blender -b -P tools/blender/workshop/machines/desktop.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import machinelib as ml
from machinelib import *

def shell(x0, x1, y0, y1, z0, z1, mat, r=.03, t=.004):
    """A moulded hood, open below: its skin and its inside."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = ((x0+x1)/2 + v.co.x*(x1-x0), (y0+y1)/2 + v.co.y*(y1-y0), (z0+z1)/2 + v.co.z*(z1-z0))
    up = [e for e in bm.edges if max(v.co.y for v in e.verts) > y1 - 1e-6 or abs(e.verts[0].co.y - e.verts[1].co.y) > 1e-6]
    bmesh.ops.bevel(bm, geom=up, offset=r, segments=5, affect='EDGES', profile=.5)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.y < y0 + 1e-5 for v in f.verts)], context='FACES')
    ml._put(bm, mat, False)
def pads(w, d, r=.012, h=.012):
    for sx in (-1, 1):
        for sz in (-1, 1): cyl((sx*(w/2-.03), 0, sz*(d/2-.03)), (sx*(w/2-.03), h, sz*(d/2-.03)), r, 'rubber', seg=12, fine=False)

# --- the filament printer ------------------------------------------------------------------------------------------------------------------
def fdm():
    for sx in (-1, 1):                                                       # the bed's frame: two profiles between a front and a back plate
        box(sx*.12-.015, sx*.12+.015, .022, .052, -.205, .205, 'blackAnod', .002)
        for z in (-.2, .2): cyl((sx*.12, 0, z), (sx*.12, .024, z), .016, 'rubber', seg=14, fine=False)
        cyl((sx*.075, .064, -.205), (sx*.075, .064, .205), .004, 'groundSteel', seg=10, fine=False)
        for z in (-.2, .2): cbox(sx*.075, .062, z, .026, .024, .02, 'orange', .003, fine=False)      # the rods' holders
    for z in (-.21, .21): box(-.17, .17, .016, .056, z-.003, z+.003, 'blackAnod', .003)
    screws([(sx*.12, .037) for sx in (-1, 1)] + [(sx*.155, .036) for sx in (-1, 1)], .213, .004)
    cbox(0, .042, -.188, .042, .042, .038, 'black', .004); cyl((0, .042, -.17), (0, .042, -.158), .008, 'steel')
    cbox(0, .046, .19, .03, .03, .034, 'orange', .004); cyl((-.014, .046, .19), (.014, .046, .19), .009, 'steel', seg=12)
    for y in (.0385, .0535): box(-.003, .003, y-.0007, y+.0007, -.16, .19, 'rubber', 0, fine=True)
    with part('bed'):
        box(-.10, .10, .071, .077, -.10, .10, 'blackAnod', .003)               # the carriage on its bearings
        for sx in (-1, 1):
            for z in (-.07, .07): cbox(sx*.075, .066, z, .024, .016, .03, 'black', .003, fine=False)
        for sx in (-1, 0, 1):
            for sz in (-1, 0, 1): cyl((sx*.1, .074, sz*.1) if sx or sz else (0, .074, 0), (sx*.1, .092, sz*.1) if sx or sz else (0, .092, 0), .004, 'steel', fine=False)
        for sx in (-1, 0, 1): box(sx*.1-.008, sx*.1+.008, .072, .077, -.108, .108, 'blackAnod', 0)
        box(-.127, .127, .091, .0955, -.127, .127, 'dark', .002)                  # the heater
        box(-.124, .124, .0955, .097, -.12, .124, 'bronzeCast', .0005)           # the spring steel sheet on it, its tab in front
        prism([(-.03, .123), (.03, .123), (.02, .14), (-.02, .14)], .0955, .097, 'bronzeCast', 'y', 0)
        cbox(0, .088, -.125, .05, .012, .02, 'black', .003)
        tube([(0, .086, -.13), (.01, .07, -.16), (.05, .05, -.18), (.09, .045, -.19)], .005, 'cable', fine=False)
    # the upright frame: one plate with its opening
    P = (-.094, -.087)
    for sx in (-1, 1): box(min(sx*.162, sx*.215), max(sx*.162, sx*.215), .02, .545, *P, 'blackAnod', .003)
    box(-.215, .215, .53, .58, *P, 'blackAnod', .003); box(-.17, .17, .02, .034, *P, 'blackAnod', .002)
    for sx in (-1, 1):
        prism([(sx*.162, .53), (sx*.162, .50), (sx*.135, .53)], *P, 'blackAnod', 'z', 0)
        # the lift: motor at the foot, lead screw, smooth rod, the clip at the top
        cbox(sx*.17, .042, -.05, .042, .044, .042, 'black', .004); cbox(sx*.178, .068, -.062, .062, .012, .054, 'orange', .003)
        cyl((sx*.17, .064, -.05), (sx*.17, .083, -.05), .008, 'steel', seg=12, fine=False); cyl((sx*.17, .08, -.05), (sx*.17, .505, -.05), .004, 'groundSteel', seg=8, fine=False)
        cyl((sx*.187, .07, -.05), (sx*.187, .522, -.05), .004, 'groundSteel', seg=10, fine=False)
        cbox(sx*.182, .516, -.066, .05, .018, .046, 'orange', .003); screws([(sx*.198, .30), (sx*.198, .16), (sx*.198, .47)], -.087, .004)
        box(min(sx*.10, sx*.215), max(sx*.10, sx*.215), .02, .034, -.094, -.05, 'orange', .003)
    # power supply and control box on the frame's back
    box(.155, .225, .06, .25, -.146, -.094, 'black', .006); louvre(.19, .19, -.146, .05, .07, 6, '-z', 'dark'); cbox(.19, .095, -.147, .028, .02, .006, 'plasticGrey', .002)
    box(-.222, -.158, .07, .20, -.132, -.094, 'orange', .006); louvre(-.19, .135, -.132, .04, .08, 6, '-z', 'orange', 'black')
    with part('gantry'):
        for dy in (-.0225, .0225): cyl((-.17, .32+dy, -.05), (.17, .32+dy, -.05), .004, 'groundSteel', seg=10, fine=False)
        for sx in (-1, 1):
            box(sx*.183-.021, sx*.183+.021, .286, .354, -.066, -.034, 'orange', .005); cyl((sx*.17, .278, -.05), (sx*.17, .288, -.05), .011, 'brass', seg=12, fine=False)
        cbox(-.216, .32, -.05, .036, .042, .042, 'black', .004); cyl((.19, .32, -.036), (.19, .32, -.028), .009, 'steel', seg=12)
        for y in (.3125, .3275): box(-.20, .19, y-.0007, y+.0007, -.053, -.047, 'rubber', 0, fine=True)
    with part('head'):
        box(-.03, .03, .287, .353, -.062, -.036, 'orange', .005)                   # the carriage on the rods
        box(-.027, .027, .268, .35, -.036, -.006, 'black', .005)                    # the extruder's body, its motor beside it
        cbox(.0, .372, -.028, .042, .04, .036, 'black', .004); cyl((0, .372, -.012), (0, .372, -.004), .013, 'steel', seg=16)
        for i in range(8): cyl((0, .247+i*.0028, -.02), (0, .2484+i*.0028, -.02), .011, 'aluAnod', seg=14, fine=False)
        cyl((0, .24, -.02), (0, .27, -.02), .004, 'aluAnod', fine=False)
        cbox(0, .2385, -.018, .02, .011, .023, 'aluAnod', .001, fine=False); cyl((0, .2235, -.02), (0, .234, -.02), .0015, 'brass', .0045, fine=False)
        cbox(-.028, .30, -.02, .012, .03, .03, 'black', .003); cyl((-.034, .30, -.02), (-.036, .30, -.02), .012, 'dark', seg=14)     # the cooler's fan
        box(-.02, .02, .262, .312, -.007, .01, 'black', .004); cyl((0, .291, .009), (0, .291, .0115), .015, 'dark', seg=18)               # the part fan and its duct
        prism([(-.007, .265), (.01, .265), (.002, .232), (-.008, .236)], -.017, .017, 'orange', 'x', .001)
        cbox(.03, .338, -.02, .014, .016, .02, 'orange', .003)
        tube([(.01, .345, -.055), (.03, .40, -.08), (.08, .43, -.115), (.13, .36, -.135), (.17, .24, -.135)], .006, 'cable', 8, .02, fine=False)
    # the screen with its knob, tilted up to him
    with at(.17, .1, .205, rx=-20):
        box(-.066, .066, -.045, .042, -.02, .012, 'orange', .006); box(-.055, .026, -.03, .03, .01, .0135, 'black', .002); quad(-.015, 0, .0142, .072, .046, 'hmi')
        cyl((.045, .004, .01), (.045, .004, .026), .012, 'black', seg=20, bev=.002, fine=False); cyl((.045, -.024, .011), (.045, -.024, .0145), .004, 'red', seg=10)
    prism([(.186, .02), (.212, .02), (.206, .09), (.188, .09)], .115, .225, 'orange', 'x', .003)
    # the reel on its holder over the frame
    for sx in (-1, 1): box(sx*.041-.003, sx*.041+.003, .57, .652, -.105, -.045, 'black', .002)
    cbox(0, .583, -.085, .088, .012, .04, 'black', .003); cyl((-.046, .64, -.05), (.046, .64, -.05), .011, 'black', seg=14, fine=False)
    with part('spool'):
        for sx in (-1, 1):
            cyl((sx*.033, .64, -.05), (sx*.030, .64, -.05), .095, 'plasticDark', seg=40)
            for a in range(6):
                q = a*math.pi/3; cyl((sx*.0333, .64+.06*math.cos(q), -.05+.06*math.sin(q)), (sx*.0326, .64+.06*math.cos(q), -.05+.06*math.sin(q)), .017, 'black', seg=14, fine=False)
        cyl((-.031, .64, -.05), (.031, .64, -.05), .078, 'orange', seg=36); cyl((-.034, .64, -.05), (.034, .64, -.05), .026, 'plasticDark', seg=20)
        for i in range(9): cyl((-.027+i*.0068, .64, -.05), (-.0255+i*.0068, .64, -.05), .0788, 'orange', seg=36, fine=False)
    tube([(.0, .561, -.05), (.012, .50, -.045), (.012, .44, -.03), (.0, .392, -.028)], .0016, 'orange', 6, .02, fine=False)

# --- the resin printers -------------------------------------------------------------------------------------------------------------------
def resin(base, hood, kind):
    pads(.36, .36); W = .19
    box(-.185, .185, .012, .034, -.185, .185, 'plasticDark', .008, 2)
    # the body: its front leans back over the screen
    prism([(-W, .034), (W-.004, .034), (W, .05), (W, .082), (W-.03, .176), (W-.034, .198), (-W, .198)], -W, W, base, 'x', .012, 3)
    box(-.18, .18, .196, .203, -.18, .154, 'black', .003)                       # the deck under the hood, its gasket
    frame(-.186, .186, .1995, .2055, -.1855, -.1775, .006, 'rubber', 0)
    with at(.1 if kind != 'lcd' else 0, .127, .1785, rx=-17.7): screen(.105, .066, .009, .02)
    with at(-.12, .127, .1762, rx=-17.7):
        cyl((0, 0, -.006), (0, 0, .004), .013, 'plasticDark', seg=20, fine=False); cyl((0, 0, .003), (0, 0, .0052), .008, 'lampGreen', seg=16)
    louvre(0, .115, -.19, .2, .05, 6, '-z', 'plasticDark'); cbox(-.13, .07, -.191, .05, .03, .008, 'black', .003)
    # the light: its window under the tank, the tank with its film, held by two knobs
    with part('uv'): box(-.09, .09, .2025, .2045, -.06, .10, 'glow', 0)
    box(-.128, .128, .202, .208, -.088, .128, 'dark', .002)
    for (a, b, c, d) in ((-.13, .13, -.09, -.078), (-.13, .13, .118, .13), (-.13, -.118, -.079, .119), (.118, .13, -.079, .119)): box(a, b, .206, .244, c, d, 'plasticDark' if kind != 'laser' else 'orange', .003)
    with part('tank'): box(-.119, .119, .2075, .232, -.079, .119, 'resin', 0)
    for sx in (-1, 1):
        cyl((sx*.141, .203, .02), (sx*.141, .222, .02), .009, 'black', seg=14, fine=False); cyl((sx*.141, .22, .02), (sx*.141, .23, .02), .013, 'black', seg=14, fine=False); box(min(sx*.128, sx*.148), max(sx*.128, sx*.148), .212, .218, .008, .032, 'steel', .001, fine=False)
    # the lift behind the tank
    rails = (-.018, .018) if kind == 'lcd' else (0,)
    box(-.036, .036, .2, .625, -.162, -.134, 'aluAnod' if kind != 'lcd' else 'blackAnod', .005)
    for x in rails: box(x-.006, x+.006, .215, .612, -.135, -.127, 'groundSteel', .001, fine=False)
    if kind != 'lcd': cyl((.026, .21, -.128), (.026, .61, -.128), .004, 'groundSteel', seg=8, fine=False)
    else: cyl((0, .21, -.128), (0, .61, -.128), .004, 'groundSteel', seg=8, fine=False)
    for y in (.212, .612): cbox(.026 if kind != 'lcd' else 0, y, -.131, .022, .014, .02, 'black', .002, fine=False)
    if kind == 'laser':                                                       # the cartridge that keeps the tank full
        box(-.155, -.045, .2, .385, -.178, -.135, 'dark', .008, 2); cyl((-.10, .385, -.157), (-.10, .396, -.157), .018, 'black', seg=18, fine=False); box(-.147, -.053, .235, .33, -.1352, -.1335, 'plasticGrey', .001)
        tube([(-.10, .212, -.14), (-.10, .222, -.11), (-.10, .238, -.086)], .005, 'black', fine=False)
    if kind == 'dlp':                                                         # the projector's lens looks up through the glass; its air goes out at the sides
        for f, sx in (('x', 1), ('-x', -1)): louvre(sx*.19, .11, -.02, .16, .07, 7, f, 'plasticDark')
    if kind == 'lcd':
        for f, sx in (('x', 1), ('-x', -1)): louvre(sx*.19, .09, .0, .10, .04, 5, f, 'plasticGrey')
        box(-.19, .19, .036, .042, .186, .1915, 'plasticGrey', .001)
    with part('platform'):                                                  # rests at 0.26: the plate, its ball clamp, the arm to the lift
        box(-.09, .09, .26, .275, -.06, .10, 'plateAlu', .002); box(-.075, .075, .275, .292, -.045, .085, 'blackAnod' if kind == 'lcd' else 'aluAnod', .006)
        cyl((0, .29, .02), (0, .312, .02), .018, 'steel', seg=18, fine=False); box(-.026, .026, .304, .33, -.10, .046, 'blackAnod', .005)
        box(-.034, .034, .294, .346, -.126, -.098, 'blackAnod', .004); cyl((0, .328, .02), (0, .348, .02), .007, 'steel', fine=False); cyl((0, .346, .02), (0, .366, .02), .019, 'black', seg=10, bev=.003, fine=False)
        for sx in (-1, 1): cyl((sx*.02, .329, -.08), (sx*.02, .333, -.08), .004, 'steel')
    with part('lid'):
        shell(-.19, .19, .2045, .65, -.19, .165, hood); frame(-.1915, .1915, .2045, .2185, -.1915, -.187, .014, 'black', 0)
        for z0, z1 in ((.161, .1665), (-.1915, -.186)): box(-.1915, .1915, .2045, .2185, z0, z1, 'black', .001)
        for sx in (-1, 1): box(min(sx*.186, sx*.1915), max(sx*.186, sx*.1915), .2045, .2185, -.19, .165, 'black', .001); box(min(sx*.1895, sx*.196), max(sx*.1895, sx*.196), .60, .64, .05, .15, 'black', .003)   # (where his hands take it)
        if kind == 'lcd': box(-.07, .07, .649, .652, -.03, .03, 'black', .001); handle_top()
def handle_top():
    with at(0, .652, 0, rx=-90): handle(0, 0, 0, .12, 'x', .03, .006, 'black')

# --- the wash: the basket goes down into the alcohol, a stirrer under it --------------------------------------------------------------------
def wash():
    pads(.29, .29); box(-.145, .145, .01, .024, -.145, .145, 'plasticDark', .006)
    for (a, b, c, d) in ((-.15, .15, .125, .15), (-.15, .15, -.15, -.125), (-.15, -.125, -.126, .126), (.125, .15, -.126, .126)): box(a, b, .022, .315, c, d, 'lightGrey', .010, 2)
    box(-.127, .127, .022, .05, -.127, .127, 'dark', 0)
    for (a, b, c, d) in ((-.129, .129, .118, .131), (-.129, .129, -.131, -.118), (-.131, -.118, -.12, .12), (.118, .131, -.12, .12)): box(a, b, .046, .322, c, d, 'plasticGrey', .003)      # the bucket
    box(-.119, .119, .046, .27, -.119, .119, 'resin', 0); cyl((0, .048, 0), (0, .06, 0), .035, 'black', seg=20)
    box(-.05, .05, .30, .72, -.150, -.126, 'aluAnod', .006); box(-.055, .055, .708, .73, -.154, -.118, 'plasticDark', .005)
    for x in (-.03, .03): cyl((x, .32, -.119), (x, .715, -.119), .005, 'groundSteel', seg=10, fine=False)
    for x in (-.03, .03): cbox(x, .322, -.121, .02, .012, .016, 'black', .002, fine=False)
    with part('basket'):                                                     # rests at 0.36
        b, t = .36, .48
        for (a, c, z0, z1) in ((-.09, .09, .087, .09), (-.09, .09, -.09, -.087), (-.09, -.087, -.09, .09), (.087, .09, -.09, .09)):
            box(a, c, t-.012, t, z0, z1, 'steel', 0, fine=False); box(a, c, b, b+.008, z0, z1, 'steel', 0, fine=False)
        for i in range(9):
            q = -.0885 + i*.177/8
            for (x, z) in ((q, .0885), (q, -.0885), (.0885, q), (-.0885, q)): cyl((x, b+.003, z), (x, t-.003, z), .0013, 'steel', seg=5, fine=False)
            cyl((q, b+.002, -.089), (q, b+.002, .089), .0013, 'steel', seg=5, fine=False); cyl((-.089, b+.002, q), (.089, b+.002, q), .0013, 'steel', seg=5, fine=False)
        for y in (.40, .44):
            for s in (-1, 1): cyl((-.089, y, s*.0885), (.089, y, s*.0885), .0013, 'steel', seg=5, fine=False); cyl((s*.0885, y, -.089), (s*.0885, y, .089), .0013, 'steel', seg=5, fine=False)
        box(-.042, .042, .455, .515, -.124, -.106, 'plasticDark', .004)                                # the carriage on its two rods, the hook over the rim
        box(-.03, .03, .478, .486, -.11, -.08, 'steel', .001, fine=False); box(-.03, .03, .462, .48, -.088, -.0845, 'steel', 0, fine=False)
    with at(.055, .20, .1502): screen(.07, .042, .006, .008)
    cyl((-.07, .20, .148), (-.07, .20, .166), .018, 'plasticDark', seg=24, bev=.002, fine=False); cyl((-.07, .20, .165), (-.07, .20, .1672), .012, 'aluAnod', seg=20)
    box(-.14, .14, .262, .266, .1488, .1512, 'plasticDark', 0); louvre(0, .12, -.15, .14, .05, 5, '-z', 'plasticDark')

# --- the cure: lamps in the corners, the turntable, its hood ------------------------------------------------------------------------------------
def cure():
    pads(.31, .31); box(-.155, .155, .01, .022, -.155, .155, 'plasticDark', .005)
    box(-.16, .16, .02, .064, -.16, .16, 'lightGrey', .010, 2); box(-.15, .15, .062, .067, -.15, .15, 'aluAnod', .001)
    cyl((0, .064, 0), (0, .072, 0), .03, 'steel', seg=20)
    with part('table'):
        cyl((0, .071, 0), (0, .083, 0), .11, 'glass', seg=44); cyl((0, .070, 0), (0, .074, 0), .1115, 'steel', seg=44)
        for i in range(4):
            with at(0, 0, 0, ry=45*i): box(-.105, .105, .0825, .0845, -.0015, .0015, 'steel', 0, fine=False)
    for sx in (-1, 1):                                                        # the lamps' four posts
        for sz in (-1, 1):
            with at(sx*.134, 0, sz*.134, ry={(1, 1): 45, (-1, 1): -45, (1, -1): 135, (-1, -1): -135}[(sx, sz)]): box(-.012, .012, .064, .335, -.002, .010, 'aluAnod', .002)
    with part('glow'):
        for sx in (-1, 1):
            for sz in (-1, 1):
                with at(sx*.134, 0, sz*.134, ry={(1, 1): 45, (-1, 1): -45, (1, -1): 135, (-1, -1): -135}[(sx, sz)]):
                    for i in range(9): box(-.006, .006, .085+i*.027, .097+i*.027, -.0045, -.0015, 'glow', 0, fine=False)
    with part('lid'):
        shell(-.158, .158, .0645, .40, -.158, .158, 'amberGlass')
        for s in (-1, 1): box(-.1595, .1595, .0645, .074, min(s*.154, s*.1595), max(s*.154, s*.1595), 'black', .001); box(min(s*.154, s*.1595), max(s*.154, s*.1595), .0645, .074, -.158, .158, 'black', .001)
        box(-.05, .05, .399, .402, -.018, .018, 'black', .001)
        with at(0, .402, 0, rx=-90): handle(0, 0, 0, .09, 'x', .026, .006, 'black')
    with at(.075, .044, .1602): screen(.052, .022, .004, .006)
    cyl((-.08, .044, .158), (-.08, .044, .172), .013, 'plasticDark', seg=20, bev=.002, fine=False); box(-.05, .0, .042, .046, .1595, .1612, 'plasticDark', 0)

# --- the bench: metres on the floor (2.75 x 0.8 units in the game: 1.72 x 0.5 m), its top at 0.6125 ----------------------------------------------
def printbench():
    # 3.72 x 0.62 m, 0.8 m high (js/additive.js DESK): drawn round its own middle, then set so that the origin is the middle of its free end
    W, D, T = 1.859375, .31, .80
    with at(-(3.62 - 1.425)/1.6, 0, 0): bench(W, D, T)
def bench(W, D, T):
    for i in range(10): box(-W + i*2*W/10, -W + (i+1)*2*W/10, T-.036, T, -D, D, 'bench', .0012)       # beech staves
    for x in (-W/3, W/3):                                                          # (the legs between)
        for sz in (-1, 1): box(x-.02, x+.02, .03, T-.034, sz*(D-.035)-.02, sz*(D-.035)+.02, 'anthracite', .003); foot(x, sz*(D-.035), .035, .022)
        box(x-.015, x+.015, T-.075, T-.035, -(D-.05), D-.05, 'anthracite', .002); box(x-.015, x+.015, .105, .135, -(D-.05), D-.05, 'anthracite', .002)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx*(W-.035), sz*(D-.035); box(x-.02, x+.02, .03, T-.034, z-.02, z+.02, 'anthracite', .003); foot(x, z, .035, .022)
        box(sx*(W-.035)-.015, sx*(W-.035)+.015, T-.075, T-.035, -(D-.05), D-.05, 'anthracite', .002); box(sx*(W-.035)-.015, sx*(W-.035)+.015, .105, .135, -(D-.05), D-.05, 'anthracite', .002)
    for sz in (-1, 1):
        for y0, y1 in ((T-.075, T-.035), (.105, .135)): box(-(W-.05), W-.05, y0, y1, sz*(D-.035)-.012, sz*(D-.035)+.012, 'anthracite', .002)
        screws([(sx*(W-.035), y) for sx in (-1, 1) for y in (T-.055, .12)], sz*(D-.0145) if sz > 0 else -(D-.0145), .005)
    box(-(W-.04), W-.04, .134, .150, -(D-.03), D-.03, 'mdf', .002)
    # what lies on the shelf: resin, alcohol, reels in their boxes, gloves
    for i, (m, c) in enumerate((('dark', 'black'), ('plasticGrey', 'black'), ('orange', 'black'))): lathe([(.036, 0), (.038, .004), (.038, .13), (.030, .148), (.014, .155), (.014, .165)], -.68+i*.09, .02, m, .149, 20); cyl((-.68+i*.09, .312, .02), (-.68+i*.09, .334, .02), .018, c, seg=14, fine=False); label('text', -.68+i*.09, .22, .0585, .045, .05)
    for i in range(3): box(.38+i*.078, .452+i*.078, .149, .355, -.13, .075, 'ply' if i % 2 else 'mdf', .003); label('text', .416+i*.078, .26, .0757, .05, .06)
    lathe([(.075, 0), (.08, .01), (.08, .2), (.03, .235), (.022, .24), (.022, .262)], -.34, -.03, 'white', .149, 24); cyl((-.34, .40, -.03), (-.34, .43, -.03), .026, 'red', seg=16, fine=False); label('text', -.34, .26, .0507, .09, .08)
    up = T - .6125                                                                  # (what was laid out for a bench 0.61 m high)
    # the pegboard on its uprights, the power strip along its foot
    for sx in (-1, 1): box(sx*(W-.02)-.0125, sx*(W-.02)+.0125, T-.075, 1.175+up, -D, -D+.025, 'anthracite', .002); box(min(sx*(W-.05), sx*(W-.0)), max(sx*(W-.05), sx*W), T-.072, T-.04, -D+.002, -D+.04, 'anthracite', .001)
    box(-(W-.012), W-.012, T+.0125, 1.165+up, -D+.024, -D+.031, 'mdf', .001); box(-(W-.012), W-.012, 1.16+up, 1.177+up, -D+.001, -D+.032, 'anthracite', .002)
    Z = -D+.031
    for i in range(46):
        for j in range(3): cyl((-1.8+i*.08, 1.135+up-j*.17, Z-.001), (-1.8+i*.08, 1.135+up-j*.17, Z+.0006), .0032, 'black', seg=6, fine=True)
    for x in (-1.0, .35): strip(x, T, Z)
    with at(1.10, up, 0): pegs(D, Z)
def strip(X, T, Z):
  with at(X, 0, 0):
    box(-.36, .12, T+.002, T+.034, Z-.001, Z+.03, 'plasticGrey', .004)
    for i in range(6): cbox(-.31+i*.066, T+.019, Z+.0302, .034, .02, .002, 'black', .001, fine=False)
    cbox(.095, T+.019, Z+.031, .02, .014, .006, 'red', .002, fine=False)
    tube([(-.355, T+.018, Z+.014), (-.42, T+.012, Z+.02), (-.44, T+.004, Z-.004), (-.44, T-.1, Z-.025), (-.43, .3, Z-.028), (-.42, .012, Z-.02)], .0045, 'cable', 8, .05, fine=False)
def pegs(D, Z):
    # on its hooks: screwdrivers, two scrapers, side cutters, a brush, a reel of tape, calipers
    def hook(x, y): cyl((x, y, Z-.002), (x, y, Z+.03), .0025, 'steel', seg=6, fine=False)
    for i, m in enumerate(('red', 'orange', 'blue')):
        x = -.60+i*.045; hook(x-.008, 1.03); hook(x+.008, 1.03); cyl((x, 1.034, Z+.018), (x, 1.115, Z+.018), .011, m, .009, 12, fine=False); cyl((x, .93, Z+.018), (x, 1.036, Z+.018), .003, 'steel', fine=False)
    for x, w in ((-.40, .05), (-.31, .03)):
        hook(x, 1.09); box(x-.011, x+.011, 1.0, 1.108, Z+.010, Z+.022, 'dark', .004); box(x-w/2, x+w/2, .93, 1.004, Z+.0152, Z+.0168, 'steel', 0, fine=False)
    for s in (-1, 1):
        with at(-.15, 1.02, Z+.014, rz=s*9): box(-.006, .006, -.085, .0, -.006, .006, 'red', .003, fine=False); box(-.007, .007, -.004, .035, -.004, .004, 'steel', .002, fine=False)
    hook(-.15, 1.012)
    hook(.02, 1.09); box(.006, .034, 1.0, 1.108, Z+.008, Z+.024, 'wood', .005); box(.0, .04, .965, 1.004, Z+.006, Z+.026, 'steel', .001); box(.002, .038, .925, .968, Z+.008, Z+.024, 'black', .001)
    hook(.17, 1.045); lathe_x(.17, 1.02, Z)
    hook(.31, 1.10); hook(.43, 1.10); box(.28, .50, 1.092, 1.108, Z+.010, Z+.014, 'steel', .0005, fine=False); prism([(.29, 1.108), (.302, 1.108), (.302, 1.06), (.29, 1.045)], Z+.010, Z+.014, 'steel', 'z', 0, fine=False); box(.305, .375, 1.085, 1.115, Z+.008, Z+.018, 'dark', .002); quad(.34, 1.10, Z+.0184, .035, .014, 'hmi')
    label('glove', .56, 1.06, Z+.001, .10, .10); label('mask', .67, 1.06, Z+.001, .10, .10); label('hot', .78, 1.06, Z+.001, .10, .10)
def lathe_x(x, y, z):
    cyl((x, y, z+.004), (x, y, z+.024), .045, 'yellow', seg=28); cyl((x, y, z+.003), (x, y, z+.0252), .03, 'mdf', seg=24)

for key, fn in (('fdm', fdm), ('sla', lambda: resin('lightGrey', 'amberGlass', 'laser')), ('dlp', lambda: resin('offWhite', 'yellowGlass', 'dlp')), ('msla', lambda: resin('anthracite', 'amberGlass', 'lcd')), ('wash', wash), ('cure', cure), ('printbench', printbench)):
    ml._parts.clear(); fn(); save(key)
