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
from real import carpet, ringlamp, ringlight as ringlight_, rose, lightline, tree, drapes, rail_curtain, glow, rbox
@stands
def gallery():
    """Pictures under their own lamps, a cast bronze in the bay beside the core, two chairs over the salon, lines of light in the ceiling."""
    furn.S = W_
    carpet(15.95, 17.75, 8.7, 13.9, 'rug', 'rugline', 1); carpet(18.7, 23.8, 7.02, 7.96, 'rug', 'rugline', 2); carpet(18.9, 28.6, 14.12, 15.06, 'rug', 'rugline', 3)
    with Put(0, 0, 6.561, 0): linen.picture(15.72, 1.7, .8, 1.1, 'art4'); linen.picture(18.7, 1.7, 1.5, 1.0, 'art3'); linen.picture(20.95, 1.7, 1.0, 1.3, 'art5')
    with Put(20.429, 0, 9.9, R(-90)): linen.picture(0, 1.7, 2.1, 1.45, 'art6')
    halls.ribbonknot(19.45, 9.9); linen.bench(18.12, 12.35, R(-90), 1.5, seed=1)
    with Put(18.399, 0, 12.35, R(-90)): linen.picture(0, 1.8, 1.2, 1.5, 'art1')
    rbox(15.05, 15.09, .2, 3.2, 8.42, 9.26, 'viola', .004); halls.console(21.9, 8.428, math.pi, 1.6, seed=1)
    with Put(23.371, 0, 11.0, R(90)): linen.picture(0, 1.7, 1.0, 1.3, 'art2')
    with Put(0, 0, 13.771, 0): linen.picture(21.25, 1.7, .8, 1.1, 'art2')
    with Put(0, 0, 13.921, 0): linen.picture(27.3, 1.7, 1.5, 1.0, 'art5')
    with Put(0, 0, 15.389, math.pi): linen.picture(-19.55, 1.7, 1.3, .9, 'art4'); linen.picture(-22.6, 1.7, 1.5, 1.0, 'art3')
    linen.bench(29.3, 14.65, R(-90), 1.0, 'linen', 4); tree(28.75, 14.2, 1.5, .4, .2, 1900, 'c'); tree(15.45, 13.75, 1.7, 2.2, .22, 2400, 'c')
    real.club(15.62, 11.2, R(75), seed=1); real.club(15.62, 12.7, R(105), seed=6); linen.sidetable(15.5, 11.95); real.pile(15.46, .5, 11.9, .4, (3, 60), .15, .21); ringlamp(15.1, 0, 11.95, 1.6, .22, 1.5)
gallery()
lightline('roof', 15.75, 17.95, 7.0, 14.95, F + 3.4, .5, .04, 230); lightline('roof', 18.6, 23.7, 7.2, 7.8, F + 3.4, .28, .04, 200); lightline('roof', 18.7, 29.2, 14.3, 14.9, F + 3.4, .28, .04, 200); furn.S = W_
glow(19.45, F + 3.35, 9.9, 30, .05, 'SPOT', 70); furn.cyl(W_, .062, F + 3.394, F + 3.399, 19.45, 9.9, 'champagne', 24); furn.cyl(W_, .045, F + 3.390, F + 3.3935, 19.45, 9.9, 'led', 24)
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
# --- the media room: the screen on the west wall, two rows of deep seats, felt panels, wall lamps ---
box(15.05, 15.2, 0, 3.4, .35, 6.42, 'walnut'); box(15.2, 15.24, .75, 2.65, 1.65, 5.03, 'black'); box(15.24, 15.243, .79, 2.61, 1.69, 4.99, 'screen')
box(15.2, 15.62, .12, .5, 1.3, 5.4, 'walnut'); box(15.62, 15.635, .14, .48, 1.32, 5.38, 'black')
for z in (.95, 5.72): box(15.2, 15.5, .1, 1.3, z - .16, z + .16, 'black'); [kb.cyl(W_, r, .02, 15.5, F + y, z, M('felt'), verts=18, axis='x') for r, y in ((.11, .5), (.11, .8), (.06, 1.08))]
box(19.1, 20.4, 0, .25, .32, 5.0, 'rug'); box(18.8, 19.1, 0, .125, .32, 5.0, 'rug')
runner(15.9, 18.75, 1.0, 5.6, 'rugleaf')
for z in (2.05, 3.0, 3.95): recliner(17.9, z, R(-90), rest=False)
furn.Y = F + .25
for z in (.95, 1.9, 2.85, 3.8): recliner(19.85, z, R(-90))
furn.Y = F
for a, b in ((.36, 4.86),):
    for i in range(5): box(20.34, 20.4, .5, 2.9, a + i * .92 + .02, a + i * .92 + .88, 'felt')
