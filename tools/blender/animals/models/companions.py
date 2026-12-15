# Kelo-1 — tools/blender/animals/models/companions.py
# Original CC0 sculpted companion models:
#   - dog.glb: Border collie / medium farm dog (withers ~0.50 m, head top ~0.61 m, nose-to-tail ~0.91 m)
#   - cat.glb: Domestic short-hair tabby cat (withers ~0.27 m, head top ~0.34 m, nose-to-rump ~0.49 m)
# Facing +Z in Three.js metres, standing on y = 0, with articulated pivots matching js/companions.js.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import animal_lib as al

def build_dog():
    al.reset()
    # Warm sable/amber collie coat, cream chest ruff & paws, deep espresso ears/nose/collar
    coat = al.mat('dog_coat', 0xc98a45, rough=0.88)
    coat_dk = al.mat('dog_coat_dk', 0x9b622c, rough=0.88)
    cream = al.mat('dog_cream', 0xf3e3c8, rough=0.90)
    dark = al.mat('dog_dark', 0x3b2a1e, rough=0.84)
    nose_m = al.mat('dog_nose', 0x161413, rough=0.35)
    eye_m = al.mat('dog_eye', 0x100c08, rough=0.12)
    iris_m = al.mat('dog_iris', 0x5c3618, rough=0.18)
    tongue_m = al.mat('dog_tongue', 0xe86c9a, rough=0.45)
    collar_m = al.mat('dog_collar', 0xb8332a, rough=0.55)
    tag_m = al.mat('dog_tag', 0xd9a845, metal=0.85, rough=0.25)

    # Exact Three.js pivots matching js/companions.js (COMPANION_U = 1.6, dog scale = 1.0)
    piv_head = (0.0, 0.50, 0.275)
    piv_tail = (0.0, 0.4125, -0.25)
    piv_legs = {
        'LegFL': (0.0875, 0.30, 0.1875),
        'LegFR': (-0.0875, 0.30, 0.1875),
        'LegBL': (0.0875, 0.30, -0.1875),
        'LegBR': (-0.0875, 0.30, -0.1875),
    }

    # --- Body (sculpted spine from rump -> tucked loin -> deep ribcage -> muscular shoulders -> neck base)
    body = []
    body.append(al.loft_tube([
        (0.0, 0.40, -0.27, 0.085, 0.095),   # rump
        (0.0, 0.41, -0.18, 0.115, 0.115),   # pelvis / haunch
        (0.0, 0.40, -0.06, 0.095, 0.105),   # tucked waist
        (0.0, 0.39,  0.08, 0.128, 0.145),   # deep ribcage
        (0.0, 0.41,  0.20, 0.125, 0.145),   # shoulders / chest
        (0.0, 0.46,  0.26, 0.088, 0.098),   # neck base
    ], coat, seg=14, name='dog_torso'))
    # Saddle shading on upper back
    body.append(al.loft_tube([
        (0.0, 0.47, -0.18, 0.082, 0.048),
        (0.0, 0.48,  0.02, 0.096, 0.056),
        (0.0, 0.49,  0.17, 0.085, 0.048),
    ], coat_dk, seg=10, name='dog_saddle'))
    # Cream chest ruff & belly
    body.append(al.loft_tube([
        (0.0, 0.31,  0.04, 0.075, 0.055),
        (0.0, 0.33,  0.19, 0.108, 0.095),
        (0.0, 0.40,  0.27, 0.095, 0.085),
    ], cream, seg=12, name='dog_ruff'))
    # Muscular upper thighs & shoulder caps so legs blend organically
    for sx in (1, -1):
        body.append(al.ellipsoid((sx * 0.085, 0.34, -0.185), (0.058, 0.095, 0.082), coat, seg=10, rings=6))
        body.append(al.ellipsoid((sx * 0.085, 0.35,  0.185), (0.052, 0.088, 0.070), coat, seg=10, rings=6))
    # Red collar + brass ID tag around neck base
    body.append(al.loft_tube([
        (0.0, 0.45, 0.245, 0.094, 0.102),
        (0.0, 0.47, 0.270, 0.090, 0.096),
    ], collar_m, seg=14, cap_start=False, cap_end=False))
    body.append(al.ellipsoid((0.0, 0.375, 0.295), (0.014, 0.016, 0.006), tag_m, seg=8, rings=6))

    # --- Head (around piv_head = (0, 0.50, 0.275))
    hx, hy, hz = piv_head
    head = []
    # Cranium + smooth muzzle loft
    head.append(al.loft_tube([
        (hx, hy + 0.005, hz - 0.075, 0.068, 0.068),   # occiput
        (hx, hy + 0.020, hz - 0.010, 0.088, 0.084),   # skull / cheeks
        (hx, hy + 0.015, hz + 0.055, 0.070, 0.066),   # forehead stop
        (hx, hy - 0.018, hz + 0.115, 0.044, 0.040),   # mid-muzzle
        (hx, hy - 0.025, hz + 0.180, 0.030, 0.028),   # nose bridge tip
    ], coat, seg=14, name='dog_skull'))
    # Cream muzzle blaze & lower jaw
    head.append(al.loft_tube([
        (hx, hy - 0.026, hz + 0.060, 0.052, 0.036),
        (hx, hy - 0.034, hz + 0.125, 0.042, 0.032),
        (hx, hy - 0.035, hz + 0.175, 0.028, 0.022),
    ], cream, seg=10))
    head.append(al.ellipsoid((hx, hy - 0.052, hz + 0.105), (0.034, 0.020, 0.062), cream, seg=10, rings=6))
    # Glossy black wet nose
    head.append(al.ellipsoid((hx, hy - 0.018, hz + 0.196), (0.024, 0.019, 0.018), nose_m, seg=10, rings=6))
    # Expressive eyes & dark brows
    for sx in (1, -1):
        head.append(al.ellipsoid((hx + sx * 0.048, hy + 0.032, hz + 0.076), (0.016, 0.016, 0.014), iris_m, seg=8, rings=6))
        head.append(al.ellipsoid((hx + sx * 0.052, hy + 0.034, hz + 0.085), (0.010, 0.011, 0.008), eye_m, seg=8, rings=5))
        head.append(al.ellipsoid((hx + sx * 0.045, hy + 0.054, hz + 0.066), (0.022, 0.010, 0.016), cream, seg=6, rings=4))
        # Semi-folded border collie ears (rising from top of skull then tipping gracefully outward/forward)
        head.append(al.loft_tube([
            (hx + sx * 0.065, hy + 0.068, hz - 0.015, 0.028, 0.014),
            (hx + sx * 0.092, hy + 0.105, hz - 0.012, 0.034, 0.012),
            (hx + sx * 0.115, hy + 0.088, hz + 0.015, 0.028, 0.010),
            (hx + sx * 0.122, hy + 0.045, hz + 0.032, 0.014, 0.006),
        ], dark, seg=8))

    # --- Tongue (separate part inside Head, hidden unless panting)
    tongue = [
        al.loft_tube([
            (hx, hy - 0.055, hz + 0.115, 0.018, 0.006),
            (hx, hy - 0.070, hz + 0.155, 0.020, 0.005),
            (hx, hy - 0.088, hz + 0.175, 0.014, 0.004),
        ], tongue_m, seg=8)
    ]

    # --- Feathered curved tail (origin at piv_tail, extending upward in local +Y like original cylinder)
    tx, ty, tz = piv_tail
    tail = [
        al.loft_tube([
            (tx, ty + 0.00, tz + 0.00, 0.026, 0.026),
            (tx, ty + 0.08, tz - 0.01, 0.032, 0.036),
            (tx, ty + 0.17, tz + 0.01, 0.028, 0.034),
            (tx, ty + 0.24, tz + 0.04, 0.016, 0.020),
        ], coat, seg=10),
        al.ellipsoid((tx, ty + 0.25, tz + 0.048), (0.016, 0.034, 0.018), cream, seg=8, rings=6),
    ]

    # --- Four sculpted legs with upper arm/thigh, knee/hock bend, slender cannon & paw on y = 0
    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'Head': (piv_head, head),
        'Tongue': (piv_head, tongue),
        'Tail': (piv_tail, tail),
    }
    for lname, (lx, ly, lz) in piv_legs.items():
        is_front = lname in ('LegFL', 'LegFR')
        leg_objs = []
        if is_front:
            leg_objs.append(al.loft_tube([
                (lx, ly + 0.01, lz,         0.042, 0.046),   # shoulder joint
                (lx, ly - 0.11, lz - 0.015, 0.032, 0.035),   # elbow
                (lx, ly - 0.21, lz - 0.005, 0.025, 0.027),   # wrist/carpus
                (lx, ly - 0.27, lz + 0.005, 0.023, 0.024),   # pastern
            ], coat, seg=10))
        else:
            leg_objs.append(al.loft_tube([
                (lx, ly + 0.01, lz,         0.048, 0.056),   # hip
                (lx, ly - 0.10, lz + 0.015, 0.036, 0.042),   # stifle
                (lx, ly - 0.19, lz - 0.030, 0.027, 0.032),   # hock
                (lx, ly - 0.27, lz - 0.005, 0.022, 0.024),   # metatarsus
            ], coat, seg=10))
        # Cream sock & cushioned paw standing flat on y = 0
        leg_objs.append(al.loft_tube([
            (lx, 0.075, lz + (0.002 if is_front else -0.012), 0.024, 0.025),
            (lx, 0.022, lz + 0.010,                           0.030, 0.022, 0.4),
        ], cream, seg=10))
        leg_objs.append(al.ellipsoid((lx, 0.020, lz + 0.022), (0.032, 0.020, 0.042), cream, seg=10, rings=6))
        parts[lname] = ((lx, ly, lz), leg_objs)

    al.export_parts('dog', parts, cam_dir=(1.15, -1.25, 0.50))

