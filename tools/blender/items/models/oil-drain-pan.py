# 15 gal low-profile rolling oil drain: 34.5 x 20.75 x 5.5 in (0.876 x 0.527 x 0.14 m, tractorsupply.com Shop Tuff STF-15GODACP),
# open steel tray on four casters with a splash screen and a pull. The part named "oil" is the oil in it: move it up in y to fill.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
yellow = mat('steel', (0.93, 0.68, 0.05), metal=0.2, rough=0.45)
dark = mat('caster', (0.08, 0.08, 0.09), rough=0.6)
grey = mat('inside', (0.32, 0.33, 0.35), metal=0.4, rough=0.55)
oil = mat('oil', (0.12, 0.07, 0.02), rough=0.08)
X, Y = 0.438, 0.2635
def ring(hx, hy, z): return [(-hx, -hy, z), (hx, -hy, z), (hx, hy, z), (-hx, hy, z)]
def loft(rs, m):
    vs = [v for r in rs for v in r]; fs = [(k * 4 + i, k * 4 + (i + 1) % 4, k * 4 + 4 + (i + 1) % 4, k * 4 + 4 + i) for k in range(len(rs) - 1) for i in range(4)]
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
loft([ring(X - 0.03, Y - 0.03, 0.04), ring(X - 0.008, Y - 0.008, 0.13), ring(X, Y, 0.132), ring(X, Y, 0.14), ring(X - 0.012, Y - 0.012, 0.14)], yellow)
loft([ring(X - 0.012, Y - 0.012, 0.14), ring(X - 0.034, Y - 0.034, 0.044)], grey)
box((2 * (X - 0.031), 2 * (Y - 0.031), 0.004), loc=(0, 0, 0.042), m=grey)
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl(0.019, 0.016, loc=(sx * 0.36, sy * 0.185, 0.019), m=dark, rot=(math.pi / 2, 0, 0), verts=16); box((0.03, 0.026, 0.012), loc=(sx * 0.36, sy * 0.185, 0.037), m=dark)
for i in range(7): box((0.004, 2 * (Y - 0.016), 0.003), loc=(0.18 + i * 0.036, 0, 0.128), m=dark)
box((0.01, 0.16, 0.012), loc=(-X + 0.012, 0, 0.134), m=dark)
o = box((2 * (X - 0.033), 2 * (Y - 0.033), 0.002), loc=(0, 0, 0.0455), m=oil, name='oil'); o['part'] = 1
export('oil-drain-pan')
