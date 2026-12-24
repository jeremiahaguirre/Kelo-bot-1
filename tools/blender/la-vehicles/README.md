# The Los Angeles vehicles (CC0, own work)

One script a vehicle on the detail kit of `../vehicles/look.py`, with `carkit.py` for what cars share (one skin round the body, windows, wheels).

    apt-get install -y python3-numpy
    blender -b --python tools/blender/la-vehicles/sedan.py        # sedan.glb and parked-sedan.glb
    # coupe.py (the Kuber), crewcab.py (pickup.glb), bus.py, foodtruck.py, carrier.py, ebike.py, escooter.py

`DRAFT=1` in front: two seconds, no budget, never commit it. `js/lamotors.js` puts the parts on: `Body`, `Wheel` (its place on the axle here is only for
the test that everything holds together), `Door` (the Kuber's, on its hinge), `Sig_L` and `Sig_R` (indicators), and binds the materials it paints or lights by name: CarPaint, BusPaint, BusStripe,
TruckPaint, TruckCab, ServingGlow, HeadLamp, BrakeLamp, BusHead, BusSign, TruckHead, CarrierHead, ScooterHead, BikePaint, ScooterPaint.

`carousel_horse.py` is the pier carousel's horse (js/lacoast.js), a script of its own: one carved skin with its tack laid on it, in the game's units round LA_HORSE.

`carousel_horse_far.py` (run after it) makes the same horse as one skin of few faces with its carving baked on to pictures; `carousel.py` is the carousel round them, near, further off and its shadow. All three need numpy for Blender's Python.
