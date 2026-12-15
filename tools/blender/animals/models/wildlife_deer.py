# Kelo-1 — tools/blender/animals/models/wildlife_deer.py
# Original CC0 sculpted Okanagan mule deer (Odocoileus hemionus):
#   - Buck stands ~1.0 m at the withers, ~1.36 m nose-to-rump, standing on y = 0, facing +Z in Three.js metres.
#   - Articulated parts matching js/wildlife.js buildWildDeer():
#     Torso, Tail, Neck, Head, EarL, EarR, AntlersHard, AntlersVelvet,
#     UpperLegFL, LowerLegFL, UpperLegFR, LowerLegFR, UpperLegBL, LowerLegBL, UpperLegBR, LowerLegBR.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import animal_lib as al

def _antler_set(piv_ant, mat_ant, prefix):
    """True dichotomous forked mule-deer antlers (main beam splits into front & back forks, each forking again)."""
    ax, ay, az = piv_ant
    objs = []
    for sd in (1, -1):
        # Pedicle + sweeping main beam curving out, back, then upward
        objs.append(al.loft_tube([
            (ax + sd * 0.032, ay - 0.015, az - 0.005, 0.014, 0.014),
            (ax + sd * 0.075, ay + 0.060, az - 0.035, 0.013, 0.013),
            (ax + sd * 0.145, ay + 0.145, az - 0.065, 0.012, 0.012),
            (ax + sd * 0.185, ay + 0.215, az - 0.045, 0.010, 0.010),
        ], mat_ant, seg=7, name=f'{prefix}_beam_{sd}'))
        # Brow tine (small)
        objs.append(al.cone_pt(
            (ax + sd * 0.078, ay + 0.068, az - 0.032),
            (ax + sd * 0.090, ay + 0.125, az + 0.015),
            0.008, 0.002, mat_ant, seg=6))
        # Front dichotomous fork (G2 + G3)
        objs.append(al.loft_tube([
            (ax + sd * 0.145, ay + 0.145, az - 0.065, 0.010, 0.010),
            (ax + sd * 0.165, ay + 0.235, az + 0.005, 0.009, 0.009),
            (ax + sd * 0.150, ay + 0.340, az + 0.055, 0.003, 0.003),
        ], mat_ant, seg=6))
        objs.append(al.cone_pt(
            (ax + sd * 0.165, ay + 0.235, az + 0.005),
            (ax + sd * 0.225, ay + 0.315, az + 0.025),
            0.008, 0.002, mat_ant, seg=6))
        # Rear dichotomous fork (G4)
        objs.append(al.loft_tube([
            (ax + sd * 0.185, ay + 0.215, az - 0.045, 0.009, 0.009),
            (ax + sd * 0.215, ay + 0.295, az - 0.095, 0.007, 0.007),
            (ax + sd * 0.210, ay + 0.370, az - 0.085, 0.002, 0.002),
        ], mat_ant, seg=6))
        objs.append(al.cone_pt(
            (ax + sd * 0.215, ay + 0.295, az - 0.095),
            (ax + sd * 0.255, ay + 0.355, az - 0.145),
            0.007, 0.002, mat_ant, seg=6))
    return objs

