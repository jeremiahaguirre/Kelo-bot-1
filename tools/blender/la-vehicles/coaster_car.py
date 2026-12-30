# A car of the pier's roller coaster (js/lacoast.js). blender -b --python tools/blender/la-vehicles/coaster_car.py -> assets/models/la-vehicles/coaster-car.glb
#
# After the single-bench cars of small family coasters (shapes est. from pictures), on the track that is there: rails 0.94 m apart, cars 1.63 m apart.
# Origin on the track's line, x forward. An open tub with low sides where he steps in, a padded bench (its top 0.656 m over the line, where he sits), a high
# back with a head cushion, a footwell, a lap bar on two arms, running wheels on the rails and guide wheels beside them, a drawbar behind.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
P = 'CoasterPaint'; colour(P, 0xdc2626, .3, .4)
for n, c in (('bit_seat', 0x1b1d22), ('bit_dark', 0x23272d), ('bit_cream', 0xf1ebdf), ('bit_bar', 0xb9c0c8), ('bit_wheel', 0x2b2422)): colour(n, c, 0, .5)
body = start()
SIDE = [(-.74, .30), (.54, .27), (.73, .35), (.765, .50), (.70, .63), (.52, .73), (.40, .74), (.30, .66), (.18, .62), (-.04, .62), (-.14, .70), (-.22, .92), (-.32, 1.02), (-.62, .98), (-.735, .84), (-.765, .55)]
for s in both():
    prism(SIDE, .515, .555, P, b=.012)
    # the cream rail along the rim, the stripe
    rim = SIDE[4:15]; loft([[(x + dx, y + dy, z) for dx, dy, z in ((0, .010, .506), (0, .022, .535), (0, .010, .564), (0, -.004, .564), (0, -.004, .506))] for x, y in rim], 'bit_cream', b=0)
    prism([(-.70, .40), (.70, .40), (.735, .45), (-.72, .45)], .555, .559, 'bit_cream', b=0)
    # the running gear: a frame, two wheels on the rail, a guide wheel under each
    box(-.64, .54, .175, .285, .30, .40, 'bit_dark', .006)
    for x in (.46, -.46):
        cyl((x, .170, .425), (x, .170, .513), .095, 'bit_wheel', seg=18); cyl((x, .170, .513), (x, .170, .520), .050, 'bit_bar', seg=12); cyl((x, .170, .34), (x, .170, .43), .022, 'bit_bar', seg=8)
        box(x-.030, x+.030, -.02, .20, .335, .365, 'bit_dark', .004); cyl((x, -.030, .350), (x, .030, .350), .042, 'bit_wheel', seg=12)
    # the lap bar's arm, its pivot
    cyl((.44, .60, .490), (.33, .885, .440), .015, 'bit_bar', seg=8); cyl((.44, .60, .46), (.44, .60, .516), .034, 'bit_dark', seg=12)
# floor, nose, the bench's front, the back and the shell behind it
box(-.74, .56, .27, .335, -.52, .52, 'bit_dark', .004)
prism([(.54, .27), (.73, .35), (.765, .50), (.70, .63), (.52, .73), (.42, .74), (.42, .70), (.52, .69), (.665, .60), (.705, .50), (.68, .385), (.54, .335)], -.52, .52, P, b=.006)
prism([(.27, .335), (.27, .55), (.245, .57), (-.20, .57), (-.20, .335)], -.515, .515, 'bit_dark', b=0)
prism([(-.215, .60), (-.29, 1.0), (-.32, 1.02), (-.62, .98), (-.735, .84), (-.765, .55), (-.74, .30), (-.70, .30), (-.70, .56), (-.67, .80), (-.585, .925), (-.345, .955), (-.29, .60)], -.52, .52, P, b=.006)
# cushions: the bench in one pad with a rolled front, the back in three ribs, the head cushion
loft([[(x, y, z*k) for x, y in ((-.20, .565), (.255, .565), (.285, .600), (.270, .640), (.225, .656), (-.17, .656), (-.20, .640))] for z, k in ((-1, .488), (-1, .505), (1, .505), (1, .488))], 'bit_seat', b=.006)
for i in range(3):
    z0 = -.48 + i*.327; loft([[(x, y, z) for x, y in ((-.165, .665), (-.232, .985), (-.296, .995), (-.236, .665))] for z in (z0, z0 + .306)], 'bit_seat', b=.022, seg=2)
box(-.335, -.255, .985, 1.155, -.20, .20, 'bit_seat', .03, 2); [cyl((-.31, .93, z), (-.31, 1.02, z), .014, 'bit_bar', seg=8) for z in (-.13, .13)]
# the bar across, its foam; the drawbar
cyl((.33, .885, -.452), (.33, .885, .452), .017, 'bit_bar', seg=10); cyl((.33, .885, -.33), (.33, .885, .33), .034, 'bit_dark', seg=12)
cyl((-.90, .20, 0), (-.62, .20, 0), .026, 'bit_bar', seg=8); box(-.68, -.58, .16, .27, -.09, .09, 'bit_dark', .004)
end('coaster-car')
