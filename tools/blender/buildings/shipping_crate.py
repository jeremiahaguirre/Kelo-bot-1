# A wooden shipping crate on a pallet, as the Post Office's heavy deliveries come (js/cratepad.js).
# Original work, CC0. Run: blender -b --python tools/blender/buildings/shipping_crate.py
#
# Model units are metres. Origin: the pallet's middle on the ground; x is the fork direction.
# Pallet: ISO 6780 1200 x 1000 mm, 144 mm high (the European 1200 x 1000 block pallet: three 22 mm top
# deck boards wide and four narrower, 78 mm blocks, three bottom runners), fork openings 100 mm high.
# Crate: a nailed plywood export crate with pine battens, 1150 x 950 x 900 mm outside (est.; it fits the
# pallet with 25 mm each side), stencilled lid. One named node 'crate' holds both, so the forklift
# carries them as one thing.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
PL, PWD, PH = 1.2, 1.0, 0.144
CL, CW, CH = 1.15, 0.95, 0.9

pine = kb.mat('fin:wood', 0xc8a878, 0.8)
ply = kb.mat('crate_ply', 0xd2b48c, 0.85)
batten = kb.mat('crate_batten', 0xb08a5a, 0.85)
stencil = kb.mat('crate_stencil', 0x1f2937, 0.9)
strap = kb.mat('crate_strap', 0x1e3a8a, 0.5, 0.2)

# Pallet: bottom runners, blocks, stringer boards and the top deck
for z in (-0.44, 0.0, 0.44):
    kb.box('crate', PL, 0.022, 0.1 if z else 0.145, 0, 0.011, z, pine)
for x in (-0.55, 0.0, 0.55):
    for z in (-0.44, 0.0, 0.44):
        kb.box('crate', 0.1, 0.078, 0.1 if z else 0.145, x, 0.022 + 0.039, z, pine)
for z in (-0.44, 0.0, 0.44):
    kb.box('crate', PL, 0.022, 0.1 if z else 0.145, 0, 0.1 + 0.011, z, pine)
for i, z in enumerate((-0.4425, -0.29, -0.145, 0.0, 0.145, 0.29, 0.4425)):
    kb.box('crate', PL, 0.022, 0.115 if i in (0, 3, 6) else 0.1, 0, PH - 0.011, z, pine)

# Crate: plywood box with battens on every edge and a band across each long side
Y0 = PH
kb.box('crate', CL, CH, CW, 0, Y0 + CH / 2, 0, ply)
B = 0.045
for sx in (-1, 1):
    for sz in (-1, 1):
        kb.box('crate', B, CH, B, sx * (CL / 2 - B / 2 + 0.01), Y0 + CH / 2, sz * (CW / 2 - B / 2 + 0.01), batten)
for y in (Y0 + B / 2, Y0 + CH - B / 2):
    for sz in (-1, 1):
        kb.box('crate', CL + 0.02, B, B, 0, y, sz * (CW / 2 - B / 2 + 0.01), batten)
    for sx in (-1, 1):
        kb.box('crate', B, B, CW + 0.02, sx * (CL / 2 - B / 2 + 0.01), y, 0, batten)
for sz in (-1, 1):
    kb.box('crate', B, CH - 2 * B, 0.02, 0, Y0 + CH / 2, sz * (CW / 2 + 0.01), batten)
# Two steel bands round the crate and pallet (strapped down)
for x in (-0.35, 0.35):
    kb.box('crate', 0.032, CH + 0.03, CW + 0.03, x, Y0 + CH / 2, 0, strap)
# Stencil marks on the lid and the long sides (this side up arrows, a dark panel)
kb.box('crate', 0.5, 0.004, 0.3, 0, Y0 + CH + 0.002, 0, stencil)
for sz in (-1, 1):
    kb.box('crate', 0.06, 0.22, 0.004, -0.15, Y0 + 0.55, sz * (CW / 2 + 0.012), stencil)
    kb.box('crate', 0.14, 0.04, 0.004, -0.15, Y0 + 0.67, sz * (CW / 2 + 0.012), stencil, rz=0.0)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'shipping-crate.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'shipping_crate', 'units_per_model': 1.0},
          render=os.environ.get('KELO_RENDER'))
