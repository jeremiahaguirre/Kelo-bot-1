# Floor 2's board line and its side row at real size (original work, CC0). Metres, y up, +z toward him, feet at y 0, the
# middle of the footprint at x 0, z 0. Sizes W x D x H in mm. "maker" / "reseller" as in
# .claude/handoffs/fix-electronics-floor2-plan.md: all from web search summaries, no datasheet was opened.
#   smt-printer.glb   DEK Horizon 03iX, 2060 x 1500 x 1570 (RESELLER; others say 1314 x 1601 x 1486)
#   smt-placer.glb    Juki RS-1R, 1500 x 1810 x 1440 (maker)
#   smt-oven.glb      Heller 1505 MK5, 2000 x 1400 x 1600 (length maker, depth and height RESELLER); five heated zones
#   smt-conveyor.glb  belt conveyors between them: nodes c500 (0.5 m), c280 (the 0.28 m link), feed (0.36 m, where he lays the
#                     boards on), exit (0.34 m, where he takes them off). Sizes est. from the room there is.
#   smt-mill.glb      LPKF ProtoMat S104, 680 x 800 x 560 (maker) on a stand, top at 1.30 m (stand est.)
#   smt-laser.glb     Trotec Speedy 100, 973 x 765 x 457 (maker catalogue) on a stand, top at 1.20 m (stand est.)
#   smt-aoi.glb       Mirtec MV-3L, 975 x 1200 x 595 (RESELLER) on a stand, top at 1.395 m (stand est.)
# Light towers and screens on arms are over the stated heights, as on the real ones (their height is not in the sheets).
# The insides, the doors' hinges and the boards' way through (RAIL_Y 0.95 m, RAIL_Z from the front) are est.
# A material's name is its key in js/machinemodels.js MM_MAT_DEFS (js/surfaces.js behind it); g_* glows (MM_GLOW_DEFS),
# the game puts its own shared materials on.
#   blender -b --python tools/blender/workshop/smt_line.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv.append('--no-build')
from workshop_lib import *
from electronics_benches import join_by_material

RAIL_Y, RAIL_BACK = 0.95, 0.406       # the belts' top; how far the boards' middle line is behind the machines' fronts
COL = dict(offWhite=(.89, .885, .86), lightGrey=(.78, .79, .78), anthracite=(.2, .22, .25), plasticDark=(.15, .16, .18), black=(.06, .07, .08),
           steel=(.6, .64, .68), alu=(.79, .81, .83), blackAnod=(.1, .11, .13), smoked=(.11, .125, .15), amberGlass=(1, .54, .12), screen=(.04, .07, .14),
           red=(.78, .15, .15), yellow=(.96, .7, 0), teal=(.06, .46, .43), blue=(.11, .3, .85), navy=(.12, .23, .37), rubber=(.09, .09, .1), white=(.93, .94, .95),
           chrome=(.9, .9, .92), copper=(.78, .48, .23), green=(.08, .5, .24), lampRed=(.94, .27, .27), lampAmber=(.96, .62, .04), lampGreen=(.13, .77, .37), g_hot=(.49, .18, .07), g_laser=(1, 1, 1))
def M(k): return mat(k, COL[k], 0.6 if k in ('steel', 'alu', 'chrome', 'blackAnod') else 0.1, 0.45)

def feet(g, w, d, y=0.09, inset=0.12):
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 - inset), sz * (d / 2 - inset)
            tube('foot', (x, 0, z), (x, 0.018, z), 0.05, m=M('rubber'), parent=g, seg=18)
            tube('stud', (x, 0.018, z), (x, y + 0.01, z), 0.014, m=M('steel'), parent=g, seg=12)
def doors(g, w, z, y0, y1, n=2):
    # a run of flush service doors with pulls and a seam between
    p = w / n
    for i in range(n):
        x = -w / 2 + p * (i + 0.5)
        box('door', x, (y0 + y1) / 2, z - 0.006, p - 0.012, y1 - y0, 0.02, M('lightGrey'), g, bevel=0.004)
        box('pull', x + (p / 2 - 0.05) * (1 if i < n / 2 else -1), (y0 + y1) / 2 + 0.05, z + 0.005, 0.02, 0.12, 0.008, M('plasticDark'), g, bevel=0.002)
def vents(g, x, y, z, w, n, side=0):
    for i in range(n):
        if side: box('vent', x, y + i * 0.028, z, 0.004, 0.010, w, M('black'), g)
        else: box('vent', x, y + i * 0.028, z, w, 0.010, 0.004, M('black'), g)
def estop(g, x, y, z):
    box('estop_plate', x, y, z, 0.06, 0.06, 0.012, M('yellow'), g, bevel=0.003)
    tube('estop', (x, y, z + 0.006), (x, y, z + 0.034), 0.019, m=M('red'), parent=g, seg=18)
