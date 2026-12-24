# The farmhouse's rooms (run by farmhouse.py, which has the sizes): kitchen south-west, mudroom behind the front door, living room south-east, and along the north the bathroom, the shut
# stairs, the farm's desk and the bedroom. Worn: boards of three tints, a scuffed path, patched quilts, things left where they are used.
cream = M('paint', 'cream', 0xe9e1c8); sage = M('paint', 'sage', 0x9fb09a); duck = M('paint', 'duck', 0x8fa9ad); butter = M('paint', 'butter', 0xe3cf98); plaster = {'k': M('paint', 'plk', 0xeee5cf, 0, .9), 'l': M('paint', 'pll', 0xdcd9c6, 0, .9), 'b': M('paint', 'plb', 0xd5dfdc, 0, .9), 'r': M('paint', 'plr', 0xe4d6cc, 0, .9)}
oaks = [M('oak', 'floor%d' % i, c) for i, c in enumerate((0xa87a4a, 0x9a6c40, 0xb58955))]; oak = M('oak', 'oak', 0xa3713f); pine = M('pine', 'pine', 0xcaa26a); dark = M('darkwood', 'dark', 0x5b3a24); enamel = M('paint', 'enamel', 0xf1ede0, .05, .25); black = M('paint', 'black', 0x222325, .1, .4)
steel = M('steel', 'steel', 0xb9bec4, .9, .35); galv = M('steel', 'galv', 0xaeb4b8, .8, .4); jarglass = M('own', 'jar', 0xd6e4e2, 0, .06, alpha=.3); rubber = M('rubber', 'boot', 0x2f3b2f); leather = M('leather', 'leather', 0x7a4d2b); red = M('cotton', 'red', 0xb25c50); navy = M('cotton', 'navy', 0x586b87); wheat = M('cotton', 'wheat', 0xd9bf84); linen = M('cotton', 'linen', 0xefe9da); moss = M('cotton', 'moss', 0x6f8160); terry = M('terry', 'towel', 0xe7dfd0); wool = M('wool', 'wool', 0x6b5a48); rag = [M('carpet', 'rag%d' % i, c) for i, c in enumerate((0x8d4a3c, 0xcdbb95, 0x4f6173, 0x7c8765))]
paper = M('paper', 'paper', 0xf0ead8); wicker = M('wicker', 'wicker', 0xa8763f); log = M('oak', 'log', 0x8b6b48); tile = M('paint', 'hex', 0xe6e6df, 0, .35); grout = M('paint', 'slate', 0x4d565c, 0, .45); egg = M('paint', 'egg', 0xd9b48c, 0, .6); oilcloth = M('vinyl', 'oilcloth', 0xb9483f); check = M('vinyl', 'check', 0xf0e9dc); mirror = M('own', 'mirror', 0xc9d3d6, .95, .06); foods = [M('paint', 'food%d' % i, c, 0, .5) for i, c in enumerate((0xb5382c, 0xd98a2b, 0x6d8a3a, 0x7a2f45, 0xe3c15a))]; books = [M('kraft', 'book%d' % i, c) for i, c in enumerate((0x7a3b32, 0x3f5a4c, 0x8a7443, 0x37455f, 0xa56b3d))]
RM = inkit.random.Random(11); pick = RM.choice
N = 'fit__'
glow = M('own', 'glow', 0x8f897b, 0, .8, emit=0xffd9a0, emit_strength=0.0); shade = M('own', 'glowcloth', 0xe0d4b8, 0, .9, emit=0xffd9a0, emit_strength=0.0); lampgreen = M('paint', 'lampgreen', 0x2f5142, .1, .3); art = M('own', 'art', 0xffffff, 0, .8); worn = M('leather', 'worn', 0x94653c)
BEAD = {m: M('own', 'bead' + m.split('.')[1], c, 0, .55) for m, c in ((cream, 0xe9e1c8), (sage, 0x9fb09a), (duck, 0x8fa9ad), (butter, 0xe3cf98), (white, 0xe6e1d4))}
IX, IZ = 6.36, 4.86
# --- floors, ceiling
box('walls__a_subfloor', stud, (2 * IX, UP - .01, 2 * IZ), (0, Y((UP - .01) / 2), 0))
for i in range(int(2 * IZ / .1389)):
    z = -IZ + .0695 + i * .1389; x = -3.35 if z < -.7 else -IX   # (the bathroom has its tiles)
    while x < IX - .01:
        e = min(IX, x + RM.uniform(1.6, 3.4)); e = IX if IX - e < .5 else e
        seen((2,), 'walls__a_floor', pick(oaks), (e - x - .003, .02, .1365), ((x + e) / 2, F(-.01), z))
        x = e
for i in range(16):
    for j in range(21): seen((2,), 'walls__a_floor', grout if (i + j) % 2 else tile, (.187, .021, .197), (-IX + .095 + i * .189, F(-.0105), -IZ + .1 + j * .199))
facing('walls__a_ceiling', BEAD[white], [(-IX, F(CEIL), -IZ), (IX, F(CEIL), -IZ), (IX, F(CEIL), IZ), (-IX, F(CEIL), IZ)], (0, 0), (0, 0)) ; inkit._buf[('walls__a_ceiling', BEAD[white])]['u'][-4:] = [(-IZ / .19, -IX), (-IZ / .19, IX), (IZ / .19, IX), (IZ / .19, -IX)]   # its boards run along the house, drawn like the walls'
for i in range(4): box('walls__a_ceiling', oak, (4.6, .16, .12), (-4.02, F(CEIL - .07), .3 + i * 1.28))   # the kitchen's beams
# --- partitions: middle, thickness, openings (middle, width, foot, head)
HD = 2.1
def op(c, w): return (c, w, F(0), F(HD))
PART = [('x', -.65, -IX, IX, [op(-4.6, .95), op(-2.85, .85), op(-.7, 1.8), op(2.3, .95)]), ('z', -1.65, -.6, IZ, [op(.8, 1.6)]), ('z', 1.65, -.6, IZ, [op(.8, 1.6)]), ('x', 2.25, -1.6, 1.6, [op(0, 1.2)]),
        ('z', -3.35, -IZ, -.7, []), ('z', -2.35, -IZ, -.7, []), ('z', .95, -IZ, -.7, [])]
def finish(ax, pos, n, a, b, low, up, o, board=1.0):
    """a room's side of a wall: plaster, beadboard to `board`, its cap and baseboard"""
    wall('walls__d_plaster', up, ax, pos + n * .006, .012, a, b, F(board), F(CEIL), o);
    at = a   # (the boards: a bead every 10 cm, drawn on the face by js/farmhouse.js farmHouseBoards, so they fade with distance)
    for c, w, f, h in sorted(o) + [(b + 1, 2, 0, 0)]:
        for u0, u1, y0, y1 in ((at, min(b, c - w / 2), F(0), F(board)), (max(a, c - w / 2), min(b, c + w / 2), F(0), min(F(board), f))):
            if u1 - u0 < .005 or y1 - y0 < .005: continue
            e, g = (u0, u1) if (n > 0) == (ax == 'x') else (u1, u0); q = pos + n * .016; facing('walls__d_beadboard', BEAD[low], [P3(ax, e, y0, q), P3(ax, g, y0, q), P3(ax, g, y1, q), P3(ax, e, y1, q)], (e * 10, g * 10), (y0, y1))
        at = max(at, c + w / 2)
    wall('walls__d_trim', white, ax, pos + n * .02, .04, a, b, F(board - .01), F(board + .035), o); wall('walls__d_trim', white, ax, pos + n * .016, .032, a, b, F(0), F(.13), o); wall('walls__d_trim', white, ax, pos + n * .015, .03, a, b, F(CEIL - .07), F(CEIL), [])
for ax, p, a, b, o in PART:
    wall('walls__c_partitions', stud, ax, p, .07, a, b, F(-.02), F(CEIL + .01), o)
    for c, w, f, h in o:
        for d in (-1, 1):
            bar('walls__c_jambs', white, ax, c + d * (w / 2 - .01), F(HD / 2), p, .02, HD, .13); bar('walls__c_jambs', white, ax, c, F(HD - .01), p, w, .02, .13)
            for s in (-1, 1): bar('walls__c_jambs', white, ax, c + s * (w / 2 + .045), F(HD / 2 + .02), p + d * .062, .1, HD + .04, .022)
            bar('walls__c_jambs', white, ax, c, F(HD + .06), p + d * .064, w + .26, .13, .03)
def win(k): return [(c, WW, F(W0), F(W0 + WH)) for c in LOW[k]]
T = .035
# rooms: x0, x1, z0, z1, paints; which openings each side has
def room(x0, x1, z0, z1, low, up, board=1.0, cloth=linen):
    def side_(ax, pos, n, a, b):
        o = []
        for q, p, _, _, oo in PART:
            if q == ax and abs(p - pos) < .1: o += oo
        for k, (q, p, s, _) in SIDES.items():
            if q == ax and abs(p - pos) < .25: o += win(k) + ([DOOR] if k == 'f' else [])
        finish(ax, pos, n, a, b, low, up, o, board)
        for c, w, f, h in o:   # a window's inner casing, its stool, its curtains
            if f == F(0) or not a < c < b: continue
            for d in (-1, 1): bar('walls__d_trim', white, ax, c + d * (w / 2 + .045), (f + h) / 2, pos + n * .025, .09, h - f + .02, .03)
            bar('walls__d_trim', white, ax, c, h + .055, pos + n * .025, w + .22, .11, .035); bar('walls__d_trim', white, ax, c, f - .01, pos + n * .05, w + .24, .03, .13)
            curtains(N + 'curtains', cloth, linen if cloth != linen else red, iron, brass, lambda u, y, q: P3(ax, u, y, pos + q), c, w / 2, f, h, n)
    side_('x', z0, 1, x0, x1); side_('x', z1, -1, x0, x1); side_('z', x0, 1, z0, z1); side_('z', x1, -1, z0, z1)
