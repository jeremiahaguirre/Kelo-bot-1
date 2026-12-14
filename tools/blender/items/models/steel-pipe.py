# One length of 2 in. schedule-40 steel pipe, as sold for a mast: 10 ft (3.05 m) long, 60.3 mm outside,
# 3.9 mm wall, lying on the ground. A hollow tube so the bore shows at the ends.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
steel = mat('steel', (0.32, 0.33, 0.35), metal=0.85, rough=0.45)
ro, ri, L = 0.03015, 0.02625, 3.05
lathe([(ri, -L / 2), (ro, -L / 2), (ro, L / 2), (ri, L / 2), (ri, -L / 2)], steel, steps=20)
o = bpy.context.scene.objects[-1]
o.rotation_euler = (0, math.pi / 2, 0); o.location = (0, 0, ro); apply(o)
export('steel-pipe')
