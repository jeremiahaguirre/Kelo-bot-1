# Stratasys J850 Prime (PolyJet): 1.40 x 1.26 x 1.10 m, 430 kg, tray 490 x 390 mm (Stratasys). The low wide white cabinet with its big dark lid
# over tray and print block; its materials stand in a cabinet of their own (1.119 x 0.656 x 0.637 m), not drawn here; cuts, colours and
# everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['polyjet']; X0, X1, Z0, Z1 = -.70, .70, -.63, .60; T = .846; h = M['doorHinge']['at']; G = M['grip']['at']
box(X0+.05, X1-.05, .03, .09, Z0+.05, Z1-.07, 'black', .008)
for x in (X0+.14, X1-.14):
    for z in (Z0+.14, Z1-.16): caster(x, z, .028, False, top=.08); foot(x+.09*(1 if x < 0 else -1), z, .05, .032)
box(X0+.02, X1-.02, .08, .78, Z0+.02, Z1-.03, 'dark', 0)
# the cabinet: rounded front corners, panels with gaps, two doors in front, a dark belt under the deck
def shell(y0, y1, mat, o=0.):
    c = .07; a, b, n, f = X0+o, X1-o, Z0+o, Z1-o
    prism([(a, n), (a+.03, n), (a+.03, f-c-.01), (a+c+.01, f-.03), (a+c+.01, f), (a+c, f), (a+c*.3, f-c*.3), (a, f-c)], y0, y1, mat, 'y', 0)
    prism([(b, n), (b-.03, n), (b-.03, f-c-.01), (b-c-.01, f-.03), (b-c-.01, f), (b-c, f), (b-c*.3, f-c*.3), (b, f-c)], y0, y1, mat, 'y', 0)
    box(a+.02, b-.02, y0, y1, n, n+.025, mat, .003)
shell(.095, .70, 'white'); shell(.706, .775, 'anthracite', .006); box(X0+.08, X1-.08, .706, .775, Z1-.03, Z1-.006, 'anthracite', .003)
for a, b in ((X0+.082, -.206), (-.200, .200), (.206, X1-.082)): box(a, b, .095, .70, Z1-.034, Z1, 'white', .008, 2)
for x in (-.235, .235): box(x-.012, x+.012, .40, .58, Z1-.002, Z1+.004, 'dark', .003); box(x-.006, x+.006, .41, .57, Z1+.001, Z1+.010, 'steel', .003)
box(-.17, .17, .16, .30, Z1-.002, Z1+.003, 'dark', .003); louvre(0, .23, Z1+.002, .30, .11, 5); label('name-j850', 0, .56, Z1+.0014, .36, .09)
label('hot', -.54, .62, Z1+.0014, .065, .065); label('hand', -.46, .62, Z1+.0014, .065, .065); label('glove', -.38, .62, Z1+.0014, .065, .065); label('volt', .54, .62, Z1+.0014, .065, .065); label('plate', .42, .62, Z1+.0014, .11, .07)
for x, f in ((X0, '-x'), (X1, 'x')): louvre(x, .28, -.18, .46, .22, 8, f); louvre(x, .58, -.18, .46, .10, 4, f)
louvre(-.3, .45, Z0, .4, .3, 9, '-z'); box(.30, .52, .20, .36, Z0-.006, Z0+.004, 'dark', .003)
[cyl((.35+i*.045, .28, Z0-.018), (.35+i*.045, .28, Z0), .013, 'black', seg=10, fine=False) for i in range(4)]
# the deck round the tray: a light rim with rounded corners, the dark well, the tray's rails, the wiper and purge station at the left, the UV shutters
shell(.781, T, 'lightGrey'); box(X0+.08, X1-.08, .781, T, Z1-.03, Z1, 'lightGrey', .006)
box(X0+.02, X1-.02, .775, .800, Z0+.02, Z1-.025, 'dark', 0)
box(X0+.025, X1-.025, .795, T-.002, Z0+.02, -.445, 'anthracite', .003); box(X0+.025, X1-.025, .795, T-.002, .40, Z1-.028, 'anthracite', .003); box(X0+.025, -.47, .795, T-.002, -.45, .405, 'anthracite', .003); box(.44, X1-.025, .795, T-.002, -.45, .405, 'anthracite', .003)
for z in (-.24, .18): box(-.47, .44, .800, .815, z-.02, z+.02, 'steel', .002); box(-.02, .02, .81, .86, z-.02, z+.02, 'steel', .002)
with part('tray'):
    box(-.4053, .4053, .8545, .8671, -.3643, .2998, 'blackAnod', .003)
    for i in range(1, 5): box(-.40+i*.16-.0008, -.40+i*.16+.0008, .8668, .8675, -.36, .295, 'grey', 0, fine=True)
