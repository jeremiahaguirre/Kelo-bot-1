# What stands in halls and working kitchens with baked light: consoles, a sculpture on its plinth, a scullery with its crockery. Each piece faces +z
# before it is turned; long things are made facing -x. Original work, CC0. Real sizes (est. from common furniture).
from linen import *
import real
def console(x, z, yaw, l=1.5, h=.82, seed=0):
    """A marble top on two bronze hoops, a walnut shelf low between them; books, a vase, a bowl, a small lamp of the house's family."""
    with Put(x, 0, z, yaw):
        rbox(-l / 2, l / 2, h - .035, h, .012, .40, 'viola', .005, 2)
        for a in (-1, 1): b = a * (l / 2 - .13); real_tube(smoothpts([(b, h - .036, .05), (b, .03, .045), (b, .012, .07), (b, .012, .34), (b, .03, .365), (b, h - .036, .36)], 40), .012)
        rbox(-l / 2 + .145, l / 2 - .145, .16, .185, .07, .34, 'walnut', .004)
        s = 1 if seed % 2 else -1; ringlamp(s * (l / 2 - .22), h, .2, .5, .13, 0, 4); y = pile(-s * .08, h, .21, math.pi / 2, (17 + seed, 52 - seed, 6 + seed), .22, .3); prop('brass_vase_02', -s * (l / 2 - .2), h, .2, seed, .62, 520, k='brass')
        prop('ceramic_vase_03', -s * (l / 2 - .36), h, .24, seed, .5, 340); pile(-.1, .185, .2, math.pi / 2 - .06, (30 + seed, 11, 44), .24, .32); prop('wooden_bowl_01', .3, .185, .2, seed, .95, 420)
def ribbonknot(x, z, h=.95, r=.27, k='castgold'):
    """A band of cast bronze that goes three times round itself, on a plaster plinth: 0.95 + 0.62 m."""
    rbox(x - .2, x + .2, 0, h, z - .2, z + .2, 'plasterpot', .006, 2); rbox(x - .09, x + .09, h, h + .03, z - .09, z + .09, 'black', .003); n = 120; P = []
    C = lambda t: Vector((x + r * (math.sin(t) + 2 * math.sin(2 * t)) / 2.6, h + .335 + r * (math.cos(t) - 2 * math.cos(2 * t)) / 2.6, z + r * -math.sin(3 * t) / 2.2))
    for i in range(n):
        t = math.tau * i / n; p = C(t); d = (C(t + .01) - C(t - .01)).normalized(); u = (p - Vector((x, h + .335, z))); u = (u - d * u.dot(d)).normalized(); s = d.cross(u); a = t * 1.0; A = u * math.cos(a) + s * math.sin(a); B = s * math.cos(a) - u * math.sin(a)
        P.append([tuple(p + A * (.043 * math.cos(q)) + B * (.017 * math.sin(q))) for q in [math.tau * j / 12 for j in range(13)]])
    o = grid(P, k, True); return o
def firedoor():
    """The fire stair's door in the lobby, x 21.58 to 22.47 in the wall at z 13.405: a walnut leaf with a slim pane of wired glass, a bronze bar to push, its closer (the game leaves its own steel leaf away, js/latowerrooms.js leaf)."""
    solid(furn.S, [(21.584, 22.466, .008, 2.097, 13.372, 13.412)], 'walnut', [(21.70, 21.86, .98, 1.86, 13, 14)]); slab(furn.S, 21.70, 21.86, .98, 1.86, 13.386, 13.392, 'plantgrey')
    for i in range(1, 4): slab(furn.S, 21.70 + i * .04 - .0007, 21.70 + i * .04 + .0007, .98, 1.86, 13.392, 13.3932, 'black')
    for i in range(1, 22): slab(furn.S, 21.70, 21.86, .98 + i * .04 - .0007, .98 + i * .04 + .0007, 13.392, 13.3932, 'black')
    for a in ((21.692, 21.708, .972, 1.868), (21.852, 21.868, .972, 1.868), (21.708, 21.852, .972, .988), (21.708, 21.852, 1.852, 1.868)): rbox(*a, 13.41, 13.417, 'bronze', .002)
    for u in (21.92, 22.40): rbox(u - .02, u + .02, .97, 1.05, 13.412, 13.452, 'bronze', .004)
    real_tube([(21.90, 1.01, 13.468), (22.42, 1.01, 13.468)], .014); rbox(22.02, 22.40, 2.02, 2.075, 13.412, 13.462, 'bronze', .006, 2); rbox(21.584, 22.466, .02, .16, 13.412, 13.414, 'bronze', .0006)