def tower(root, x, y, z):
    t = empty('tower', x, y, z, root)
    tube('mast', (x, y, z), (x, y + 0.10, z), 0.010, m=M('steel'), parent=t, seg=12)
    for i, k in enumerate(('lampGreen', 'lampAmber', 'lampRed')):
        o = empty('lamp_' + k[4:].lower(), x, y + 0.10 + i * 0.045, z, t)
        tube('l', (x, y + 0.10 + i * 0.045, z), (x, y + 0.142 + i * 0.045, z), 0.028, m=M(k), parent=o, seg=18)
    return t
def console(g, x, y, z, w=0.36, h=0.27):
    # a screen on an arm at the front, leaning back a little; his hands on its shelf
    tube('arm', (x, y - 0.22, z - 0.03), (x, y - 0.02, z + 0.02), 0.014, m=M('anthracite'), parent=g, seg=12)
    box('scr_case', x, y + h / 2, z + 0.03, w, h, 0.035, M('plasticDark'), g, bevel=0.006)
    box('scr', x, y + h / 2, z + 0.049, w - 0.04, h - 0.04, 0.003, M('screen'), g)
    box('kbd', x, y - 0.03, z + 0.085, w, 0.018, 0.13, M('plasticDark'), g, bevel=0.004)
    empty('mark_console', x, y - 0.018, z + 0.10, g)
def rails(g, x0, x1, z, legs=False, gap=0.066):
    # two belt rails: the board's edges lie on the belts, RAIL_Y is the belts' top
    L, c = x1 - x0, (x0 + x1) / 2
    for s in (-1, 1):
        zz = z + s * (gap / 2 + 0.006)
        box('rail', c, RAIL_Y - 0.016, zz, L, 0.05, 0.014, M('alu'), g)
        box('belt', c, RAIL_Y - 0.0015, zz - s * 0.0105, L, 0.003, 0.007, M('rubber'), g)
        for x in (x0 + 0.03, x1 - 0.03): tube('wheel', (x, RAIL_Y - 0.014, zz - s * 0.014), (x, RAIL_Y - 0.014, zz - s * 0.006), 0.011, m=M('steel'), parent=g, seg=14)
    for x in (x0 + 0.05, x1 - 0.05): tube('tie', (x, RAIL_Y - 0.032, z - gap / 2), (x, RAIL_Y - 0.032, z + gap / 2), 0.006, m=M('steel'), parent=g, seg=10)
def cabinet(root, W, D, y0, y1, slot_z, key='offWhite', recess=None):
    # the lower body, and the end walls above it with the boards' slot through them
    if recess:                       # (y, depth): above y the front stands back, for the reels
        yr, dr = recess
        box('plinth', 0, (0.09 + yr) / 2, 0, W, yr - 0.09, D, M(key), root, bevel=0.012)
        box('plinth_up', 0, (yr + y0) / 2, -dr / 2, W, y0 - yr, D - dr, M(key), root)
        for s in (-1, 1): box('cheek', s * (W / 2 - 0.03), (yr + y0) / 2, D / 2 - dr / 2, 0.06, y0 - yr, dr, M(key), root)
    else: box('plinth', 0, (0.09 + y0) / 2, 0, W, y0 - 0.09, D, M(key), root, bevel=0.012)
    feet(root, W, D)
    for s in (-1, 1):
        x = s * (W / 2 - 0.02)
        f, b = slot_z + 0.16, slot_z - 0.16
        box('end_f', x, (y0 + y1) / 2, (f + D / 2) / 2, 0.04, y1 - y0, D / 2 - f, M(key), root)
        box('end_b', x, (y0 + y1) / 2, (b - D / 2) / 2, 0.04, y1 - y0, b + D / 2, M(key), root)
        box('end_lo', x, (y0 + RAIL_Y - 0.06) / 2, slot_z, 0.04, RAIL_Y - 0.06 - y0, 0.32, M(key), root)
        box('end_hi', x, (RAIL_Y + 0.07 + y1) / 2, slot_z, 0.04, y1 - RAIL_Y - 0.07, 0.32, M(key), root)
        box('slot_trim', x + s * 0.021, RAIL_Y + 0.075, slot_z, 0.006, 0.012, 0.34, M('black'), root)
