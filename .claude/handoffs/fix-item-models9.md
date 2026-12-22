Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models9 (Item models #10; from fix/item-models8, main merged in)
## Done
- 57987823: main merged, BUG-176's fix; full gates (3015 pass) and two old saves in mid-job (scripts/item-probes/oldsave.cjs). Reported.
- BUG-151. js/pushroute.js pushRoutePlan: straight, then over one or two PUSH_STOPS, then from the other end (gone backwards), then with all its patience. js/heavygoods.js heavyPlaceNear tries up to 24 places round the goal, planned over frames before he sets off; none in water or on the crate pad's way. Stacks taken out by hand shrink on their pallet (r.out, heavyTaken); leftovers come back by the armful (heavyHomeLoad, one armful a go). js/chores.js choreStand has time for long slow ways; choreGo does not count planning as standing still.
  Live, no snow: 40 boards of 3 m, yard to the Workshop's front and home. In deep snow he goes at a quarter of his pace: that trip was only seen to time out before choreStand's fix, not run again.
- BUG-174: heavyLie lays a pallet on the slope: at most 2.4 cm in the ground (8 before).
- BUG-175: push-cylindercart.glb (chain shown when loaded), HEAVY_GOODS cylinder (33 kg) and stock (45 kg, est.), both stand in the yard row. js/welding.js weldGasReady, weldRollCylinder: cart to 1.5 u behind the welder, then rolled on its edge onto the rack. The cylinder is a real 125 cu ft one now (178 mm, 43 in). While he pushes something in the wing its machines count as obstacles (heavyWing).
- Coordinator agreed: no hand-over place; goods for the far north yard are Forklift #2's (session_014qc4kGuDe6vjR5sz4298Z7), from its own store place in the hangar.
- Second full run on d25a81b5: 3016 of 3017 pass; the one failure was an old expectation (the cylinder on a shelf), corrected after it, its file passes. Builds, smoke 153 / 0, both old saves load with 0 errors, nothing missing, and the next job finishes; gas.cjs fetch passes with the cart's new place.
## Next
1. BUG-104: the shop trolley (js/loadingbays.js trolleyHeld, TROLLEY_TOOL) gets a job: parts and tools between stations on one floor, both hands on its bar, 0 jumps.
2. BUG-173: watering can's far hand (js/plantcare.js pcHoldCan; 29 to 37 cm for a moment while walking), post driver 23 cm as it leaves the ground (js/kelo-handoff.js).
3. BUG-172, the rest: see fix-item-models8.md, Next 1 and 2. NOT started here.
4. Full gates again after that. In the second old-save run the boards were not in his hands after loading (they were in the first): out, and the next job brought them home. Not looked into.
## Open, unverified
- The way to the welder crosses the weld pallet on the floor (WELD_PALLET): it is no obstacle in heavyWing, and with it as one there is no way in. Move the pallet spot or the crane base (js/weldcrane.js), with the welding owner.
- A cylinder used up vanishes from the rack, as before. Cylinders in the yard row stand there unchained.
- A weld does not take metal from the bundle: the pile on the table is drawn always, as before.
- One planning step can take about 100 ms: findPath (js/scene.js) after obstacles changed; seen once in 4 plans, all other steps up to 11 ms.
- Rolling: his hands on the cylinder were not measured (gas.cjs roll stays 0: its test for the pose never fires).
- megaHaul's loads from the pallet yard (heavyPile) not run live; heavyHomeLoad was (4 boards).
- The probe's "him" jumps are walking on long frames (warp 3), not checked against the game's clock.
## Commands (NODE_PATH=$(npm root -g); build:site first, copy _site for each run)
scripts/item-probes/: bring.cjs SITE PORT W D all (plans only, 1 min) | DRY=1 heavy.cjs SITE PORT out.jpg "40 cedar decking boards (3 m)" 3 "53.5,4.4" or loads | gas.cjs SITE PORT out.jpg fetch or swap 3 | oldsave.cjs OLD NEW PORT plant or bar
Blender 4.0 needs numpy<2: pip download it for Python 3.12, unzip, PYTHONPATH=<dir> blender -b --python-use-system-env --python tools/blender/buildings/push_tools.py -- cylindercart
