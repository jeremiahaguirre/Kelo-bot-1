# Kelo-1 farm modelling kit (headless Blender 4.x; original work, CC0). Builds on ../vehicles/vkit.py: metres, in
# the building's own frame (x along its width, y up, z along its depth), origin on the ground at its middle.
# The game puts a model on the ground at its lot centre and scales it 1.6 units a metre (js/farmglb.js).
#
# Every top-level Empty is one piece, named "<stage>__<piece>": the stage it appears in while being built
# (frame, walls, roof, fit; js/farmmodels.js farmApplyBuildingLook) and what it is. A piece name ending in
# "_solid" (a box) or "_round" (a circle) is something that blocks walking and driving: the game takes that
# piece's collider from its real bounds in the file. The gate's moving parts are the Empties "hinge" and
# "leaf" (the leaf hangs on the hinge; it turns about the hinge's y axis).
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vehicles'))
from vkit import *  # noqa: F401,F403
from vkit import empty, export

FY = 0.25 / 1.6  # the slab's top (js/farmmodels.js fy = 0.25 units)
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'farm'))

def piece(stage, name):
    return empty('%s__%s' % (stage, name))

def save(name):
    join_parts()  # noqa: F405
    export(os.path.join(OUT, name + '.glb'))
