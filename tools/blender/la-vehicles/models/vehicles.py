# tools/blender/la-vehicles/models/vehicles.py
# Original CC0 sculpted LA vehicles matching js/lamotors.js exact real-world sizes (LA_U = 1.6 u/m):
#   1. sedan.glb       (Toyota Camry XV70: 4.80 m L x 1.81 m W x 1.45 m H, ax 1.4375 m, R 0.345 m)
#   2. pickup.glb      (Ford F-150 Crew Cab: 5.90 m L x 2.03 m W x 1.96 m H, ax 1.8375 m, R 0.40 m)
#   3. city-bus.glb    (New Flyer Xcelsior 40 ft: 12.19 m L x 2.59 m W x 3.19 m H)
#   4. food-truck.glb  (20 ft LA step-van food truck: 6.10 m L x 2.40 m W x 3.20 m H)
#   5. car-carrier.glb (Conventional semi tractor + 2-level auto-hauler matching Pacific Motors SE bay)
#   6. ebike.glb       (Showroom commuter e-bike: 1.80 m L, R 0.34 m, wheelbase 1.12 m)
#   7. escooter.glb    (Showroom electric kick scooter: 1.15 m L, R 0.13 m)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import vehicle_lib as vl

def build_sedan():
    vl.reset()
    # Toyota Camry XV70 exact spec from js/lamotors.js LA_CAR_SPECS.sedan / 1.6
    # L=4.80, W=1.8125, cl=0.15, belt=0.91875, bonnet=0.875, boot=0.925, roof=1.45, ax=1.4375, R=0.345
    paint = vl.mat('CarPaint', 0xb91c1c, metal=0.55, rough=0.28)
    trim = vl.mat('CarTrim', 0x15171b, metal=0.30, rough=0.45)
    chrome = vl.mat('CarChrome', 0xc9d0d6, metal=0.85, rough=0.22)
    glass = vl.mat('CarGlass', 0x1a2633, metal=0.45, rough=0.06)
    interior = vl.mat('CarInterior', 0x14161a, metal=0.05, rough=0.85)

    L, W, cl, ax, R = 4.80, 1.8125, 0.15, 1.4375, 0.345
    hw = W * 0.5
    # Curved lower body silhouette with semicircular wheel arch cutouts; nose holds x=2.395 m up to y=0.72 m so headlamps seat flush
    upper_body = [
        (-2.36, 0.36), (-2.40, 0.62), (-2.34, 0.90), (-1.78, 0.94),
        (-1.45, 0.94), ( 1.05, 0.92), ( 1.65, 0.89), ( 2.26, 0.80),
        ( 2.395, 0.72), ( 2.40, 0.56), ( 2.36, 0.24),
    ]
    prof = vl.arch_cutout_profile(-2.36, 2.36, cl + 0.04, upper_body, [-ax, ax], R, arch_clear=0.055)
    body = [
        vl.extrude_profile_z(prof, W, paint, taper_top=0.06, bevel=0.04, name='sedan_lower'),
        # Recessed tinted glass greenhouse (windscreen, rear glass, side windows all gleaming cleanly!)
        vl.extrude_profile_z([
            (-1.78, 0.91), (-1.16, 1.40), (-0.68, 1.42), (0.24, 1.42), (0.66, 1.39), (1.32, 0.89),
        ], W - 0.14, glass, taper_top=0.14, bevel=0.02, name='sedan_glass'),
        # Painted roof cap + left/right A-pillars and C-pillars framing the windshield & rear glass
        vl.box((-0.22, 1.425, 0.0), (1.42, 0.065, W - 0.36), paint, bevel=0.022),
        vl.box((-0.28, 1.17,  hw - 0.11), (0.12, 0.46, 0.05), trim, rot=(0, 0, 0.04)),
        vl.box((-0.28, 1.17, -hw + 0.11), (0.12, 0.46, 0.05), trim, rot=(0, 0, 0.04)),
        vl.box((0.0, cl + 0.05, 0.0), (2.05, 0.08, W - 0.04), trim),  # rocker skirt
        vl.box((2.39, 0.44, 0.0), (0.06, 0.24, 1.18), trim, bevel=0.015),  # front air dam/grille
        vl.box((2.40, 0.50, 0.0), (0.04, 0.04, 1.06), chrome),             # chrome grille bar
        vl.box((-2.39, 0.28, 0.0), (0.06, 0.16, 1.35), trim, bevel=0.015), # rear diffuser
        vl.box((-2.34, 0.93, 0.0), (0.10, 0.03, 1.48), paint, bevel=0.01), # subtle decklid lip
        # Dark underbody floor pan & wheel well liners
        vl.box((0.0, cl + 0.10, 0.0), (L - 0.45, 0.12, W - 0.65), interior),
    ]
    # Painted A-pillars, C-pillars, roof rails & sculpted side mirrors
    for sz in (1, -1):
        body.append(vl.cyl_axis((1.30, 0.91, sz * (hw - 0.11)), (0.62, 1.41, sz * (hw - 0.22)), 0.036, 0.032, paint, seg=8))
        body.append(vl.cyl_axis((-1.74, 0.92, sz * (hw - 0.11)), (-1.12, 1.41, sz * (hw - 0.22)), 0.052, 0.045, paint, seg=8))
        body.append(vl.cyl_axis((-1.12, 1.41, sz * (hw - 0.22)), (0.62, 1.41, sz * (hw - 0.22)), 0.036, 0.036, paint, seg=8))
        body.append(vl.box((0.92, 0.96, sz * (hw + 0.04)), (0.10, 0.05, 0.12), trim))
        body.append(vl.box((0.90, 0.99, sz * (hw + 0.12)), (0.14, 0.10, 0.14), paint, bevel=0.02))

    vl.export_vehicle('sedan', {'Body': ((0, 0, 0), body)}, cam_dir=(1.35, -1.25, 0.52))
    # Also export dedicated lightweight parked-sedan.glb (Body + Cabin) for laParkedCars InstancedMesh!
    vl.reset()
    paint = vl.mat('CarPaint', 0x1d4ed8, metal=0.55, rough=0.28)
    glass = vl.mat('CarGlass', 0x1a2633, metal=0.45, rough=0.06)
    pb = [
        vl.extrude_profile_z(prof, W, paint, taper_top=0.06, bevel=0.03, name='pk_lower'),
        vl.box((-0.22, 1.425, 0.0), (1.42, 0.065, W - 0.36), paint, bevel=0.02),
    ]
    for sz in (1, -1):
        pb.append(vl.cyl_axis((1.30, 0.91, sz * (hw - 0.11)), (0.62, 1.41, sz * (hw - 0.22)), 0.036, 0.032, paint, seg=8))
        pb.append(vl.cyl_axis((-1.74, 0.92, sz * (hw - 0.11)), (-1.12, 1.41, sz * (hw - 0.22)), 0.052, 0.045, paint, seg=8))
    pc = [
        vl.extrude_profile_z([
            (-1.76, 0.91), (-1.15, 1.39), (-0.66, 1.41), (0.24, 1.41), (0.65, 1.38), (1.30, 0.89),
        ], W - 0.14, glass, taper_top=0.14, bevel=0.015, name='pk_glass'),
    ]
    vl.export_vehicle('parked-sedan', {'Body': ((0, 0, 0), pb), 'Cabin': ((0, 0, 0), pc)}, render=False)