def hood(root, W, y0, y1, z0, z1, win, key='offWhite', lean=0.10):
    # the front cover: a curved top and a window in the front, on a hinge along its back edge at the top. win: (width, y0, y1)
    h = empty('hood', 0, y1, z0, root)
    t, w = 0.022, W - 0.09
    box('top', 0, y1 - t / 2, (z0 + z1 - lean) / 2, w, t, z1 - lean - z0, M(key), h, bevel=0.004)
    # (a chamfer from the top to the front)
    n = 5
    for i in range(n):
        a0, a1 = math.pi / 2 * i / n, math.pi / 2 * (i + 1) / n
        p = lambda a: (y1 - lean + lean * math.cos(a), z1 - lean + lean * math.sin(a))
        (ya, za), (yb, zb) = p(a0), p(a1)
        me = bpy.data.meshes.new('curve'); bm = bmesh.new()
        k = 1 - t / lean
        cy, cz = y1 - lean, z1 - lean
        q = [(ya, za), (yb, zb), (cy + (yb - cy) * k, cz + (zb - cz) * k), (cy + (ya - cy) * k, cz + (za - cz) * k)]
        va = [bm.verts.new(B(-w / 2, y, z)) for y, z in q]; vb = [bm.verts.new(B(w / 2, y, z)) for y, z in q]
        for j in range(4): bm.faces.new((va[j], va[(j + 1) % 4], vb[(j + 1) % 4], vb[j]))
        bm.faces.new(va[::-1]); bm.faces.new(vb)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        from workshop_lib import _obj
        _obj('curve', me, M(key), h)
    fz, ftop = z1 - t / 2, y1 - lean
    ww, wy0, wy1 = win
    if wy1 < ftop: box('front_hi', 0, (wy1 + ftop) / 2, fz, w, ftop - wy1, t, M(key), h)
    box('front_lo', 0, (y0 + wy0) / 2, fz, w, wy0 - y0, t, M(key), h)
    for s in (-1, 1): box('front_s', s * (w / 2 + ww / 2) / 2, (wy0 + min(wy1, ftop)) / 2, fz, (w - ww) / 2, min(wy1, ftop) - wy0, t, M(key), h)
    box('window', 0, (wy0 + min(wy1, ftop)) / 2, fz, ww, min(wy1, ftop) - wy0, 0.008, M('smoked'), h)
    gw = min(0.5, w * 0.4)
    box('grip', 0, y0 + 0.045, z1 + 0.022, gw, 0.022, 0.018, M('plasticDark'), h, bevel=0.005)
    for s in (-1, 1): box('gripfoot', s * (gw / 2 - 0.03), y0 + 0.045, z1 + 0.008, 0.02, 0.018, 0.018, M('plasticDark'), h)
    empty('mark_handle', 0, y0 + 0.045, z1 + 0.028, h)
    return h
def shutter(root, W, y0, y1, H, D, ww):
    # a fixed upper front with a window, and before it the shutter over the opening y0..y1: he pushes it straight up by its
    # grip (nothing swings out at his head). Its origin is where it is shut.
    z, w = D / 2, W - 0.09
    box('front_hi', 0, H - 0.045, z - 0.036, w, 0.09, 0.022, M('offWhite'), root)
    for s in (-1, 1): box('front_s', s * (w / 2 + ww / 2) / 2, (y1 + H - 0.09) / 2, z - 0.036, (w - ww) / 2, H - 0.09 - y1, 0.022, M('offWhite'), root)
    box('window_hi', 0, (y1 + H - 0.09) / 2, z - 0.036, ww, H - 0.09 - y1, 0.008, M('smoked'), root)
    h = empty('hood', 0, y0, z, root); yy = y1 + 0.01
    for s in (-1, 1): box('sh_s', s * (w / 2 - 0.05), (y0 + yy) / 2, z - 0.013, 0.10, yy - y0, 0.020, M('offWhite'), h, bevel=0.003)
    for a, b in ((y0, y0 + 0.05), (yy - 0.025, yy)): box('sh_h', 0, (a + b) / 2, z - 0.013, w - 0.20, b - a, 0.020, M('offWhite'), h)
    box('sh_win', 0, (y0 + 0.05 + yy - 0.025) / 2, z - 0.013, w - 0.20, yy - y0 - 0.075, 0.008, M('smoked'), h)
    box('grip', 0, y0 + 0.028, z + 0.018, 0.5, 0.022, 0.018, M('plasticDark'), h, bevel=0.005)
    for s in (-1, 1): box('gripfoot', s * 0.2, y0 + 0.028, z + 0.003, 0.02, 0.018, 0.014, M('plasticDark'), h)
    empty('mark_handle', 0, y0 + 0.028, z + 0.024, h)
def join_all():
    for o in [o for o in bpy.data.objects if o.type == 'EMPTY']: join_by_material(o)
def begin():
    reset(); return empty('machine', 0, 0, 0)

