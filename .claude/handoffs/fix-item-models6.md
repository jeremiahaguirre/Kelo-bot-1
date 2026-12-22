Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models6 (Item models #7; holds fix/item-models5 dfa94468 and main 2c1ff04a)
## Done
- BUG-136: js/longtools.js keloLongLow and the last step of keloLongHold: no end of a held tool goes under the ground as he starts or stops (unit replay 47 -> 1 cm; a shovel's own bite is 10). The handle passes beside his helmet.
- BUG-123: indoors the top of a tool held head up stays under 1.87 m (KELO_LONG_TOP). longtrip.cjs, 1.7 m rake: 0 frames in 2 runs.
- BUG-125, 126: js/heavygoods.js + PUSH_TOOLS.handtruck and .bin (js/pushtools.js, `lean`: tipped back onto the wheels, pushLean/pushStraight). Weights are from search summaries, pages not opened. heavy.cjs at 3x: hydrant, barrel, net wrap, bin home from the Post Office, 0 real jumps, palms 8 to 20 cm.
- BUG-133: waterPlants and feedPlants fetch the can / the bag first. Can's far hand 5 cm.
- BUG-134: jobBundle: shovel + float (or rake) in one Storehouse visit. Well foundation 257 s (was 529). Used by farm.js, plants.js, landscape.js roads.
- BUG-132: items/post-driver.glb, held by its two handles (KELO_HANDLES, js/animations.js).
- Live at 2x: farm, plant, fill, haul all finish, 0 page errors.
## Open
- js/assembly.js:928 (Workshop #15) still makes two visits: pass its shovel regex as 4th argument of jobToolBring.
- After the job each tool is put back in a walk of its own (putAwayItems, js/storehouse.js): far jobs walk twice for two tools.
- Planting with a shovel and a can: two visits (a can does not go into a bundle).
- "40 cedar decking boards (3 m)" are put back in his arms: far over 25 kg.
- BUG-104: loadingBayRun still has no caller. More than 6 heavy things: the rest wait inside the Post Office, not drawn.
## Gates (code 5c7cdc74 or its docs-only successor)
npm test 2850 pass, 0 fail, 0 skipped; syntax and duplicate names clean; build:site, build:web; smoke 151 models / 0 errors. Old save (made on main) loaded with 0 errors on the code before the last fix in js/motion.js (he walks out of something that turns solid round him, 22 cm in one frame before); an old save with a hydrant in it only in tests/heavy-goods.test.js.