def build_pickup():
    vl.reset()
    # Ford F-150 Crew Cab exact spec from js/lamotors.js LA_CAR_SPECS.pickup / 1.6
    # L=5.90, W=2.03125, cl=0.2375, belt=1.156, bonnet=1.156, boot=1.00, roof=1.9625, ax=1.8375, R=0.40
    paint = vl.mat('CarPaint', 0x1d4ed8, metal=0.55, rough=0.28)
    trim = vl.mat('CarTrim', 0x15171b, metal=0.30, rough=0.48)
    chrome = vl.mat('CarChrome', 0xd0d6dc, metal=0.88, rough=0.20)
    glass = vl.mat('CarGlass', 0x1a2633, metal=0.45, rough=0.06)
    liner = vl.mat('BedLiner', 0x181a1e, metal=0.05, rough=0.90)

    L, W, cl, ax, R = 5.90, 2.03125, 0.24, 1.8375, 0.40
    hw = W * 0.5
    # Front cab + hood lower body (x = -0.55 .. +2.95) with front wheel arch
    front_prof = vl.arch_cutout_profile(-0.58, 2.94, cl + 0.06, [
        (-0.58, 1.18), (1.42, 1.18), (2.78, 1.14), (2.94, 0.96), (2.94, 0.34),
    ], [ax], R, arch_clear=0.065)
    # Rear pickup bed side walls (left & right hollow bed! x = -2.94 .. -0.60) with rear wheel arch
    bed_side_prof = vl.arch_cutout_profile(-2.94, -0.60, cl + 0.06, [
        (-2.94, 1.24), (-0.60, 1.24),
    ], [-ax], R, arch_clear=0.065)

    body = [
        vl.extrude_profile_z(front_prof, W, paint, taper_top=0.04, bevel=0.035, name='pk_front'),
        # Left & right open pickup bed side panels + tailgate + sprayed bed floor clearing rear tyres (R*2 = 0.80 m)
        vl.extrude_profile_z(bed_side_prof, 0.14, paint, z_center= hw - 0.07, bevel=0.015),
        vl.extrude_profile_z(bed_side_prof, 0.14, paint, z_center=-hw + 0.07, bevel=0.015),
        vl.box((-2.88, 0.80, 0.0), (0.12, 0.88, W - 0.04), paint, bevel=0.02),  # tailgate
        vl.box((-1.77, 0.88, 0.0), (2.28, 0.08, W - 0.26), liner),              # bed floor (clears 0.80 m tyre crown)
        vl.box((-0.65, 1.06, 0.0), (0.08, 0.36, W - 0.26), liner),              # front bed bulkhead
        # Top black plastic bed-rail caps
        vl.box((-1.77, 1.25,  hw - 0.07), (2.34, 0.04, 0.15), trim),
        vl.box((-1.77, 1.25, -hw + 0.07), (2.34, 0.04, 0.15), trim),
        # Crew cab greenhouse: gleaming glass core + painted roof cap + rear cab wall + pillars
        vl.extrude_profile_z([
            (-0.56, 1.16), (-0.52, 1.91), (0.98, 1.91), (1.48, 1.16),
        ], W - 0.10, glass, taper_top=0.10, bevel=0.018, name='pk_cab_glass'),
        vl.box((0.23, 1.93, 0.0), (1.56, 0.08, W - 0.26), paint, bevel=0.025),  # cab roof cap
        vl.box((-0.55, 1.48, 0.0), (0.08, 0.64, W - 0.14), paint, bevel=0.01),  # solid rear cab bulkhead below rear window
        # Bold chrome truck grille & steel bumpers
        vl.box((2.93, 0.84, 0.0), (0.08, 0.44, 1.38), chrome, bevel=0.02),
        vl.box((2.95, 0.84, 0.0), (0.05, 0.34, 1.22), trim),
        vl.box((2.96, 0.84, 0.0), (0.04, 0.06, 1.24), chrome),
        vl.box((2.96, 0.46, 0.0), (0.14, 0.22, W + 0.02), chrome, bevel=0.02),  # front bumper
        vl.box((-2.96, 0.46, 0.0), (0.14, 0.20, W + 0.02), chrome, bevel=0.02), # rear step bumper
        # Running boards & frame rails
        vl.box((0.40, cl + 0.08,  hw - 0.02), (2.10, 0.06, 0.16), trim),
        vl.box((0.40, cl + 0.08, -hw + 0.02), (2.10, 0.06, 0.16), trim),
        vl.box((0.0, cl + 0.14, 0.0), (L - 0.6, 0.14, W - 0.72), liner),
    ]
    for sz in (1, -1):
        # Painted A-pillars and rear C-pillars framing windshield & cab windows
        body.append(vl.cyl_axis((1.46, 1.18, sz * (hw - 0.09)), (0.98, 1.92, sz * (hw - 0.18)), 0.045, 0.040, paint, seg=8))
        body.append(vl.cyl_axis((-0.52, 1.18, sz * (hw - 0.09)), (-0.50, 1.92, sz * (hw - 0.18)), 0.058, 0.052, paint, seg=8))
        body.append(vl.box((0.42, 1.56, sz * (hw - 0.09)), (0.14, 0.72, 0.06), trim)) # B-pillar
        body.append(vl.box((1.12, 1.26, sz * (hw + 0.08)), (0.08, 0.05, 0.18), trim))
        body.append(vl.box((1.10, 1.32, sz * (hw + 0.18)), (0.14, 0.20, 0.12), trim, bevel=0.02)) # tow mirror
    vl.export_vehicle('pickup', {'Body': ((0, 0, 0), body)}, cam_dir=(1.35, -1.25, 0.50))

