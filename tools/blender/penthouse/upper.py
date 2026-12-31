# The penthouse's upper floor after sheet A-401 ("primary master suite wing", "mezzanine gallery", level 2's plan): gallery and bridge round
# the core, media room, two guest suites with their baths, master bedroom, dressing room, marble bath, private lounge.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/upper.py   (LOOK=<dir>: pictures)
# Original work, CC0. Places: .claude/plans/la-penthouse-upstairs.md. Metres in the P-frame, everything here stands on the upper floor (+3.8). Node: wing
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furn import *
import furn
R = math.radians; W_ = 'wing'; F = 3.8
floor(W_, F)
def box(x0, x1, y0, y1, z0, z1, k): slab(W_, x0, x1, F + y0, F + y1, z0, z1, k)
# --- the walls ---
wall('z', 14.99, .3, 6.5); box(14.93, 15.05, 0, 3.4, 8.36, 9.32, 'plaster')               # behind the library's bookcases
wall('x', 6.5, 14.93, 29.7, [(16.4, 17.4), (22.0, 23.0)])                                  # the gallery's north side: media room, guest suite 1
wall('z', 20.46, .3, 6.44); wall('z', 25.66, .3, 6.44, [(4.9, 5.8)])
wall('z', 24.1, 6.56, 13.86, [(7.0, 8.0)]); wall('x', 13.86, 24.04, 29.7); wall('x', 11.3, 24.16, 29.7, [(26.9, 27.8)])   # guest suite 2
wall('x', 15.45, 14.93, 29.7, [(15.3, 16.3, 'open'), (17.4, 18.4), (25.6, 26.6)])                                # the south corridor's south side: dressing, private lounge
wall('x', 16.46, 10.0, 16.6, [(15.3, 16.3)]); wall('z', 16.66, 15.51, 21.6, [(16.75, 17.65)]); wall('z', 14.99, 15.51, 16.4)
wall('z', 20.46, 15.51, 21.6, [(20.2, 21.1)]); wall('z', 25.06, 15.51, 24.5)
box(24.0, 25.0, 0, 3.4, 21.6, 21.72, 'plaster')
# the bedroom's west side over the salon: privacy glass between bronze posts, a rail before it
for i in range(5): u = 16.56 + i * 1.24; box(10.035, 10.065, 0, 3.4, u + .012, u + .037, 'bronze')
box(10.045, 10.055, .06, 3.34, 16.6, 21.55, 'glass'); [box(10.035, 10.065, y, y + .025, 16.572, 21.557, 'bronze') for y in (.035, 3.34, 2.32)]
@stands
def drape(ax, at, a, b, k='curtain'): curtain(W_, ax, at, a, b, .03, 3.34, k)
@stands
def pole(ax, at, a, b): (kb.cyl(W_, .014, b - a, (a + b) / 2, 3.35, at, M('bronze'), verts=8, axis='x') if ax == 'x' else kb.cyl(W_, .014, b - a, at, 3.35, (a + b) / 2, M('bronze'), verts=8, axis='z'))
@stands
def shade(ax, at, a, b, y): side_ = furn.side; side_(ax, at, a, b, y, 3.3, -.004, .004, 'sheer'); side_(ax, at, a, b, 3.28, 3.38, -.05, .05, 'white'); side_(ax, at, a, b, y - .02, y, -.012, .012, 'bronze')   # a solar shade let down to y
@stands
def runner(x0, x1, z0, z1, k='rug'): slab(W_, x0, x1, .001, .01, z0, z1, k); [slab(W_, a, b, .0105, .012, c, d, 'tan') for a, b, c, d in ((x0 + .07, x1 - .07, z0 + .07, z0 + .1), (x0 + .07, x1 - .07, z1 - .1, z1 - .07), (x0 + .07, x0 + .1, z0 + .07, z1 - .07), (x1 - .1, x1 - .07, z0 + .07, z1 - .07))]
# --- the library's own corner on the mezzanine: two chairs to read in, a low table, a lamp, a ladder at the shelves ---
# (its chairs, table, lamp and rug are in salon.py: seen from the great room and lit with it)
for z in (6.05, 6.5): bar(W_, (14.2, F, z), (14.5, F + 2.7, z), .035, 'walnut')
for i in range(8): u = (i + 1) / 9; slab(W_, 14.18 + .3 * u, 14.24 + .3 * u, F + 2.7 * u - .012, F + 2.7 * u + .012, 6.05, 6.5, 'walnut')
# --- the gallery, the bridge and the corridor round the core ---
import real, linen, halls
from real import carpet, ringlamp, ringlight as ringlight_, rose, lightline, tree, drapes, rail_curtain, glow, rbox, pile, prop, turnedr, padded
from linen import real_tube
from halls import bowls
@stands
def gallery():
    """Pictures under their own lamps, a cast bronze in the bay beside the core, two chairs over the salon, lines of light in the ceiling."""
    furn.S = W_
    carpet(15.95, 17.75, 8.7, 13.9, 'rug', 'rugline', 1); carpet(18.7, 23.8, 7.02, 7.96, 'rug', 'rugline', 2); carpet(18.9, 28.6, 14.12, 15.06, 'rug', 'rugline', 3)
    with Put(0, 0, 6.561, 0): linen.picture(15.72, 1.7, .8, 1.1, 'art4'); linen.picture(18.7, 1.7, 1.5, 1.0, 'art3'); linen.picture(20.95, 1.7, 1.0, 1.3, 'art5')
    # sheet A-401's second wall of books on the mezzanine: in the bay beside the core, floor to ceiling, and on round its corner, seen from the great room behind the stair
    for x, z0, z1, q in ((20.07, 8.55, 11.33, 11), (18.045, 11.40, 13.33, 23)): real.library(W_, 0, 3.392, z0, z1, x=x, seed=q)
    halls.ribbonknot(19.2, 9.9)
    rbox(15.05, 15.09, .2, 3.2, 8.42, 9.26, 'viola', .004); halls.console(21.9, 8.428, math.pi, 1.6, seed=1)
    with Put(23.371, 0, 11.0, R(90)): linen.picture(0, 1.7, 1.0, 1.3, 'art2')
    with Put(0, 0, 13.771, 0): linen.picture(21.25, 1.7, .8, 1.1, 'art2')
    with Put(0, 0, 13.921, 0): linen.picture(27.3, 1.7, 1.5, 1.0, 'art5')
    with Put(0, 0, 15.389, math.pi): linen.picture(-19.55, 1.7, 1.3, .9, 'art4'); linen.picture(-22.6, 1.7, 1.5, 1.0, 'art3')
    linen.bench(29.3, 14.65, R(-90), 1.0, 'linen', 4); tree(28.75, 14.2, 1.5, .4, .2, 1900, 'c'); tree(15.45, 13.75, 1.7, 2.2, .22, 2400, 'c')
    real.club(15.62, 11.2, R(75), seed=1); real.club(15.62, 12.7, R(105), seed=6); linen.sidetable(15.5, 11.95); real.pile(15.46, .5, 11.9, .4, (3, 60), .15, .21); ringlamp(15.1, 0, 11.95, 1.6, .22, 1.5)