def printer():
    g = begin(); W, D, H = 2.06, 1.50, 1.57; z = D / 2 - RAIL_BACK
    cabinet(g, W, D, 0.72, H - 0.004, z)
    doors(g, W - 0.04, D / 2, 0.16, 0.70, 4)
    box('top', 0, H - 0.013, -0.02, W - 0.08, 0.022, D - 0.04, M('offWhite'), g)
    box('back', 0, (0.72 + H) / 2 - 0.01, -D / 2 + 0.012, W - 0.08, H - 0.74, 0.024, M('offWhite'), g)
    box('deck', 0, 0.73, 0, W - 0.08, 0.02, D - 0.05, M('anthracite'), g)
    for s in (-1, 1): box('band', s * (W / 2 + 0.001), H - 0.10, 0, 0.004, 0.05, D * 0.9, M('teal'), g)
    vents(g, W / 2 + 0.001, 0.25, -0.35, 0.4, 6, side=1); vents(g, -W / 2 - 0.001, 0.25, -0.35, 0.4, 6, side=1)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z)
    # the lift table under the board, the vision gantry behind
    tube('ram', (0, 0.74, z), (0, RAIL_Y - 0.06, z), 0.05, m=M('chrome'), parent=g, seg=20)
    box('table', 0, RAIL_Y - 0.055, z, 0.12, 0.02, 0.044, M('blackAnod'), g)
    box('gantry', 0, RAIL_Y + 0.30, z - 0.40, W - 0.16, 0.10, 0.08, M('alu'), g)
    box('camera', -0.45, RAIL_Y + 0.20, z - 0.34, 0.09, 0.16, 0.07, M('blackAnod'), g, bevel=0.005)
    # the stencil: a 736 x 736 mm (29 in) frame is the machines' standard; the foil over the board
    st = empty('stencil', 0, RAIL_Y + 0.030, z - 0.12, g)
    fw = 0.736
    for s in (-1, 1):
        box('fr', 0, RAIL_Y + 0.042, z - 0.12 + s * (0.50 / 2 - 0.0125), fw, 0.025, 0.025, M('alu'), st)
        box('fr', s * (fw / 2 - 0.0125), RAIL_Y + 0.042, z - 0.12, 0.025, 0.025, 0.45, M('alu'), st)
    for s in (-1, 1): box('foil', s * 0.21, RAIL_Y + 0.0305, z - 0.12, 0.30, 0.001, 0.45, M('steel'), st)
    box('foil', 0, RAIL_Y + 0.0305, z - 0.21, 0.12, 0.001, 0.27, M('steel'), st)
    box('foil', 0, RAIL_Y + 0.0305, z + 0.08, 0.12, 0.001, 0.05, M('steel'), st)
    # two squeegee blades on their head, driven front to back
    sq = empty('squeegee', 0, RAIL_Y + 0.032, z, g)
    box('head', 0, RAIL_Y + 0.17, z, 0.42, 0.06, 0.09, M('blackAnod'), sq, bevel=0.004)
    for s in (-1, 1):
        box('blade_h', 0, RAIL_Y + 0.11, z + s * 0.028, 0.36, 0.07, 0.016, M('alu'), sq)
        box('blade', 0, RAIL_Y + 0.057, z + s * 0.020, 0.34, 0.048, 0.002, M('steel'), sq)
    # the bead of paste rolls before the blades
    pb = empty('paste', 0, RAIL_Y + 0.036, z + 0.045, sq)
    tube('bead', (-0.12, RAIL_Y + 0.038, z + 0.045), (0.12, RAIL_Y + 0.038, z + 0.045), 0.007, m=M('alu'), parent=pb, seg=12)
    shutter(g, W, 0.86, 1.20, H, D, 1.2)
    empty('mark_paste', 0, RAIL_Y + 0.06, z + 0.07, g)
    box('fascia', 0, 0.79, D / 2 - 0.012, W - 0.08, 0.13, 0.024, M('offWhite'), g)
    console(g, 0.78, 1.10, D / 2 + 0.045); estop(g, -0.88, 0.79, D / 2 + 0.006)
    tower(g, 0.92, H - 0.004, -0.60); empty('mark_rail', 0, RAIL_Y, z, g)
    join_all(); export('smt-printer')