def build_city_bus():
    vl.reset()
    # 40 ft New Flyer Xcelsior low-floor transit bus: 12.19 m L x 2.59 m W x 3.19 m H (js/lamotors.js laBusModel / 1.6)
    paint = vl.mat('BusPaint', 0xf8fafc, metal=0.20, rough=0.35)
    stripe = vl.mat('BusStripe', 0x1d4ed8, metal=0.25, rough=0.32)
    trim = vl.mat('CarTrim', 0x16191f, metal=0.25, rough=0.55)
    glass = vl.mat('CarGlass', 0x182532, metal=0.45, rough=0.06)
    hvac_m = vl.mat('BusHVAC', 0xcfd6de, metal=0.35, rough=0.45)
    sign_m = vl.mat('BusSign', 0xfff3c4, metal=0.0, rough=0.3, emissive=0xffd266)
    head_m = vl.mat('BusHead', 0xfff8e6, metal=0.0, rough=0.2, emissive=0xfff3c4)
    tail_m = vl.mat('BusTail', 0x991b1b, metal=0.0, rough=0.3, emissive=0xdc2626)

    L, W, H, cl = 12.19, 2.59, 3.19, 0.28
    hw = W * 0.5
    fx, rx, R = L * 0.5 - 2.50, -L * 0.5 + 3.25, 0.50
    prof = vl.arch_cutout_profile(-L * 0.5, L * 0.5, cl, [
        (-L * 0.5, 0.35), (-L * 0.5, H - 0.16), (-L * 0.5 + 0.18, H),
        ( L * 0.5 - 0.35, H), (L * 0.5 - 0.08, H - 0.18), (L * 0.5, 1.35), (L * 0.5, 0.35),
    ], [rx, fx], R, arch_clear=0.07)
    body = [
        vl.extrude_profile_z(prof, W, paint, taper_top=0.04, bevel=0.05, name='bus_hull'),
        # Iconic transit livery stripe band cleanly above wheel arches (crown 1.07 m) and below windows (1.61 m)
        vl.box((0.0, 1.24, 0.0), (L + 0.02, 0.26, W + 0.02), stripe),
        # Panoramic flush windshield + route destination LED box
        vl.box((L * 0.5 + 0.01, 1.98, 0.0), (0.05, 1.38, W - 0.26), glass, rot=(0, 0, 0.05)),
        vl.box((L * 0.5 - 0.02, 2.86, 0.0), (0.08, 0.30, 1.55), trim),
        vl.box((L * 0.5 + 0.02, 2.86, 0.0), (0.03, 0.22, 1.42), sign_m),
        # Side passenger window bay with dark mullions
        vl.box((-0.25, 2.15,  hw + 0.01), (L - 1.2, 1.08, 0.04), glass),
        vl.box((-0.25, 2.15, -hw - 0.01), (L - 1.2, 1.08, 0.04), glass),
        # Rooftop HVAC pod & low-profile fairing
        vl.box((-2.2, H + 0.18, 0.0), (2.2, 0.34, 1.55), hvac_m, bevel=0.04),
        vl.box(( 2.4, H + 0.08, 0.0), (3.4, 0.14, 1.80), paint, bevel=0.03),
        # Front & rear heavy transit bumpers
        vl.box(( L * 0.5 + 0.04, 0.42, 0.0), (0.14, 0.26, W + 0.02), trim, bevel=0.02),
        vl.box((-L * 0.5 - 0.04, 0.42, 0.0), (0.14, 0.26, W + 0.02), trim, bevel=0.02),
    ]
    # Window pillar mullions along both sides
    for px in (-4.8, -3.2, -1.6, 0.0, 1.6, 3.2, 4.6):
        for sz in (1, -1):
            body.append(vl.box((px, 2.15, sz * (hw + 0.02)), (0.10, 1.10, 0.04), trim))
    # Kerb-side (+Z) front & middle bi-fold doors with dark frame
    for dx in (L * 0.5 - 1.0, -0.38):
        body.append(vl.box((dx, cl + 1.08, hw + 0.02), (1.22, 2.16, 0.05), trim))
        body.append(vl.box((dx, cl + 1.15, hw + 0.03), (1.06, 1.92, 0.04), glass))
    # Headlamps, tail lamps, side transit mirrors
    for sz in (1, -1):
        body.append(vl.box(( L * 0.5 + 0.02, 0.72, sz * (hw - 0.34)), (0.06, 0.18, 0.36), head_m))
        body.append(vl.box((-L * 0.5 - 0.02, 0.78, sz * (hw - 0.32)), (0.06, 0.28, 0.22), tail_m))
        body.append(vl.box(( L * 0.5 + 0.18, 2.05, sz * (hw + 0.14)), (0.10, 0.34, 0.10), trim, bevel=0.02))
        body.append(vl.box(( L * 0.5 + 0.06, 2.22, sz * (hw + 0.06)), (0.24, 0.04, 0.14), trim))
    vl.export_vehicle('city-bus', {'Body': ((0, 0, 0), body)}, cam_dir=(1.4, -1.25, 0.45))