def plate(x, y, z, n, r=.13):
    """n plates one on the other."""
    P = []; [P.extend([(r * .62, y + i * .011 + .002), (r, y + i * .011 + .014)]) for i in range(n)]; P = [(.001, y)] + P + [(r * .62, y + (n - 1) * .011 + .006), (.001, y + (n - 1) * .011 + .005)]; turnedr(P, x, z, 'glazecream', 20)
def bowls(x, y, z, n, r=.085):
    P = [(.001, y), (r * .4, y)]; [P.extend([(r * .8, y + i * .024 + .03), (r, y + i * .024 + .058), (r * .985, y + i * .024 + .059)]) for i in range(n)]; P += [(r * .75, y + (n - 1) * .024 + .030), (.001, y + (n - 1) * .024 + .012)]; turnedr(P, x, z, 'glazecream', 18)
def cups(x, y, z, k='glazecream', r=.04, h=.075):
    """Four cups with their handles, one of them on another."""
    for a, b, u in ((-1, -1, 0), (-1, 1, 0), (1, -1, 0), (-1, -1, 1)):
        cx, cz, cy = x + a * .05, z + b * .05, y + u * (h - .012); turnedr(((.001, cy), (r * .6, cy), (r * .92, cy + .02), (r, cy + h), (r * .94, cy + h), (r * .84, cy + .022), (.001, cy + .008)), cx, cz, k, 16)
        real_tube(smoothpts([(cx - r * .9, cy + h * .82, cz), (cx - r * 1.55, cy + h * .74, cz), (cx - r * 1.5, cy + h * .4, cz), (cx - r * .86, cy + h * .3, cz)], 9), .0045, k, 6)