gallery()
lightline('roof', 15.75, 17.95, 7.0, 14.95, F + 3.4, .5, .04, 230); lightline('roof', 18.6, 23.7, 7.2, 7.8, F + 3.4, .28, .04, 200); lightline('roof', 18.7, 29.2, 14.3, 14.9, F + 3.4, .28, .04, 200); furn.S = W_
glow(19.2, F + 3.35, 9.9, 30, .05, 'SPOT', 70); furn.cyl(W_, .062, F + 3.394, F + 3.399, 19.2, 9.9, 'champagne', 24); furn.cyl(W_, .045, F + 3.390, F + 3.3935, 19.2, 9.9, 'led', 24)
def popcorn(x, z, y=.87):
    """A small popcorn machine, 0.42 wide and 0.62 high: red base and roof, brass posts, glass all round, the kettle on its bar, popcorn in the tray."""
    box(x - .21, x + .21, y, y + .1, z - .17, z + .17, 'padred'); box(x - .21, x + .21, y + .5, y + .58, z - .17, z + .17, 'padred'); box(x - .17, x + .17, y + .58, y + .62, z - .13, z + .13, 'padred')
    box(x - .1, x + .1, y + .03, y + .07, z - .176, z - .17, 'black'); [cyl(W_, .012, F + y + .03, F + y + .055, x + .14 + a, z - .176, 'brass', 8) for a in (0, .035)]
    for a in (-1, 1):
        for b in (-1, 1): cyl(W_, .009, F + y + .1, F + y + .5, x + a * .198, z + b * .158, 'brass', 8)
        slab(W_, x + a * .198 - .002, x + a * .198 + .002, F + y + .1, F + y + .5, z - .15, z + .15, 'greyglass'); slab(W_, x - .19, x + .19, F + y + .1, F + y + .5, z + a * .158 - .002, z + a * .158 + .002, 'greyglass')
    turned(W_, ((.05, F + y + .33), (.065, F + y + .35), (.07, F + y + .43), (.02, F + y + .45), (.012, F + y + .5)), x + .03, z, 'steel', 18)
    rn = random.Random(4)
    for i in range(150):
        u, v = rn.uniform(-1, 1), rn.uniform(-1, 1); h = (1 - .55 * abs(u)) * (1 - .3 * abs(v)) * .15 * rn.uniform(.35, 1); r = .013
        mesh(W_, [(x + u * .175 + a * r, F + y + .105 + h + b * r, z + v * .135 + c * r) for a, b, c in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], [(0, 2, 4), (4, 2, 1), (1, 2, 5), (5, 2, 0), (0, 4, 3), (4, 1, 3), (1, 5, 3), (5, 0, 3)], 'bookcream')
