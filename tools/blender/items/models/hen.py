# ISA Brown hen, whole: the farm flock's own bird (assets/models/animals/hen.glb, tools/blender/animals/models/farm_livestock.py, body,
# head and one leg apart) put together standing on both legs, about 0.45 m long and 0.45 m tall.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'assets', 'models', 'animals', 'hen.glb'))
leg = next(o for o in bpy.context.scene.objects if o.name.startswith('Leg'))
other = leg.copy(); other.data = leg.data.copy(); other.location.y = -leg.location.y
bpy.context.scene.collection.objects.link(other)
export('hen')
