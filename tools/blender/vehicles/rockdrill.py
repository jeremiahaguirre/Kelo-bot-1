# The quarry's crawler rock drill (js/quarrydrill.js): what he drills the blast holes with, walking behind it at its lever panel.
# blender -b --python tools/blender/vehicles/rockdrill.py  ->  assets/models/vehicles/rockdrill.glb
#
# Sizes (metres; 1.6 units a metre). Reference: AirROC T35 crawler drill (maker's page, search summary 2026-12-28): 5.75 m long, 2.48 m wide and
# 2.43 m high on the move, 4,800 kg, holes 64 to 102 mm, tram and drill controls over the left hand track, one man. No maker's badge.
# est.: the feed 5.47 m, its two 3.66 m (12 ft) drill steels, 76 mm bit, the engine and compressor on board, the panel at the left track's rear end.
#
# Nodes: feed, on its pivot at the boom's end: upright as built (drilling), turned back about z by a quarter turn it lies along the machine for the road.
# Under it, all along its own y: hammer (the rock drill on its cradle), rod1 (in the middle of the feed), rod2 (in the rack beside it), foot (the
# drill foot with its rubber skirt). lever_L, lever_R: the two tram levers under his hands. mark_hand_L/R, mark_stand, mark_bit.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
from vkit import g2b

Y, D, B, S = 'paint_yellow', 'frame_dark', 'black', 'steel'
body = begin()
TZ, TW, TR = 1.085, .31, .30                       # the tracks: 2.48 m over both
PX, PY = 1.65, 1.45                                # the feed's pivot
FZ = .18                                           # its middle
LOW, HIGH = -1.25, 4.22                            # its two ends from the pivot
ROD = 3.66

# --- The tracks: shoes on their links, sprocket, idler, rollers, the frame
for s in both():
    crawler(TZ, TW, [(-1.22, .36, TR), (.98, .36, TR)], .16, None, t=.034, grouser=.024, m='track' if 'track' in PAL else D, gap=.05)
    drumwheel(-1.22, .36, TZ, .285, .20, D, S, 1, 6, 14); drumwheel(.98, .36, TZ, .285, .20, D, S, 1, 5, 14)
    prism([(-1.0, .22), (.78, .22), (.86, .30), (.86, .46), (.74, .52), (-.98, .52), (-1.08, .44), (-1.08, .30)], TZ-.09, TZ+.09, D, b=.012)
    for x in (-.78, -.40, -.02, .36, .70): cyl((x, .165, TZ-.12), (x, .165, TZ+.12), .085, D, seg=10)
    cyl((-.12, .60, TZ-.07), (-.12, .60, TZ+.07), .055, S, seg=10)
    cyl((-.12, .42, .52), (-.12, .42, TZ-.05), .085, D, seg=14)                                   # it rocks on this axle over uneven rock
    with wall(-.12, .37, TZ+.09): ring(.07, 6, .012, S); bolts([(-.6, .06), (.6, .06)], .012)
    ram((-.95, .62, .60), (-.62, .46, TZ-.10), .032, .6)

# --- The frame between them, the engine and compressor under one hood
box(-1.42, .92, .40, .62, -.58, .58, D, .015); box(-1.36, .30, .60, .70, -.72, .72, Y, .012)
loft([[(-1.34, .69, z), (.26, .69, z), (.26, 1.13-e, z), (.10, 1.22-e, z), (-1.22, 1.22-e, z), (-1.34, 1.12-e, z)] for z, e in ((-.70, .04), (-.66, 0), (.66, 0), (.70, .04))], Y)
for s in both():
    with wall(-.86, .94, .70): door(.62, .36, Y); 
    with wall(-.14, .94, .70): door(.58, .36, Y, hinge=1); 
    with wall(-.86, .94, .713): louvre(.38, .20, 6, D)
    with wall(-.14, .96, .7145): text('KELO', .13)
with wall(-.95, 1.222, -.30, 'y'): louvre(.40, .5, 6, D)
with wall(-1.342, .90, .16, '-x'): mesh_grille(.60, .30, 8, 6, B)
with wall(-1.342, .635, .30, '-x'): stripes(.5, .055, 6)
exhaust(-.30, 1.21, -.52, 1.17, .042, 'exhaust_steel')      # its end 2.43 m up
lathe([(.10, 0), (.10, .22), (.12, .23), (.12, .30), (.05, .34), (0, .34)], D, 'y', .05, 1.20, -.50, 14, cap=False)      # the air cleaner
# the dust collector over the right track's rear: a cyclone and its filter box, where the drill foot's hose ends
box(-1.36, -.88, .70, 1.62, .74, 1.20, Y, .015); lathe([(.05, .72), (.05, .80), (.15, 1.02), (.15, 1.50), (.11, 1.56), (0, 1.56)], D, 'y', -.66, 0, .97, 16)
box(-1.40, -.58, .66, .74, .70, 1.20, D, .008)
with wall(-1.12, 1.20, 1.20): door(.36, .60, Y, hinge=1)
with wall(-1.12, 1.44, 1.214): sign(.10)
rail([(-.98, 1.60, .97), (-.98, 1.70, .97), (-.66, 1.70, .97), (-.66, 1.55, .97)], .05, D, .06, 8)