def jar(x, y, z, k, h=.2, r=.055): turnedr(((.001, y), (r, y), (r, y + h), (r * .9, y + h + .006), (.001, y + h + .006)), x, z, k, 18); turnedr(((.001, y + h + .006), (r * .96, y + h + .006), (r * .96, y + h + .026), (.012, y + h + .028), (.014, y + h + .044), (.001, y + h + .046)), x, z, 'walnut', 18)
def scullery():
    """Its counter along x 17.4 with the sink at z 19.35, three shelves of crockery over it with a line of light under each, tall cupboards opposite, a stone floor."""
    w = furn.S; rn = random.Random(3)
    slab(w, 15.862, 17.4, .0004, .0078, 16.524, 21.6, 'castfloor')['keep'] = 1;   # (seen in the joints only; bake.py bury would take it away)
    slab(w, 15.83, 15.861, 0, 3.4, 16.52, 21.6, 'plaster')   # (its own skin on the kitchen's wall)
    for i in range(9):   # (stone tiles of 0.8 x 0.6 with their joints)
        for j in range(2): rbox(15.862 + j * .80, 16.654 + j * .80 if j == 0 else 17.40, .0005, .0095, 16.524 + i * .5655, 16.524 + i * .5655 + .562, 'arabescato', .0015)
    slab(w, 16.93, 17.4, 0, .1, 17.6, 21.5, 'black'); solid(w, [(16.862, 17.4, .1, .878, 17.6, 21.5)], 'walnut', [(16.905, 17.315, .69, 1, 18.975, 19.725)])['keep'] = 1
    for i in range(6):
        a = 17.602 + i * .65
        if i in (1, 4): rbox(16.835, 16.861, .115, .868, a, a + .646, 'steel', .003, 2); real_tube(smoothpts([(16.834, .77, a + .06), (16.80, .775, a + .06), (16.80, .775, a + .586), (16.834, .77, a + .586)], 24), .008, 'steel'); rbox(16.832, 16.836, .80, .85, a + .22, a + .42, 'black', .001)
        else:
            for q, r in ((.115, .366), (.369, .62), (.623, .868)): rbox(16.843, 16.861, q, r, a, a + .646, 'walnut', .002)
            for r in (.366, .62, .868): rbox(16.832, 16.844, r - .012, r - .004, a + .2, a + .446, 'bronze', .002)
    solid(w, [(16.815, 17.4, .88, .92, 17.58, 21.52)], 'arabescato', [(16.93, 17.29, .5, 1, 19.0, 19.7)])
    for q in ((16.93, 17.29, .708, .715, 19.0, 19.7), (16.93, 16.935, .715, .9185, 19.0, 19.7), (17.285, 17.29, .715, .9185, 19.0, 19.7), (16.935, 17.285, .715, .9185, 19.0, 19.005), (16.935, 17.285, .715, .9185, 19.695, 19.7)): slab(w, *q, 'plantgrey')   # (the sink, let in flush)
    turnedr(((.001, .716), (.032, .716), (.034, .719), (.026, .7195), (.001, .717)), 17.11, 19.35, 'black', 20)
    real_tube(smoothpts([(17.345, .92, 19.35), (17.345, 1.24, 19.35), (17.33, 1.30, 19.35), (17.26, 1.325, 19.35), (17.18, 1.30, 19.35), (17.15, 1.235, 19.35)], 30), .012, 'steel', 14); turnedr(((.001, .92), (.026, .92), (.026, .926), (.014, .932)), 17.345, 19.35, 'steel', 24); real_tube([(17.345, 1.0, 19.35), (17.345, 1.0, 19.29), (17.345, 1.07, 19.27)], .006, 'steel', 8)
    slab(w, 17.385, 17.399, .92, 1.445, 17.58, 21.52, 'arabescato')
    for r in range(3):
        y = 1.45 + r * .4; rbox(17.11, 17.4, y, y + .024, 17.6, 21.5, 'walnut', .003)
        for z in (17.9, 19.55, 21.2): rbox(17.105, 17.4, y - .018, y - .001, z - .008, z + .008, 'bronze', .002)
        slab(w, 17.36, 17.374, y - .0045, y - .0005, 17.65, 21.45, 'striplight')
        for q in range(13): glow(17.33, y - .035, 17.8 + q * .29, .45, .02)
        z = 17.78
        while z < 21.36:
            t = rn.random(); y1 = y + .0245
            if t < .3: plate(17.26, y1, z + .06, rn.randrange(4, 9)); z += .30
            elif t < .52: bowls(17.25, y1, z, rn.randrange(2, 5)); z += .22
            elif t < .74: cups(17.26, y1, z, ('glazecream', 'sand')[r % 2]); z += .21
            elif t < .9: jar(17.26, y1, z, rn.choice(('glazecream', 'greyglass', 'sand')), rn.uniform(.13, .22)); z += .15
            else: prop('ceramic_vase_01', 17.26, y1, z, z, .55, 340); z += .2
            z += rn.uniform(.0, .05)
    rbox(17.36, 17.383, .921, 1.33, 18.12, 18.42, 'walnut', .006); rbox(17.335, 17.358, .921, 1.24, 18.28, 18.5, 'tread', .006); jar(17.2, .92, 18.72, 'glazecream', .13, .05); [taper((17.2 + a * .02, .97, 18.72 + b * .02), (17.2 + a * .05, 1.24, 18.72 + b * .05), .009, .012, 'tread', .002) for a, b in ((1, 0), (-1, .6), (0, -1))]
    turnedr(((.001, .92), (.026, .92), (.026, 1.05), (.010, 1.07), (.010, 1.10), (.001, 1.10)), 17.33, 19.82, 'glazegreen', 22); P = drapeover(16.808, .84, 20.3, .34); prop('wooden_bowl_01', 17.12, .92, 21.0, .4, 1.1, 420); [ball(17.12 + a, .955 + b, 21.0 + c, .036, k, 14) for a, b, c, k in ((-.04, 0, .03, 'lemon'), (.04, .002, .02, 'lemon'), (0, .004, -.05, 'lime'))]
    solid(w, [(15.862, 16.12, 0, 2.62, 18.4, 21.5)], 'walnut')['keep'] = 1   # (tall cupboards, shallow: crockery, the ironing board, linen)
    for i in range(5): rbox(16.121, 16.139, .09, 2.60, 18.402 + i * .62, 19.018 + i * .62, 'walnut', .002); u = 18.402 + i * .62 + (.575 if i % 2 == 0 else .042); rbox(16.139, 16.157, .95, 1.35, u - .006, u + .006, 'bronze', .002)
    turnedr(((.001, .0), (.13, .0), (.142, .01), (.15, .50), (.146, .505), (.139, .5), (.13, .03), (.001, .03)), 16.03, 17.62, 'steel', 40); turnedr(((.001, .505), (.151, .505), (.151, .52), (.05, .56), (.001, .565)), 16.03, 17.62, 'steel', 40)
def drapeover(x, y, z, w):
    """A linen cloth over the oven's bar."""
    P = []
    for i in range(15):
        v = z - w / 2 + w * i / 14; f = .006 * math.sin(i * 1.3); P.append([(x + a + (f if b < .1 else 0) * (1 if a > 0 else -1), y - .06 + c, v) for a, b, c in ((-.012 - .004, .0, -.36), (-.014, 0, -.2), (-.015, 0, -.03), (-.011, .2, .008), (0, .2, .012), (.011, .2, .006), (.013, 0, -.03), (.013, 0, -.2))])
    return grid(P, 'linen')