# --- the media room: the screen on the west wall, two rows of deep seats, soft walls, light along the floor and in the ceiling ---
import suites as su
def screenwall(x, z0, z1, y0, y1, k):
    """A thin screen with a frame of 6 mm, a soft light round it on the wall behind."""
    rbox(x, x + .035, y0, y1, z0, z1, 'black', .004, 2); slab(W_, x + .0352, x + .037, y0 + .008, y1 - .008, z0 + .008, z1 - .008, k)
@stands
def media():
    furn.S = W_
    slab(W_, 15.05, 15.06, 0, 3.4, .32, 6.44, 'black')
    with Put(15.062, 0, 3.38, R(90)): su.acoustic(-3.05, -1.99, .1, 3.36, .0, 2, 2, seed=1); su.acoustic(1.99, 3.05, .1, 3.36, .0, 2, 2, seed=5); [rbox(-1.98 + i * .66 + .002, -1.98 + (i + 1) * .66 - .002, 0, 3.4, .0, .05, 'walnut', .003) for i in range(6)]
    screenwall(15.15, 1.62, 5.14, .82, 2.80, 'screen')
    for z in (1.66, 5.10): slab(W_, 15.115, 15.125, .86, 2.76, z - .01, z + .01, 'striplight'); [glow(15.18, .92 + i * .16, z + (-.09 if z < 3 else .09), .95, .06) for i in range(12)]
    rbox(15.115, 15.56, .16, .50, 1.40, 5.36, 'walnut', .004); rbox(15.10, 15.585, .50, .53, 1.38, 5.38, 'black', .003); [rbox(15.56, 15.576, .17, .49, 1.403 + i * .989, 1.397 + (i + 1) * .989, 'walnut', .003) for i in range(4)]; slab(W_, 15.52, 15.53, .1545, .1595, 1.45, 5.31, 'striplight'); [glow(15.50, .10, 1.52 + i * .163, .5, .05) for i in range(24)]
    pile(15.33, .53, 4.9, .1, (13, 40, 7), .22, .3); su.turnedr(((.001, .53), (.05, .53), (.10, .56), (.13, .62), (.125, .62), (.09, .568), (.001, .548)), 15.33, 1.8, 'glazedark', 40)
    for z in (.98, 5.78): su.speaker(15.36, z, R(90))
    # the second row's step, its edge a line of light
    padded(19.02, 20.40, .0, .25, .32, 5.05, 'rug', .012, .0, .3); padded(18.72, 19.02, .0, .125, .32, 5.05, 'rug', .012, .0, .3)
    for x, y in ((18.716, .108), (19.016, .233)): slab(W_, x, x + .0035, y - .006, y + .004, .4, 4.98, 'striplight'); [glow(x - .06, y - .02, .48 + i * .158, .27, .05) for i in range(29)]
    carpet(15.95, 18.6, .85, 5.55, 'rugleaf', 'rugline', 8)
    for i, z in enumerate((2.03, 3.0, 3.97)): su.cinemaseat(17.9, z, R(-90), 'tobacco', False, i)
    with Put(0, .25, 0):
        for i, z in enumerate((.92, 1.86, 2.80, 3.74)): su.cinemaseat(19.85, z, R(-90), 'tobacco', False, i + 4)
    with Put(20.40, 0, 2.7, R(-90)): su.acoustic(-2.36, 2.38, .26, 3.36, .0, 6, 2, seed=9)
    # the low bar along the south wall: popcorn, glasses, a line of light under its top
    rbox(17.62, 20.30, .08, .88, 6.05, 6.435, 'walnut', .003); rbox(17.66, 20.26, 0, .08, 6.09, 6.42, 'black', .002)
    with Put(18.96, 0, 6.05, math.pi): su.flutes(-1.335, 1.335, .09, .872, .012); slab(W_, -1.3, 1.3, .8725, .8765, -.02, -.012, 'striplight')
    rbox(17.60, 20.32, .88, .92, 6.02, 6.438, 'arabescato', .005, 2); [su.tumbler(17.82 + i * .10, .92, 6.20 + .05 * (i % 2)) for i in range(5)]; su.bottle(18.48, .92, 6.28, 1); su.bottle(18.60, .92, 6.30, 3); bowls(18.32, .92, 6.2, 3)
    with Put(0, 0, 6.439, math.pi): linen.picture(-18.35, 1.75, 1.1, .75, 'art1'); linen.picture(-19.75, 1.75, .7, .95, 'art5')
    for x in (15.85,): linen.rod(x, 1.35, 1.95, 6.30, 3.4)
    linen.drapes_in('x', .43, 15.25, 17.55, .015, 3.34, 1, seed=11); linen.drapes_in('x', .43, 18.95, 20.34, .015, 3.34, 1, seed=12); rail_curtain('x', .43, 15.2, 20.38, 3.355)
