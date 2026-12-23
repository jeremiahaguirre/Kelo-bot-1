# What the CNC routers share and js/routerhose.js puts on them: the ribbed hose, drawn straight along +y from 0 to 1 m (the game bends and stretches
# it from the pipe on the gantry to the port), the port over the table (its mouth at y 0, the gate, the pipe up to PORT_H) and the cordless vacuum
# he takes the chips up with (its tube along +z, the nozzle at 0.95: ROUTER_WAND). Sizes est. (4 in hose and gate, common shop fittings).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
with part('hose'): tube([(0, 0, 0), (0, .5, 0), (0, 1, 0)], .036, 'plasticGrey', 12, .03, .024, False)
with part('port'):
    cyl((0, 0, 0), (0, .10, 0), .043, 'plasticDark', seg=22, bev=.003, fine=False); cyl((0, .018, 0), (0, .030, 0), .0455, 'steel', seg=22, fine=False)
    lathe([(.040, .09), (.050, .12), (.050, .32)], 0, 0, 'duct', 0, 24, False)
    box(-.085, .085, .165, .235, -.012, .012, 'yellow', .004, fine=False); box(-.070, .070, .170, .230, -.030, .030, 'yellow', .005, fine=False); box(.080, .170, .188, .212, -.003, .003, 'steel', .002, fine=False); box(.160, .185, .182, .218, -.008, .008, 'black', .004, fine=False)
with part('wand'):
    cyl((0, 0, -.01), (0, 0, .90), .019, 'plasticDark', seg=16, fine=False); cyl((0, 0, .40), (0, 0, .43), .023, 'plasticDark', seg=16, fine=False)
    prism([(-.055, .945), (.055, .945), (.050, .915), (.018, .880), (-.018, .880), (-.050, .915)], -.020, .012, 'plasticDark', 'y', .004, 2, False)
    cyl((0, .010, -.17), (0, .010, .0), .043, 'smoked', seg=24, bev=.006, fine=False); cyl((0, .010, -.27), (0, .010, -.165), .046, 'yellow', seg=24, bev=.010, fine=False); cyl((0, .010, -.285), (0, .010, -.268), .036, 'black', seg=24, fine=False)
    box(-.030, .030, -.062, -.020, -.265, -.170, 'black', .008, 2, False)
save('routerkit')