box(-.585, -.485, T-.004, .872, -.30, .02, 'steel', .004); box(-.575, -.495, .870, .884, -.28, .0, 'rubber', .003); box(-.58, -.49, T-.004, .866, .06, .24, 'dark', .004); box(.47, .56, T-.004, .866, -.25, .15, 'dark', .004)
# the print block on its beam: beam and rail along the back, belt, cable chain, the block with its cover, eight heads under it, the UV lamp
box(-.60, .60, T-.004, .90, -.545, -.50, 'dark', .003); box(-.60, .60, .895, .955, -.535, -.475, 'alu', .005); box(-.60, .60, .955, .962, -.515, -.495, 'steel', .001); box(-.60, .60, .912, .926, -.476, -.471, 'rubber', 0, fine=False)
for x in (-.585, .585): cbox(x, .925, -.47, .03, .05, .04, 'dark', .003)
with part('block'):
    box(-.4357, -.274, .960, 1.030, -.372, .308, 'white', .014, 2); box(-.430, -.279, .944, .962, -.366, .302, 'dark', .002); box(-.41, -.30, 1.028, 1.034, -.30, -.02, 'anthracite', .002)
    for i in range(8): box(-.415, -.295, .9382, .946, -.34+i*.078, -.28+i*.078, 'steel', .001)
    box(-.42, -.29, .945, 1.0, -.50, -.365, 'anthracite', .006); box(-.40, -.31, .960, .975, -.53, -.49, 'steel', .003)
    tube([(-.355, .99, -.42), (-.355, 1.025, -.44), (-.33, 1.032, -.48), (-.24, 1.032, -.50)], .012, 'cable', 8, fine=False)
with part('lamp'): box(-.2736, -.233, .9382, .985, -.3643, .2998, 'glow', .003)
# the lid: a dark see-through hood in a light frame, its hinges along the back, gas struts at the sides, the long pull in front
LX, LZ0, LZ1 = .612, -.565, .530; y0, y1 = .8493, 1.088
with part('lid'):
    for s in (-1, 1): box(min(s*LX, s*(LX-.006)), max(s*LX, s*(LX-.006)), y0+.03, y1-.02, LZ0+.03, LZ1-.02, 'smoked', 0)
    prism([(LZ1, y0+.03), (LZ1-.05, y1-.02), (LZ1-.056, y1-.02), (LZ1-.006, y0+.03)], -LX+.006, LX-.006, 'smoked', 'x', 0); box(-LX+.05, LX-.05, y1-.014, y1-.008, LZ0+.07, LZ1-.11, 'smoked', 0)
with part('doorLeaf'):
    for s in (-1, 1): box(min(s*(LX+.006), s*(LX-.022)), max(s*(LX+.006), s*(LX-.022)), y0, y0+.034, LZ0, LZ1+.004, 'lightGrey', .005)
    box(-LX, LX, y0, y0+.034, LZ1-.022, LZ1+.006, 'lightGrey', .005); box(-LX, LX, y0+.006, y1-.012, LZ0, LZ0+.034, 'lightGrey', .006)
    frame_y = y1-.022
    for s in (-1, 1): box(min(s*(LX+.003), s*(LX-.06)), max(s*(LX+.003), s*(LX-.06)), frame_y, y1, LZ0, LZ1-.045, 'lightGrey', .008, 2); prism([(LZ1+.004, y0+.03), (LZ1-.046, y1-.004), (LZ1-.066, y1-.004), (LZ1-.018, y0+.03)], min(s*(LX+.003), s*(LX-.022)), max(s*(LX+.003), s*(LX-.022)), 'lightGrey', 'x', .003)
    box(-LX, LX, frame_y, y1, LZ0, LZ0+.075, 'lightGrey', .008, 2); box(-LX, LX, frame_y, y1, LZ1-.115, LZ1-.045, 'lightGrey', .008, 2)
    # (the pull stands on the front frame, at his hand's height)
    for x in (-.17, .17): tube([(x, y0+.02, LZ1), (x, y0+.06, LZ1+.016), (x, G[1], G[2])], .008, 'dark', 8, fine=False); ball(x, G[1], G[2], .0105, 'dark', seg=10, fine=False)
    for a, b in ((-.17, .0), (.0, .17)): cyl((a, G[1], G[2]), (b, G[1], G[2]), .0105, 'dark', seg=12, fine=False)
    for x in (-.42, .42): box(x-.05, x+.05, y0+.002, y0+.05, h[2]-.012, h[2]+.012, 'steel', .003)
for x in (-.42, .42): cyl((x-.08, h[1], h[2]-.004), (x+.08, h[1], h[2]-.004), .012, 'steel', seg=12, fine=False); [box(q-.018, q+.018, T-.004, h[1]+.006, h[2]-.022, h[2]+.012, 'steel', .003) for q in (x-.068, x+.068)]
# the operator's screen on its short arm at the right front corner, the emergency stop, the status light
box(.60, .665, T-.004, T+.012, .46, .54, 'dark', .004); cyl((.632, T+.008, .50), (.632, .955, .50), .012, 'steel', fine=False)
with at(.632, .965, .53, ry=-14, rx=-12): screen(.098, .072, .010, .022)
estop(.60, .74, Z1-.006, .016); button(.53, .74, Z1-.006, 'lampGreen'); keyswitch(.47, .74, Z1-.006)
t = M['tower']['at']; tower(.655, T, t[2], 1.095, .020)
box(X0, X0+.09, T-.002, 1.10, Z0, Z0+.10, 'anthracite', .006); cyl((X0+.045, 1.0, Z0-.0), (X0+.045, 1.0, Z0+.05), .036, 'alu', seg=18)   # (the air outlet's duct)
save('polyjet')