def build_mule_deer():
    al.reset()
    U = 1.6  # js/wildlife.js WILD_UPM
    coat = al.mat('deer_coat', 0x8b7058, rough=0.88)
    coat_dk = al.mat('deer_dk', 0x5c4838, rough=0.88)
    coat_lt = al.mat('deer_lt', 0x9c8268, rough=0.88)
    belly = al.mat('deer_belly', 0xd8c9b2, rough=0.90)
    white = al.mat('deer_white', 0xf2ede4, rough=0.90)
    ear_in = al.mat('deer_ear_in', 0xd6b6a6, rough=0.85)
    nose_m = al.mat('deer_nose', 0x161413, rough=0.32)
    eye_m = al.mat('deer_eye', 0x0b0a09, rough=0.10)
    hoof_m = al.mat('deer_hoof', 0x262019, rough=0.48)
    ant_hard = al.mat('deer_antler_hard', 0xcbb89a, rough=0.58)
    ant_velv = al.mat('deer_antler_velvet', 0x6f5a46, rough=0.95)

    # Exact Three.js metre pivots matching js/wildlife.js buildWildDeer()
    piv_tail = (0.0, 1.42 / U, -0.82 / U)
    piv_neck = (0.0, 1.46 / U,  0.68 / U)
    piv_head = (0.0, (1.46 + 0.76) / U, (0.68 + 0.10) / U)
    piv_ear_l = ( 0.115 / U, piv_head[1] + 0.105 / U, piv_head[2] - 0.05 / U)
    piv_ear_r = (-0.115 / U, piv_head[1] + 0.105 / U, piv_head[2] - 0.05 / U)
    piv_ant = (0.0, piv_head[1] + 0.06 / U, piv_head[2])

    # --- Torso (lean athletic cervid barrel, deep chest, tucked flank, iconic white rump patch) ---
    torso = []
    torso.append(al.loft_tube([
        (0.0, 0.85, -0.50, 0.115, 0.135),   # rump
        (0.0, 0.87, -0.35, 0.175, 0.195),   # muscular pelvis / croup
        (0.0, 0.84, -0.10, 0.165, 0.185),   # tucked flank / waist
        (0.0, 0.83,  0.16, 0.190, 0.225),   # deep ribcage
        (0.0, 0.87,  0.34, 0.175, 0.215),   # high withers / chest
        (0.0, 0.90,  0.45, 0.125, 0.155),   # chest front / neck base
    ], coat, seg=16, name='deer_torso'))
    # Pale cream belly & brisket underside
    torso.append(al.loft_tube([
        (0.0, 0.69, -0.22, 0.105, 0.068),
        (0.0, 0.65,  0.10, 0.125, 0.078),
        (0.0, 0.70,  0.34, 0.105, 0.072),
    ], belly, seg=10))
    # Bright white mule-deer rump patch
    torso.append(al.ellipsoid((0.0, 0.85, -0.475), (0.145, 0.155, 0.075), white, seg=10, rings=6))
    # Muscular upper thighs & shoulder blades
    for sx in (1, -1):
        torso.append(al.ellipsoid((sx * 0.105, 0.80, -0.35), (0.088, 0.165, 0.155), coat, seg=10, rings=6))
        torso.append(al.ellipsoid((sx * 0.105, 0.81,  0.32), (0.075, 0.145, 0.120), coat, seg=10, rings=6))

    # --- Rope-like white tail with signature black tip ---
    tx, ty, tz = piv_tail
    tail = [
        al.loft_tube([
            (tx, ty + 0.00, tz + 0.00,  0.034, 0.034),
            (tx, ty - 0.06, tz - 0.030, 0.028, 0.028),
            (tx, ty - 0.12, tz - 0.055, 0.022, 0.022),
        ], white, seg=8),
        al.ellipsoid((tx, ty - 0.145, tz - 0.065), (0.025, 0.038, 0.025), nose_m, seg=8, rings=5),
    ]

    # --- Graceful arched neck with flush white throat patch ---
    nx, ny, nz = piv_neck
    neck = [
        al.loft_tube([
            (nx, ny - 0.04, nz - 0.05, 0.120, 0.138),
            (nx, ny + 0.16, nz + 0.00, 0.098, 0.112),
            (nx, ny + 0.34, nz + 0.035, 0.080, 0.090),
            (nx, ny + 0.48, nz + 0.060, 0.068, 0.076),
        ], coat, seg=14),
        # White throat bib seated cleanly over front of neck (no z-fighting)
        al.loft_tube([
            (nx, ny + 0.15, nz + 0.092, 0.048, 0.026),
            (nx, ny + 0.32, nz + 0.108, 0.042, 0.024),
            (nx, ny + 0.44, nz + 0.114, 0.036, 0.022),
        ], white, seg=10),
    ]

    # --- Sculpted cervid head: tapered muzzle, flush dark forehead V, white chin, black nose, expressive eyes ---
    hx, hy, hz = piv_head
    head = [
        al.loft_tube([
            (hx, hy + 0.01,  hz - 0.075, 0.070, 0.075),   # occiput
            (hx, hy + 0.015, hz + 0.015, 0.088, 0.092),   # skull / brow
            (hx, hy - 0.012, hz + 0.115, 0.056, 0.058),   # bridge
            (hx, hy - 0.028, hz + 0.215, 0.038, 0.040),   # muzzle end
        ], coat_lt, seg=14),
        # Subtle dark forehead marking flush with brow
        al.ellipsoid((hx, hy + 0.054, hz + 0.065), (0.040, 0.016, 0.050), coat_dk, seg=8, rings=5),
        # White muzzle ring & chin
        al.ellipsoid((hx, hy - 0.048, hz + 0.162), (0.035, 0.022, 0.062), white, seg=8, rings=5),
        # Black wet nose
        al.ellipsoid((hx, hy - 0.026, hz + 0.236), (0.028, 0.024, 0.022), nose_m, seg=8, rings=6),
    ]
    for sx in (1, -1):
        head.append(al.ellipsoid((hx + sx * 0.072, hy + 0.030, hz + 0.062), (0.020, 0.021, 0.020), eye_m, seg=8, rings=6))

    # --- Large cupped mule-deer ears ---
    ear_l = al.ear_cup(piv_ear_l,  1, 0.185, 0.052, 0.014, 0.85, coat_lt, ear_in, name='deer_earL')
    ear_r = al.ear_cup(piv_ear_r, -1, 0.185, 0.052, 0.014, 0.85, coat_lt, ear_in, name='deer_earR')

    # --- Hard bone & seasonal velvet forked antlers ---
    ant_h = _antler_set(piv_ant, ant_hard, 'hard')
    ant_v = _antler_set(piv_ant, ant_velv, 'velvet')

    parts = {
        'Torso': ((0.0, 0.0, 0.0), torso),
        'Tail': (piv_tail, tail),
        'Neck': (piv_neck, neck),
        'Head': (piv_head, head),
        'EarL': (piv_ear_l, ear_l),
        'EarR': (piv_ear_r, ear_r),
        'AntlersHard': (piv_ant, ant_h),
        'AntlersVelvet': (piv_ant, ant_v),
    }

    # --- Four two-segment slender deer legs (upper hip->knee + lower knee->cloven hoof on y = 0) ---
    leg_defs = [
        ('FL',  0.17 / U, 1.12 / U,  0.52 / U, 0.56 / U, True),
        ('FR', -0.17 / U, 1.12 / U,  0.52 / U, 0.56 / U, True),
        ('BL',  0.16 / U, 1.15 / U, -0.56 / U, 0.60 / U, False),
        ('BR', -0.16 / U, 1.15 / U, -0.56 / U, 0.60 / U, False),
    ]
    for code, lx, ly, lz, ulen, is_front in leg_defs:
        ky = ly - ulen
        # Upper leg (hip -> knee/hock)
        upper = [
            al.loft_tube([
                (lx, ly + 0.02,        lz, 0.052 if is_front else 0.068, 0.058 if is_front else 0.075),
                (lx, ly - ulen * 0.50, lz, 0.036 if is_front else 0.044, 0.040 if is_front else 0.048),
                (lx, ky,               lz, 0.028, 0.030),
            ], coat, seg=10),
            al.ellipsoid((lx, ky, lz), (0.030, 0.032, 0.032), coat_lt, seg=8, rings=5),
        ]
        # Lower leg (knee -> slender cannon -> fetlock -> cloven dark hoof on y = 0)
        lower = [
            al.loft_tube([
                (lx, ky,        lz,         0.026, 0.028),
                (lx, ky * 0.50, lz,         0.020, 0.022),
                (lx, 0.060,     lz + 0.004, 0.022, 0.024),   # fetlock
            ], coat_lt, seg=10),
            al.loft_tube([
                (lx, 0.055, lz + 0.004, 0.022, 0.024),
                (lx, 0.004, lz + 0.014, 0.027, 0.032),       # cloven hoof
            ], hoof_m, seg=10),
        ]
        parts['UpperLeg' + code] = ((lx, ly, lz), upper)
        parts['LowerLeg' + code] = ((lx, ky, lz), lower)

    al.export_parts('mule-deer', parts, cam_dir=(1.15, -1.25, 0.45))

if __name__ == '__main__':
    build_mule_deer()
