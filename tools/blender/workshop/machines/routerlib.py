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
                z = s.bz0 + D*(i+.5)/slots; box(s.bx0+.02, s.bx1-.02, s.by-.012, s.by+.0010, z-.017, z+.017, 'alu', 0, fine=False); box(s.bx0+.02, s.bx1-.02, s.by-.010, s.by+.0014, z-.005, z+.005, 'black', 0, fine=True)
    def rail(s, z, y0, w, out, teeth='castIron'):
        """A linear rail on the side beam's top with its bolts, the gear rack along its outside, stops at the ends."""
        box(s.X0+.06, s.X1-.06, y0-.004, s.ry-.006, z-.010, z+.010, 'groundSteel', .002, fine=False)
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
        # (it slides in the collar on the carriage as the head goes up and down; from there back over the beam)
        with part('carriage'):
            t = s.cy+.05; cyl((x+.115, t-.03, z), (x+.115, t+.05, z), .044, 'plasticDark', seg=22, fine=False); box(s.cx+.0, x+.08, t-.012, t+.012, z+.050, z+.075, 'steel', .003); box(x+.06, x+.10, t-.012, t+.012, z+.02, z+.075, 'steel', .003)
            h = s.gt-.038; tube([(x+.115, t+.04, z), (x+.115, h-.04, z), (x+.05, h, z), (s.cx-.02, h, z)], .036, 'plasticGrey', 14, .03, .020, False)
    def bit(s):
        x, y, z = s.M['bit']['at']; b = s.M['bit']['box']
        with part('bit'): cyl((x, b[2], z), (x, b[3]+.03, z), .0045, 'chrome', seg=10, fine=False)
    def stand_foot(s, x, z, h=.05): cyl((x, 0, z), (x, .012, z), .042, 'rubber', .036, 18, fine=False); cyl((x, .010, z), (x, h, z), .010, 'steel', seg=10, fine=False)
    def pendant(s, tall=True, screen_w=.24, mat='anthracite', keys=True):
        """The screen on its post at the right end, looking along +x to where he stands to load."""
        P = s.M['pendant']; x, z = P['at'][0], P['at'][2]
        with part('pendant'):
            box(s.X1-.10, x+.02, .60, .66, z-.05, z+.05, mat, .006); box(s.X1-.10, s.X1-.05, .605, .655, z, s.Z1-.035, mat, .004); box(x-.020, x+.020, .58, 1.02, z-.020, z+.020, mat, .004)
            with at(x+.045, 1.09, z, ry=90, rx=0):
                screen(screen_w-.05, (screen_w-.05)*.66, .014, .028, 'black')
                if keys: box(-.10, .10, -.165, -.150, -.03, .055, mat, .003); [box(-.085+c*.018, -.071+c*.018, -.151, -.146, -.008+r*.018, .006+r*.018, 'plasticGrey', .001, fine=True) for c in range(10) for r in range(3)]
            with at(x+.022, .80, z, ry=90): estop(0, 0, 0, .017)
            box(x-.012, x+.030, 1.00, 1.05, z-.03, z+.03, mat, .004)