media(); popcorn(19.1, 6.24, .92); lightline('roof', 15.75, 19.9, .95, 5.9, F + 3.4, .7, .04, 150); furn.S = W_
# --- guest suite 1 and its bath: rust and walnut, the hills in the north windows ---
@stands
def guest():
    furn.S = W_
    with Put(20.52, 0, 0, R(180)): linen.flatwall(-5.25, -.75, 0, 3.4)
    with Put(20.555, 0, 3.0, R(90)): linen.bed(0, 0, 0, 1.8, throw='sagewool', head='sage', seed=31, wide=2.5); linen.picture(0, 1.95, 1.4, .8, 'art5')
    for z, q in ((1.42, -1), (4.58, 1)): linen.nightstand(20.555, z, R(90), seed=int(z), side=q); linen.rod(20.82, 1.25, 1.85, z, 3.4)
    carpet(21.3, 24.3, 1.35, 4.65, 'rug', 'rugline', 21); linen.bench(23.02, 3.0, R(-90), 1.35, seed=5)
    su.desk(24.72, .92, math.pi, 1.45); real.diner(24.72, 1.5, math.pi, 'cognac', 4); su.closet(25.598, 3.2, R(-90), 2.4, 2.7)
    with Put(0, 0, 6.439, math.pi): linen.picture(-24.0, 1.7, .8, 1.1, 'art2')
    tree(25.05, 5.9, 1.7, .8, .22, 2200, 'c')
    linen.drapes_in('x', .43, 20.6, 21.35, .015, 3.34, 1, seed=13); linen.drapes_in('x', .43, 22.95, 23.6, .015, 3.34, 1, seed=14); rail_curtain('x', .43, 20.56, 25.6, 3.355)
    rose(23.0, 3.0, 3.4, .11); ringlight_(23.0, 2.82, 3.0, .52, .12, .8, 3.4, 60); ringlight_(23.0, 2.70, 3.0, .32, -.16, 2.0, 3.4, 40)
    # its bath
    su.tiles(25.72, 29.72, .3, 6.44); su.wallslabs('x', 6.44, 25.72, 29.72, .0095, 3.39, -1, 1.35)
    with Put(0, 0, 0): su.glasswall('x', 4.55, 27.95, 29.72, (28.1, 28.9)); su.glasswall('z', 27.95, 4.561, 6.42)
    su.showerwall(28.85, 6.425, math.pi); su.niche(29.40, 6.425, math.pi, .5, 1.45); rbox(28.6, 29.1, .0095, .0115, 5.45, 5.50, 'bronze', .0005)
    su.vanity(26.95, 6.425, math.pi, 1.25, 1); su.wc(25.722, 2.2, R(90)); su.towelrail(25.722, 3.55, R(90), .55); su.tub(28.15, 1.45, 0, 1.75, .82, -.2)
    tree(29.3, 3.35, 1.4, 1.2, .2, 1900, 'c'); carpet(26.5, 27.6, 5.25, 5.75, 'towel', None, 22); su.rolls(26.05, .0095, .75, n=3)
    furn.side('x', .24, 25.8, 29.6, 1.5, 3.30, -.003, .003, 'sheer'); rbox(25.78, 29.64, 3.29, 3.385, .20, .28, 'plaster', .006); rbox(25.8, 29.6, 1.482, 1.5, .232, .248, 'bronze', .004)
    real.halo(27.2, 2.6, 2.65, 3.4, .30, 60); real.halo(27.55, 2.95, 2.45, 3.4, .18, 30)
