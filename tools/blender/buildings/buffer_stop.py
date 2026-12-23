# Buffer stop at the end of the LA line, by the East Road (js/railway.js places it). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/buffer_stop.py
#
# Real size (est., after the common rail-built buffer stop: two raked frames of old rail bolted to the track,
# a beam across them): the track is standard gauge, 1.435 m; the beam's middle 1.0 m over the rail top (buffers and
# couplers of main line stock stand at 0.85 to 1.065 m), 2.4 m wide and 0.36 m high; the frames 2.3 m long.
# In metres (model unit = 1 m). Origin: between the rails, at the height of their top, under the beam's face; the
# train comes from -z.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
steel = kb.mat('buffer_steel', 0x66727e, 0.6, 0.15)
bolt = kb.mat('buffer_bolt', 0x9aa1a8, 0.5, 0.3)
red = kb.mat('buffer_red', 0xc4161c, 0.5)
white = kb.mat('buffer_white', 0xf1f3f4, 0.5)
black = kb.mat('buffer_black', 0x23282d, 0.7)
lamp = kb.mat('buffer_lamp', 0xff2a1f, 0.25, emit=0xff2a1f, emit_k=1.2)

G, Y, FACE = 1.435 / 2, 1.0, 0.0
def raked(x, y0, z0, y1, z1, w, h, m):
    L = math.hypot(y1 - y0, z1 - z0)
    kb.box('stop', w, h, L, x, (y0 + y1) / 2, (z0 + z1) / 2, m, rx=-math.atan2(y1 - y0, z1 - z0))
for s in (-1, 1):
    x = s * G
    kb.box('stop', 0.16, 0.07, 2.3, x, 0.035, 0.2 + 1.15, steel)                # the shoe along the rail
    for z in (0.35, 0.85, 1.4, 1.95, 2.35):                                       # its clamps, a bolt each side
        kb.box('stop', 0.3, 0.05, 0.12, x, 0.09, z, steel)
        for b in (-0.1, 0.1):
            kb.cyl('stop', 0.022, 0.05, x + b, 0.135, z, bolt, verts=6)
    kb.box('stop', 0.11, 0.98, 0.11, x, 0.56, 0.27, steel)                        # the post behind the beam
    raked(x, Y + 0.02, 0.3, 0.12, 2.3, 0.1, 0.12, steel)                          # the long strut to the back
    raked(x, 0.52, 0.32, 0.12, 1.25, 0.08, 0.09, steel)                           # and the short one
    kb.box('stop', 0.02, 0.34, 0.3, x + s * 0.06, 0.88, 0.36, steel)              # gusset
kb.box('stop', 2 * G, 0.09, 0.09, 0, 0.42, 0.29, steel)                           # ties between the frames
kb.box('stop', 2 * G, 0.09, 0.09, 0, 0.16, 1.75, steel)
# The beam: seven fields, red at both ends, a steel channel behind
n, W, H = 7, 2.4, 0.36
for i in range(n):
    kb.box('stop', W / n, H, 0.12, -W / 2 + (i + 0.5) * W / n, Y, FACE + 0.06, red if i % 2 == 0 else white)
kb.box('stop', W, H - 0.06, 0.08, 0, Y, FACE + 0.16, steel)
for s in (-1, 1):                                                                 # rubber pads on the face
    kb.cyl('stop', 0.13, 0.05, s * 0.5, Y, FACE - 0.025, black, verts=16, axis='z')
# The lamp on its bracket in the middle
kb.box('stop', 0.06, 0.16, 0.05, 0, Y + H / 2 + 0.08, 0.14, steel)
kb.box('stop', 0.2, 0.2, 0.16, 0, Y + H / 2 + 0.25, 0.14, black)
kb.cyl('stop', 0.075, 0.03, 0, Y + H / 2 + 0.25, 0.05, lamp, verts=16, axis='z')
kb.light('stop', 'buffer_lamp', 0, Y + H / 2 + 0.25, 0.03)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'buffer-stop.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'buffer_stop', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