def placer():
    g = begin(); W, D, H = 1.50, 1.81, 1.44; z = D / 2 - RAIL_BACK
    cabinet(g, W, D, 0.70, H - 0.004, z, recess=(0.50, 0.30))
    doors(g, W - 0.04, D / 2, 0.14, 0.47, 2)
    zb = -0.25
    box('back_top', 0, H - 0.013, (zb - D / 2) / 2, W - 0.08, 0.022, zb + D / 2, M('offWhite'), g)
    box('back', 0, (0.70 + H) / 2 - 0.01, -D / 2 + 0.012, W - 0.08, H - 0.72, 0.024, M('offWhite'), g)
    box('deck', 0, 0.71, -0.05, W - 0.08, 0.02, D - 0.12, M('anthracite'), g)
    for s in (-1, 1): box('band', s * (W / 2 + 0.001), H - 0.10, 0, 0.004, 0.05, D * 0.9, M('blue'), g)
    vents(g, W / 2 + 0.001, 0.22, -0.4, 0.5, 7, side=1); vents(g, -W / 2 - 0.001, 0.22, -0.4, 0.5, 7, side=1)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z)
    # the two fixed side beams (y), the cross beam (moves in z), the head (moves in x on it): its middle at the node
    for s in (-1, 1): box('ybeam', s * (W / 2 - 0.10), RAIL_Y + 0.27, z - 0.12, 0.08, 0.09, 0.95, M('alu'), g, bevel=0.004)
    b = empty('beam', 0, RAIL_Y + 0.24, z, g)
    box('xbeam', 0, RAIL_Y + 0.24, z - 0.09, W - 0.14, 0.08, 0.07, M('alu'), b, bevel=0.004)
    h = empty('head', 0, RAIL_Y + 0.24, z, b)
    box('case', 0, RAIL_Y + 0.225, z - 0.005, 0.17, 0.17, 0.10, M('blackAnod'), h, bevel=0.008)
    for i in range(8): tube('nozzle', (-0.063 + i * 0.018, RAIL_Y + 0.14, z), (-0.063 + i * 0.018, RAIL_Y + 0.055, z), 0.005, 0.0025, M('chrome'), h, seg=10)
    box('cam', 0.105, RAIL_Y + 0.17, z, 0.04, 0.10, 0.05, M('plasticDark'), h)
    # the feeder bank at the front: 20 tape feeders, their reels under them
    f = empty('feeders', 0, 0.85, D / 2 - 0.12, g)
    box('bank', 0, 0.80, D / 2 - 0.16, 1.20, 0.05, 0.28, M('anthracite'), f)
    for i in range(20):
        x = -0.532 + i * 0.056
        box('feeder', x, 0.875, D / 2 - 0.155, 0.018, 0.10, 0.27, M('lightGrey' if i % 5 else 'navy'), f)
        box('tape', x, 0.927, D / 2 - 0.20, 0.010, 0.002, 0.16, M('black'), f)
        if i == 10: continue      # (this one's reel is used up: he hangs a full one there, js/electronics.js elLoadReel)
        r = f
        tube('reel', (x - 0.007, 0.64, D / 2 - 0.085), (x + 0.007, 0.64, D / 2 - 0.085), 0.0875, m=M('white' if i % 3 else 'blue'), parent=r, seg=28)
        tube('hub', (x - 0.0085, 0.64, D / 2 - 0.085), (x + 0.0085, 0.64, D / 2 - 0.085), 0.030, m=M('plasticDark'), parent=r, seg=18)
    for s in (-1, 1): box('bankend', s * 0.64, 0.70, D / 2 - 0.13, 0.04, 0.42, 0.26, M('offWhite'), g, bevel=0.006)
    empty('mark_reel', -0.532 + 10 * 0.056, 0.72, D / 2 - 0.02, g)
    hood(g, W, 0.965, H, zb, D / 2, (0.95, 1.06, 1.33))
    console(g, 0.55, 1.12, D / 2 + 0.045); estop(g, -0.66, 0.90, D / 2 + 0.006)
    box('estop_post', -0.66, 0.90, D / 2 - 0.03, 0.05, 0.10, 0.06, M('offWhite'), g)
    tower(g, 0.62, H - 0.004, -0.75); empty('mark_rail', 0, RAIL_Y, z, g)
    join_all(); export('smt-placer')

def oven():
    g = begin(); W, D, H = 2.00, 1.40, 1.60; z = D / 2 - RAIL_BACK
    # the tunnel stands over the belt, the clamshell top lifts at the front
    cabinet(g, W, D, 0.80, 1.12, z)
    doors(g, W - 0.04, D / 2, 0.16, 0.76, 4)
    box('back', 0, 0.98, -D / 2 + 0.03, W - 0.08, 0.36, 0.06, M('offWhite'), g)
    box('front', 0, 0.955, D / 2 - 0.012, W - 0.08, 0.31, 0.024, M('offWhite'), g)
    box('lower', 0, 0.83, 0, W - 0.08, 0.05, D - 0.08, M('steel'), g)
    rails(g, -W / 2 - 0.01, W / 2 + 0.01, z)
    # five heated zones and one that cools: heater plates under the belt, blowers in the top; a slit of a window shows the glow
    for i in range(6):
        x = -0.80 + i * 0.32
        n = empty('zone_%d' % i, x, 0.89, z, g)
        box('plate', x, 0.89, z, 0.27, 0.02, 0.34, M('g_hot'), n)
        box('glass', x, 1.045, D / 2 + 0.0005, 0.20, 0.035, 0.004, M('g_hot'), n)
        box('label', x, 0.985, D / 2 + 0.001, 0.10, 0.02, 0.002, M('plasticDark'), g)
    l = empty('hood', 0, 1.13, -D / 2 + 0.10, g)
    box('shell', 0, 1.275, 0.0, W, 0.29, D - 0.03, M('offWhite'), l, bevel=0.05)
    box('band', 0, 1.20, D / 2 - 0.012, W - 0.12, 0.035, 0.006, M('red'), l)
    for i in range(6): tube('blower', (-0.80 + i * 0.32, 1.415, 0.05), (-0.80 + i * 0.32, 1.47, 0.05), 0.075, m=M('anthracite'), parent=l, seg=22)
    box('grip', 0, 1.16, D / 2 + 0.012, 0.5, 0.022, 0.018, M('plasticDark'), l, bevel=0.005)
    empty('mark_handle', 0, 1.16, D / 2 + 0.02, l)
    for x in (-0.75, 0.75):
        tube('stack', (x, 1.40, -0.40), (x, H, -0.40), 0.065, m=M('steel'), parent=g, seg=22)
        tube('collar', (x, H - 0.03, -0.40), (x, H, -0.40), 0.078, m=M('steel'), parent=g, seg=22)
    vents(g, W / 2 + 0.001, 0.25, -0.2, 0.5, 6, side=1); vents(g, -W / 2 - 0.001, 0.25, -0.2, 0.5, 6, side=1)
    console(g, -0.70, 1.12, D / 2 + 0.045); estop(g, 0.92, 0.90, D / 2 + 0.006)
    tower(g, 0.90, 1.42, -0.15); empty('mark_rail', 0, RAIL_Y, z, g)
    join_all(); export('smt-oven')