for x, z, w in ((16.0, 6.4, 180), (18.2, 6.4, 180), (19.4, 6.4, 180)):
    with Put(x, F, z, R(w)): slab(W_, -.05, .05, 1.55, 1.95, 0, .04, 'bronze'); slab(W_, -.035, .035, 1.58, 1.92, .04, .1, 'shade')
box(17.6, 20.3, 0, .84, 6.08, 6.42, 'walnut'); box(17.58, 20.32, .84, .87, 6.05, 6.43, 'arabescato')   # a low bar along the wall: popcorn, glasses
[slab(W_, 17.8 + i * .13, 17.86 + i * .13, F + .87, F + .99, 6.2, 6.26, 'greyglass') for i in range(5)]; popcorn(19.1, 6.25)
spots([(16.4, 1.2), (16.4, 5.4), (18.6, 1.2), (18.6, 5.4)])
drape('x', .42, 15.3, 18.0); drape('x', .42, 18.9, 20.35); pole('x', .42, 15.2, 20.4)
# --- guest suite 1 and its bath ---
box(20.52, 20.56, 0, 3.3, .9, 5.2, 'walnut'); bed(20.58, 3.0, R(90), 1.8); nightstand(20.58, 1.65, R(90)); nightstand(20.58, 4.35, R(90)); rug(21.2, 24.0, 1.5, 4.6, 'rug'); art(20.57, 3.0, R(90), 1.5, .8, 'art5', 1.85)
desk(24.55, .85, 0); chair(W_, 24.5, 1.55, math.pi, 'linen'); wardrobe(25.6, 3.2, R(-90), 2.4, 2.4, False); bench(23.05, 3.0, R(-90), 1.4)
drape('x', .42, 20.6, 21.3); drape('x', .42, 23.0, 23.7); plant(25.15, 5.95, 1.2); art(24.1, 6.44, math.pi, .8, 1.1, 'art2'); spots([(22.0, 1.2), (22.0, 5.2), (24.4, 2.2), (24.4, 5.2)])
def bathroom(x0, x1, z0, z1):
    box(x0, x1, .001, .012, z0, z1, 'castfloor')
bathroom(25.72, 29.7, .3, 6.44); shower(27.9, 29.6, 4.6, 6.44, ('x0', 'z0'), ('x0', 4.7, 5.5)); showerhead(29.0, 6.44, math.pi)
box(25.72, 29.7, .012, 2.4, 6.425, 6.44, 'viola')
basin(27.2, 6.42, math.pi, 1.2, 1); toilet(25.72, 2.3, R(90)); tub(28.3, 1.35, 0); towels(25.72, 3.6, R(90)); plant(26.2, .8, 1.0); spots([(27.0, 5.2), (28.8, 5.5), (27.0, 2.4), (28.6, 2.0)]); shade('x', .24, 25.8, 29.6, 1.3)
# --- guest suite 2: its chairs at the east glass, the bath behind ---

