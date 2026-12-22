Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models8 (Item models #9; trial/thirtyninth ca73267 + main be6a819)
## Done
- Step 1, joined code live (warp 2, rendering off, free will paused): Storehouse with shovel + float in one visit, hammer then crowbar in two, and the pallet truck with 40 boards over the meadow: 0 page errors, 0 jumps, grips within 7.7 cm. Reported.
- BUG-176 (main 6a956ab has it too: same skipped branch, read in js/storehouse.js, not run there): with one tool in his hand and another lying outside, "put back" conjured the second into his hands at the belt and left its model outside. Fixed in js/storehouse.js putAwayItems, test in tests/storehouse-slots.test.js, seen live (he walks again for it).
- Belt and terminal (goes with BUG-173; js/basements.js asrsPlaceJob, js/kelo-handoff.js D.stood, js/longtools.js KELO_LONG_LIFT 6 -> 4): his hands no longer leave what he holds. Before: up to 34 cm off and jumps of 22 to 38 cm on some runs. After: two runs of shovel + float, 0 jumps, hands within 13 cm.
- BUG-172, sizes: js/items3d.js setCarriedObject has no 1.4 cap for models in metres; ITEM_REAL_LONG gives the real length of ones drawn at a display size (crowbar 0.76 m, paint roller 0.40, burlap sack 0.75, trowel 0.30, suitcase 0.66).
- BUG-172, long ones: js/longtools.js kind 'bar' (over 1.25 m, slimmer than 0.42 m): two fists, on edge, top leaning ahead under a door's head. Cedar boards (2.44 m) out of the Storehouse, through the door and back: 0 jumps, hands within 6 cm.
- Affected tests: 352 files passed before main was merged in (main brought documents only).
## Next
1. BUG-172, the rest: backpack (js/itemmodels.js imBackpackModel) and burlap sack (js/items3d.js, the /sack/ stand-in, a stretched ball) bend like cloth: SURFACES[..].soft in js/surfaces.js:335 and softBoxGeometry in js/softness.js. Real models: camera tripod (a grey ball on a foot now), canoe paddle (drawn as a canoe), bamboo and flag pole (a log), cello; crowbar is a plain rod; "A rolled rug" is a flat rug. Surfboard (2.74 m) is held crosswise: too wide for a door, not slim enough for 'bar'.
2. The contact sheet: `hold.cjs SITE PORT out.jpg "a|b" both`. 55 names were run for size, but only 15 of them looked at. Its L/R numbers are to the nearest corner point: meaningless on long boxes, use livejob.cjs `bar`.
3. BUG-151, the rest: NOT started, Forklift #1 (session_014qc4kGy2ba63SgrppuL3AY) NOT contacted yet. js/heavygoods.js heavyBring, heavyHome, HEAVY_PALLETS.
4. BUG-175 (js/welding.js cylinders and stock), BUG-173, BUG-174 (the corner was 8.4 cm in the ground again; heavyStand and heavySetDown keep it level): NOT started.
5. Two old saves in mid-job, full gates once: NOT run.
## Open, unverified
- The bar carry was seen standing outdoors and measured in the Storehouse only; not in the Workshop, on stairs or in deep snow.
- A hammer's far hand shows up to 28 cm in the probe: it is held in one fist, the other hand is free.
## Commands
NODE_PATH=$(npm root -g) node scripts/item-probes/livejob.cjs SITE PORT store|store1|bar 2 (about 1 to 2 min each; new jobs), heavy.cjs SITE PORT out.jpg "40 cedar decking boards" 2 bring (3 min). Build a copy of _site for each run: a rebuild under a running probe breaks it.