def build_cat():
    al.reset()
    # Domestic short-hair silver/grey tabby with cream bib/paws, charcoal stripes, emerald eyes, pink nose
    coat = al.mat('cat_coat', 0x8d8a86, rough=0.88)
    stripe = al.mat('cat_stripe', 0x3f3d3b, rough=0.88)
    cream = al.mat('cat_cream', 0xece8e0, rough=0.90)
    pink = al.mat('cat_pink', 0xf2a0b2, rough=0.55)
    eye_m = al.mat('cat_eye', 0x6ec220, rough=0.12)
    pupil_m = al.mat('cat_pupil', 0x0c0e0c, rough=0.10)

    # Exact Three.js metres matching js/companions.js (scale 0.55, COMPANION_U 1.6 -> k = 0.55/1.6 = 0.34375)
    k = 0.55 / 1.6
    piv_head = (0.0, 0.80 * k, 0.44 * k)
    piv_tail = (0.0, 0.66 * k, -0.40 * k)
    piv_legs = {
        'LegFL': (0.14 * k, 0.48 * k,  0.30 * k),
        'LegFR': (-0.14 * k, 0.48 * k, 0.30 * k),
        'LegBL': (0.14 * k, 0.48 * k, -0.30 * k),
        'LegBR': (-0.14 * k, 0.48 * k, -0.30 * k),
    }

    # --- Lithe feline torso with subtly arched back & tabby stripes
    body = []
    body.append(al.loft_tube([
        (0.0, 0.215, -0.155, 0.046, 0.052),   # rump
        (0.0, 0.232, -0.095, 0.062, 0.066),   # rounded haunches
        (0.0, 0.228, -0.015, 0.054, 0.060),   # supple waist
        (0.0, 0.222,  0.075, 0.062, 0.068),   # ribcage
        (0.0, 0.235,  0.128, 0.052, 0.058),   # shoulders
        (0.0, 0.258,  0.148, 0.038, 0.042),   # neck base
    ], coat, seg=14, name='cat_torso'))
    # White chest bib & belly
    body.append(al.loft_tube([
        (0.0, 0.175,  0.040, 0.038, 0.026),
        (0.0, 0.195,  0.125, 0.048, 0.042),
        (0.0, 0.235,  0.150, 0.036, 0.030),
    ], cream, seg=10))
    # Subtle flush tabby saddle bands hugging the back contour
    for sz in (-0.085, -0.032, 0.022, 0.074):
        body.append(al.ellipsoid((0.0, 0.273, sz), (0.048, 0.011, 0.013), stripe, seg=10, rings=5))
    # Subtle haunch & shoulder forms
    for sx in (1, -1):
        body.append(al.ellipsoid((sx * 0.042, 0.195, -0.098), (0.026, 0.048, 0.044), coat, seg=10, rings=6))
        body.append(al.ellipsoid((sx * 0.042, 0.200,  0.100), (0.022, 0.042, 0.035), coat, seg=10, rings=6))

    # --- Round feline head, whiskered muzzle pads, upright triangular ears, bright green eyes
    hx, hy, hz = piv_head
    head = []
    head.append(al.ellipsoid((hx, hy + 0.008, hz + 0.005), (0.058, 0.052, 0.054), coat, seg=14, rings=8))
    # Cheek ruffs & muzzle pads
    head.append(al.ellipsoid((hx, hy - 0.014, hz + 0.048), (0.032, 0.022, 0.024), cream, seg=10, rings=6))
    head.append(al.ellipsoid((hx, hy - 0.028, hz + 0.042), (0.022, 0.012, 0.020), cream, seg=8, rings=5))
    # Tabby forehead M-stripes (flush with crown)
    for ox in (-0.015, 0.0, 0.015):
        head.append(al.ellipsoid((hx + ox, hy + 0.051, hz + 0.018), (0.0045, 0.004, 0.018), stripe, seg=6, rings=4))
    # Delicate triangular pink nose
    head.append(al.ellipsoid((hx, hy - 0.005, hz + 0.068), (0.010, 0.008, 0.008), pink, seg=8, rings=5))
    # Large emerald almond eyes with vertical slit pupils
    for sx in (1, -1):
        head.append(al.ellipsoid((hx + sx * 0.026, hy + 0.016, hz + 0.046), (0.014, 0.015, 0.009), eye_m, seg=8, rings=6))
        head.append(al.ellipsoid((hx + sx * 0.027, hy + 0.016, hz + 0.053), (0.004, 0.012, 0.004), pupil_m, seg=6, rings=5))
        # Upright pointed cat ears with pink interior
        head.extend(al.ear_cup((hx + sx * 0.032, hy + 0.042, hz - 0.004), sx, 0.058, 0.024, 0.010, 0.28, coat, pink, name=f'cat_ear_{sx}'))

    # --- Graceful long curved S-tail with dark charcoal tip (clean continuous loft, zero z-fighting)
    tx, ty, tz = piv_tail
    tail = [
        al.loft_tube([
            (tx, ty + 0.00,  tz + 0.00,  0.016, 0.016),
            (tx, ty + 0.06,  tz - 0.018, 0.015, 0.015),
            (tx, ty + 0.13,  tz - 0.010, 0.014, 0.014),
            (tx, ty + 0.185, tz + 0.008, 0.0125, 0.0125),
        ], coat, seg=10, cap_end=False),
        al.loft_tube([
            (tx, ty + 0.183, tz + 0.007, 0.0126, 0.0126),
            (tx, ty + 0.225, tz + 0.030, 0.010, 0.010),
        ], stripe, seg=10, cap_start=False),
    ]

    # --- Four slender feline legs with white mittens on y = 0
    parts = {
        'Body': ((0.0, 0.0, 0.0), body),
        'Head': (piv_head, head),
        'Tail': (piv_tail, tail),
    }
    for lname, (lx, ly, lz) in piv_legs.items():
        is_front = lname in ('LegFL', 'LegFR')
        leg_objs = []
        if is_front:
            leg_objs.append(al.loft_tube([
                (lx, ly + 0.006, lz,         0.022, 0.024),
                (lx, ly - 0.065, lz - 0.008, 0.016, 0.018),
                (lx, ly - 0.120, lz - 0.002, 0.013, 0.014),
                (lx, 0.018,      lz + 0.004, 0.012, 0.013),
            ], coat, seg=10))
        else:
            leg_objs.append(al.loft_tube([
                (lx, ly + 0.006, lz,         0.026, 0.032),
                (lx, ly - 0.055, lz + 0.008, 0.019, 0.022),
                (lx, ly - 0.105, lz - 0.018, 0.014, 0.017),
                (lx, 0.018,      lz - 0.002, 0.012, 0.013),
            ], coat, seg=10))
        leg_objs.append(al.ellipsoid((lx, 0.012, lz + 0.012), (0.016, 0.012, 0.022), cream, seg=8, rings=5))
        parts[lname] = ((lx, ly, lz), leg_objs)

    al.export_parts('cat', parts, cam_dir=(1.15, -1.25, 0.50))

if __name__ == '__main__':
    build_dog()
    build_cat()