room(-IX, -1.65 - T, -.65 + T, IZ, cream, plaster['k'], cloth=red); room(1.65 + T, IX, -.65 + T, IZ, sage, plaster['l'], cloth=wheat); room(-1.65 + T, 1.65 - T, -.65 + T, 2.25 - T, cream, plaster['k']); room(-1.65 + T, 1.65 - T, 2.25 + T, IZ, duck, plaster['b'], 1.4)
room(-IX, -3.35 - T, -IZ, -.65 - T, duck, plaster['b'], 1.2); room(-2.35 + T, .95 - T, -IZ, -.65 - T, butter, plaster['k'], cloth=moss); room(.95 + T, IX, -IZ, -.65 - T, white, plaster['r'], cloth=navy)
def leaf(x, z, w, along, shut=False):   # a five-panel inner door
    n = 'walls__e_leaves'; ax = 'x' if along else 'z'; put = lambda m, u, y, p, a, b, c: bar(n, m, ax, (x if ax == 'x' else z) + u, F(y), (z if ax == 'x' else x) + p, a, b, c)
    for d in (-1, 1): put(cream, d * (w / 2 - .055), 1.03, 0, .11, 2.04, .036)
    for i in range(6): put(cream, 0, .08 + i * .39, 0, w - .2, .1, .036)
    put(cream, 0, 1.03, 0, w - .2, 1.9, .012)
    for s in (-1, 1): put(brass, w / 2 - .055, .98, s * .035, .045, .045, .04)
leaf(-2.85, -.65, .8, True); leaf(-5.57, -.735, .9, True); leaf(3.245, -.735, .9, True)
# --- lamps: an enamel shade on a flex (pendant), a table lamp
def pendant(x, z, y=1.95):
    n = N + 'lamps'; lathe(n, brass, [(0, -.03), (.05, -.03), (.055, 0), (0, 0)], (x, F(CEIL), z), 14); pipe(n, black, [(x, F(CEIL - .02), z), (x, F(y + .1), z)], .004, 5)
    # (green enamel over white, its inside lit by the bulb, not by the room's light that hangs under it: js/farmhouse.js)
    lathe(n, lampgreen, [(.2, 0), (.198, .012), (.17, .045), (.08, .085), (.035, .1), (.03, .15), (0, .152)], (x, F(y), z), 24); lathe(n, glow, [(0, .1), (.03, .096), (.078, .08), (.165, .042), (.194, .01), (.2, 0)], (x, F(y), z), 24)
    lathe(n, brass, [(0, .055), (.016, .055), (.016, .098), (0, .098)], (x, F(y), z), 10); lathe(n, lens, [(0, -.03), (.02, -.024), (.03, -.004), (.027, .018), (.014, .042), (.014, .056)], (x, F(y), z), 12)
for x, z in ((-3.7, 2.45), (0, .8), (0, 3.55), (4.0, 2.2), (-4.85, -2.6), (-.7, -2.4), (3.75, -2.2)): pendant(x, z)
def tablelamp(x, y, z, m=grout):
    n = N + 'lamps'; lathe(n, m, [(0, 0), (.07, 0), (.075, .02), (.05, .05), (.065, .13), (.03, .2), (.012, .23), (.012, .3), (0, .3)], (x, F(y), z), 14); lathe(n, shade, [(.13, .24), (.085, .42), (.083, .42), (.127, .24)], (x, F(y), z), 16); pipe(n, brass, [(x - .087, F(y + .4), z), (x + .087, F(y + .4), z)], .004, 4); lathe(n, lens, [(0, .29), (.02, .3), (.026, .33), (.014, .37), (0, .375)], (x, F(y), z), 10); pipe(n, brass, [(x, F(y + .28), z), (x, F(y + .4), z)], .005, 4)
def lathe_at(n, m, prof, x, y, z, k=14): lathe(N + n, m, prof, (x, F(y), z), k)
def pot(n, m, x, y, z, r, h): lathe_at(n, m, [(0, 0), (r * .92, 0), (r, .02), (r, h), (r + .008, h), (r - .006, h - .004), (r - .012, .012), (0, .012)], x, y, z, 18)
def jar(x, y, z, m, h=.13):
    lathe_at('jars', m, [(0, .003), (.036, .003), (.038, h * .72), (0, h * .74)], x, y, z, 8); lathe_at('jars', jarglass, [(.041, 0), (.042, h * .8), (.032, h * .9), (.032, h * .93)], x, y, z, 8); lathe_at('jars', brass, [(.035, h * .91), (.035, h), (0, h + .002)], x, y, z, 8)
def B(n, m, sx, sy, sz, x, y, z, r=None): box(N + n, m, (sx, sy, sz), (x, F(y), z), r)
def legs(n, m, x, z, w, d, h, t=.05):
    for a in (-1, 1):
        for b in (-1, 1): B(n, m, t, h, t, x + a * (w / 2 - t), h / 2, z + b * (d / 2 - t))
# === KITCHEN: along the west wall the enamel range, the counter with the cast iron sink under the window, the cooler
n = 'range'; rx, rz = -5.98, .1
B(n, enamel, .66, .72, .82, rx, .5, rz); B(n, black, .6, .14, .76, rx, .07, rz); B(n, black, .7, .03, .86, rx, .875, rz); B(n, enamel, .06, .5, .84, -6.29, 1.13, rz); B(n, enamel, .22, .03, .84, -6.2, 1.39, rz); B(n, steel, .23, .02, .86, -6.2, 1.415, rz)
for z in (-.2, .2): B(n, enamel, .025, .36, .37, rx + .342, .55, rz + z); B(n, steel, .02, .02, .3, rx + .385, .7, rz + z); [B(n, steel, .04, .02, .02, rx + .365, .7, rz + z + d) for d in (-.13, .13)]
for i in range(5): lathe(N + n, black, [(.022, 0), (.02, .03), (0, .03)], (rx + .33, F(.8), rz - .3 + i * .15), 10, 'x')
for x in (-6.12, -5.82):
    for z in (-.1, .3): lathe_at(n, iron, [(.1, 0), (.1, .012), (0, .012)], x, .888, z, 16)
