# The snowshoes and the cross-country skis as he wears them: the same shapes as snowshoes.py and cross-country-skis.py,
# each shoe, ski and pole a node of its own (shoe_L/R, ski_L/R, pole_L/R). A shoe's and a ski's origin is where the sole of
# his boot stands (the middle of the binding, on the deck), its toe towards +z in the game; a pole's origin is its grip,
# the pole hanging down from it. js/snowgear.js puts them on his feet and in his hands.
import sys, os, math, re; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
here = os.path.dirname(os.path.abspath(__file__))
def part(src, start, stop):   # the shape itself comes from the pair's own script, so the two cannot drift apart
    s = open(os.path.join(here, src)).read(); return s[s.index(start):s.index(stop)]
reset()
frame = mat('frame', (0.75, 0.76, 0.78), metal=1.0, rough=0.35); deck = mat('deck', (0.1, 0.35, 0.6), rough=0.7); strap = mat('strap', (0.08, 0.08, 0.09), rough=0.8)
blue = mat('top', (0.08, 0.28, 0.62), rough=0.25); white = mat('deco', (0.93, 0.94, 0.95), rough=0.3); base = mat('base', (0.07, 0.07, 0.08), rough=0.4)
black = mat('binding', (0.1, 0.1, 0.11), rough=0.5); steel = mat('steel', (0.75, 0.75, 0.78), metal=1.0, rough=0.3); cork = mat('cork', (0.66, 0.46, 0.28), rough=0.9)
L = 1.97
exec(part('snowshoes.py', 'def shoe', 'shoe(-0.13)'))
exec(part('cross-country-skis.py', 'def ski', 'ski(-0.027)'))
exec(part('cross-country-skis.py', 'def pole', 'pole(-0.062)'))
done = []
def node(name, make, origin, turn):
    before = set(bpy.data.objects); make(); new = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    from mathutils import Matrix, Vector
    o.data.transform(turn @ Matrix.Translation(-Vector(origin))); o.name = name; o.data.name = name; done.append(o); shade_smooth(o)
from mathutils import Matrix
half = Matrix.Rotation(math.pi, 4, 'Z'); quarter = Matrix.Rotation(-math.pi / 2, 4, 'Z')   # (blender's -y is the game's +z)
for n in ('L', 'R'):
    node('shoe_' + n, lambda: shoe(0), (0, 0.05, 0.024), half)
    node('ski_' + n, lambda: ski(0), (0.0, 0, 0.036), quarter)
    node('pole_' + n, lambda: pole(0), (0.495, 0, 0.045), Matrix.Rotation(-math.pi / 2, 4, 'Y'))
path = os.path.join(out_dir(), 'snow-gear.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
print('KELO_MODEL snow-gear kb=%.1f' % (os.path.getsize(path) / 1024))