bed(26.0, 6.58, 0, 1.8, throw='navy'); box(24.4, 27.6, 0, 2.6, 6.56, 6.58, 'walnut'); nightstand(24.7, 6.6, 0); nightstand(27.3, 6.6, 0); art(26.0, 6.6, 0, 1.4, .8, 'art3', 1.85); rug(24.6, 27.4, 7.4, 9.9, 'rug')
wardrobe(25.5, 11.22, math.pi, 1.9, 2.4, False); club(28.6, 8.3, R(-60)); club(28.6, 10.2, R(-115)); stoolround(28.85, 9.25); lampstand(29.3, 7.1); art(24.17, 9.7, R(90), 1.0, 1.3, 'art4'); plant(29.2, 11.0, 1.2)
drape('z', 29.5, 6.7, 7.4); drape('z', 29.5, 10.5, 11.2); spots([(25.0, 7.6), (28.0, 7.6), (25.4, 9.9), (28.0, 9.9)])
bathroom(24.16, 29.7, 11.36, 13.8); basin(25.6, 13.79, math.pi, 1.2, 1); toilet(24.8, 11.37, 0); shower(27.9, 29.6, 12.5, 13.8, ('x0', 'z0'), ('z0', 28.1, 28.9)); showerhead(29.0, 13.8, math.pi); box(24.16, 29.7, .012, 2.4, 13.785, 13.8, 'viola'); towels(26.5, 11.37, 0, .5); spots([(25.4, 12.6), (27.2, 12.4), (28.8, 13.0)]); shade('z', 29.6, 11.4, 13.8, 1.3)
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
# --- the dressing room: open wardrobes on both sides, an island, a tall mirror ---
wardrobe(16.72, 19.75, R(90), 3.6); wardrobe(20.4, 17.85, R(-90), 4.3); box(18.0, 18.95, .08, .92, 17.7, 19.9, 'walnut'); box(18.05, 18.9, 0, .08, 17.75, 19.85, 'black'); box(17.97, 18.98, .92, .95, 17.67, 19.93, 'viola')
for s, x in ((-1, 18.0), (1, 18.95)):
    for i in range(3):
        for r in range(4): furn.slab(W_, *sorted((x, x + s * .015)), F + .11 + r * .2, F + .3 + r * .2, 17.72 + i * .727, 18.43 + i * .727, 'oakfront'); furn.slab(W_, *sorted((x + s * .015, x + s * .03)), F + .27 + r * .2, F + .282 + r * .2, 18.0 + i * .727, 18.15 + i * .727, 'bronze')