def conveyors():
    reset()
    for name, L in (('c500', 0.49), ('c280', 0.27), ('feed', 0.36), ('exit', 0.34)):
        g = empty(name, 0, 0, 0); n = L / 2
        rails(g, -n, n, 0)
        for s in (-1, 1):
            box('side', 0, RAIL_Y - 0.075, s * 0.085, L, 0.07, 0.012, M('lightGrey'), g, bevel=0.002)
            box('post', 0, 0.45, s * 0.085, 0.04, 0.84, 0.03, M('alu'), g)
        box('foot', 0, 0.03, 0, min(0.26, L), 0.03, 0.24, M('anthracite'), g, bevel=0.004)
        for sx in (-1, 1):
            for sz in (-1, 1): tube('glide', (sx * 0.10, 0, sz * 0.10), (sx * 0.10, 0.02, sz * 0.10), 0.018, m=M('rubber'), parent=g, seg=12)
        box('motor', 0, 0.80, 0, 0.09, 0.08, 0.12, M('blackAnod'), g, bevel=0.004)
        if L > 0.4: box('box', 0, 0.58, 0.115, 0.14, 0.12, 0.05, M('plasticDark'), g, bevel=0.004)
        empty('mark_' + name, 0, RAIL_Y, 0, g)
    join_all(); export('smt-conveyor')

def stand(g, W, D, top):
    for sx in (-1, 1):
        for sz in (-1, 1):
            box('leg', sx * (W / 2 - 0.03), (top - 0.035) / 2 + 0.01, sz * (D / 2 - 0.03), 0.045, top - 0.055, 0.045, M('lightGrey'), g)
            tube('glide', (sx * (W / 2 - 0.03), 0, sz * (D / 2 - 0.03)), (sx * (W / 2 - 0.03), 0.02, sz * (D / 2 - 0.03)), 0.024, m=M('rubber'), parent=g, seg=14)
        box('rail', sx * (W / 2 - 0.03), 0.18, 0, 0.035, 0.035, D - 0.10, M('lightGrey'), g)
    box('standtop', 0, top - 0.0175, 0, W, 0.035, D, M('lightGrey'), g, bevel=0.003)
    box('shelf', 0, 0.205, 0, W - 0.09, 0.018, D - 0.06, M('lightGrey'), g)

