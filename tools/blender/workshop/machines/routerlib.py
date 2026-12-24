# The CNC routers (js/machinemodels.js cncRouterModel): what they have in common. Each has a script of its own with its own frame, gantry, legs
# and head; the working parts (gantry, carriage, zSlide, spindle, bit, shoe, bed, pendant) stand where marks.json has them.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
class Router:
    def __init__(s, key):
        M = s.M = MARKS[key]; s.key = key; s.L, s.D, s.H = (M['size'][k] for k in ('w', 'd', 'h'))
        s.x0, s.z0 = M['frame']['at'][0], M['frame']['at'][2]; b = M['bed']['box']; s.bx0, s.bx1, s.by, s.bz0, s.bz1 = b[0], b[1], b[3], b[4], b[5]
        s.X0, s.X1 = -s.L/2 + .01, M['pendant']['box'][0] - .02            # the frame's ends: the pendant hangs on the right one
        s.Z0, s.Z1 = -s.D/2 + .085, s.D/2 - .015                            # its sides: behind the back one runs the cable chain
        s.ry = M['gantry']['at'][1]; s.gx = M['gantry']['at'][0]; s.gt = M['gantry']['box'][3]
        s.cx, s.cy, s.cz = M['carriage']['at']; s.sx = M['spindle']['at'][0]; s.sy0, s.sy1 = M['spindle']['box'][2:4]; s.sz = M['spindle']['at'][2]
        s.top = max(M['zSlide']['box'][3], s.sy1 + .30)
    def bed(s, vacuum, slots=5):
        """The spoilboard with its T-tracks, or a phenolic vacuum table: a grid of grooves in four zones."""
        with part('bed'): box(s.bx0, s.bx1, s.by-.030, s.by, s.bz0, s.bz1, 'black' if vacuum else 'mdf', .003, fine=False)
        L, D = s.bx1-s.bx0, s.bz1-s.bz0
        if vacuum:
            n = round(L/.10); m = round(D/.10)
            for i in range(1, n): x = s.bx0+L*i/n; box(x-.004, x+.004, s.by-.004, s.by+.0008, s.bz0+.03, s.bz1-.03, 'grey', 0, fine=True)
            for i in range(1, m): z = s.bz0+D*i/m; box(s.bx0+.03, s.bx1-.03, s.by-.004, s.by+.0012, z-.004, z+.004, 'grey', 0, fine=True)
        else:
            for i in range(slots):
                z = s.bz0 + D*(i+.5)/slots; box(s.bx0+.02, s.bx1-.02, s.by-.012, s.by+.0010, z-.017, z+.017, 'aluAnod', 0, fine=False); box(s.bx0+.02, s.bx1-.02, s.by-.010, s.by+.0014, z-.005, z+.005, 'black', 0, fine=True)
    def rail(s, z, y0, w, out, teeth='castIron'):
        """A linear rail on the side beam's top with its bolts, the gear rack along its outside, stops at the ends."""
        box(s.X0+.06, s.X1-.06, y0-.004, s.ry-.006, z-.010, z+.010, 'aluAnod', .002, fine=False)
        for k in range(int((s.X1-s.X0-.2)/.12)): x = s.X0+.12+k*.12; cyl((x, s.ry-.012, z), (x, s.ry-.0045, z), .005, 'dark', seg=6, fine=True)
        zz = z+out*(w/2-.004); box(s.X0+.05, s.X1-.05, y0-.052, y0-.026, *sorted((zz-out*.004, zz+out*.014)), teeth, .002, fine=False)
        for x in (s.X0+.04, s.X1-.04): box(x-.015, x+.015, y0-.004, y0+.045, z-.025, z+.025, 'rubber', .004)
    def chain_x(s, z, y, x0, x1):
        """The cable chain along the back in its tray, and the loop up to the gantry."""
        box(x0, x1, y-.012, y, z-.045, z+.045, 'steel', .002, fine=False)
        for sd in (-1, 1): box(x0, x1, y-.012, y+.030, z+sd*.043-.0015, z+sd*.043+.0015, 'steel', 0)
        n = int((x1-x0-.02)/.045)
        for k in range(n): box(x0+.01+k*.045, x0+.048+k*.045, y-.002, y+.036, z-.032, z+.032, 'plasticDark', .004)
    def chain_z(s, x, y, z0, z1):
        box(x-.045, x+.045, y-.004, y+.004, z0, z1, 'steel', .001, fine=False)
        for k in range(int((z1-z0-.02)/.045)): box(x-.034, x+.034, y+.002, y+.042, z0+.01+k*.045, z0+.048+k*.045, 'plasticDark', .004)
    def motor(s, x, y, z, r=.043, L=.11, axis='y', mat='black'):
        d = {'x': (L, 0, 0), 'y': (0, L, 0), 'z': (0, 0, L), '-z': (0, 0, -L)}[axis]; e = [abs(c)/2 for c in d]; m = [c/2 for c in d]
        box(x+m[0]-(e[0] or r), x+m[0]+(e[0] or r), y+m[1]-(e[1] or r), y+m[1]+(e[1] or r), z+m[2]-(e[2] or r), z+m[2]+(e[2] or r), mat, .006, 2)
    def shoe(s, r=.095, hose=True, mat='smoked'):
        """The dust shoe: a clear plate round the nose with its brush, the hose up to the boom on the gantry."""
        y = s.M['shoe']['at'][1]; x, z = s.sx, s.sz
        with part('shoe'): cyl((x, y-.002, z), (x, y+.012, z), r, 'plasticDark', seg=36, bev=.003, fine=False)
        with part('zSlide'):
            cyl((x, y-.036, z), (x, y+.000, z), r-.004, 'black', r-.010, 36, fine=False)
            cyl((x, y+.008, z), (x, y+.075, z), .052, 'plasticDark', seg=24); tube([(x+.055, y+.012, z), (x+.105, y+.06, z), (x+.115, y+.20, z), (x+.115, s.cy+.10, z)], .034, 'plasticGrey', 14, .03, .020, False)
            for q in (y+.22, s.sy1-.05): box(x+.02, x+.09, q, q+.02, z-.03, z+.03, 'steel', .003)
        # (it slides in the collar on the carriage as the head goes up and down; from there a stiff pipe stands up past the beam to the cuff the
        # ribbed hose is pushed into: routerkit.py, js/routerhose.js, which bends it up to the duct over the table)
        with part('carriage'):
            t = s.cy+.05; cyl((x+.115, t-.03, z), (x+.115, t+.05, z), .044, 'plasticDark', seg=22, fine=False); box(s.cx+.0, x+.08, t-.012, t+.012, z+.050, z+.075, 'steel', .003); box(x+.06, x+.10, t-.012, t+.012, z+.02, z+.075, 'steel', .003)
            cyl((x+.115, t+.03, z), (x+.115, s.gt-.05, z), .036, 'plasticGrey', seg=20, fine=False); cyl((x+.115, s.gt-.10, z), (x+.115, s.gt, z), .043, 'plasticDark', seg=22, bev=.003, fine=False); cyl((x+.115, s.gt-.030, z), (x+.115, s.gt-.018, z), .0455, 'steel', seg=22, fine=False)
    def bit(s):
        x, y, z = s.M['bit']['at']; b = s.M['bit']['box']
        with part('bit'): cyl((x, b[2], z), (x, b[3]+.03, z), .0045, 'chrome', seg=10, fine=False)
    def stand_foot(s, x, z, h=.05): cyl((x, 0, z), (x, .012, z), .042, 'rubber', .036, 18, fine=False); cyl((x, .010, z), (x, h, z), .010, 'steel', seg=10, fine=False)
    def pendant(s, tall=True, screen_w=.24, mat='anthracite', keys=True):
        """The screen on its post at the right end, looking along +x to where he stands to load."""
        P = s.M['pendant']; x, z = P['at'][0], P['at'][2]; s.tool_shelf(mat)
        with part('pendant'):
            box(s.X1-.10, x+.02, .60, .66, z-.05, z+.05, mat, .006); box(s.X1-.10, s.X1-.05, .605, .655, z, s.Z1-.035, mat, .004); box(x-.020, x+.020, .58, 1.02, z-.020, z+.020, mat, .004)
            with at(x+.045, 1.09, z, ry=90, rx=0):
                screen(screen_w-.05, (screen_w-.05)*.66, .014, .028, 'black')
                if keys: box(-.10, .10, -.165, -.150, -.03, .055, mat, .003); [box(-.085+c*.018, -.071+c*.018, -.151, -.146, -.008+r*.018, .006+r*.018, 'plasticGrey', .001, fine=True) for c in range(10) for r in range(3)]
            with at(x+.022, .80, z, ry=90): estop(0, 0, 0, .017)
            box(x-.025, x+.030, .99, 1.12, z-.03, z+.03, mat, .004)
    def tool_shelf(s, mat):
        """The shelf across the loading end where the clamps and the sanding block lie, and the two hooks his vacuum hangs on (js/cnc.js
        routerClampPark, routerTools: its top 0.92 m up, its edge at the drawn frame's end)."""
        a, b, y, c = s.bx1+.004, s.M['pendant']['at'][0]-.0210, .92, s.z0
        box(a, b, y-.014, y, c-.50, c+.50, mat, .003, fine=False); box(b-.004, b, y-.030, y, c-.50, c+.50, mat, .001, fine=False)
        for z in (c-.42, c+.42): prism([(a+.002, y-.012), (b-.012, y-.012), (a+.020, .785), (s.X1-.125, .785), (s.X1-.125, .815), (a+.002, .815)], z-.004, z+.004, mat, 'z', .001, 1, False)
        for z in (c-.25, c+.25): box(b-.006, b, .836, y-.010, z-.012, z+.012, 'steel', .001, fine=False); box(b-.006, b+.083, .8345, .8405, z-.012, z+.012, 'steel', .001, fine=False); box(b+.077, b+.083, .8365, .866, z-.012, z+.012, 'steel', .001, fine=False)
    def rack(s, n, mat):
        """The tool changer: holders standing in forks along the table's far end, under the beam's way."""
        a, b = s.X0+.004, s.bx0-.006; x = (a+b)/2; y = s.by-.045; L = s.bz1-s.bz0-.16
        box(a, b, y-.060, y, s.bz0+.03, s.bz1-.03, mat, .004)
        for i in range(n):
            z = s.bz0+.08+L*(i+.5)/n
            box(x-.036, x-.028, y-.004, y+.020, z-.030, z+.030, 'plasticDark', .002, fine=False); [box(x-.030, x+.030, y+.008, y+.018, *sorted((z+q*.020, z+q*.030)), 'plasticDark', .002) for q in (-1, 1)]
            lathe([(.012, -.012), (.024, -.010), (.024, .006), (.030, .008), (.030, .014), (.025, .017), (.025, .021), (.031, .023), (.031, .029), (.019, .031), (.012, .066)], x, z, 'steel', y+.0, 18, False)
    def spindle(s, r=.054, square=True, name=None):
        """The head on its slide: a square HSD spindle with its fan, or a round one in two clamps."""
        x, z, c = s.sx, s.sz, s.cx; y0, y1 = s.sy0, s.sy1
        with part('spindle'):
            if square: box(x-.052, x+.056, y0+.05, y1, z-.056, z+.056, 'blackAnod', .010, 2, False); cyl((x, y0, z), (x, y0+.055, z), .046, 'steel', seg=28, bev=.004); [box(x+.0555, x+.0575, y0+.09+k*.022, y0+.10+k*.022, z-.045, z+.045, 'dark', 0, fine=True) for k in range(8)]
            else: cyl((x, y0, z), (x, y1, z), r, 'steel', seg=32, bev=.004); [cyl((x, y, z), (x, y+.004, z), r+.0008, 'dark', seg=32, fine=True) for y in (y0+.02, y1-.025)]
        with part('zSlide'):
            t = max(y1+.05, s.cy+.02); box(c+.024, c+.042, y0+.03, t, z-.085, z+.085, 'alu', .003)
            if square: box(c+.040, x-.045, y0+.07, y1-.02, z-.050, z+.050, 'dark', .004); box(x-.048, x+.052, y1-.002, y1+.062, z-.052, z+.052, 'black', .006); [box(x-.040, x+.044, y1+.061, y1+.064, z-.044+k*.022, z-.034+k*.022, 'plasticGrey', 0, fine=True) for k in range(5)]
            else:
                for y in (y0+.09, y1-.06): box(c+.038, x+.02, y-.022, y+.022, z-.062, z+.062, 'alu', .004); cyl((x, y-.020, z), (x, y+.020, z), r+.012, 'alu', seg=28, bev=.003, fine=False)
                cyl((x, y1-.002, z), (x, y1+.018, z), r-.004, 'black', seg=26, bev=.004, fine=False); box(x-.03, x+.03, y1+.012, y1+.052, z-.03, z+.03, 'black', .005)
            tube([(x, y1+.045, z+.02), (x+.01, y1+.14, z+.05), (c+.01, y1+.20, z+.09)], .009, 'cable', 8, .03); lathe([(.018, -.035), (.026, -.030), (.030, -.008), (.030, .004)], x, z, 'steel', y0, 20, False)
    def carriage(s, by, h, bx, mat, cover=None):
        """The plate that runs along the beam on four blocks, its lift motor on top and the lift's two rails."""
        c = s.cx
        with part('carriage'):
            box(c-.004, c+.012, by-.02, by+h+.035, s.cz-.115, s.cz+.115, mat, .004, 2)
            for y in (by+.025, by+h-.025):
                for z in (-.08, .08): box(bx, c-.002, y-.022, y+.022, s.cz+z-.026, s.cz+z+.026, 'dark', .003)
            for z in (-.055, .055): box(c+.010, c+.026, by-.06, by+h+.025, s.cz+z-.009, s.cz+z+.009, 'aluAnod', .002, fine=False)
            if cover: box(c-.010, c+.070, by+h+.030, min(by+h+.17, s.gt-.10), s.cz-.115, s.cz+.02, cover, .008, 2)
            else: s.motor(c+.040, by+h+.032, s.cz-.06, .036, .10, 'y', 'black')
    def gantry_dress(s, by, h, xb, xf, za, zb, t, cover):
        """What an industrial gantry has on it: the chain's open tray with bright lips, a folded cover's edge along the beam's top, a wiper strip under it,
        plates bolted on the uprights (a tube-steel bridge on plate uprights, 25 mm rails: dealers' listings; colours and bolts est.)."""
        g = s.gx; y = by+h
        for x in (g-.078, g+.018): box(x-.0015, x+.0015, y+.002, y+.034, za+.06, zb-.06, 'aluAnod', 0, fine=False)
        box(xf-.024, xf+.003, y-.003, y+.010, za+.05, zb-.05, cover, .002, fine=False); box(xf-.002, xf+.004, by+.001, by+.011, za+.05, zb-.05, 'aluAnod', .001, fine=False)
        box(xb-.003, xb+.020, y-.003, y+.010, za+.05, zb-.05, cover, .002, fine=False)
        for z, o in ((za, -1), (zb, 1)):
            a = z+o*(t-.001); q = z+o*(t+.007)
            prism([(g-.080, by+.018), (g+.062, by+.018), (g+.062, by+h-.018), (g-.080, by+h-.018)], *sorted((a, q)), 'aluAnod', 'z', .003, 1, False)
            for x in (g-.062, g-.009, g+.044):
                for v in (by+.038, by+h-.038): cyl((x, v, q-o*.001), (x, v, q+o*.006), .009, 'steel', seg=6, fine=False)
            for x in (g-.05, g+.03):   # (toward the bed: the bolts through the upright into the beam's flange)
                for v in (by-.030, by-.055): cyl((x, v, z-o*(t-.001)), (x, v, z-o*(t+.006)), .008, 'steel', seg=6, fine=False)
    def beam_rails(s, by, h, x, zi0, zi1):
        for y in (by+.025, by+h-.025): box(x-.001, x+.019, y-.010, y+.010, zi0, zi1, 'aluAnod', .002, fine=False)
        box(x-.001, x+.015, by+h/2-.010, by+h/2+.010, zi0, zi1, 'castIron', .002, fine=False)