guest(); lightline('roof', 21.05, 25.2, .9, 6.05, F + 3.4, .5, .04, 40); lightline('roof', 26.05, 29.4, .6, 6.1, F + 3.4, .4, .04, 90); furn.S = W_
# --- guest suite 2: its chairs at the east glass, the bath behind ---
@stands
def guesttwo():
    furn.S = W_
    with Put(26.0, 0, 6.561, R(90)): linen.flatwall(-1.65, 1.65, 0, 3.4)
    with Put(26.0, 0, 6.595, 0): linen.bed(0, 0, 0, 1.8, throw='navywool', head='boucle', seed=47, wide=2.4, up=.010); linen.picture(0, 1.95, 1.4, .8, 'art3')
    for x, q in ((24.48, 1), (27.52, -1)): linen.nightstand(x, 6.595, 0, seed=int(x), side=q); linen.rod(x, 1.25, 1.85, 6.87, 3.4)
    carpet(24.5, 27.6, 7.35, 10.1, 'rug', 'rugline', 24); linen.bench(26.0, 9.02, math.pi, 1.35, 'linen', seed=7); su.closet(25.42, 11.238, math.pi, 2.0, 2.7)
    real.club(28.75, 8.35, R(-68), seed=4); real.club(28.75, 10.15, R(-110), seed=1); linen.sidetable(28.98, 9.25); pile(28.95, .5, 9.22, .4, (26, 9), .15, .21); ringlamp(29.35, 0, 7.45, 1.6, .22, 1.2)
    with Put(24.161, 0, 0, R(90)): linen.picture(-9.55, 1.7, 1.0, 1.3, 'art4')
    linen.drapes_in('z', 29.52, 6.6, 7.2, .015, 3.34, -1, seed=15); linen.drapes_in('z', 29.52, 10.55, 11.2, .015, 3.34, -1, seed=16); rail_curtain('z', 29.52, 6.58, 11.22, 3.355)
    rose(26.2, 9.0, 3.4, .11); ringlight_(26.2, 2.82, 9.0, .52, .14, 2.8, 3.4, 60); ringlight_(26.2, 2.70, 9.0, .32, -.12, .9, 3.4, 40)
    su.tiles(24.16, 29.72, 11.36, 13.8); su.wallslabs('x', 13.8, 24.16, 29.72, .0095, 3.39, -1, 1.4)
    su.vanity(25.45, 13.785, math.pi, 1.25, 1); su.wc(24.95, 11.362, 0); su.towelrail(26.15, 11.362, 0, .5); su.glasswall('z', 27.95, 12.0, 13.784, (12.05, 12.85)); su.showerwall(28.75, 13.785, math.pi); su.niche(29.35, 13.785, math.pi, .5, 1.45); rbox(28.4, 28.9, .0095, .0115, 12.7, 12.75, 'bronze', .0005); carpet(24.95, 25.95, 12.65, 13.1, 'towel', None, 25)
    furn.side('z', 29.6, 11.45, 13.75, 1.5, 3.30, -.003, .003, 'sheer'); rbox(29.56, 29.64, 3.29, 3.385, 11.43, 13.77, 'plaster', .006); rbox(29.592, 29.608, 1.482, 1.5, 11.45, 13.75, 'bronze', .004); tree(28.6, 11.75, 1.35, .3, .19, 1700, 'c'); real.halo(26.7, 12.5, 2.6, 3.4, .28, 60)