def mill():
    g = begin(); W, D, h = 0.68, 0.80, 0.56; T = 0.74; H = T + h; F = D / 2
    stand(g, W, D, T)
    box('vac', 0.0, 0.37, 0.0, 0.34, 0.31, 0.42, M('anthracite'), g, bevel=0.02)          # the chip extraction under it
    tube('hose', (0.0, 0.52, -0.22), (0.18, T + 0.12, -F + 0.02), 0.022, m=M('rubber'), parent=g, seg=14)
    box('tub', 0, T + 0.10, 0, W, 0.20, D, M('lightGrey'), g, bevel=0.012)
    box('bed', 0, T + 0.205, 0.08, 0.46, 0.012, 0.42, M('alu'), g)
    box('backbox', 0, T + 0.36, -F + 0.10, W - 0.02, 0.38, 0.20, M('lightGrey'), g, bevel=0.012)
    bed = T + 0.211
    ga = empty('gantry', 0, bed, 0.22, g)
    box('bridge', 0, bed + 0.17, 0.20, W - 0.14, 0.07, 0.06, M('alu'), ga, bevel=0.004)
    for s in (-1, 1): box('leg', s * (W / 2 - 0.085), bed + 0.075, 0.20, 0.025, 0.15, 0.06, M('blackAnod'), ga)
    hd = empty('head', 0, bed, 0.22, ga)
    box('case', 0, bed + 0.14, 0.265, 0.09, 0.15, 0.07, M('blackAnod'), hd, bevel=0.005)
    tube('spindle', (0, bed + 0.07, 0.22), (0, bed + 0.035, 0.22), 0.014, m=M('chrome'), parent=hd, seg=16)
    tube('bit', (0, bed + 0.035, 0.22), (0, bed + 0.006, 0.22), 0.0016, 0.0005, M('steel'), hd, seg=8)
    # ten bits in their holder
    for i in range(10): tube('toolbit', (-0.18 + i * 0.026, T + 0.21, -0.145), (-0.18 + i * 0.026, T + 0.235, -0.145), 0.004, m=M('steel' if i % 2 else 'red'), parent=g, seg=8)
    # the acoustic hood: hinged at the back, its front reaches down to the tub
    hz, hy = -F + 0.20, H - 0.006
    l = empty('hood', 0, hy, hz, g); w = W
    box('top', 0, hy - 0.006, (hz + F) / 2, w, 0.024, F - hz, M('lightGrey'), l, bevel=0.004)
    for s in (-1, 1): box('side', s * (w / 2 - 0.006), (hy + T + 0.205) / 2, (hz + F) / 2, 0.012, hy - T - 0.205, F - hz, M('lightGrey'), l)
    box('front_lo', 0, T + 0.235, F - 0.006, w - 0.02, 0.06, 0.012, M('lightGrey'), l)
    box('window', 0, (T + 0.265 + hy - 0.018) / 2, F - 0.006, w - 0.02, hy - 0.018 - T - 0.265, 0.008, M('smoked'), l)
    box('grip', 0, T + 0.235, F + 0.010, 0.22, 0.018, 0.020, M('plasticDark'), l, bevel=0.004)
    empty('mark_handle', 0, T + 0.235, F + 0.02, l)
    empty('mark_bed', 0, bed, 0.22, g)
    tube('lamp', (0.27, T + 0.12, F), (0.27, T + 0.12, F + 0.004), 0.009, m=M('lampGreen'), parent=g, seg=14)
    box('plate', -0.22, T + 0.12, F + 0.001, 0.12, 0.03, 0.002, M('navy'), g)
    join_all(); export('smt-mill')

def laser():
    g = begin(); W, D, h = 0.973, 0.765, 0.457; T = 0.743; H = T + h; F = D / 2
    stand(g, W, D, T)
    box('extract', -0.12, 0.385, 0, 0.46, 0.34, 0.46, M('anthracite'), g, bevel=0.01)      # the fume filter on the shelf
    vents(g, -0.12, 0.30, 0.232, 0.34, 5)
    tube('duct', (-0.30, 0.50, -0.24), (-0.30, T + 0.10, -F - 0.0), 0.05, m=M('steel'), parent=g, seg=18)
    bed = T + 0.225
    for s in (-1, 1): box('cheek', s * (W / 2 - 0.05), T + 0.165, 0, 0.10, 0.33, D, M('lightGrey'), g, bevel=0.012)
    box('front', 0, T + 0.115, F - 0.012, W - 0.18, 0.23, 0.024, M('lightGrey'), g, bevel=0.003)
    box('back', 0, T + 0.22, -F + 0.06, W - 0.02, 0.44, 0.12, M('lightGrey'), g, bevel=0.012)
    box('band', 0, T + 0.17, F + 0.0015, W - 0.22, 0.02, 0.003, M('red'), g)
    box('tray', 0, bed - 0.02, 0.04, W - 0.20, 0.02, D - 0.20, M('blackAnod'), g)
    # the honeycomb bed: slats both ways
    for i in range(15): box('slat', -0.35 + i * 0.05, bed - 0.006, 0.05, 0.0015, 0.012, 0.50, M('alu'), g)
    for i in range(11): box('slat', 0, bed - 0.006, -0.20 + i * 0.05, 0.72, 0.012, 0.0015, M('alu'), g)
    # the bridge moves in x here, the head along it in z (the game's axes)
    ga = empty('gantry', 0, bed, 0.22, g)
    box('bridge', 0, bed + 0.055, 0.04, 0.045, 0.035, 0.54, M('alu'), ga)
    hd = empty('head', 0, bed, 0.22, ga)
    box('case', 0, bed + 0.062, 0.22, 0.055, 0.060, 0.050, M('blackAnod'), hd, bevel=0.004)
    tube('cone', (0, bed + 0.034, 0.22), (0, bed + 0.012, 0.22), 0.013, 0.004, M('copper'), hd, seg=16)
    bm_ = empty('beam', 0, bed + 0.006, 0.22, hd); tube('dot', (0, bed + 0.004, 0.22), (0, bed + 0.012, 0.22), 0.003, m=M('g_laser'), parent=bm_, seg=10)
    hz, hy = -F + 0.12, H - 0.012
    l = empty('lid', 0, hy, hz, g); w = W - 0.21
    for s in (-1, 1): box('frame', s * (w / 2 - 0.02), hy, (hz + F) / 2, 0.04, 0.024, F - hz, M('lightGrey'), l, bevel=0.003)
    for zz in (hz + 0.02, F - 0.02): box('frame', 0, hy, zz, w - 0.08, 0.024, 0.04, M('lightGrey'), l)
    box('window', 0, hy, (hz + F) / 2, w - 0.08, 0.006, F - hz - 0.08, M('amberGlass'), l)
    box('apron', 0, (hy + bed + 0.012) / 2, F - 0.008, w, hy - bed - 0.012, 0.012, M('smoked'), l)
    box('grip', 0, hy - 0.02, F + 0.010, 0.26, 0.018, 0.020, M('plasticDark'), l, bevel=0.004)
    empty('mark_handle', 0, hy - 0.02, F + 0.02, l)
    box('panel', W / 2 - 0.05, T + 0.332, 0.18, 0.075, 0.006, 0.22, M('plasticDark'), g)
    box('scr', W / 2 - 0.05, T + 0.3355, 0.23, 0.055, 0.002, 0.09, M('screen'), g)
    tube('start', (W / 2 - 0.05, T + 0.333, 0.14), (W / 2 - 0.05, T + 0.343, 0.14), 0.011, m=M('green'), parent=g, seg=16)
    empty('mark_panel', W / 2 - 0.05, T + 0.345, 0.16, g); empty('mark_bed', 0, bed, 0.22, g)
    join_all(); export('smt-laser')

