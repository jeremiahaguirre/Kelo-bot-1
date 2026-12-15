# Kelo-1 — tools/blender/animals/models/wildlife_birds.py
# Original CC0 sculpted Okanagan wildlife birds matching js/wildlife.js:
#   - songbird-robin.glb:      American robin (0.25 m long, 0.36 m wingspan)
#   - songbird-chickadee.glb:  Black-capped chickadee (0.135 m long, 0.19 m wingspan)
#   - songbird-jay.glb:        Steller's jay with swept crest (0.32 m long, 0.46 m wingspan)
#   - songbird-meadowlark.glb: Western meadowlark with yellow breast & black V-bib (0.22 m long, 0.40 m wingspan)
#   - red-tailed-hawk.glb:     Red-tailed hawk (0.55 m long, 1.25 m wingspan, slotted soaring primaries)
# Facing +Z in Three.js metres, standing on y = 0 (songbirds), articulated Body, Legs, Head, WingL, WingR.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import animal_lib as al

# js/wildlife.js WILD_BIRD_MODEL = { length: 0.529, pivot: 0.068, reach: 0.385 }
# Every songbird is exported in real metres at its exact sp.lengthM, with wing reach matched to
# WILD_BIRD_MODEL.reach * (lengthM / 0.529) so js/wildlife.js's existing b.ws scale produces exact sp.spanM!
SONGBIRDS = [
    dict(file='songbird-robin',      back=0x5d5752, belly=0xd8662a, head=0x2a2523, beak=0xe3b23c, lengthM=0.25,  spanM=0.36, crest=False, bib=False, cheek=None),
    dict(file='songbird-chickadee',  back=0x8e9295, belly=0xefe8da, head=0x151515, beak=0x2a2a2a, lengthM=0.135, spanM=0.19, crest=False, bib=False, cheek=0xffffff),
    dict(file='songbird-jay',        back=0x1f4f9e, belly=0x2f63b8, head=0x1b1c26, beak=0x141414, lengthM=0.32,  spanM=0.46, crest=True,  bib=False, cheek=None),
    dict(file='songbird-meadowlark', back=0x8a6b40, belly=0xf1c418, head=0x6a5434, beak=0x9b9384, lengthM=0.22,  spanM=0.40, crest=False, bib=True,  cheek=None),
]