guesttwo(); lightline('roof', 24.7, 29.2, 7.1, 10.8, F + 3.4, .5, .04, 40); lightline('roof', 24.6, 29.3, 11.75, 13.4, F + 3.4, .4, .04, 90); furn.S = W_
# --- the master bedroom over the kitchen: walnut wall, the bed looking west over the salon to the sea ---
furn.floor(W_, F)
@stands
def master():
    """Walnut behind the bed with a painting, a rod of light on each side, two chairs at the glass over the salon, a small sofa at the south window, as sheet A-401 shows it."""
    furn.S = W_
    with Put(16.6, 0, 0, 0): linen.flatwall(17.72, 21.58, .0, 3.4); linen.flatwall(16.53, 17.72, 2.3, 3.4)
    with Put(16.566, 0, 19.62, R(-90)): linen.bed(0, 0, 0, wide=2.62, seed=2); linen.picture(0, 1.98, 1.7, .95, 'art3')
    for z, q in ((18.02, 1), (21.22, -1)): linen.nightstand(16.566, z, R(-90), seed=int(z), side=q); linen.rod(16.3, 1.25, 1.85, z, 3.4)
    carpet(11.9, 15.6, 17.75, 21.0, 'rug', 'rugline', 9); linen.bench(14.12, 19.62, R(90), 1.45, seed=3)
    real.club(10.98, 17.95, R(62), seed=2); real.club(10.98, 19.75, R(112), seed=5); linen.sidetable(10.78, 18.85); real.pile(10.74, .5, 18.8, .5, (33, 8), .15, .21); ringlamp(10.42, 0, 17.05, 1.6, .22, 1.0)
    real.sofa(12.55, 20.98, R(180), 1.95, ((-.62, 'rustpillow'), (.62, 'linenpillow')), None, 'linen', 7)
    with Put(11.85, 0, 16.52, 0): linen.cabinet(.8, 2.25, seed=4)
    with Put(0, 0, 16.52, 0): linen.picture(13.65, 1.72, 1.1, 1.5, 'art1'); linen.picture(10.92, 1.72, .75, 1.05, 'art2')
    tree(10.62, 21.05, 1.75, .7, .22, 2600, 'c')
    linen.drapes_in('x', 21.56, 10.12, 10.75, .015, 3.34, -1, seed=3); linen.drapes_in('x', 21.56, 15.72, 16.5, .015, 3.34, -1, seed=4); rail_curtain('x', 21.56, 10.1, 16.52, 3.355)
    rose(13.2, 19.0, 3.4, .12); ringlight_(13.2, 2.78, 19.0, .62, .10, .3, 3.4, 60); ringlight_(13.2, 2.66, 19.0, .38, -.14, 1.4, 3.4, 36)