def build_food_truck():
    vl.reset()
    # 20 ft LA step-van food truck: 6.10 m L x 2.40 m W x 3.20 m H (js/lamotors.js laFoodTruckModel / 1.6)
    paint = vl.mat('TruckPaint', 0xea580c, metal=0.25, rough=0.38)
    cab_m = vl.mat('TruckCab', 0xf1f5f9, metal=0.20, rough=0.38)
    trim = vl.mat('CarTrim', 0x16191f, metal=0.30, rough=0.52)
    steel = vl.mat('TruckSteel', 0xcbd5e1, metal=0.80, rough=0.26)
    glass = vl.mat('CarGlass', 0x1a2633, metal=0.45, rough=0.06)
    glow = vl.mat('ServingGlow', 0xfff7dc, metal=0.0, rough=0.3, emissive=0xffdf99)
    head_m = vl.mat('TruckHead', 0xfff8e6, metal=0.0, rough=0.2, emissive=0xfff3c4)

    L, W, H, cl = 6.10, 2.40, 3.20, 0.26
    hw = W * 0.5
    # Kitchen box & step-van cab with semicircular wheel arch cutouts matching laFoodTruckModel wheels (x=2.0625, -1.625, R=0.40)
    ft_box_prof = vl.arch_cutout_profile(-3.04, 1.08, 0.44, [
        (-3.04, H), (1.08, H),
    ], [-1.625], 0.40, arch_clear=0.065)
    ft_cab_prof = vl.arch_cutout_profile(1.06, 3.02, 0.44, [
        (1.06, 2.58), (2.62, 2.58), (2.94, 1.52), (3.02, 1.12),
    ], [2.0625], 0.40, arch_clear=0.065)
    body = [
        vl.extrude_profile_z(ft_box_prof, W, paint, taper_top=0.02, bevel=0.04, name='ft_box'),
        vl.extrude_profile_z(ft_cab_prof, W - 0.08, cab_m, taper_top=0.04, bevel=0.035, name='ft_cab'),
        # Big panoramic step-van windshield sitting proud on the cab slope!
        vl.box((2.81, 2.05, 0.0), (0.06, 0.84, W - 0.30), glass, rot=(0, 0, 0.29)),
        vl.box((1.92, 1.98,  hw - 0.02), (0.95, 0.62, 0.05), glass),
        vl.box((1.92, 1.98, -hw + 0.02), (0.95, 0.62, 0.05), glass),
        # Chrome front grille, bumper & chassis skirt
        vl.box((3.02, 0.96, 0.0), (0.06, 0.42, 1.25), steel, bevel=0.015),
        vl.box((3.04, 0.52, 0.0), (0.16, 0.24, W + 0.04), trim, bevel=0.02),
        vl.box((0.0, cl + 0.10, 0.0), (L - 0.4, 0.18, W - 0.6), trim),
        # Serving window frame (-Z side), lit interior glow, stainless counter shelf, pitched awning
        vl.box((-1.0, 2.00, -hw - 0.01), (2.35, 0.92, 0.06), trim),
        vl.box((-1.0, 2.00, -hw - 0.03), (2.20, 0.78, 0.04), glow),
        vl.box((-1.0, 1.54, -hw - 0.18), (2.40, 0.06, 0.34), steel, bevel=0.01),
        vl.box((-1.0, 2.62, -hw - 0.38), (2.52, 0.06, 0.88), paint, rot=(-0.28, 0, 0), bevel=0.015),
        # Rooftop stainless exhaust hood & AC unit
        vl.box((-1.0, H + 0.16, 0.0), (0.88, 0.30, 0.76), steel, bevel=0.02),
        vl.box((-2.2, H + 0.12, 0.0), (0.72, 0.22, 0.68), cab_m, bevel=0.02),
    ]
    for sz in (1, -1):
        body.append(vl.box((3.03, 0.76, sz * 0.80), (0.05, 0.16, 0.30), head_m))
        body.append(vl.box((2.35, 1.92, sz * (hw + 0.12)), (0.08, 0.26, 0.08), trim, bevel=0.015))
    vl.export_vehicle('food-truck', {'Body': ((0, 0, 0), body)}, cam_dir=(1.2, 1.35, 0.50))