def build_songbird(sp):
    al.reset()
    k = sp['lengthM'] / 0.529  # metres per WILD_BIRD_MODEL unit
    m_back = al.mat(sp['file'] + '_back', sp['back'], rough=0.86)
    m_belly = al.mat(sp['file'] + '_belly', sp['belly'], rough=0.86)
    m_head = al.mat(sp['file'] + '_head', sp['head'], rough=0.84)
    m_beak = al.mat(sp['file'] + '_beak', sp['beak'], rough=0.42)
    m_leg = al.mat(sp['file'] + '_leg', 0x5a4636, rough=0.68)
    m_eye = al.mat(sp['file'] + '_eye', 0x0a0a0a, rough=0.10)
    m_ring = al.mat(sp['file'] + '_ring', 0xeceee8, rough=0.55)
    m_bib = al.mat(sp['file'] + '_bib', 0x121212, rough=0.86) if sp['bib'] else None
    m_cheek = al.mat(sp['file'] + '_cheek', sp['cheek'], rough=0.88) if sp['cheek'] else None

    piv_head = (0.0, 0.205 * k, 0.105 * k)
    piv_wl = ( 0.068 * k, 0.195 * k, 0.035 * k)
    piv_wr = (-0.068 * k, 0.195 * k, 0.035 * k)

    # --- Streamlined avian torso & layered fanned tail ---
    body = []
    body.append(al.loft_tube([
        (0.0, 0.155 * k, -0.155 * k, 0.032 * k, 0.028 * k),  # tail root
        (0.0, 0.158 * k, -0.075 * k, 0.068 * k, 0.064 * k),  # rear torso
        (0.0, 0.165 * k,  0.005 * k, 0.084 * k, 0.080 * k),  # full body
        (0.0, 0.172 * k,  0.082 * k, 0.070 * k, 0.070 * k),  # plump chest
        (0.0, 0.195 * k,  0.115 * k, 0.042 * k, 0.042 * k),  # neck base
    ], m_back, seg=12))
    # Colored breast / belly plumage
    body.append(al.loft_tube([
        (0.0, 0.125 * k, -0.040 * k, 0.058 * k, 0.042 * k),
        (0.0, 0.130 * k,  0.042 * k, 0.074 * k, 0.056 * k),
        (0.0, 0.156 * k,  0.100 * k, 0.056 * k, 0.046 * k),
    ], m_belly, seg=12))
    # Western meadowlark signature black V-collar bib
    if m_bib is not None:
        body.append(al.ellipsoid((0.0, 0.160 * k, 0.116 * k), (0.044 * k, 0.022 * k, 0.020 * k), m_bib, seg=8, rings=5))
        for sx in (1, -1):
            body.append(al.ellipsoid((sx * 0.036 * k, 0.172 * k, 0.106 * k), (0.024 * k, 0.016 * k, 0.016 * k), m_bib, rot=(0, 0, sx * 0.45), seg=6, rings=4))
    # Layered fanned tail feathers (5 feathers)
    for ang_y, dz_off, m_t in ((0.0, 0.0, m_back), (0.14, 0.005, m_head), (-0.14, 0.005, m_head), (0.26, 0.015, m_head), (-0.26, 0.015, m_head)):
        body.append(al.ellipsoid(
            (math.sin(ang_y) * 0.075 * k, 0.152 * k, (-0.235 + dz_off) * k),
            (0.022 * k, 0.006 * k, 0.100 * k), m_t, rot=(-0.18, ang_y, 0.0), seg=8, rings=4))

    # --- Slender tarsus legs & perching toes standing on y = 0 (hidden during flight) ---
    legs = []
    for sx in (-1, 1):
        lx = sx * 0.026 * k
        legs.append(al.cone_pt((lx, 0.105 * k, 0.0), (lx, 0.006 * k, 0.004 * k), 0.007 * k, 0.005 * k, m_leg, seg=6))
        # 3 forward toes + 1 rear hallux resting flat at y = 0.005 * k
        legs.append(al.cone_pt((lx, 0.006 * k, 0.004 * k), (lx, 0.005 * k, 0.046 * k), 0.0045 * k, 0.002 * k, m_leg, seg=5))
        legs.append(al.cone_pt((lx, 0.006 * k, 0.004 * k), (lx + 0.016 * k, 0.005 * k, 0.036 * k), 0.004 * k, 0.002 * k, m_leg, seg=5))
        legs.append(al.cone_pt((lx, 0.006 * k, 0.004 * k), (lx - 0.016 * k, 0.005 * k, 0.036 * k), 0.004 * k, 0.002 * k, m_leg, seg=5))
        legs.append(al.cone_pt((lx, 0.006 * k, 0.004 * k), (lx, 0.005 * k, -0.026 * k), 0.004 * k, 0.002 * k, m_leg, seg=5))

    # --- Sculpted avian head, crisp two-part beak, eye rings, cheek/crest ---
    hx, hy, hz = piv_head
    head = [
        al.ellipsoid((hx, hy + 0.022 * k, hz + 0.018 * k), (0.052 * k, 0.050 * k, 0.058 * k), m_head, seg=12, rings=7),
        # Upper & lower sharp songbird beak
        al.cone_pt((hx, hy + 0.020 * k, hz + 0.068 * k), (hx, hy + 0.015 * k, hz + 0.132 * k), 0.015 * k, 0.002 * k, m_beak, seg=7),
        al.cone_pt((hx, hy + 0.010 * k, hz + 0.066 * k), (hx, hy + 0.012 * k, hz + 0.120 * k), 0.011 * k, 0.002 * k, m_beak, seg=6),
    ]
    for sx in (1, -1):
        head.append(al.ellipsoid((hx + sx * 0.043 * k, hy + 0.034 * k, hz + 0.040 * k), (0.009 * k, 0.013 * k, 0.013 * k), m_ring, seg=8, rings=5))
        head.append(al.ellipsoid((hx + sx * 0.047 * k, hy + 0.034 * k, hz + 0.043 * k), (0.009 * k, 0.010 * k, 0.010 * k), m_eye, seg=8, rings=5))
        if m_cheek is not None:
            head.append(al.ellipsoid((hx + sx * 0.034 * k, hy + 0.004 * k, hz + 0.020 * k), (0.020 * k, 0.020 * k, 0.030 * k), m_cheek, seg=8, rings=5))
    if sp['crest']:
        # Steller's jay swept pointed crest
        head.append(al.loft_tube([
            (hx, hy + 0.058 * k, hz + 0.008 * k, 0.026 * k, 0.030 * k),
            (hx, hy + 0.098 * k, hz - 0.022 * k, 0.018 * k, 0.024 * k),
            (hx, hy + 0.136 * k, hz - 0.058 * k, 0.005 * k, 0.006 * k),
        ], m_head, seg=8))

    # --- Cambered airfoil wings extending to exact WILD_BIRD_MODEL.reach * k (= 0.385 * k) ---
    def make_wing(side, piv):
        px, py, pz = piv
        s = side
        # Airfoil ribs from shoulder (0) -> wrist (0.45) -> primaries -> swept tip (0.385 * k)
        ribs = [
            (px + s * 0.000 * k, py,              pz + 0.055 * k, pz - 0.085 * k, 0.014 * k, 0.012 * k),
            (px + s * 0.120 * k, py + 0.012 * k,  pz + 0.048 * k, pz - 0.095 * k, 0.012 * k, 0.014 * k),
            (px + s * 0.240 * k, py + 0.008 * k,  pz + 0.025 * k, pz - 0.100 * k, 0.008 * k, 0.009 * k),
            (px + s * 0.335 * k, py - 0.002 * k,  pz - 0.015 * k, pz - 0.105 * k, 0.005 * k, 0.004 * k),
            (px + s * 0.385 * k, py - 0.008 * k,  pz - 0.068 * k, pz - 0.098 * k, 0.003 * k, 0.001 * k),
        ]
        # Inner covert wing + darker outer primary wing
        w_in = al.wing_airfoil(ribs[:3], m_back, name=f'wing_in_{s}')
        w_out = al.wing_airfoil(ribs[2:], m_head, name=f'wing_out_{s}')
        return [w_in, w_out]

    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'Legs': ((0.0, 0.0, 0.0), legs),
        'Head': (piv_head, head),
        'WingL': (piv_wl, make_wing(1, piv_wl)),
        'WingR': (piv_wr, make_wing(-1, piv_wr)),
    }
    al.export_parts(sp['file'], parts, cam_dir=(1.1, -1.25, 0.65))