pot(n, M('paint', 'pan', 0x3d5b78, .1, .3), -6.12, .9, -.1, .115, .13); pipe(N + n, black, [(-6.04, F(1.0), -.02), (-5.96, F(1.02), .06)], .01, 6)
lathe_at(n, enamel, [(0, 0), (.1, 0), (.11, .04), (.085, .13), (.04, .16), (.015, .17), (.015, .19), (0, .19)], -5.82, .9, .3, 16); pipe(N + n, black, [(-5.9, F(1.02), .3), (-5.89, F(1.15), .3), (-5.75, F(1.15), .3), (-5.74, F(1.02), .3)], .008, 6, .04); pipe(N + n, enamel, [(-5.73, F(.97), .3), (-5.64, F(1.05), .3)], .014, 6)
n = 'counter'; z0, z1 = .56, 3.7; CT = .88
B(n, cream, .56, .74, z1 - z0, -6.07, .47, (z0 + z1) / 2); B(n, black, .5, .1, z1 - z0, -6.09, .05, (z0 + z1) / 2)
for a, b in ((z0, 1.78), (2.62, z1)): B(n, oak, .64, .04, b - a, -6.04, CT - .02, (a + b) / 2); B(n, white, .018, .1, b - a, -6.33, CT + .05, (a + b) / 2)
for i, z in enumerate((.76, 1.16, 1.56, 2.84, 3.24, 3.58)): w = .36 if i < 5 else .2; B(n, white, .02, .42, w, -5.785, .37, z); B(n, white, .02, .15, w, -5.785, .72, z); B(n, brass, .03, .02, .08, -5.765, .72, z); lathe(N + n, brass, [(.014, 0), (.014, .025), (0, .025)], (-5.775, F(.45), z + w * .35), 8, 'x')
n = 'sink'; B(n, enamel, .62, .02, .84, -6.03, .69, 2.2)   # the cast iron sink, white enamelled, its apron in front
for z in (-1, 1): B(n, enamel, .62, .24, .035, -6.03, .81, 2.2 + z * .4)
B(n, enamel, .05, .27, .84, -5.735, .795, 2.2); B(n, enamel, .06, .3, .84, -6.31, .83, 2.2); lathe_at(n, steel, [(.035, 0), (.035, .004), (0, .004)], -6.0, .699, 2.2)
for z in (-.1, .1): pipe(N + n, brass, [(-6.29, F(.95), 2.2 + z), (-6.22, F(.95), 2.2 + z)], .013, 8); pipe(N + n, brass, [(-6.23, F(.955), 2.2 + z - .035), (-6.23, F(.955), 2.2 + z + .035)], .009, 6)
pipe(N + n, brass, [(-6.225, F(.95), 2.1), (-6.225, F(.95), 2.3)], .011, 8); pipe(N + n, brass, [(-6.225, F(.95), 2.2), (-6.225, F(1.12), 2.2), (-6.06, F(1.12), 2.2), (-6.06, F(1.03), 2.2)], .011, 8, .06)
n = 'things'
for i in range(5): B(n, pine, .02, .2, .02, -6.16 + i * .06, .98, 2.86); lathe(N + n, enamel, [(0, 0), (.1, .008), (.11, .02), (0, .012)], (-6.15 + i * .06, F(.995), 2.95), 14, 'x')   # plates in the rack
B(n, pine, .3, .02, .3, -6.04, .89, 2.93); B(n, oak, .3, .025, .42, -6.05, .893, 1.15); bread = M('burlap', 'loaf', 0xb67a3c)
lathe(N + n, bread, [(0, -.14), (.05, -.13), (.068, -.06), (.07, .05), (.05, .13), (0, .14)], (-6.05, F(.96), 1.12), 12, 'z'); B(n, steel, .025, .003, .2, -5.93, .907, 1.2); B(n, dark, .028, .02, .1, -5.93, .912, 1.35)
for i, h in enumerate((.2, .17, .14)): pot('things', enamel, -6.18, .88, .72 + i * .17, .07 - i * .006, h); lathe_at('things', oak, [(.06, 0), (.06, .015), (.015, .02), (.012, .04), (0, .04)], -6.18, .88 + h, .72 + i * .17, 12)
pot('things', galv, -5.98, .88, 3.35, .12, .1); [lathe_at('things', egg, [(0, 0), (.016, .008), (.021, .025), (.014, .045), (0, .054)], -5.98 + math.cos(k * 1.26) * .06, .955, 3.35 + math.sin(k * 1.26) * .06, 8) for k in range(5)]; lathe_at('things', egg, [(0, 0), (.016, .008), (.021, .025), (.014, .045), (0, .054)], -5.98, .955, 3.35, 8); B('things', wheat, .16, .06, .16, -5.98, .93, 3.35)
pipe(N + 'things', brass, [(-6.31, F(1.52), .72), (-6.31, F(1.52), 1.5)], .008, 6); [B('things', brass, .04, .02, .015, -6.33, 1.52, z) for z in (.75, 1.47)]   # pans on their rail
for i, r in enumerate((.12, .1, .085)): z = .86 + i * .25; lathe(N + 'things', iron, [(0, -.0), (r, .0), (r + .01, .03), (r, .03), (r - .01, .008), (0, .008)], (-6.33, F(1.52 - .14 - r), z), 16, 'x'); beam(N + 'things', iron, (-6.31, F(1.52 - .15), z), (-6.302, F(1.535), z), .022, .008, (1, 0, 0))
n = 'cooler'; B(n, enamel, .62, 1.42, .72, -6.02, .77, 4.35); B(n, enamel, .06, 1.34, .7, -5.69, .77, 4.35); B(n, steel, .03, .26, .03, -5.645, .95, 4.07); B(n, black, .56, .06, .66, -6.02, .03, 4.35); B(n, steel, .01, .05, .2, -5.658, 1.3, 4.35); pot(n, wicker, -6.02, 1.48, 4.35, .17, .14)
# the plank table under its oil cloth, four chairs
n = 'table'; tx, tz = -3.75, 2.45
for i in range(6): B(n, oak, .145, .035, 1.8, tx - .365 + i * .146, .722, tz)
legs(n, oak, tx, tz, .8, 1.66, .705, .075); [B(n, oak, .03, .1, 1.5, tx + s * .32, .655, tz) for s in (-1, 1)]; [B(n, oak, .62, .1, .03, tx, .655, tz + s * .75) for s in (-1, 1)]
drape(N + 'cloth', lambda i, j: oilcloth if (i + j) % 2 else check, (tx, F(.7435), tz), (.45 + .012) * 2, (.9 + .012) * 2, (.15, .15, .15, .15), .1, sub=2, puff=0, flare=.05, R=.012, wave=.012, freq=13)
def chair(x, z, a, m=oak):   # a ladder-back, its back to the side `a` turns from +z
    q = Matrix.Rotation(a, 3, 'Y'); at = Vector((x, 0, z)); g_ = N + 'chairs'
    def b(m_, s, p, r=None): box(g_, m_, s, q @ Vector((p[0], F(p[1]), p[2])) + at, mtx=q @ rotm(r) if r else q)
    for sx in (-1, 1): b(m, (.038, .43, .038), (sx * .19, .215, .17)); b(m, (.038, .96, .038), (sx * .17, .48, -.17)); b(m, (.022, .022, .32), (sx * .18, .15, 0)); b(m, (.022, .022, .32), (sx * .18, .3, 0))
    for y in (.56, .7, .86): b(m, (.33, .075, .016), (0, y, -.17))
    b(m, (.36, .022, .022), (0, .2, .17)); b(wicker, (.42, .035, .38), (0, .44, 0))