def build_car_carrier():
    vl.reset()
    # Grounded Pacific Motors SE unloading bay car-carrier tractor + 2-level auto-hauler (exact js/lamotors.js dims / 1.6)
    cab_m = vl.mat('CarrierCab', 0xf1f5f9, metal=0.30, rough=0.34)
    stripe = vl.mat('CarrierStripe', 0x1e4f8a, metal=0.25, rough=0.36)
    steel = vl.mat('CarrierSteel', 0x64748b, metal=0.65, rough=0.40)
    chrome = vl.mat('CarrierChrome', 0xd8dee6, metal=0.88, rough=0.20)
    dark = vl.mat('CarrierDark', 0x171a20, metal=0.25, rough=0.60)
    glass = vl.mat('CarGlass', 0x1a2633, metal=0.45, rough=0.06)
    tyre = vl.mat('CarTyre', 0x111216, metal=0.0, rough=0.88)
    head_m = vl.mat('CarrierHead', 0xfff8e6, metal=0.0, rough=0.2, emissive=0xfff3c4)

    body = [
        # Long steel chassis frame rails
        vl.box((-5.6, 0.53,  0.46), (13.75, 0.20, 0.16), dark),
        vl.box((-5.6, 0.53, -0.46), (13.75, 0.20, 0.16), dark),
        # Aerodynamic conventional tractor cab + sleeper + sloped hood
        vl.box((0.12, 1.56, 0.0), (1.76, 1.72, 2.02), cab_m, bevel=0.06),
        vl.box((1.32, 1.14, 0.0), (1.02, 0.92, 1.68), cab_m, bevel=0.05),
        vl.box((0.12, 1.10, 0.0), (1.78, 0.20, 2.04), stripe),
        # Chrome grille, bumper, vertical exhaust stacks & fuel tanks
        vl.box((1.84, 1.14, 0.0), (0.08, 0.72, 1.32), chrome, bevel=0.02),
        vl.box((1.88, 0.58, 0.0), (0.16, 0.24, 2.06), chrome, bevel=0.02),
        vl.box((0.98, 1.94, 0.0), (0.08, 0.72, 1.72), glass, rot=(0, 0, 0.14)),
        # Two-level auto-hauler decks (lower top = 1.00 m = 1.60 u, upper top = 2.84375 m = 4.55 u)
        vl.box((-6.88, 0.90, 0.0), (11.25, 0.20, 2.20), steel, bevel=0.02),
        vl.box((-6.88, 2.75, 0.0), (11.25, 0.18, 2.20), steel, bevel=0.02),
        # Deck side safety rails
        vl.box((-6.88, 1.08,  1.06), (11.20, 0.14, 0.06), stripe),
        vl.box((-6.88, 1.08, -1.06), (11.20, 0.14, 0.06), stripe),
        vl.box((-6.88, 2.92,  1.06), (11.20, 0.14, 0.06), stripe),
        vl.box((-6.88, 2.92, -1.06), (11.20, 0.14, 0.06), stripe),
    ]
    # Vertical truss posts & diagonal hydraulic braces clearing 1.84 m sedans
    for k in range(5):
        px = -1.875 - k * 2.50
        for sz in (-1.02, 1.02):
            body.append(vl.box((px, 1.84, sz), (0.14, 1.88, 0.14), steel))
            if k < 4:
                body.append(vl.cyl_axis((px, 1.02, sz), (px - 2.50, 2.66, sz), 0.04, 0.04, steel, seg=8))
    # Exhaust stacks, cylindrical chrome fuel tanks, mirrors, headlamps
    for sz in (1, -1):
        body.append(vl.cyl_axis((-0.82, 0.85, sz * 1.04), (-0.82, 2.85, sz * 1.04), 0.065, 0.065, chrome, seg=10))
        body.append(vl.cyl_axis((-0.45, 0.56, sz * 0.86), ( 0.65, 0.56, sz * 0.86), 0.22, 0.22, chrome, seg=12))
        body.append(vl.box((0.25, 1.90, sz * 1.02), (1.02, 0.60, 0.04), glass))
        body.append(vl.box((1.84, 0.82, sz * 0.68), (0.06, 0.15, 0.24), head_m))
        body.append(vl.box((0.76, 1.84, sz * 1.14), (0.08, 0.28, 0.08), dark, bevel=0.015))
    # Grounded heavy truck axles & 8 wheels resting cleanly on y = 0 (R = 0.375 m = 0.60 u)
    for ax in (0.875, -1.125, -8.875, -10.875):
        body.append(vl.cyl_axis((ax, 0.375, -0.95), (ax, 0.375, 0.95), 0.075, 0.075, dark, seg=8))
        for wz in (-0.85, 0.85):
            body.extend(vl.wheel_mesh(ax, 0.375, wz, 0.375, 0.26, tyre, chrome, dark, seg=16))

    vl.export_vehicle('car-carrier', {'Body': ((0, 0, 0), body)}, cam_dir=(1.45, -1.25, 0.50))

