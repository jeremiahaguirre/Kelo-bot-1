Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models7 (Item models #8; holds trial/thirtyfirst e3f4fe6 and main)
## Done
- Jumps are measured on the game's own clock now (scripts/item-probes/livejob.cjs: his fixed walk steps, sampled at the end of the game's frame). The well job at 2x: done, 262 s, 0 jumps of him or his tools. The 15 of before were long frames: his walk runs up to 10 steps of 1/60 s in one.
- Fence to its end (from 97.5%, and from 90% before the driver fix). Two real bugs: in winter he took the farm's ditch for the frozen lake and stopped at it (js/weather.js); after a break he went back to the run's first corner (js/farm.js).
- The post driver jumped 30 cm between stroke and carry: one eased motion now (js/animations.js keloHoldInHands).
- BUG-151: js/heavygoods.js weighs by name (heavyWeigh). Over 25 kg: hand truck, or on wooden pallets with the new long-fork pallet truck (push-pallettruck.glb), in the pallet yard x -22 to -6.4, z -45, -58, -71. heavyBring takes one to a job, heavyHome fetches it back. Used by js/projects.js, js/disposal.js, js/machines.js. 21 places of each kind, all drawn. heavy.cjs with `bring`, 40 boards over the meadow: out and home, palms 7 cm. Where the truck finds no way he takes the stack load by load, under 25 kg or in the barrow (heavyArmfuls, megaHaul): boathouse deck live, 12 boards in two barrow loads, 0 jumps.
- BUG-152, BUG-153: jobPair / jobToolPickTwo (js/jobtools.js), both onto the belt in one Storehouse visit. Live: well (shovel, float) and planting (shovel, can). js/assembly.js:926 passes its shovel (tests only, not run live).
- Old save from main, in the middle of planting with the shovel in hand: 0 errors, all things there, the next planting finishes.
- "A sledgehammer" was drawn as a sled.
## Open
- BUG-151, the rest: the pallet truck does not get through between Storehouse and Workshop. Planned from the pallet yard: 3 m boards reach the lane and the pit, not the Post Office, Main Street, weld shop or hangar; a 1.2 m pallet reaches all of those but the hangar. So over there it is loads by hand or barrow, and unused boards stay at the site: the way BACK by truck is only proven on the meadow. Wanted: the forklift, or a pallet place on the town side.
- Sweep of 50 things: all 50 seen from the side, only 14 from the front (a wall was in the way; hold.cjs stands him on open ground now, run it again: `hold.cjs SITE PORT out.jpg "a|b" both`). Too small in his hands: Cedar boards 0.88 m (2.44 m), Copper pipes, a kite and a guitar 0.87 m; a crowbar, a paint roller and a burlap sack are held at scale 1.0, not 1.6 (js/items3d.js setCarriedObject cap). A backpack and a burlap sack look stiff. "A camera" is a studio camera on its tripod.
- Watering can, walking: far hand 29 to 37 cm for 5 of 187 looks (before the pouring starts?). Post driver taken up from the ground: 23 cm for a moment.
- Pallet on uneven meadow: a corner up to 8 cm under the ground. One step of him of 14 cm in a 17 ms frame as he takes hold for the way home.
- Not run live: megaHaul's pallet loads and armfuls, the pit, the Workshop supplies, steel over 3.7 m (set down at the site), the kinds other than the 40 boards. Weights by name are estimates.
- Gas cylinders and bundles of metal stock (js/welding.js) have no weight in their name and are still carried: owner Electronics #3.
- tests/north-heavy-stock.test.js: 2 failures, the same on trial/thirtyfirst (Workshop #16).