for z in (-.42, .42): chair(tx - .56, tz + z, math.pi / 2); chair(tx + .56, tz + z, -math.pi / 2)
pot('things', enamel, tx, .743, tz + .1, .05, .09); pot('things', wicker, tx + .02, .743, tz - .28, .13, .07); [lathe_at('things', foods[k % 3], [(0, 0), (.03, .008), (.04, .035), (.025, .065), (0, .068)], tx + .02 + math.cos(k * 1.5) * .06, .76, tz - .28 + math.sin(k * 1.5) * .06, 9) for k in range(4)]
# pantry shelves with the year's jars, on the east wall
n = 'pantry'; px = -1.86; za, zb = 1.98, 4.3
for z in (za, (za + zb) / 2, zb): B(n, pine, .3, 2.05, .03, px, 1.025, z)
for i, y in enumerate((.12, .52, .9, 1.24, 1.58, 2.0)):
    B(n, pine, .3, .025, zb - za, px, y, (za + zb) / 2)
    if 1 < i < 5:
        for k in range(17):
            if RM.random() < .87 and abs(k - 8.02) > .4: jar(px - .04 + (k % 2) * .06, y + .0125, za + .1 + k * .1325, foods[(k // 3 + i) % 5], .13 if i < 4 else .17)
for k in range(3): B(n, M('kraft', 'flour', 0xd8c7a2), .22, .3, .2, px, .28, za + .2 + k * .27); B(n, M('kraft', 'flour', 0xd8c7a2), .18, .05, .06, px, .45, za + .2 + k * .27)
for k in range(2): pot(n, wicker, px, .132, 3.45 + k * .42, .14, .16); [lathe_at(n, M('terracotta', 'spud', 0xb08a58), [(0, 0), (.03, .01), (.036, .035), (.02, .06), (0, .064)], px + math.cos(j) * .07, .255, 3.45 + k * .42 + math.sin(j) * .07, 7) for j in range(6)]; B(n, bread, .19, .1, .19, px, .2, 3.45 + k * .42)
for k in range(3): pot(n, terracotta := M('terracotta', 'crock', 0xa9755a), px, .5325, 2.3 + k * .3, .1, .2)
for k in range(2): pot(n, wicker, px, 2.0125, 2.5 + k * 1.1, .14, .18)
# the clock on the north wall between the two doors: round, 34 cm; its hands are things of their own, the game's time (js/farmhouse.js)
kx, ky, kz = -3.67, 1.72, -.615
lathe(N + 'clock', dark, [(0, 0), (.17, 0), (.175, .02), (.17, .045), (.15, .05), (.145, .03), (0, .03)], (kx, F(ky), kz + .012), 28, 'z', mtx=rotm((math.pi / 2, 0, 0))); lathe(N + 'clock', paper, [(.147, .032), (0, .033)], (kx, F(ky), kz + .012), 28, 'z', mtx=rotm((math.pi / 2, 0, 0)))
for h in range(12): a = h * math.pi / 6; box(N + 'clock', black, (.008 if h % 3 else .013, .026, .003), (kx + math.sin(a) * .122, F(ky) + math.cos(a) * .122, kz + .046), (0, 0, -a))
box('tool__hour', black, (.012, .085, .003), (0, .033, .0)); box('tool__minute', black, (.008, .125, .003), (0, .05, .004)); lathe('tool__minute', brass, [(.01, 0), (.01, .01), (0, .01)], (0, 0, 0), 10, 'z', mtx=rotm((math.pi / 2, 0, 0)))
# === MUDROOM: the boot bench and the coats west, the wash sink east, a mat at the door
n = 'mud'; bx = -1.38
B(n, oak, .4, .04, 1.5, bx, .44, 3.75); [B(n, oak, .36, .42, .035, bx, .21, 3.75 + d) for d in (-.72, 0, .72)]; B(n, oak, .36, .025, 1.44, bx, .1, 3.75); B(n, oak, .03, .16, 1.7, -1.59, 1.62, 3.72)
def boot(x, z, a, m, h=.3):
    q = Matrix.Rotation(a, 3, 'Y'); y = .1125 if x < -1 else .022; at = Vector((x, F(y), z)); lathe(N + 'boots', m, [(0, .03), (.045, .03), (.043, .1), (.05, h), (.044, h), (.038, .1), (0, .06)], at, 10); box(N + 'boots', m, (.075, .06, .2), at + q @ Vector((0, .045, .06)), mtx=q); box(N + 'boots', black, (.082, .018, .22), at + q @ Vector((0, .009, .058)), mtx=q)
for i, (z, m, h) in enumerate(((3.18, rubber, .29), (3.55, leather, .22), (3.98, rubber, .24))): boot(-1.36, z, math.pi / 2, m, h); boot(-1.36, z + .11, math.pi / 2, m, h)
for i in range(6):
    z = 3.05 + i * .27; pipe(N + 'mud', iron, [(-1.575, F(1.64), z), (-1.5, F(1.62), z), (-1.49, F(1.67), z)], .008, 6, .02)
for m, z, q, l in ((navy, 3.05, .4, .74), (wheat, 3.59, 1.7, .8), (moss, 4.13, 2.9, .72)): hung(N + 'coats', m, dark, brass, -1.545, F(1.6), z, 1, l, q)   # three hooks apart: no sleeve reaches the next
B('mud', oak, .27, .025, 1.7, -1.475, 1.86, 3.72); [beam(N + 'mud', iron, (-1.6, F(1.74), z), (-1.4, F(1.848), z), .02, .012, (0, 0, 1)) for z in (3.0, 4.44)]
straw = M('straw', 'hat', 0xd9b972); H_ = [(.19, .0), (.185, .008), (.1, .02), (.095, .085), (.075, .11), (0, .115)]
for z, m in ((3.12, straw), (3.62, wool)): lathe(N + 'hats', m, H_, (-1.475, F(1.8725), z), 20)
pot('hats', wicker, -1.475, 1.8725, 4.15, .13, .12)
for z in (3.33,): torus(N + 'coats', red, (-1.497, F(1.615), z), .02, .012, 'x', 10, 5); [surf(N + 'coats', red, lambda u, v: (-1.485 + .008 * math.sin(u * 9 + v * 3), F(1.62) - v * (.62 + .08 * k), z + (u - .5) * .09 * (.5 + .5 * min(1, v * 4)) + (k - .5) * .03), 6, 8, .1, .7, (1, 0, 0), True) for k in (0, 1)] if z < 4 else None
beam(N + 'mud', pine, (-1.52, F(.02), 2.52), (-1.585, F(1.4), 2.5), .025, .025); box(N + 'mud', straw, (.06, .2, .3), (-1.52, F(.11), 2.52), (0, 0, .04)); box(N + 'mud', red, (.05, .04, .2), (-1.525, F(.23), 2.52), (0, 0, .04))   # the broom
n = 'wash'; B(n, enamel, .46, .02, .6, 1.36, .66, 3.8); [B(n, enamel, .46, .24, .03, 1.36, .78, 3.8 + s * .3) for s in (-1, 1)]; B(n, enamel, .03, .24, .6, 1.13, .78, 3.8); B(n, enamel, .04, .4, .63, 1.58, .86, 3.8)
for s in (-1, 1): pipe(N + n, iron, [(1.18, F(0), 3.8 + s * .25), (1.18, F(.66), 3.8 + s * .25)], .017, 8); pipe(N + n, iron, [(1.54, F(0), 3.8 + s * .25), (1.54, F(.66), 3.8 + s * .25)], .017, 8)
pipe(N + n, brass, [(1.57, F(.98), 3.8), (1.42, F(.98), 3.8), (1.42, F(.92), 3.8)], .012, 8, .03); [lathe(N + n, brass, [(.024, -.05), (.024, -.03), (.008, -.03), (.008, 0)], (1.57, F(1.0), 3.8 + s * .12), 8, 'x') for s in (-1, 1)]; pipe(N + n, steel, [(1.36, F(.66), 3.8), (1.36, F(.35), 3.8), (1.58, F(.35), 3.8)], .02, 8, .06)
B(n, M('paint', 'soap', 0xd9c48a, 0, .5), .05, .025, .08, 1.36, .915, 4.1); pipe(N + n, brass, [(1.61, F(1.3), 3.15), (1.56, F(1.3), 3.15), (1.56, F(1.3), 3.45), (1.61, F(1.3), 3.45)], .008, 6, .02); B('mud', rubber, .9, .012, .55, 0, .006, 4.35); B('mud', galv, .5, .02, .34, 1.3, .01, 2.75)
B('mud', pine, .2, .025, .7, 1.5, 1.42, 4.15) ; [beam(N + 'mud', iron, (1.58, F(1.3), z), (1.45, F(1.41), z), .02, .012, (0, 0, 1)) for z in (3.9, 4.4)]; [B('mud', leather, .1, .03 + .01 * k, .2, 1.49, 1.45 + .006 * k, 3.95 + k * .21, (0, .2 * k, 0)) for k in range(3)]
# === LIVING ROOM: the wood stove on its hearth before the brick breast, sofa, chair by the window, books
n = 'hearth'; bricks(N + n, 4.25, -.54, 1.5, .14, F(0), CEIL, True); B(n, stone, 1.7, .012, 1.25, 4.25, .006, .15); [B(n, reds[(i * 3 + k * 2 + i * k) % 3], .204, .012, .092, 3.505 + k * .213, .016, -.42 + i * .1) for i in range(12) for k in range(8)]
B(n, dark, 1.7, .07, .26, 4.25, 1.42, -.42); sx, sz = 4.25, .12; n = 'stove'
B(n, iron, .66, .5, .46, sx, .5, sz); B(n, iron, .74, .035, .54, sx, .765, sz); B(n, iron, .7, .03, .5, sx, .24, sz); [pipe(N + n, iron, [(sx + a * .28, F(.02), sz + b * .19), (sx + a * .25, F(.24), sz + b * .16)], .025, 6) for a in (-1, 1) for b in (-1, 1)]
[B(n, iron, .5, .05, .03, sx, y, sz + .245) for y in (.34, .66)]; [B(n, iron, .05, .36, .03, sx + a * .225, .5, sz + .245) for a in (-1, 1)]; facing(N + n, M('own', 'fire', 0x2a1208, 0, .4, emit=0xff7a22, emit_strength=0.0), [(sx - .21, F(.355), sz + .238), (sx + .21, F(.355), sz + .238), (sx + .21, F(.645), sz + .238), (sx - .21, F(.645), sz + .238)], (0, 1), (0, 1)); pipe(N + n, brass, [(sx + .225, F(.5), sz + .26), (sx + .225, F(.5), sz + .31), (sx + .225, F(.42), sz + .32)], .009, 6, .02)
pipe(N + n, iron, [(sx, F(.78), sz - .05), (sx, F(1.95), sz - .05), (sx, F(1.95), -.48)], .075, 14, .12); torus(N + n, iron, (sx, F(1.95), -.465), .085, .014, 'z', 16, 6); torus(N + n, iron, (sx, F(.79), sz - .05), .082, .012, 'y', 16, 6); torus(N + n, iron, (sx, F(1.3), sz - .05), .077, .006, 'y', 16, 5)
pot(n, M('paint', 'kettle', 0x9a3a2e, .1, .3), sx + .2, .783, sz + .08, .085, .11)
for k in range(12): r = .045 + RM.random() * .012; x = 5.35 + (k % 4) * .105; y = .075 + (k // 4) * .1; pipe(N + 'logs', log, [(x, F(y), -.42), (x + .01, F(y), .02)], r, 7)
[pipe(N + 'logs', iron, [(5.27, F(.0), z), (5.27, F(.42), z)], .012, 6) for z in (-.38, 0)]; [pipe(N + 'logs', iron, [(5.75, F(.0), z), (5.75, F(.42), z)], .012, 6) for z in (-.38, 0)]; [pipe(N + 'logs', iron, [(5.27, F(.022), z), (5.75, F(.022), z)], .012, 6) for z in (-.38, 0)]
[pipe(N + 'logs', iron, [(3.2, F(0 if k else .2), -.44 + k * .02), (3.2 + k * .05, F(.75), -.455)], .008, 6) for k in (1, 2)]
for k in range(9): r = .13 + k * .1; torus(N + 'rug', rag[(k // 2) % 4], (4.0, F(.012), 2.2), r, .013 if k % 2 else .0125, 'y', 40, 4); torus(N + 'rug', rag[(k // 2 + 1) % 4], (4.0, F(.012), 2.2), r + .035, .0125, 'y', 40, 4); torus(N + 'rug', rag[(k // 2) % 4], (4.0, F(.012), 2.2), r + .068, .0125, 'y', 40, 4)
lathe_at('rug', rag[0], [(1.0, 0), (1.0, .008), (0, .008)], 4.0, 0, 2.2, 32)
n = 'sofa'; cloth = M('canvas', 'sofa', 0x6f7f86); fx, fz = 4.0, 4.33
C = lambda n, m, sx, sy, sz, x, y, z, rr=.04, puff=0, rot=None, dent=0, fine=False: cushion(N + n, m, (sx, sy, sz), (x, F(y), z), rr, puff, rot, dent, fine=fine)
C(n, cloth, 1.86, .24, .76, fx, .24, fz, .03); C(n, cloth, 1.84, .56, .2, fx, .6, fz + .33, .08, .02, (.12, 0, 0)); [C(n, cloth, .2, .42, .8, fx + s * .93, .33, fz, .05) for s in (-1, 1)]
for s in (-1, 1): pipe(N + n, cloth, [(fx + s * .945, F(.57), fz - .41), (fx + s * .945, F(.57), fz + .38)], .115, 14)   # rolled arms
[C(n, cloth, .81, .17, .64, fx + s * .415, .425, fz - .06, .05, .022, None, .02, True) for s in (-1, 1)]; [C(n, cloth, .8, .42, .17, fx + s * .415, .7, fz + .2, .07, .01, (.15, 0, 0), 0, True) for s in (-1, 1)]; legs(n, dark, fx, fz, 1.8, .7, .13)
PATCH = (red, linen, navy, wheat, linen, moss)
throw(N + 'quilt', lambda i, j: PATCH[(i * 2 + j * 3 + (i * j) % 3) % 6], [(F(.6), fz + .47), (F(.9), fz + .465), (F(.955), fz + .37), (F(.955), fz + .22), (F(.9), fz + .1), (F(.64), fz + .02), (F(.55), fz - .05), (F(.535), fz - .28)], 3.22, .66, .11, hem=linen)
[pillow(N + 'sofa', m, .42, .38, .15, (x, F(.7), 4.3), (1.25, a, 0), .015) for x, m, a in ((4.68, red, -.12), (4.3, wheat, .1))]
n = 'chairL'; ax_, az_ = 5.75, 2.45   # his reading chair by the east window
C(n, leather, .7, .2, .7, ax_, .25, az_, .04); C(n, worn, .56, .16, .5, ax_ - .06, .41, az_, .06, .03, None, .035, True)
C(n, leather, .19, .74, .62, ax_ + .27, .66, az_, .085, .02, (0, 0, -.16), 0, True); C(n, worn, .13, .42, .44, ax_ + .19, .72, az_, .06, .01, (0, 0, -.16), 0, True)   # its back, the pad worn where he leans
for s in (-1, 1):
    C(n, leather, .66, .34, .13, ax_ - .02, .36, az_ + s * .315, .04); pipe(N + n, worn, [(ax_ - .36, F(.555), az_ + s * .325), (ax_ + .3, F(.565), az_ + s * .325)], .09, 14); C(n, leather, .1, .42, .13, ax_ + .2, .84, az_ + s * .31, .045, 0, (0, 0, -.16))
    for k in range(7): a = k / 6 * math.pi * 1.3 - .47; lathe(N + n, brass, [(.007, 0), (.004, .005), (0, .006)], (ax_ - .36, F(.555) + math.sin(a) * .076, az_ + s * .325 + math.cos(a) * .076), 6, 'x', mtx=rotm((0, 0, math.pi / 2)))
[pipe(N + n, leather, [(ax_ - .335, F(y), az_ - .25), (ax_ - .335, F(y), az_ + .25)], .007, 5) for y in (.342, .478)]; legs(n, dark, ax_, az_, .62, .62, .17)
n = 'side'; [lathe_at(n, oak, [(0, 0), (.2, 0), (.2, .025), (0, .025)], x, .53, z, 18) for x, z in ((5.8, 3.2),)]; lathe_at(n, oak, [(.15, 0), (.03, .03), (.025, .5), (.06, .535)], 5.8, 0, 3.2, 12); tablelamp(5.85, .555, 3.24); B(n, books[1], .13, .03, .19, 5.7, .57, 3.12, (0, .4, 0))
n = 'shelf'; B(n, dark, .28, .03, 1.7, 1.86, 1.62, 3.3); [B(n, dark, .28, 1.62, .03, 1.86, .81, 3.3 + d) for d in (-.84, 0, .84)]; [B(n, dark, .28, .025, 1.68, 1.86, y, 3.3) for y in (.08, .45, .82, 1.2)]; B(n, dark, .012, 1.6, 1.68, 1.725, .82, 3.3)
for y in (.0925, .4625, .8325, 1.2125):
    for s in (0, 1):
        z = 2.5 + s * .84
        while z < 2.5 + s * .84 + .62 + RM.random() * .1: w = RM.uniform(.022, .05); h = RM.uniform(.19, .29); B(n, pick(books), .16 + RM.random() * .04, h, w - .002, 1.86, y + h / 2, z + w / 2); z += w
pot('shelf', M('terracotta', 'vase', 0x7c9a94), 1.86, 1.635, 2.8, .06, .2); B('shelf', dark, .03, .3, .38, 1.8, 1.77, 3.5, (0, 0, .15)); B('shelf', paper, .004, .22, .3, 1.817, 1.77, 3.5, (0, 0, .15))
# === THE DESK: under the north window, the fields before it; the season's plan on the wall
n = 'desk'; dx, dz = -.7, -4.42
B(n, oak, 1.6, .035, .74, dx, .742, dz); [B(n, oak, .42, .62, .66, dx + s * .55, .415, dz) for s in (-1, 1)]; B(n, oak, 1.5, .1, .02, dx, .675, dz + .3)
for s in (-1, 1):
    for k in range(3): B(n, oak, .38, .18, .018, dx + s * .55, .2 + k * .205, dz + .336); B(n, brass, .09, .014, .02, dx + s * .55, .2 + k * .205, dz + .352)
    B(n, black, .4, .1, .6, dx + s * .55, .055, dz)
tablelamp(-1.3, .76, -4.5, M('paint', 'greenlamp', 0x2f5a45, .1, .3)); B(n, books[2], .22, .025, .3, -.95, .772, -4.35, (0, .1, 0)); [B(n, paper, .2, .006, .28, -.62 + s * .102, .764, -4.32, (0, .0, s * .03)) for s in (-1, 1)]; pipe(N + n, foods[3], [(-.5, F(.774), -4.22), (-.42, F(.774), -4.36)], .005, 5); pot(n, terracotta, -.12, .76, -4.6, .04, .1); [pipe(N + n, foods[k], [(-.12 + .01 * k, F(.77), -4.6), (-.13 + .02 * k, F(.93), -4.61)], .004, 4) for k in range(3)]
B(n, dark, .34, .2, .16, -.2 + .05, .86, -4.35 - .3 + .06, (0, -.3, 0)) ; [lathe(N + n, brass, [(.02, 0), (.018, .02), (0, .02)], (-.19 + d, F(.83), -4.5 + d * .3), 8, 'z', mtx=rotm((math.pi / 2, -.3, 0))) for d in (-.07, .07)]
chair(-.7, -3.72, math.pi, dark)
mx, mz = .89, -2.6; B(n, dark, .02, .95, 1.3, mx + .008, 1.6, mz); B(n, paper, .006, .87, 1.22, mx - .004, 1.6, mz)   # the farm's plan: its fields in this year's crops
for i, (y, z, h, w, c) in enumerate(((1.82, -.36, .3, .42, 4), (1.82, .12, .3, .44, 2), (1.42, -.4, .4, .34, 1), (1.42, .0, .4, .38, 2), (1.36, .4, .28, .3, 4), (1.72, .47, .24, .2, 0))): B(n, foods[c], .004, h, w, mx - .008, y, mz + z)
n = 'files'; B(n, grout, .5, 1.06, .42, -2.02, .53, -1.3); [B(n, grout, .02, .32, .38, -1.765, .2 + k * .34, -1.3) for k in range(3)]; [B(n, steel, .03, .015, .1, -1.75, .27 + k * .34, -1.3) for k in range(3)]; [B(n, books[k % 5], .26, .035, .2, -2.02, 1.078 + k * .035, -1.3, (0, k * .3, 0)) for k in range(4)]
for y in (1.35, 1.7): B(n, pine, .22, .025, 1.3, -2.2, y, -2.9); [B(n, iron, .2, .015, .02, -2.2, y - .02, -2.9 + d) for d in (-.5, .5)]
for s, y in enumerate((1.3625, 1.7125)):
    z = -3.5
    while z < -2.45: w = RM.uniform(.03, .06); h = RM.uniform(.2, .28); B(n, pick(books), .17, h, w - .002, -2.2, y + h / 2, z + w / 2); z += w
# === BEDROOM: the iron bed under its quilt between the windows, chest, wardrobe
n = 'bed'; qx, w2 = 3.75, .68
for z, h in ((-4.76, 1.15), (-2.74, .8)):
    for s in (-1, 1): pipe(N + n, iron, [(qx + s * w2, F(0), z), (qx + s * w2, F(h), z)], .019, 8); lathe_at(n, brass, [(0, 0), (.03, .015), (.03, .04), (0, .06)], qx + s * w2, h - .005, z, 10)
    for y in (.3, h - .08): pipe(N + n, iron, [(qx - w2, F(y), z), (qx + w2, F(y), z)], .012, 6)
    for i in range(1, 8): pipe(N + n, iron, [(qx - w2 + i * .17, F(.3), z), (qx - w2 + i * .17, F(h - .08), z)], .008, 6)
[B(n, iron, .03, .05, 2.0, qx + s * (w2 - .02), .3, -3.75) for s in (-1, 1)]; [B(n, pine, 1.3, .02, .1, qx, .33, -4.6 + i * .28) for i in range(7)]
cushion(N + n, linen, (1.32, .21, 1.94), (qx, F(.435), -3.75), .06, .012, fine=True); [pipe(N + n, wheat, [(qx + s * .662, F(y), -4.6), (qx + s * .662, F(y), -2.9)], .006, 5) for s in (-1, 1) for y in (.37, .5)]
drape(N + 'quilt', lambda i, j: PATCH[(i * 2 + j * 3 + (i * j) % 3) % 6], (qx, F(.562), -3.51), 1.4, 1.42, (.36, .36, .0, .05), .165, sub=3, puff=.012, flare=.02, R=.055, wave=.013, hem=linen)
drape(N + n, lambda i, j: linen, (qx, F(.577), -4.17), 1.42, .3, (.3, .3, .0, .0), .15, sub=3, puff=.002, flare=.025, R=.05, wave=.012, hem=linen)   # the sheet, turned down
for s in (-1, 1): pillow(N + n, linen, .62, .42, .19, (qx + s * .33, F(.62), -4.5), (.2, s * -.05, s * .03), .045)
n = 'chest'; B(n, pine, .44, .03, .92, 1.25, .86, -2.9); B(n, pine, .4, .8, .88, 1.25, .445, -2.9); [(B(n, pine, .02, .17, .8, 1.455, .17 + k * .2, -2.9), [B(n, dark, .03, .03, .03, 1.475, .17 + k * .2, -2.9 + d) for d in (-.25, .25)]) for k in range(4)]; tablelamp(1.2, .875, -3.15); [B(n, moss if k else navy, .26, .05, .3, 1.25, .9 + k * .05, -2.65) for k in range(2)]
B('bedside', pine, .36, .03, .36, 4.72, .55, -4.62); legs('bedside', pine, 4.72, -4.62, .36, .36, .535, .035); tablelamp(4.7, .565, -4.65, enamel); lathe_at('bedside', brass, [(0, 0), (.035, 0), (.04, .035), (.02, .07), (0, .072)], 4.83, .565, -4.5, 10)
n = 'wardrobe'; B(n, dark, .58, 1.85, 1.1, 6.03, 1.0, -1.35); B(n, dark, .64, .06, 1.18, 6.02, 1.95, -1.35); [B(n, dark, .025, 1.6, .5, 5.735, 1.0, -1.35 + s * .265) for s in (-1, 1)]; [B(n, brass, .03, .07, .015, 5.71, 1.0, -1.35 + s * .04) for s in (-1, 1)]; B(n, dark, .6, .08, 1.12, 6.03, .04, -1.35)
[B('rug', rag[(i // 2) % 4], 1.5, .014, .1, 3.75, .007, -2.45 + i * .1) for i in range(11)]
# === BATHROOM: the walk-in shower (a tray to step on, not a rim to climb: 0.96 x 1.7 m), its glass and sliding door, wash basin and mirror, toilet, towels
n = 'shower'; sx0, sx1, sz0, sz1 = -6.36, -5.4, -4.9, -3.2; inkit.FIXED[N + n] = [(-5.415, -5.37, -4.9, -4.04), (-6.36, -5.385, -3.215, -3.185)]
B(n, enamel, sx1 - sx0, .05, sz1 - sz0, (sx0 + sx1) / 2, .025, (sz0 + sz1) / 2); lathe_at(n, steel, [(.055, 0), (.055, .004), (0, .005)], -5.88, .05, -4.35, 16); [B(n, dark, .008, .002, .07, -5.88 + k * .018, .056, -4.35) for k in (-2, -1, 0, 1, 2)]
B(n, white, .012, 2.05, sz1 - sz0, sx0 - .002, 1.075, (sz0 + sz1) / 2); B(n, white, sx1 - sx0, 2.05, .012, (sx0 + sx1) / 2, 1.075, sz0 - .002)   # tiled walls, their joints
for k in range(1, 14): B(n, grout, .003, .004, sz1 - sz0, sx0 + .005, .05 + k * .15, (sz0 + sz1) / 2); B(n, grout, sx1 - sx0, .004, .003, (sx0 + sx1) / 2, .05 + k * .15, sz0 + .005)
for k in range(1, 11): B(n, grout, .003, 2.05, .004, sx0 + .005, 1.075, sz0 + k * .1545)
for k in range(1, 7): B(n, grout, .004, 2.05, .003, sx0 + k * .137, 1.075, sz0 + .005)
for x, z in ((sx1, sz0 + .02), (sx1, sz1), (sx0 + .02, sz1)): B(n, brass, .03, 2.05, .03, x, 1.075, z)
B(n, brass, .07, .035, sz1 - sz0, sx1, 2.1, (sz0 + sz1) / 2); B(n, brass, .05, .015, sz1 - sz0, sx1, .057, (sz0 + sz1) / 2); B(n, brass, sx1 - sx0, .035, .03, (sx0 + sx1) / 2, 2.1, sz1)
B(n, jarglass, .008, 1.99, .83, sx1 + .016, 1.075, -4.465); B(n, jarglass, sx1 - sx0 - .05, 1.99, .008, (sx0 + sx1) / 2, 1.075, sz1); B(n, brass, .02, 1.99, .02, sx1 + .016, 1.075, -4.05)
pipe(N + n, brass, [(sx0, F(1.12), -4.1), (-6.3, F(1.12), -4.1), (-6.3, F(2.12), -4.1), (-5.98, F(2.12), -4.1), (-5.98, F(2.07), -4.1)], .011, 8, .05); lathe_at(n, brass, [(.1, 0), (.1, .008), (.03, .025), (.012, .05), (0, .05)], -5.98, 2.03, -4.1, 20)
[lathe(N + n, brass, [(.028, 0), (.028, .03), (.012, .035), (0, .035)], (sx0 + .004, F(1.12), -4.1 + d), 10, 'x', mtx=rotm((0, 0, -math.pi / 2))) for d in (-.11, .11)]
B(n, brass, .1, .012, .26, sx0 + .055, 1.3, -4.62); C(n, linen, .05, .03, .085, sx0 + .055, 1.32, -4.56, .012); lathe_at(n, lampgreen, [(0, 0), (.028, 0), (.028, .13), (.012, .15), (.012, .17), (0, .17)], sx0 + .055, 1.306, -4.69, 10)
# its door, by itself: its middle over the origin, y from the floor; js/farmhouselife.js slides it
box('tool__showerdoor', jarglass, (.008, 1.96, .83), (0, 1.07, 0)); [box('tool__showerdoor', brass, (.016, 1.96, .02), (0, 1.07, s * .415)) for s in (-1, 1)]; [box('tool__showerdoor', brass, (.016, .025, .83), (0, y, 0)) for y in (.09, 2.06)]
for s in (-1, 1): pipe('tool__showerdoor', brass, [(s * .008, .95, .36), (s * .035, .95, .36), (s * .035, 1.25, .36), (s * .008, 1.25, .36)], .007, 8, .012)
n = 'basin'; B(n, white, .46, .74, .62, -3.66, .39, -2.0); B(n, oak, .5, .03, .68, -3.66, .775, -2.0); lathe_at(n, enamel, [(.08, 0), (.17, .07), (.2, .13), (.19, .13), (.155, .075), (.06, .02), (0, .02)], -3.68, .79, -2.0, 20); pipe(N + n, brass, [(-3.44, F(.79), -2.0), (-3.44, F(1.02), -2.0), (-3.6, F(1.02), -2.0), (-3.6, F(.98), -2.0)], .011, 8, .04); [B(n, white, .02, .6, .27, -3.9, .39, -2.0 + s * .145) for s in (-1, 1)]; [B(n, brass, .03, .025, .025, -3.92, .45, -2.0 + s * .03) for s in (-1, 1)]
B(n, dark, .03, .78, .56, -3.4, 1.62, -2.0); B(n, mirror, .006, .7, .48, -3.417, 1.62, -2.0)
n = 'toilet'; lathe_at(n, enamel, [(0, 0), (.12, 0), (.1, .1), (.12, .22), (.19, .37), (.19, .39), (0, .39)], -3.86, 0, -3.55, 18); lathe_at(n, oak, [(.0, 0), (.195, 0), (.195, .03), (0, .03)], -3.86, .39, -3.55, 18); B(n, enamel, .18, .38, .42, -3.5, .6, -3.55); B(n, enamel, .2, .03, .45, -3.5, .8, -3.55); B(n, enamel, .2, .4, .2, -3.58, .2, -3.55)
pipe(N + 'towels', brass, [(-6.33, F(1.25), -2.5), (-6.27, F(1.25), -2.5), (-6.27, F(1.25), -1.8), (-6.33, F(1.25), -1.8)], .009, 6, .02)
def towel(node, m, P, w, front, back, r=.013):   # over a rail: P(u, y, p) as for a curtain, the rail at y 0, p 0
    def f(u, v): d = front + back + math.pi * r; t = v * d; k = .006 * math.sin(u * 7 + 1); (y, q) = (-back + t, -r) if t < back else (r * math.sin((t - back) / r), -r * math.cos((t - back) / r)) if t < back + math.pi * r else (-(t - back - math.pi * r), r); return P((u - .5) * w, y, q + (k * min(1, -y * 5) if q > 0 else 0))
    surf(N + node, m, f, 8, 22, w, front + back, None, True)
for k in range(2): towel('towels', terry if k else navy, lambda u, y, q: (-6.27 + q, F(1.25) + y, -2.32 + k * .33 + u), .29, .55, .4)
B('rug', terry, .5, .015, .8, -4.98, .0075, -3.65)
lathe_at('stool', pine, [(.0, 0), (.16, 0), (.16, .03), (0, .03)], -5.95, .42, -2.6, 16); [pipe(N + 'stool', pine, [(-5.95 + math.cos(a) * .14, F(0), -2.6 + math.sin(a) * .14), (-5.95 + math.cos(a) * .09, F(.42), -2.6 + math.sin(a) * .09)], .015, 6) for a in (.8, 2.9, 5.0)]
# the wash towel by the sink
towel('wash', terry, lambda u, y, q: (1.56 - q, F(1.3) + y, 3.3 + u), .25, .5, .34)
# === PICTURES: painted on one sheet of eight (js/farmhouse.js farmHouseArt), each in its own frame
def picture(k, ax, n, u, y, p, w, h, m=dark):
    """picture k of the sheet on a wall facing n, its middle at (u, y), the wall's face at p"""
    e = (-w / 2, w / 2) if (n > 0) == (ax == 'x') else (w / 2, -w / 2); q = p + n * .012; c0, r0 = (k % 4) / 4 + .002, 1 - (k // 4) / 2 - .002
    facing(N + 'pictures', art, [P3(ax, u + e[0], F(y - h / 2), q), P3(ax, u + e[1], F(y - h / 2), q), P3(ax, u + e[1], F(y + h / 2), q), P3(ax, u + e[0], F(y + h / 2), q)], (c0, c0 + .246), (r0 - .496, r0))
    for d in (-1, 1): bar(N + 'pictures', m, ax, u + d * (w / 2 + .014), F(y), p + n * .012, .032, h + .06, .026); bar(N + 'pictures', m, ax, u, F(y + d * (h / 2 + .014)), p + n * .012, w + .06, .032, .026)
picture(1, 'x', -1, -3.55, 1.62, 4.848, .3, .36, oak); picture(2, 'x', 1, 5.75, 1.62, -.603, .62, .46); picture(7, 'z', -1, .72, 1.62, 6.348, .7, .5, oak); picture(4, 'x', 1, 3.75, 1.72, -4.848, .62, .46, oak)
picture(5, 'z', -1, -1.32, 1.6, .903, .34, .46, pine); picture(6, 'z', 1, -4.3, 1.62, -2.303, .3, .38)
picture(0, 'x', -1, 0.95, 1.75, 2.203, .34, .3, oak); picture(3, 'x', -1, 3.55, 1.72, 4.848, .3, .34, dark)
# === THINGS OF EVERY DAY. Kitchen: plates and mugs on their shelf, a cloth over the range's rail, the table laid, garlic and herbs from the beams, a mat before the sink
for y in (1.36, 1.68): B('dresser', oak, .17, .022, .9, -6.265, y, 3.42)
[beam(N + 'dresser', oak, (-6.33, F(1.3), z), (-6.33, F(1.72), z), .03, .02, (0, 0, 1)) for z in (3.0, 3.84)]
for k in range(6): lathe(N + 'dresser', enamel if k % 3 else M('paint', 'plateblue', 0x5f7f9a, .05, .25), [(0, 0), (.05, .0), (.095, .012), (.097, .016), (.05, .006), (0, .006)], (-6.31, F(1.471), 3.08 + k * .135), 16, 'x', mtx=rotm((0, 0, -math.pi / 2 + .12)))
for k in range(5):
    z = 3.07 + k * .16; pot('dresser', (enamel, M('paint', 'plateblue', 0x5f7f9a, .05, .25))[k % 2], -6.26, 1.691, z, .038, .085); torus(N + 'dresser', enamel, (-6.26, F(1.733), z + .042), .02, .005, 'x', 10, 5)
towel('range', red, lambda u, y, q: (rx + .385 + q, F(.7) + y, rz + .2 + u), .2, .34, .25); towel('range', linen, lambda u, y, q: (rx + .385 + q, F(.7) + y, rz - .22 + u), .16, .3, .22)
pot('things', terracotta, -6.2, .88, 3.62, .05, .13); [lathe(N + 'things', pine, [(.005, 0), (.005, .2), (.018, .215), (.022, .245), (.012, .27), (0, .272)], (-6.2 + math.cos(k * 1.7) * .02, F(.89), 3.62 + math.sin(k * 1.7) * .02), 7, mtx=rotm((math.sin(k * 1.7) * .16, 0, -math.cos(k * 1.7) * .16))) for k in range(4)]
px_, pz_ = tx + .27, tz + .42; lathe_at('laid', enamel, [(0, 0), (.06, 0), (.12, .014), (.122, .019), (.062, .007), (0, .007)], px_, .7475, pz_, 20)   # one place laid, his
B('laid', steel, .16, .003, .014, px_ + .02, .7495, pz_ + .16); B('laid', steel, .15, .003, .02, px_ + .02, .7495, pz_ - .155); B('laid', linen, .17, .008, .1, px_ + .02, .752, pz_ + .235)
lathe_at('laid', jarglass, [(0, .002), (.04, .002), (.041, .13), (.022, .18), (.022, .21), (.019, .21)], tx - .12, .7475, tz + .3, 12); lathe_at('laid', M('paint', 'milk', 0xf4efe2, 0, .4), [(0, .004), (.037, .004), (.038, .12), (0, .121)], tx - .12, .7475, tz + .3, 12)
for k in (0, 1): lathe_at('laid', enamel, [(0, 0), (.02, 0), (.018, .05), (.012, .062), (0, .064)], tx - .2, .7475, tz - .02 + k * .055, 10)
C('laid', M('paint', 'butterpat', 0xe9cf73, 0, .6), .1, .035, .055, tx - .22, .772, tz + .46, .008); B('laid', enamel, .16, .008, .1, tx - .22, .7505, tz + .46)
def hangs(x, z, y=2.4): pipe(N + 'hung', dark, [(x, F(y), z), (x, F(y - .1), z)], .003, 4)
hangs(-6.02, 1.58); [lathe_at('hung', M('paint', 'garlic', 0xe6dcc6, 0, .7), [(0, 0), (.022, .006), (.028, .022), (.016, .042), (.005, .06), (0, .06)], -6.02 + (.022 if k % 2 else -.022), 2.25 - k * .038, 1.58 + .012 * math.sin(k * 2), 8) for k in range(10)]
for x, z, c in ((-5.98, 2.86, moss), (-5.98, .3, M('straw', 'herb', 0x7d8a55))):
    hangs(x, z)
    for k in range(9): a = k * .7; pipe(N + 'hung', c, [(x, F(2.32), z), (x + math.cos(a) * .02, F(2.24), z + math.sin(a) * .02), (x + math.cos(a) * .06, F(2.02 + .02 * (k % 3)), z + math.sin(a) * .06)], .008, 5, .03)
[B('rug', rag[(i // 2 + 1) % 4], .1, .014, 1.0, -5.62 + i * .1 + .05, .007, 2.2) for i in range(6)]
# living room: the mantelpiece, a basket of papers by the chair
for x in (3.9, 4.62): lathe_at('mantel', brass, [(0, 0), (.045, 0), (.045, .008), (.012, .02), (.012, .14), (.022, .15), (0, .15)], x, 1.455, -.4, 14); lathe_at('mantel', linen, [(.011, 0), (.011, .12), (0, .123)], x, 1.6, -.4, 8)
pot('mantel', M('terracotta', 'vase', 0x7c9a94), 3.62, 1.455, -.4, .055, .17); [pipe(N + 'mantel', M('straw', 'hat', 0xd9b972), [(3.62, F(1.47), -.4), (3.62 + math.cos(k * 2.4) * .03, F(1.72), -.4 + math.sin(k * 2.4) * .025), (3.62 + math.cos(k * 2.4) * .1, F(1.9 + .03 * (k % 3)), -.4 + math.sin(k * 2.4) * .06)], .005, 4, .05) for k in range(11)]
lathe_at('mantel', lampgreen, [(0, 0), (.055, 0), (.055, .04), (.03, .055), (.03, .065)], 4.86, 1.455, -.4, 14); lathe_at('mantel', jarglass, [(.03, .065), (.045, .1), (.045, .14), (.028, .18)], 4.86, 1.455, -.4, 14); lathe_at('mantel', lampgreen, [(.03, .178), (.034, .19), (.02, .215), (0, .22)], 4.86, 1.455, -.4, 14); [pipe(N + 'mantel', lampgreen, [(4.86 + d * .05, F(1.48), -.4), (4.86 + d * .05, F(1.64), -.4)], .004, 5) for d in (-1, 1)]
pot('papers', wicker, 5.95, 0, 1.75, .16, .26); [B('papers', paper, .2, .24, .012, 5.95, .24, 1.7 + k * .03, (.12 - k * .04, .1 * k, 0)) for k in range(4)]
# bedroom: a glass and a book by the bed, slippers, the round mirror over the chest
lathe_at('bedside', jarglass, [(0, .003), (.028, .003), (.032, .1), (.03, .1), (.026, .008)], 4.6, .565, -4.5, 12)
for d in (0, .13): C('slippers', wool, .1, .035, .26, 2.72 + d, .02, -4.0, .016, .006, (0, .06, 0)); C('slippers', wool, .1, .06, .13, 2.725 + d, .05, -3.95, .028, .01, (0, .06, 0))
torus(N + 'mirror', oak, (1.02, F(1.56), -2.9), .24, .02, 'x', 32, 8); lathe(N + 'mirror', mirror, [(.235, 0), (0, .001)], (1.012, F(1.56), -2.9), 32, 'x', mtx=rotm((0, 0, -math.pi / 2)))
# bathroom: a shelf of bottles and folded towels over the rail, the wash basket
B('bathshelf', pine, .18, .022, .8, -6.265, 1.56, -2.15); [B('bathshelf', iron, .15, .012, .02, -6.27, 1.545, -2.15 + d) for d in (-.3, .3)]
[C('bathshelf', (terry, navy, terry)[k], .16, .055, .26, -6.26, 1.6 + k * .053, -1.94, .02, .004) for k in range(3)]
for k, (c, h) in enumerate(((M('own', 'amber', 0x7a4a1c, 0, .1, alpha=.75), .15), (M('paint', 'plateblue', 0x5f7f9a, .05, .25), .12), (M('own', 'amber', 0x7a4a1c, 0, .1, alpha=.75), .12))): lathe_at('bathshelf', c, [(0, 0), (.028, 0), (.028, h * .65), (.011, h * .8), (.011, h)], -6.26, 1.571, -2.45 + k * .09, 10); lathe_at('bathshelf', dark, [(.012, 0), (.012, .015), (0, .015)], -6.26, 1.571 + h, -2.45 + k * .09, 8)
pot('washbasket', wicker, -6.08, 0, -1.2, .2, .42); pillow(N + 'washbasket', linen, .36, .34, .14, (-6.08, F(.42), -1.2), (.1, .5, .1), 0); pillow(N + 'washbasket', navy, .26, .22, .1, (-6.04, F(.47), -1.17), (.3, 1.2, .2), 0)
# the desk: a paper basket, the glass on the wall that tells the weather
pot('deskthings', wicker, -1.75, 0, -4.6, .13, .3); C('deskthings', paper, .1, .09, .1, -1.75, .28, -4.6, .045)
lathe(N + 'deskthings', dark, [(0, 0), (.1, 0), (.1, .02), (.08, .03), (0, .03)], (.42, F(1.6), -4.86), 24, 'z', mtx=rotm((math.pi / 2, 0, 0))); lathe(N + 'deskthings', paper, [(.078, .031), (0, .032)], (.42, F(1.6), -4.86), 24, 'z', mtx=rotm((math.pi / 2, 0, 0))); torus(N + 'deskthings', brass, (.42, F(1.6), -4.828), .08, .006, 'z', 24, 5); box(N + 'deskthings', black, (.008, .06, .002), (.43, F(1.62), -4.827), (0, 0, -.5))
# === IN HIS HANDS (js/farmhouselife.js): each made at the origin, drawn only while he uses it
O_ = (0, 0, 0); yolk = M('paint', 'yolk', 0xe8a52c, 0, .35); eggwhite = M('paint', 'eggwhite', 0xf6f1e4, 0, .45)
lathe('tool__pan', iron, [(0, 0), (.105, 0), (.125, .035), (.12, .036), (.1, .006), (0, .006)], O_, 20); beam('tool__pan', iron, (.115, .03, 0), (.29, .05, 0), .024, .01)
for k, (x, z) in enumerate(((-.03, .035), (.045, .0), (-.03, -.045))): lathe('tool__eggs', eggwhite, [(.047, 0), (.04, .006), (0, .008)], (x, .007, z), 14); lathe('tool__eggs', yolk, [(.017, .006), (.013, .014), (0, .017)], (x, .007, z), 12)
lathe('tool__bowl', enamel, [(0, 0), (.05, 0), (.1, .05), (.115, .085), (.11, .085), (.095, .05), (.045, .008), (0, .008)], O_, 20)
for k in range(5): lathe('tool__bowl', egg, [(0, 0), (.016, .008), (.021, .025), (.014, .045), (0, .054)], (math.cos(k * 1.26) * .05, .035, math.sin(k * 1.26) * .05), 9)
lathe('tool__plate', enamel, [(0, 0), (.06, 0), (.12, .014), (.122, .019), (.062, .007), (0, .007)], O_, 20); lathe('tool__slice', bread, [(0, 0), (.045, .002), (.05, .008), (.045, .014), (0, .015)], (0, .008, 0), 12)
pipe('tool__log', log, [(-.2, 0, 0), (.2, .004, 0)], .05, 9); lathe('tool__spatula', steel, [(0, 0), (.004, .02), (.004, .14)], O_, 6); box('tool__spatula', dark, (.018, .12, .012), (0, .2, 0)); box('tool__spatula', steel, (.06, .004, .07), (0, .002, .03))
lathe('tool__boot', rubber, [(0, .02), (.047, .02), (.046, .1), (.054, .24), (.048, .24), (.04, .1), (0, .05)], O_, 14); cushion('tool__boot', rubber, (.088, .08, .235), (0, .05, .05), .035, .01); cushion('tool__boot', black, (.096, .02, .25), (0, .01, .05), .009)
# a book lying open as he holds it (its spine along z), and his pen, its tip at the origin
for s_ in (-1, 1): box('tool__book', red, (.142, .004, .21), (s_ * .069, .012, 0), (0, 0, s_ * .18)); box('tool__book', paper, (.132, .014, .2), (s_ * .066, .021, 0), (0, 0, s_ * .18))
lathe('tool__pen', navy, [(0, 0), (.002, .012), (.0045, .02), (.0045, .13), (0, .135)], O_, 8)
# === BY ROOM: every face with the room it is seen from ("~0" to "~6"), in the order js/farmhouse.js FARM_HOUSE.rooms has them: rooms that see each other lie side by side, and the
# game sends the graphics card one stretch of a surface, from the first room in sight to the last (the boxed stairs count as the kitchen's)
ROOMS = [(-6.4, -3.35, -5, -.65), (-6.4, -1.65, -.65, 5), (-1.65, 1.65, 2.25, 5), (-1.65, 1.65, -.65, 2.25), (-2.35, .95, -5, -.65), (1.65, 6.4, -.65, 5), (.95, 6.4, -5, -.65)]
def room_at(x, z):
    if -3.35 < x < -2.35 and z < -.65: return 1
    return min(range(7), key=lambda i: (max(0, ROOMS[i][0] - x, x - ROOMS[i][1]) ** 2 + max(0, ROOMS[i][2] - z, z - ROOMS[i][3]) ** 2))
LINES = [(0, x) for x in (-3.35, -2.35, -1.65, .95, 1.65)] + [(2, z) for z in (-.65, 2.25)]
def cut(P, n):
    """a face that lies in more than one room (a floorboard, the ceiling), in pieces, one a room"""
    mid = sum((Vector(p) for p, _ in P), Vector((0, 0, 0))) / len(P); at = {room_at(*((Vector(p) * .98 + mid * .02 + n).xz)) for p, _ in P}
    if len(at) == 1 or max((Vector(p) - mid).length for p, _ in P) < .3: return [P]
    done = [P]
    for a, w in LINES:
        nxt = []
        for Q in done:
            d = [p[a] - w for p, _ in Q]
            if min(d) > -.02 or max(d) < .02: nxt.append(Q); continue
            for s in (1, -1):
                o = []
                for i in range(len(Q)):
                    (p, u), (q, v), e, g = Q[i], Q[(i + 1) % len(Q)], d[i] * s, d[(i + 1) % len(Q)] * s
                    if e >= 0: o.append((p, u))
                    if (e > 0 and g < 0) or (e < 0 and g > 0): h = e / (e - g); o.append((tuple(x + (y - x) * h for x, y in zip(p, q)), tuple(x + (y - x) * h for x, y in zip(u, v))))
                nxt.append(o)
        done = nxt
    return done
def by_room():
    out = {}
    for (node, m), b in inkit._buf.items():
        if node.startswith('tool__'): out[(node, m, -1)] = b; continue
        k = 0
        for f, s in zip(b['f'], b['s']):
            P = [(tuple(b['v'][i]), b['u'][k + j]) for j, i in enumerate(f)]; own = {p: i for (p, _), i in zip(P, f)}; k += len(f); V = [Vector(p) for p, _ in P]; n = (V[1] - V[0]).cross(V[2] - V[0]); n = n.normalized() * .06 if n.length > 1e-9 else n
            for piece in cut(P, n):
                c = sum((Vector(p) for p, _ in piece), Vector((0, 0, 0))) / len(piece) + n; q = out.setdefault((node, m, room_at(c.x, c.z)), dict(v=[], f=[], u=[], s=[], at={})); ids = []
                for p, u in piece:   # (the tip of a turned thing: two corners in one place are one corner, the flat triangle between them is left out)
                    w = own.get(p, ('cut', len(q['v'])))   # (a corner stays the corner it was: two sides of a cloth share their places, not their corners)
                    if w not in q['at']: q['at'][w] = len(q['v']); q['v'].append(p)
                    if q['at'][w] not in ids: ids.append(q['at'][w]); q['u'].append(u)
                if len(ids) > 2: q['f'].append(ids); q['s'].append(s)
                else: del q['u'][len(q['u']) - len(ids):]
    inkit._buf.clear()
    for (node, m, r), b in sorted(out.items(), key=lambda e: e[0][2]): inkit._buf[(node + ('~%d' % r if r >= 0 else ''), m)] = b
by_room()
save('farmhouse_in')