box(18.15, 18.5, .95, .955, 18.0, 18.5, 'cognac'); [cyl(W_, .028, F + .95, F + .99, 18.7, 18.1 + i * .16, k, 14) for i, k in enumerate(('bronze', 'brass', 'steel'))]; turned(W_, ((.05, F + .95), (.08, F + 1.0), (.075, F + 1.12), (.05, F + 1.18), (.001, F + 1.17)), 18.45, 19.5, 'greyglass', 18)
box(16.74, 17.36, .1, 2.2, 15.53, 15.55, 'bronze'); box(16.77, 17.33, .13, 2.17, 15.55, 15.553, 'mirror')
bench(18.5, 21.15, 0, 1.2, 'cognac'); drape('x', 21.6, 16.8, 17.3); spots([(17.65, 16.4), (19.0, 16.4), (17.65, 18.8), (19.3, 18.8), (18.5, 20.8)])
# --- the master bath: Calacatta, the tub at the south glass, two basins, a shower for two ---
bathroom(20.52, 25.0, 15.51, 21.6); box(20.52, 25.0, .012, 3.38, 15.51, 15.525, 'viola'); box(24.985, 25.0, .012, 3.38, 15.51, 18.0, 'viola')
basin(21.75, 15.525, 0, 2.0, 2); shower(23.35, 24.98, 15.525, 17.5, ('x0', 'z1'), ('z1', 23.45, 24.25)); showerhead(24.98, 16.3, R(-90)); [box(24.985, 24.99, 0, .01, 15.6, 15.61, 'steel')]
toilet(20.52, 18.3, R(90)); towels(25.0, 18.5, R(-90), .7); tub(22.9, 20.55, math.pi, 1.85, .85); box(21.0, 22.5, .012, .03, 16.35, 17.05, 'linen'); plant(24.5, 21.1, 1.25); stoolround(24.3, 20.0, .19, .46, 'teakin')
[slab(W_, 24.18, 24.42, F + .46 + i * .05, F + .505 + i * .05, 19.88, 20.12, 'linen') for i in range(3)]; shade('x', 21.72, 20.55, 24.0, 1.4)
cyl(W_, .006, F + 2.5, F + 3.4, 22.9, 20.55, 'bronze', 6)
for i in range(9): a = i * math.tau / 9; cyl(W_, .018, F + 2.2, F + 2.45, 22.9 + math.cos(a) * .2, 20.55 + math.sin(a) * .2, 'bulb', 8)
ring(W_, .19, .215, F + 2.45, F + 2.5, 22.9, 20.55, 'bronze', n=24); tube(W_, [(22.7, F + 2.49, 20.55), (23.1, F + 2.49, 20.55)], .008, 'bronze', 6)
spots([(21.4, 16.6), (22.6, 16.6), (24.2, 16.5), (21.4, 18.8), (23.4, 18.8)])
# --- the private lounge: east and south glass, a sofa, a reading chair, a small bar, a telescope ---
sofa(25.75, 19.6, R(90), 2.6, ((-.85, 'moss'), (.8, 'rustpillow'))); rug(25.7, 29.1, 17.7, 21.6, 'rug'); table(27.0, 19.6, 0, .8, 1.3, .4); vase(26.95, .4, 19.4, 'leafglass', .08, .24)
club(28.95, 18.4, R(-75)); club(28.95, 20.8, R(-105)); lampstand(25.5, 21.5); art(25.13, 19.6, R(90), 1.7, 1.1, 'art6', 1.85); art(25.13, 22.9, R(90), .9, 1.2, 'art5', 1.7)
box(27.3, 29.5, .1, .88, 15.52, 16.05, 'walnut'); box(27.35, 29.45, 0, .1, 15.54, 15.98, 'black'); box(27.27, 29.53, .88, .92, 15.52, 16.1, 'viola'); box(27.3, 29.5, 1.4, 1.43, 15.52, 15.78, 'walnut'); box(27.3, 29.5, 1.8, 1.83, 15.52, 15.78, 'walnut'); box(27.4, 29.4, 1.385, 1.4, 15.6, 15.63, 'bulb')
for i in range(4): box(27.32 + i * .545, 27.84 + i * .545, .12, .86, 16.05, 16.065, 'oakfront'); box(27.52 + i * .545, 27.64 + i * .545, .76, .775, 16.065, 16.08, 'bronze')
for i in range(11): cyl(W_, .034, F + 1.43, F + 1.62 + .03 * (i % 3), 27.42 + i * .19, 15.66, ('bottle', 'greyglass', 'cognac')[i % 3], 10); cyl(W_, .013, F + 1.62, F + 1.72 + .03 * (i % 3), 27.42 + i * .19, 15.66, 'black', 6)
for i in range(8): cyl(W_, .03, F + 1.83, F + 1.95, 27.45 + i * .26, 15.66, 'greyglass', 12)
box(28.6, 29.1, .92, .93, 15.65, 15.95, 'steel'); tube(W_, [(28.85, F + .92, 15.6), (28.85, F + 1.2, 15.6), (28.85, F + 1.24, 15.66), (28.85, F + 1.2, 15.74)], .01, 'bronze', 8)
with Put(28.9, F, 23.6, R(50)):                                                             # the telescope, at the corner of the glass
    for i in range(3): a = i * math.tau / 3; tube(W_, [(math.sin(a) * .06, 1.05, math.cos(a) * .06), (math.sin(a) * .42, 0, math.cos(a) * .42)], .016, 'walnut', 8)
    cyl(W_, .05, 1.03, 1.12, 0, 0, 'bronze', 14); tube(W_, [(0, 1.06, -.38), (0, 1.36, .5)], .045, 'white', 16); tube(W_, [(0, 1.02, -.5), (0, 1.07, -.36)], .026, 'bronze', 12); tube(W_, [(0, 1.34, .44), (0, 1.4, .62)], .054, 'bronze', 16)
club(26.3, 23.6, R(45)); stoolround(27.1, 24.0); plant(25.6, 24.1, 1.3); drape('x', 24.35, 25.2, 25.5); drape('z', 29.5, 23.9, 24.4); spots([(26.4, 16.6), (28.4, 17.2), (26.4, 18.6), (28.4, 21.8), (26.6, 22.6)])
out('upper', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; z = (1200, 900); look(d + '/up-a.png', (20, 34, 32), (20, 3.8, 12.2), 38, size=z)
