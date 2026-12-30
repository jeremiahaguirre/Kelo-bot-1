# What stands on a flat roof in southern California, one kit for every LA house (js/laroofs.js puts the pieces where they go).
#   blender -b --python tools/blender/buildings/la_roof_kit.py
# Original work, CC0. In metres, each piece round its own middle with its foot at y = 0. Sizes (est. = from how they look in use):
#   rtu      packaged rooftop unit of 5 tons, 1.90 x 1.17 x 1.05 m (the class of a Carrier 48/50, est.) on a 0.36 m roof curb
#   fan      mushroom exhaust fan, 0.76 m across, 0.6 m high with its curb (est.)
#   hatch    roof hatch 0.91 x 0.76 m (36 x 30 in, a usual catalogue size), curb 0.3 m, lid and lift handle
#   drain    roof drain: a 0.38 m clamped sump ring with a cast iron strainer dome 0.13 m high (est.)
#   stack    plumbing vent, 0.1 m pipe 0.45 m high in its flashing boot
#   gooseneck  hooded vent for a cable or a bathroom fan, 0.55 m high
#   sleeper  a rubber block that carries pipes, 0.25 x 0.1 x 0.12 m
#   skylight domed light 1.22 x 2.44 m (4 x 8 ft) on a curb
#   dish     satellite dish 0.75 m on a weighted foot
#   duct     1 m of insulated sheet duct 0.6 x 0.45 m on two feet (scaled along x)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
kb.reset(1.0)
case = kb.mat('roof:case', 0xb9b6a8, 0.55, 0.25)      # factory enamel, sun-bleached
galv = kb.mat('roof:galv', 0x9fa4a6, 0.5, 0.7)
dark = kb.mat('roof:dark', 0x24272a, 0.85, 0.1)       # grilles, coil, inside of a fan
skin = kb.mat('roof:skin', 0xb8b5ac, 0.8)             # roofing turned up a curb
iron = kb.mat('roof:iron', 0x3a3c3d, 0.7, 0.4)
dome = kb.mat('roof:dome', 0xdfe5e6, 0.25)

# --- the packaged unit: curb, base rail, cabinet of panels, condenser coil at one end, fan in its top, hooded intake at the other
P = 'rtu'; W, D, C, H = 1.90, 1.17, 0.36, 1.05
kb.box(P, W - .10, C, D - .10, 0, C / 2, 0, skin)
kb.box(P, W - .02, .03, D - .02, 0, C + .015, 0, galv)
kb.box(P, W, .10, D, 0, C + .08, 0, dark)
kb.box(P, W - .03, H - .16, D - .03, 0, C + .13 + (H - .16) / 2, 0, case)
kb.box(P, W + .03, .04, D + .03, 0, C + H, 0, case)
top = C + H + .02
for s in (-1, 1):
    zf = s * (D / 2 - .008)
    for x, w in ((.62, .58), (.02, .56)):                                      # access panels with their handles
        kb.box(P, w, .78, .02, x, C + .55, zf, case)
        kb.box(P, .10, .03, .03, x + w / 2 - .09, C + .58, zf + s * .02, dark)
    kb.box(P, .60, .80, .012, -.61, C + .55, zf, dark)                         # the condenser coil behind its bars
    for k in range(7):
        kb.box(P, .60, .012, .024, -.61, C + .20 + k * .115, zf, galv)
kb.box(P, .012, .80, D - .2, -W / 2 + .008, C + .55, 0, dark)
for k in range(7):
    kb.box(P, .024, .012, D - .2, -W / 2 + .008, C + .20 + k * .115, 0, galv)
kb.cyl(P, .34, .05, -.50, top + .02, 0, case, verts=20)                        # condenser fan: ring, dark, guard
kb.cyl(P, .31, .012, -.50, top + .05, 0, dark, verts=20)
for a in range(4):
    kb.box(P, .64, .012, .014, -.50, top + .062, 0, galv, ry=a * math.pi / 4)
kb.cyl(P, .09, .02, -.50, top + .065, 0, galv, verts=10)
kb.prism(P, [(W / 2, C + .95), (W / 2 + .34, C + .62), (W / 2 + .34, C + .52), (W / 2, C + .52)], .74, case, z0=-.37)   # the intake's rain hood
kb.box(P, .30, .02, .70, W / 2 + .17, C + .515, 0, dark)
kb.box(P, .16, .30, .07, .30, C + .62, D / 2 + .035, galv)                     # electric cut-out and its conduit
kb.cyl(P, .017, C + .47, .30, (C + .47) / 2, D / 2 + .04, galv, verts=6)
kb.cyl(P, .02, .30, .76, C + .30, D / 2 + .10, dark, verts=6)                  # gas pipe and drain leg
kb.cyl(P, .02, .12, .76, C + .30, D / 2 + .04, dark, verts=6, axis='z')