master(); lightline('roof', 10.55, 16.1, 17.05, 21.1, F + 3.4, .35, .04, 24); furn.S = W_
# --- the dressing room: lit cases of walnut on both sides, an island with a marble top, a tall mirror ---
@stands
def dressing():
    furn.S = W_
    su.wardrobe(16.722, 19.74, R(90), 3.70, 2.72, seed=3); su.wardrobe(20.398, 17.86, R(-90), 4.40, 2.72, seed=8); su.island(18.47, 18.8, .92, 2.2)
    su.tray(18.42, .92, 18.25, .36, .26); decanted(18.62, 18.72); y = pile(18.38, .92, 19.45, .2, (33, 16, 60), .22, .29); prop('wooden_bowl_01', 18.38, y, 19.45, 1, .55, 420); prop('ceramic_vase_03', 18.66, .92, 19.5, 2, .8, 420)
    su.tallmirror(17.05, 15.512, 0, .62, 2.25); linen.bench(18.5, 21.12, 0, 1.25, seed=9); carpet(17.62, 19.32, 16.1, 17.3, 'rug', 'rugline', 31)
    linen.drapes_in('x', 21.58, 16.75, 17.3, .015, 3.34, -1, seed=21); linen.drapes_in('x', 21.58, 19.85, 20.38, .015, 3.34, -1, seed=22); rail_curtain('x', 21.58, 16.74, 20.4, 3.355)
    real.ribbon_light(18.47, 18.8, 2.32, 3.4, 2.3)
    with Put(0, 0, 15.511, 0): linen.picture(19.55, 1.7, .9, 1.2, 'art4')
def decanted(x, z):
    """A bottle of scent, a small dish of rings."""
    turnedr(((.001, .92), (.03, .92), (.034, .925), (.034, .985), (.012, .995), (.012, 1.005), (.018, 1.006), (.018, 1.035), (.001, 1.036)), x, z, 'cognacglass', 24); turnedr(((.001, .92), (.03, .92), (.052, .934), (.05, .936), (.028, .926), (.001, .926)), x - .02, z - .14, 'porcelain', 28); turnedr(((.009, .928), (.0105, .930), (.009, .932), (.0078, .930), (.009, .928)), x - .02, z - .14, 'brass', 18)