# --- The boom to the feed's pivot: a post on the frame's nose, a box arm, two rams
box(.42, .86, .60, 1.02, FZ-.16, FZ+.16, D, .02)
prism([(.50, .74), (.62, .68), (1.44, 1.24), (1.52, 1.36), (1.46, 1.52), (1.36, 1.52), (.50, 1.00)], FZ-.108, FZ+.108, Y, b=.004)
for z in (FZ-.12, FZ+.12):
    prism([(1.32, 1.28), (1.44, 1.24), (1.70, 1.36), (1.74, 1.46), (1.68, 1.55), (1.32, 1.55)], z-.014, z+.014, D, b=.004)
    ram((.74, .66, z+(.075 if z > FZ else -.075)), (1.26, 1.18, z+(.075 if z > FZ else -.075)), .036, .55)
    box(1.21, 1.31, 1.14, 1.22, min(z, z+(.10 if z > FZ else -.10)), max(z, z+(.10 if z > FZ else -.10)), D, .004)
cyl((PX, PY, FZ-.17), (PX, PY, FZ+.17), .042, S, seg=14)
for z in (FZ-.05, FZ+.05): hose([(.86, .92, z), (1.05, 1.30, z), (1.30, 1.62, z), (1.55, 1.64, z)], .016)

# --- His panel over the left track's rear end: a post, a sloping desk, dials, short levers for the drilling, the red stop, a bar round it
P0, PZ = -1.52, -.93
box(-1.46, -1.30, .62, .70, -1.05, -.60, D, .008); box(-1.46, -1.36, .68, .80, PZ-.05, PZ+.05, D, .008)
prism([(-1.62, .77), (-1.60, .74), (-1.24, .83), (-1.24, .97), (-1.30, 1.00)], PZ-.30, PZ+.30, 'console_grey', b=.012)
rail([(-1.30, .88, PZ-.31), (-1.66, .72, PZ-.33), (-1.66, .72, PZ-.33+.001)], .012, B, .02)
rail([(-1.30, .88, PZ+.31), (-1.66, .72, PZ+.33), (-1.66, .72, PZ+.33-.001)], .012, B, .02)
with at(-1.45, .890, PZ, rz=35.5):
    for k, z in enumerate((-.10, 0, .10)):
        lathe([(.040, 0), (.040, .016), (.034, .016)], B, 'y', .10, .002, z, 14); lathe([(.034, .012), (0, .012)], 'decal_white', 'y', .10, .002, z, 14)
        box(.098, .124, .013, .017, z-.003, z+.003, 'decal_red', 0)
    for k, z in enumerate((-.075, -.025, .025, .075)):
        cyl((-.03, 0, z), (-.045, .075, z), .006, S, seg=6); ball(-.046, .082, z, .015, 'knob_red' if k == 0 else 'bit_black')
    lathe([(.030, 0), (.030, .012), (.022, .012), (.022, .026), (.026, .030), (.026, .040), (0, .044)], 'knob_red', 'y', -.10, .0, .0, 12)
for nm, s in (('lever_L', -1), ('lever_R', 1)):
    with on(empty(nm, (-1.56, .81, PZ+s*.20))):
        lathe([(.032, 0), (.030, .02), (.014, .05)], B, 'y', 0, 0, 0, 10); cyl((0, .03, 0), (-.05, .19, 0), .010, S, seg=8); cyl((-.045, .175, 0), (-.075, .27, 0), .019, 'bit_black', seg=10, b=.004)
for z in (PZ-.10, PZ, PZ+.10): hose([(-1.30, .82, z), (-1.22, .78, z*.96), (-1.20, .72, z*.86), (-1.16, .66, -.66)], .013)

