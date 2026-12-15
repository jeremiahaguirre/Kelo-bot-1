# Plant models (Blender)

`batch.py` and `asphalt.py` build the concrete plant and the asphalt plant in headless Blender 4.x:

    blender -b --python tools/blender/plant/batch.py      # -> assets/models/plant/batch.glb, batch-far.glb, batch.solids.json
    blender -b --python tools/blender/plant/asphalt.py    # -> asphalt.glb, asphalt-far.glb, asphalt.solids.json
    node scripts/plant-models.mjs                         # -> js/plantmodeldata.js (colliders, marks, specs)

(Blender's glTF exporter needs numpy for Blender's Python: `apt-get install python3-numpy` on Ubuntu 24.04.)

Real plants at their published sizes (each script lists its sources and marks the estimates "est."):
- concrete: a MEKA MB-100M type mobile central-mix plant: an 18.71 x 3.10 m chassis (4.54 m high for transport),
  a 2.0 m3 twin-shaft mixer discharging at 4.3 m over the lane, four 15 m3 in-line bins, a 1.0 x 15.63 m weighing and
  transfer belt, cement (1000 kg) and water (700 kg) weigh hoppers, two 75 t silos with D273 screws, plus a water tank,
  admixture totes and a control cabin;
- asphalt: an Astec Vantage type portable drum-mix plant, a 1.52 m x 9.14 m (5 x 30 ft) Double Barrel drum, four
  2.9 x 3.0 m cold-feed bins, a pulse-jet baghouse with its fan and stack, a drag slat to a 90 t silo over the lane,
  and a 30,000 gal heated bitumen tank (16.87 x 3.30 x 4.06 m).

`pkit.py` (on `../vehicles/vkit.py`) is the kit: metres, x east, y up, z south toward the load lane, the origin on
the load point. Top-level Empties are pieces (custom property `plantLabel`, the hover label); `_solid`/`_round` pieces
are colliders, from their bounds; `mark_<name>` Empties are where Kelo-1 stands, climbs and works; the game animates
the named nodes (`belt_*`, `screw_*_spin`, `drum_spin`, `screen`, `gate_*`, `flame`, `glow`, `beacon_*`, `fill_*`).
Details (rails, rungs, braces, idlers) are left out of the `-far` file, which is otherwise the same model joined
per material. js/plantsite.js loads them; tests/plant-models.test.js measures them. CC0 (assets/LICENSES.md).