dressing(); lightline('roof', 17.45, 19.65, 15.95, 21.2, F + 3.4, .4, .04, 110); lightline('roof', 15.35, 16.3, 15.7, 16.25, F + 3.4, .2, .03, 40); furn.S = W_
# --- the master bath: Calacatta on walls and floor, the tub at the south glass, two bowls, a shower for two ---
@stands
def bath():
    furn.S = W_
    su.tiles(20.52, 25.0, 15.51, 21.62); su.wallslabs('x', 15.51, 20.52, 25.0, .0095, 3.39, 1, 1.5); su.wallslabs('z', 25.0, 15.526, 18.05, .0095, 3.39, -1, 1.26)
    su.vanity(21.75, 15.525, 0, 2.0, 2); su.glasswall('x', 17.52, 23.35, 24.985, (23.5, 24.3)); su.glasswall('z', 23.35, 15.526, 17.51)
    su.showerwall(24.985, 16.25, R(-90)); su.niche(24.985, 16.95, R(-90), .6, 1.45); rbox(23.9, 24.5, .0095, .0115, 16.95, 17.0, 'bronze', .0005); su.rainhead(24.1, 2.55, 16.5, .20); real_tube([(24.1, 2.58, 16.5), (24.1, 3.39, 16.5)], .010); rbox(23.42, 23.85, .0095, .46, 15.526, 16.05, 'viola', .006, 2)
    su.wc(20.522, 18.3, R(90)); su.towelrail(24.998, 18.85, R(-90), .7); su.tub(22.9, 20.45, math.pi, 1.9, .88, .1); carpet(21.0, 22.5, 16.25, 16.85, 'towel', None, 41); carpet(22.2, 23.6, 19.25, 19.8, 'towel', None, 42)
    tree(24.5, 21.05, 1.9, 1.0, .24, 2800, 'c'); furn.stoolround(24.45, 19.95, .19, .45, 'tread'); su.rolls(24.45, .45, 19.95, n=3, l=.32); su.candles(21.35, .0095, 21.2)
    with Put(20.522, 0, 0, R(90)): linen.picture(-19.35, 1.7, .7, .95, 'art3')
    real.cascade(22.9, 20.45, 2.02, 3.2, 3.4, .26, 22)
    furn.side('x', 21.70, 20.6, 24.0, 1.6, 3.30, -.003, .003, 'sheer'); rbox(20.56, 24.0, 3.29, 3.385, 21.655, 21.735, 'plaster', .006); rbox(20.6, 24.0, 1.582, 1.6, 21.692, 21.708, 'bronze', .004)
bath(); lightline('roof', 20.95, 24.6, 15.9, 21.2, F + 3.4, .5, .04, 100); furn.S = W_
# --- the private lounge: east and south glass, a sofa, two chairs, a small bar, a telescope ---
@stands
def lounge():
    furn.S = W_
    real.sofa(25.72, 19.6, R(90), 2.6, ((-.85, 'sagepillow'), (.8, 'rustpillow'), (.42, 'linenpillow')), 'sagewool', seed=61); carpet(25.65, 29.2, 17.75, 21.55, 'rug', 'rugline', 51); su.nested(27.05, 19.45); pile(26.95, .42, 19.55, .5, (17, 46, 8), .22, .3); prop('ceramic_vase_03', 27.2, .42, 19.3, 2, .8, 520); su.candles(27.42, .33, 19.68)
    real.club(28.9, 18.45, R(-72), seed=6); real.club(28.9, 20.8, R(-108), seed=3); linen.sidetable(29.1, 19.62); ringlamp(25.62, 0, 21.5, 1.6, .22, .6, 12)
    with Put(25.121, 0, 0, R(90)): linen.picture(-19.6, 1.85, 1.7, 1.1, 'art6'); linen.picture(-22.9, 1.7, .9, 1.2, 'art5')
    su.sideboardbar(28.38, 15.512, 0, 2.3, seed=4)
    su.telescope(28.9, 23.6, R(50)); real.club(26.25, 23.55, R(48), seed=8); linen.sidetable(27.0, 23.95); pile(27.0, .5, 23.93, .7, (35, 21), .15, .21); tree(25.55, 24.1, 1.9, .5, .24, 2800, 'c')
    linen.drapes_in('z', 29.52, 23.85, 24.42, .015, 3.34, -1, seed=32); linen.drapes_in('z', 29.52, 16.35, 16.95, .015, 3.34, -1, seed=33); rail_curtain('z', 29.52, 16.3, 24.45, 3.355)
    real.orbit(27.35, 19.6, 2.62, 3.4, .52, .4)
lounge(); lightline('roof', 25.55, 29.3, 16.3, 24.0, F + 3.4, .6, .04, 90); furn.S = W_
out('upper', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; z = (1200, 900); look(d + '/up-a.png', (20, 34, 32), (20, 3.8, 12.2), 38, size=z)