def build_ebike():
    vl.reset()
    # Showroom electric commuter bike: 1.80 m L, wheel R = 0.3375 m (0.54 u), wheelbase 1.1125 m (1.78 u)
    frame = vl.mat('BikePaint', 0x0ea5e9, metal=0.55, rough=0.26)
    dark = vl.mat('BikeDark', 0x16191f, metal=0.30, rough=0.55)
    steel = vl.mat('BikeSteel', 0xcbd5e1, metal=0.82, rough=0.24)
    tyre = vl.mat('BikeTyre', 0x141519, metal=0.0, rough=0.88)

    R = 0.3375
    wx = 0.556
    body = []
    # Front & rear 700c spoked wheels with disc brake rotors
    for sx in (-wx, wx):
        # Tire ring via 16-segment torus-like ring of segments? Even better: thin cylinder + cutout hub!
        # Let's build a real hollow spoked wheel (rim torus + tyre torus + hub + 8 spokes + brake rotor!)
        for k in range(18):
            a0 = 2.0 * math.pi * k / 18.0
            a1 = 2.0 * math.pi * (k + 1) / 18.0
            p0 = (sx + math.cos(a0) * (R - 0.025), R + math.sin(a0) * (R - 0.025), 0.0)
            p1 = (sx + math.cos(a1) * (R - 0.025), R + math.sin(a1) * (R - 0.025), 0.0)
            body.append(vl.cyl_axis(p0, p1, 0.026, 0.026, tyre, seg=8))
            r0 = (sx + math.cos(a0) * (R - 0.052), R + math.sin(a0) * (R - 0.052), 0.0)
            r1 = (sx + math.cos(a1) * (R - 0.052), R + math.sin(a1) * (R - 0.052), 0.0)
            body.append(vl.cyl_axis(r0, r1, 0.012, 0.012, steel, seg=6))
        body.append(vl.cyl_axis((sx, R, -0.055), (sx, R, 0.055), 0.032, 0.032, dark, seg=10))
        for k in range(8):
            ang = math.pi * k / 8.0
            body.append(vl.cyl_axis(
                (sx - math.cos(ang) * (R - 0.052), R - math.sin(ang) * (R - 0.052), 0.0),
                (sx + math.cos(ang) * (R - 0.052), R + math.sin(ang) * (R - 0.052), 0.0),
                0.004, 0.004, steel, seg=5))
    # Hydroformed aluminum triangle frame + integrated downtube battery pack
    bb = (-0.10, 0.30, 0.0)     # bottom bracket
    st_top = (-0.28, 0.74, 0.0) # seat cluster
    ht_bot = ( 0.34, 0.66, 0.0) # head tube bottom
    ht_top = ( 0.30, 0.80, 0.0) # head tube top
    body.append(vl.cyl_axis(bb, st_top, 0.022, 0.020, frame, seg=10))     # seat tube
    body.append(vl.cyl_axis(bb, ht_bot, 0.038, 0.036, dark, seg=10))      # integrated downtube battery
    body.append(vl.cyl_axis(st_top, ht_top, 0.022, 0.020, frame, seg=10)) # top tube
    body.append(vl.cyl_axis(ht_bot, ht_top, 0.024, 0.024, frame, seg=10)) # head tube
    # Rear stays (left & right)
    for sz in (-0.045, 0.045):
        body.append(vl.cyl_axis((bb[0], bb[1], sz * 0.5), (-wx, R, sz), 0.014, 0.012, frame, seg=8))
        body.append(vl.cyl_axis((st_top[0], st_top[1] - 0.04, sz * 0.4), (-wx, R, sz), 0.012, 0.010, frame, seg=8))
        # Front suspension fork legs
        body.append(vl.cyl_axis((ht_bot[0] + 0.02, ht_bot[1], sz), (wx, R, sz), 0.018, 0.014, steel, seg=8))
    # Stem, swept handlebars, grips, seatpost, ergonomic saddle, pedals & rear rack
    body.append(vl.cyl_axis(ht_top, (0.28, 0.96, 0.0), 0.016, 0.016, steel, seg=8))
    body.append(vl.cyl_axis((0.28, 0.96, -0.28), (0.28, 0.96, 0.28), 0.013, 0.013, dark, seg=8))
    for sz in (-1, 1):
        body.append(vl.cyl_axis((0.28, 0.96, sz * 0.18), (0.26, 0.96, sz * 0.30), 0.018, 0.018, dark, seg=8))
    body.append(vl.cyl_axis(st_top, (-0.34, 0.88, 0.0), 0.014, 0.014, steel, seg=8))
    body.append(vl.box((-0.36, 0.90, 0.0), (0.25, 0.055, 0.14), dark, bevel=0.02))  # saddle
    body.append(vl.cyl_axis((bb[0], bb[1], -0.07), (bb[0], bb[1], 0.07), 0.085, 0.085, dark, seg=12)) # chainring
    body.append(vl.box((-0.56, 0.72, 0.0), (0.38, 0.025, 0.14), dark))              # rear cargo rack
    vl.export_vehicle('ebike', {'Body': ((0, 0, 0), body)}, cam_dir=(1.1, -1.3, 0.45))