def aoi():
    g = begin(); W, D, h = 0.975, 1.20, 0.595; T = 0.80; H = T + h; F = D / 2
    stand(g, W, D, T)
    box('pc', 0.28, 0.42, 0.1, 0.19, 0.41, 0.42, M('black'), g, bevel=0.006)
    box('base', 0, T + 0.06, 0, W, 0.12, D, M('offWhite'), g, bevel=0.012)
    for s in (-1, 1): box('side', s * (W / 2 - 0.02), T + 0.34, 0, 0.04, 0.45, D - 0.04, M('offWhite'), g, bevel=0.006)
    box('back', 0, T + 0.34, -F + 0.04, W - 0.08, 0.45, 0.05, M('offWhite'), g)
    box('top', 0, H - 0.0175, 0, W, 0.035, D - 0.02, M('offWhite'), g, bevel=0.01)
    box('brow', 0, T + 0.505, F - 0.045, W - 0.08, 0.11, 0.024, M('offWhite'), g)
    box('band', 0, H - 0.030, F - 0.009, W - 0.10, 0.02, 0.003, M('teal'), g)
    # the front window slides straight up before the brow; the board table inside slides out to him in z
    dy = T + 0.45
    l = empty('door', 0, dy, F - 0.022, g)
    box('pane', 0, (dy + T + 0.13) / 2, F - 0.022, W - 0.10, dy - T - 0.13, 0.010, M('smoked'), l)
    box('grip', 0, T + 0.16, F - 0.004, 0.26, 0.020, 0.024, M('plasticDark'), l, bevel=0.004)
    empty('mark_handle', 0, T + 0.16, F + 0.008, l)
    y = T + 0.19
    for s in (-1, 1): box('slide', s * 0.22, T + 0.135, 0, 0.03, 0.03, D - 0.16, M('steel'), g)
    t = empty('table', 0, y, 0.0, g)
    box('carriage', 0, T + 0.165, 0.0, 0.50, 0.03, 0.34, M('alu'), t, bevel=0.003)
    for s in (-1, 1): box('clamp', 0, y - 0.004, s * 0.038, 0.24, 0.016, 0.018, M('blackAnod'), t)
    empty('mark_board', 0, y + 0.004, 0.0, t)
    # the camera head on its cross beam, a ring of light round the lens and four side cameras
    box('xbeam', 0, T + 0.47, -0.03, W - 0.10, 0.06, 0.07, M('alu'), g)
    c = empty('cam', 0, T + 0.40, 0.03, g)
    box('body', 0, T + 0.46, 0.045, 0.10, 0.13, 0.07, M('blackAnod'), c, bevel=0.005)
    tube('lens', (0, T + 0.395, 0.045), (0, T + 0.345, 0.045), 0.026, m=M('plasticDark'), parent=c, seg=18)
    for a in range(4):
        x, zz = 0.075 * math.cos(math.pi / 4 + a * math.pi / 2), 0.045 + 0.075 * math.sin(math.pi / 4 + a * math.pi / 2)
        tube('sidecam', (x, T + 0.39, zz), (x * 0.8, T + 0.35, 0.045 + (zz - 0.045) * 0.8), 0.011, m=M('plasticDark'), parent=c, seg=10)
    r = empty('ring', 0, T + 0.335, 0.045, c); tube('glow', (0, T + 0.328, 0.045), (0, T + 0.340, 0.045), 0.058, m=M('g_laser'), parent=r, seg=26)
    empty('mark_rail', 0, y + 0.004, 0, g)
    join_all(); export('smt-aoi')

if '--only' in sys.argv: globals()[sys.argv[sys.argv.index('--only') + 1]]()
else:
    printer(); placer(); oven(); conveyors(); mill(); laser(); aoi()