def build_red_tailed_hawk():
    al.reset()
    # Red-tailed hawk (Buteo jamaicensis): 0.55 m long, 1.25 m soaring wingspan
    # Matches js/wildlife.js buildWildHawks(): wingL at (-0.04/1.6, 0.03/1.6, 0.04/1.6) extending -X,
    # wingR at (+0.04/1.6, 0.03/1.6, 0.04/1.6) extending +X!
    U = 1.6
    brown = al.mat('hawk_brown', 0x5c3d28, rough=0.84)
    dark = al.mat('hawk_dark', 0x3a2618, rough=0.86)
    pale = al.mat('hawk_pale', 0xe8dcc8, rough=0.88)
    rufous = al.mat('hawk_rufous', 0xa44026, rough=0.84)
    beak_m = al.mat('hawk_beak', 0xe0b238, rough=0.40)
    tip_m = al.mat('hawk_beaktip', 0x24201c, rough=0.35)
    eye_m = al.mat('hawk_eye', 0x120e0a, rough=0.10)

    piv_wl = (-0.04 / U, 0.03 / U, 0.04 / U)
    piv_wr = ( 0.04 / U, 0.03 / U, 0.04 / U)

    # --- Broad-chested raptor torso, streaked pale belly, fierce hooked beak, fanned brick-red tail ---
    body = [
        al.loft_tube([
            (0.0,  0.005, -0.175, 0.045, 0.032),  # tail root
            (0.0,  0.005, -0.060, 0.078, 0.062),  # torso
            (0.0,  0.008,  0.065, 0.088, 0.072),  # broad raptor chest
            (0.0,  0.018,  0.160, 0.056, 0.052),  # neck
            (0.0,  0.022,  0.225, 0.052, 0.048),  # skull
        ], brown, seg=12),
        # Pale underside & belly band
        al.loft_tube([
            (0.0, -0.032, -0.055, 0.060, 0.030),
            (0.0, -0.038,  0.065, 0.072, 0.038),
            (0.0, -0.018,  0.150, 0.045, 0.025),
        ], pale, seg=10),
        # Hooked raptor beak: yellow cere + curved dark hook
        al.cone_pt((0.0, 0.020, 0.268), (0.0, 0.016, 0.300), 0.020, 0.011, beak_m, seg=7),
        al.cone_pt((0.0, 0.016, 0.296), (0.0, -0.004, 0.320), 0.011, 0.002, tip_m, seg=6),
    ]
    for sx in (1, -1):
        body.append(al.ellipsoid((sx * 0.042, 0.032, 0.242), (0.011, 0.011, 0.011), eye_m, seg=6, rings=5))
    # Signature fanned brick-red rufous tail (7 overlapping feathers)
    for i in range(-3, 4):
        ang = i * 0.14
        body.append(al.ellipsoid(
            (math.sin(ang) * 0.105, 0.010, -0.265 + abs(i) * 0.008),
            (0.036, 0.006, 0.120), rufous, rot=(0.04, ang, 0.0), seg=8, rings=4))

    # --- Broad soaring Buteo wings (each ~0.60 m span, total 1.25 m) with slotted wingtip primaries ---
    def make_hawk_wing(side, piv):
        # side = -1 for wingL (-X), +1 for wingR (+X)
        px, py, pz = piv
        s = side
        ribs = [
            (px + s * 0.00, py,         pz + 0.115, pz - 0.125, 0.020, 0.022),
            (px + s * 0.18, py + 0.018, pz + 0.120, pz - 0.135, 0.018, 0.024),
            (px + s * 0.36, py + 0.024, pz + 0.105, pz - 0.130, 0.014, 0.018),
            (px + s * 0.50, py + 0.022, pz + 0.065, pz - 0.110, 0.009, 0.010),
        ]
        objs = [
            al.wing_airfoil(ribs[:3], brown, name=f'hawk_w_in_{s}'),
            al.wing_airfoil(ribs[2:], dark, name=f'hawk_w_out_{s}'),
        ]
        # 5 slotted fingered primary feathers at the wingtip (iconic Buteo soaring silhouette!)
        for idx, (dz, dy, slen) in enumerate(((0.045, 0.018, 0.115), (0.015, 0.014, 0.125), (-0.018, 0.010, 0.122), (-0.052, 0.006, 0.108), (-0.085, 0.002, 0.090))):
            objs.append(al.ellipsoid(
                (px + s * (0.50 + slen * 0.52), py + 0.022 + dy, pz + dz),
                (slen * 0.55, 0.004, 0.014), dark, rot=(0.0, -s * idx * 0.06, s * 0.12), seg=6, rings=4))
        return objs

    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'WingL': (piv_wl, make_hawk_wing(-1, piv_wl)),
        'WingR': (piv_wr, make_hawk_wing( 1, piv_wr)),
    }
    al.export_parts('red-tailed-hawk', parts, cam_dir=(0.95, -1.15, 1.10))

def build_all_birds():
    for sp in SONGBIRDS:
        build_songbird(sp)
    build_red_tailed_hawk()

if __name__ == '__main__':
    build_all_birds()
