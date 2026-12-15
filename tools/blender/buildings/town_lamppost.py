# Town lamppost: a cast-iron style post-top lamp with an acorn globe, along Main Street and the Shore
# Promenade (js/scene.js buildCafe3D draws the fallback). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/town_lamppost.py
#
# Real size (est.): pedestrian post-top lanterns stand on 12 ft (3.66 m) posts, the usual mounting height
# in makers' acorn/post-top ranges for town streets and promenades; the acorn globe is about 0.4 m across
# and 0.55 m tall; the cast base about 0.36 m across and 0.75 m tall. In metres (model unit = 1 m).
#
# Parts: 'post' (everything). Materials: 'town_lamp_metal' (the dark painted iron), 'town_lamp_globe'
# (the globe: the game puts its own lamp-bulb material on it, which it lights at dusk). Light node:
# light_town_lamp at the globe's middle. Colliders: the base and post below head height (footprint).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
iron = kb.mat('town_lamp_metal', 0x334155, 0.5, 0.5)
globe = kb.mat('town_lamp_globe', 0xfffbeb, 0.3, emit=0xfbbf24, emit_k=0.05)

POLE_TOP = 3.66
# Cast base: a fluted octagonal foot and a tapered shaft to the pole
kb.cyl('post', 0.18, 0.12, 0, 0.06, 0, iron, verts=8)
kb.cyl('post', 0.15, 0.63, 0, 0.12 + 0.315, 0, iron, verts=8, r2=0.075)
kb.cyl('post', 0.09, 0.05, 0, 0.775, 0, iron, verts=12)
# The pole, slightly tapered, and its capital
kb.cyl('post', 0.055, POLE_TOP - 0.8, 0, 0.8 + (POLE_TOP - 0.8) / 2, 0, iron, verts=12, r2=0.045)
kb.cyl('post', 0.085, 0.1, 0, POLE_TOP + 0.05, 0, iron, verts=12)
# The acorn globe on its fitter ring, a cap and a finial
kb.cyl('post', 0.1, 0.06, 0, POLE_TOP + 0.13, 0, iron, verts=12)
kb.cyl('post', 0.17, 0.3, 0, POLE_TOP + 0.31, 0, globe, verts=16, r2=0.2)
kb.cyl('post', 0.2, 0.2, 0, POLE_TOP + 0.56, 0, globe, verts=16, r2=0.12)
kb.cyl('post', 0.13, 0.08, 0, POLE_TOP + 0.7, 0, iron, verts=12, r2=0.06)
kb.cyl('post', 0.025, 0.14, 0, POLE_TOP + 0.81, 0, iron, verts=8, r2=0.005)
kb.light('post', 'town_lamp', 0, POLE_TOP + 0.42, 0)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'town-lamppost.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'town_lamppost', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