# --- The feed, upright: two channels with their rungs, the chain, the hammer's cradle rails, the rack for the second steel, hose guide at the top
feed = empty('feed', (PX, PY, FZ))
FX = .10                                                    # the beam's middle ahead of the pivot; the steel runs ahead of that
RX = FX + .30
with on(feed):
    cyl((0, 0, -.095), (0, 0, .095), .070, D, seg=16); box(-.06, FX-.04, -.36, .36, -.085, .085, D, .01)
    for z in (-.105, .105):
        box(FX-.06, FX+.09, LOW, HIGH, z-.012, z+.012, Y, .003); box(FX+.075, FX+.105, LOW+.05, HIGH-.05, z-.026, z+.026, S, .003)
    y = LOW + .06
    while y < HIGH: box(FX-.055, FX+.055, y-.016, y+.016, -.10, .10, D, 0); y += .355
    box(FX+.005, FX+.030, LOW+.15, HIGH-.15, -.020, .020, 'chain', 0)
    for y in (LOW+.15, HIGH-.15): cyl((FX+.018, y, -.055), (FX+.018, y, .055), .062, D, seg=14)
    box(FX-.07, FX+.12, HIGH-.04, HIGH, -.13, .13, D, .006)
    box(FX-.10, FX-.055, -.70, -.30, -.07, .07, D, .006); box(FX-.10, FX-.055, .40, 1.10, -.07, .07, D, .006)
    # the rack: two forks beside the beam
    for y in (LOW+.75, LOW+2.9):
        rail([(FX+.05, y, .11), (RX-.035, y, .13), (RX-.035, y, .30)], .014, D, .03)
    with wall(FX, 2.3, -.1185, '-z', 90): text('KELO', .10)
    hose([(FX-.09, .9, .03), (FX-.17, 2.0, .05), (FX-.15, 3.4, .05), (FX-.02, HIGH+.06, .04), (FX+.12, HIGH-.10, .04)], .020)
    # the dust hose from the foot back up to the pivot
    hose([(RX-.10, LOW+.24, -.16), (FX, LOW+.55, -.20), (FX-.05, -.35, -.20), (FX-.10, .10, -.20)], .042, D, 8, 6)
hammer = empty('hammer', (0, 0, 0), parent=feed)            # its y in the feed: where the steel's top end is
with on(hammer):
    box(FX+.107, FX+.150, .02, .74, -.15, .15, D, .006)
    for y in (.08, .66):
        for z in (-.142, .142): box(FX+.055, FX+.135, y-.05, y+.05, z-.010, z+.010, D, .003)
    loft([[(RX-.115, y, -w), (RX+.10, y, -w), (RX+.115, y, -w+.02), (RX+.115, y, w-.02), (RX+.10, y, w), (RX-.115, y, w)] for y, w in ((.13, .085), (.16, .105), (.52, .105), (.55, .085))], Y)
    lathe([(.030, -.03), (.055, -.02), (.055, .06), (.075, .07), (.075, .14)], S, 'y', RX, 0, 0, 16); lathe([(.080, .54), (.080, .66), (.055, .70), (0, .70)], D, 'y', RX, 0, 0, 16)
    cyl((RX+.02, .30, .10), (RX+.02, .30, .155), .055, D, seg=12)
    for z in (-.06, .06): hose([(RX-.02, .69, z), (RX-.03, .86, z), (FX+.13, .92, z*.8), (FX+.12, .70, z*.6)], .018)
rod1 = empty('rod1', (0, 0, 0), parent=feed); rod2 = empty('rod2', (0, 0, 0), parent=feed)
for r in (rod1, rod2):                                      # y 0: the steel's top end
    with on(r):
        cyl((RX, -ROD, 0), (RX, -.02, 0), .0225, S, seg=10); cyl((RX, -.13, 0), (RX, 0, 0), .032, D, seg=10)
        if r is rod1: lathe([(.024, -ROD+.02), (.036, -ROD), (.038, -ROD-.05), (.030, -ROD-.06), (0, -ROD-.055)], 'wear_steel', 'y', RX, 0, 0, 12)
foot = empty('foot', (0, LOW, 0), parent=feed)              # y 0: the feed's low end; it slides down on to the rock
with on(foot):
    box(FX-.05, RX-.06, .02, .07, -.10, .10, D, .006); lathe([(.052, -.02), (.10, -.02), (.10, .10), (.052, .10)], D, 'y', RX, 0, 0, 18, ring=True)
    lathe([(.145, -.19), (.160, -.19), (.115, -.01), (.10, -.01)], 'rubber', 'y', RX, 0, 0, 20, ring=True)
    for z in (-.075, .075): box(FX+.02, FX+.07, .05, .62, z-.018, z+.018, S, .003)
    cyl((RX-.07, .05, -.05), (RX-.10, .12, -.15), .045, D, seg=10)
empty('mark_bit', (RX, -ROD-.06, 0), parent=rod1)
empty('mark_hand_L', (-.066, .235, 0), parent=bpy.data.objects['lever_L']); empty('mark_hand_R', (-.066, .235, 0), parent=bpy.data.objects['lever_R'])
empty('mark_stand', (-2.08, 0, PZ))
# as it stands on the move in the file's rest: the hammer up, one steel in it, the other in the rack
bpy.data.objects['hammer'].location = g2b(0, LOW + .10 + ROD, 0); rod1.location = g2b(0, LOW + .10 + ROD, 0); rod2.location = g2b(0, LOW + .10 + ROD, .235)
bpy.context.view_layer.update()
finish('rockdrill')