P = 'fan'
kb.box(P, .56, .25, .56, 0, .125, 0, skin); kb.box(P, .62, .03, .62, 0, .265, 0, galv)
kb.cyl(P, .27, .10, 0, .33, 0, dark, verts=16)
kb.cyl(P, .38, .07, 0, .395, 0, galv, verts=20, r2=.36)
kb.cyl(P, .36, .10, 0, .48, 0, galv, verts=20, r2=.22)
kb.cyl(P, .15, .09, 0, .57, 0, galv, verts=14, r2=.12)

P = 'hatch'
kb.box(P, .91, .30, .76, 0, .15, 0, skin); kb.box(P, .97, .03, .82, 0, .30, 0, galv)
kb.box(P, 1.01, .07, .86, 0, .35, 0, galv); kb.box(P, .93, .02, .78, 0, .395, 0, galv)
kb.box(P, .16, .03, .03, 0, .36, .45, dark)

P = 'drain'
kb.cyl(P, .30, .012, 0, .006, 0, dark, verts=20); kb.cyl(P, .19, .03, 0, .02, 0, iron, verts=20)
kb.cyl(P, .13, .08, 0, .07, 0, iron, verts=12, r2=.11); kb.cyl(P, .11, .035, 0, .125, 0, iron, verts=12, r2=.05)

P = 'stack'
kb.cyl(P, .16, .02, 0, .01, 0, skin, verts=12); kb.cyl(P, .085, .14, 0, .08, 0, skin, verts=12, r2=.058)
kb.cyl(P, .052, .45, 0, .225, 0, iron, verts=10); kb.cyl(P, .04, .01, 0, .452, 0, dark, verts=10)

P = 'gooseneck'
kb.box(P, .30, .16, .30, 0, .08, 0, skin); kb.cyl(P, .075, .32, 0, .30, 0, galv, verts=12)
kb.cyl(P, .075, .16, .06, .47, 0, galv, verts=12, axis='x'); kb.box(P, .17, .15, .17, .17, .43, 0, galv); kb.box(P, .15, .01, .15, .17, .352, 0, dark)

P = 'sleeper'
kb.box(P, .12, .09, .28, 0, .045, 0, dark); kb.box(P, .05, .03, .24, 0, .105, 0, galv)

P = 'skylight'
kb.box(P, 1.22, .28, 2.44, 0, .14, 0, skin); kb.box(P, 1.30, .05, 2.52, 0, .30, 0, galv)
kb.prism(P, [(-.60, .32), (.60, .32), (.52, .43), (.30, .51), (0, .54), (-.30, .51), (-.52, .43)], 2.40, dome, z0=-1.20)
for z in (-1.2, 0, 1.2):
    kb.box(P, 1.22, .035, .04, 0, .335, z, galv)

P = 'dish'
kb.box(P, .9, .05, .9, 0, .025, 0, galv)
for x, z in ((-.28, -.28), (.28, -.28), (-.28, .28), (.28, .28)):
    kb.box(P, .39, .19, .19, x, .145, z, skin)                                 # concrete blocks hold it down
kb.cyl(P, .03, .75, 0, .40, 0, galv, verts=8)
kb.cyl(P, .375, .05, 0, .92, .10, case, verts=20, axis='z', r2=.30); kb.box(P, .025, .025, .42, 0, .66, .30, galv, rx=-.5); kb.box(P, .07, .07, .12, 0, .80, .50, dark)

P = 'duct'
kb.box(P, 1.0, .45, .60, 0, .55, 0, galv)
for x in (-.5, 0):
    kb.box(P, .035, .50, .65, x, .55, 0, galv)
kb.box(P, .05, .33, .56, -.25, .165, 0, dark); kb.box(P, .12, .04, .66, -.25, .02, 0, dark)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'la-kit', 'roof.glb')
# (needs numpy for Blender's Python; no footprint file: nobody walks up here)
kb.finish(os.path.abspath(out), meta={'prop': 'la_roof_kit', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
fp = os.path.abspath(out).replace('.glb', '.footprint.json')
if os.path.exists(fp):
    os.remove(fp)