def build_escooter():
    vl.reset()
    # Showroom electric kick scooter: 1.15 m L, wheel R = 0.131 m (0.21 u), deck height 0.175 m
    paint = vl.mat('ScooterPaint', 0xf59e0b, metal=0.45, rough=0.30)
    dark = vl.mat('ScooterDark', 0x16191f, metal=0.25, rough=0.60)
    steel = vl.mat('ScooterSteel', 0xcbd5e1, metal=0.80, rough=0.26)
    tyre = vl.mat('ScooterTyre', 0x141519, metal=0.0, rough=0.88)
    head_m = vl.mat('ScooterHead', 0xfff8e6, metal=0.0, rough=0.2, emissive=0xfff3c4)

    R = 0.131
    wx = 0.38
    body = []
    body.extend(vl.wheel_mesh(-wx, R, 0.0, R, 0.06, tyre, steel, dark, seg=16))
    body.extend(vl.wheel_mesh( wx, R, 0.0, R, 0.06, tyre, steel, dark, seg=16))
    # Contoured aluminum deck with rubber grip pad & rear fender
    body.append(vl.box((-0.02, 0.175, 0.0), (0.72, 0.055, 0.17), paint, bevel=0.015))
    body.append(vl.box((-0.02, 0.205, 0.0), (0.64, 0.012, 0.14), dark))
    body.append(vl.box((-0.38, 0.26, 0.0), (0.18, 0.025, 0.075), dark, rot=(0, 0, 0.35), bevel=0.008))
    # Folding gusset neck + angled steering column + T-bar handlebars + LED headlight
    body.append(vl.cyl_axis((0.30, 0.19, 0.0), (0.37, 0.32, 0.0), 0.026, 0.026, paint, seg=10))
    body.append(vl.cyl_axis((0.38, R, 0.0), (0.28, 1.12, 0.0), 0.022, 0.018, steel, seg=10))
    body.append(vl.cyl_axis((0.28, 1.12, -0.22), (0.28, 1.12, 0.22), 0.014, 0.014, dark, seg=8))
    body.append(vl.box((0.29, 1.12, 0.0), (0.06, 0.045, 0.07), dark, bevel=0.01))    # dash display
    body.append(vl.box((0.33, 1.07, 0.0), (0.04, 0.035, 0.04), head_m))             # LED headlight
    vl.export_vehicle('escooter', {'Body': ((0, 0, 0), body)}, cam_dir=(1.1, -1.3, 0.45))

def build_all():
    build_sedan()
    build_pickup()
    build_city_bus()
    build_food_truck()
    build_car_carrier()
    build_ebike()
    build_escooter()

if __name__ == '__main__':
    build_all()
