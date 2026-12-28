# Camera and cards #2 (2026-12-28), on fix/fresh-eyes. READ FIRST

FIRST PART, code at ac71153575: item 1 done, with one number over the limit (lathe on Low, below).
Whole frames against 74984ff89, the real job with the game's own follow camera (`LOG=1 node scripts/perf-same.cjs <A> <B> fast|high play_weld|play_lathe|play_farm|play_la 600 2`, one area a call, nothing else running):
| | High | Low |
|---|---|---|
| floor weld | +1.7 % (+/- 0.8), before the cure, not measured again | +4.7 (2.4) -> +1.8 (1.0) after it, three browsers of each |
| lathe | +1.9 (1.7) | **+4.0 (0.6)**; held to the old view -0.4 (1.7) |
| farm yard | +0.1 (0.5) | +1.0 (1.9) |
| LA street | +0.7 (1.4) | +0.1 (0.4) |
Cure: fcamWorksWith asks last which machine a mesh belongs to. The lathe on Low is over 2 %: the camera's own code costs the same (1.17 and 1.16 ms, profiled), the view that shows his hands looks at another side of the woodshop, which takes longer to draw. The coordinator decides. Same view: INB='{ const f = fcamSightYaw; fcamSightYaw = (V, dt) => { f(V, dt); return null; }; }' (and fcamWorkSide for the weld).
Tests: the whole affected set once on 717f77f: two failed (a wall clock in the robot cell's longer look; the test that forbade the words "Helmet down"), both cured; then the 84 files js/machines.js reaches (811 of 812), the last one cured (its exception named the replaced words) and run with the card test, 4 of 4. NOT the whole set again. Smoke 168 models, 0 page errors, on ac71153; build:site on ac71153, build:web on 717f77f.
Robot cell played: he watches about 12 s (was 2.5) and leaves, no jump, no page error. He wears no helmet there yet, no card says so.

SAFETY GEAR, begun, NOT loaded by index.html, never run: js/facegear.js. The welding hood's own movement (weldHoodCarry) with another hood swapped in: a post with a hook, faceGearOn / faceGearDown / faceGearOff(ctx, ...), fit by SKIN_WELD_HOOD. Calls are already in js/additive.js (ded) and js/woodshop.js (woodTurnBowl), behind `typeof faceGearOn === 'function'`. To do:
1. Build the shield: `blender -b -P tools/blender/workshop/face_shield.py` (written, never run; it runs parts of weld_hood.py); look at it; LICENSES.md.
2. Places for the posts gearDed (Workshop 1, near the cell's stand 0.16,-3.3) and gearLathe (north 3): `at` is 0,0 for now. Then the layout tests (north-rows, shopvisit-areas).
3. `<script src="./js/facegear.js">` after workgloves.js in index.html; affected tests; a test of its own.
4. Look: gloveAt's new fifth argument (how far off he may stand) is 1.6 for the post; the shell mesh `hood_lens` must stay clear (material name /clear/); hats and horns go by weldRig.hood (skinHeadwear); cut short: faceGearSettle.
5. Pictures front and side, Classic, largest and smallest head; scripts/skin-hood.cjs for all 30.
Glasses: js/metalbench.js has real ones he puts on at the wood bench (metalGlassesGo); METAL_FACE is one place for every skin, whether they fit the other 29 was not looked at. Use these for js/cnc.js 829 and 1381, js/woodshop.js "Ear defenders, safety glasses" (1630, ear defenders are not worn either) and, tinted, js/glassstudio.js 925. Respirators (js/additive.js): nitrileFor / nitrileDone already stand round each powder step, that is where it goes on and off; else take the words off.
Items 3 to 5 (spool, bevel in the lift, driving practice, farm lane, portal and dust, lens jumps in the mixer drive, surf in the water): NOT begun.

---
# Camera and cards #1 (2026-12-28), on fix/fresh-eyes over trial/update4c 74984ff89. READ FIRST

DONE
1. Follow camera (js/followcam.js). Measured with `scripts/play-check.cjs ... --sight` (ten looks a second, rays against the whole scene; sight.json says when, by what and why). Seconds, before -> after:
   | scene | head hidden | hands behind his back or a thing | jumps |
   |---|---|---|---|
   | milk house (44 to 120 s) | 59 of 60 -> 2.6 of 70 | 53 hidden -> 0 hidden, 4 behind his back | 0 -> 0 |
   | floor weld (from 200, after from 190) | 0 -> 0 | 73 -> 0 | 0 -> 0 |
   | bench weld | 0 -> 0 | 0.3 -> 0.3 | 0 -> 0 |
   | lathe (woodturning) | 1.9 -> 1.9 | 109 -> 3.4 | 0 -> 0 |
   | woodshop | 1.8 -> 1.9 | 4.9 -> 5.4 | 0 -> 0 |
   | glass studio | 1.4 -> 1.2 | 12.4 -> 10.7 | 9 -> 9 |
   | mixer (441 to 497 s) | 0 -> 0 | | 0 -> 2 (0.8 u in a frame, not looked into; he drove another line) |
   | drive1 | 12.5 -> 12.4 | | 93 -> 93 (the part puts him elsewhere) |
   What changed: a door's leaf always fades; what he tows never does (fcamTowed); welding is work (fcamAtWork); the weld is seen from the open side; both hands or head hidden 2 s: the view swings at 0.7 rad/s (fcamSightYaw).
   The camera code's own time, two runs each, ms a frame: lathe 0.61 and 0.89 -> 0.54 and 0.57; floor weld 0.88 and 0.83 -> 1.06 and 1.06. WHOLE frames and the graphics levels were NOT compared.
   Surfing: that run (lado-coast-pacificSurf) ended in the board shop; the view in the water was NOT played.
2. Cards, part of it: keloStepAt (js/scene.js) says "Going to ..." until he is there; used for the e-scooter's cable (seen live) and the preflight (not played). After a seam "Part 2 of 5 is on" (seen live). No empty quotes (js/main.js, js/lasurfer.js; by test only). The first part "onto the floor pallet". The welding helmet hangs on its hook from the start and he takes it from there (seen live: weld-card-and-hook.jpg); the way with a helmet from the Storehouse (weldHoodToHook) was not played.
   Pictures: camera-before-over-after.jpg, weld-card-and-hook.jpg.

TESTS: test:affected --base 74984ff89 picked 481 files: two failed (the plain clock in fcamSightYaw, the cut-out code in la-boards), both cured; after that only the files that read followcam, welding, scene or main were run again (721 of 721), NOT all 481. Smoke: 168 real models, 0 page errors. build:site and build:web run. Lathe, floor weld and milk house played again on the last code.

OPEN, in this order
- DED cell: he wears NO helmet yet, only the untrue words are gone. Way: weldRig.away (js/farmweld.js farmWeldAway, farmWeldAt, weldHoodCarry(1 / -1)) lets the hood hang and be put on anywhere: a hook at the cell. He does about 3 s there and leaves: let him watch the start first.
- Lathe: "Face shield down" still said, none worn. Way: a clear shield with the hood's node names (hood_gear, hood_shell, hood_lens, the marks; tools/blender/workshop/weld_hood.py) goes on by the same movement and by each skin's `hood` size. Then all 30 skins: scripts/skin-hood.cjs.
- Said and never worn (found by a text search, not a full list): "Respirator on" js/additive.js 1630, 1636, 1637, 1680, 1687, 1688, 1852, 2066, 2067; "Safety glasses on" js/cnc.js 1381; "Didymium glasses" js/glassstudio.js 925. Gloves are really put on (nitrile, heat, cut, leather). Ear defenders and aprons: only searched for by "on/down" words.
- "Picking up the spool" is said while he still walks to it, about 10 s. "Bevel rubbing" in the lift.
- Item 3 (practising driving a real short round, js/skills.js practiseSkill line 125), item 4 (farm lane from (306,-25)), item 5 (portal's stone, dust, frame time of both): NOT begun.
- Then test:affected --base, smoke, both builds.
Do-files for play-check: prepare() of scripts/all-jobs-list.cjs in front of the call, e.g. makerWeldRun or runMachineJob("woodturning", {}); "lathe" is no key.

---
Follow GEMINI.md sections 3 to 5. fix/fresh-eyes (Fresh eyes #1, 2026-12-28), on trial/update4c 0987489fd + fix/quarry-shift2 7e0f4274e (merged in for js/softdust.js). No PR.

All played with the follow camera. PC = `node scripts/play-check.cjs --out o`. "Prepared" = first `prepare('')` or `prepare('farm')` of scripts/all-jobs-list.cjs, then the call named. Live = 7646c03fc. Pictures: fresh-eyes/.

## Grade 1 (he will notice at once)
| place, moment | what is seen | again | live |
|---|---|---|---|
| Milk house, bottling milk, he at (419.8,-100.4), (419.4,-97.3) | the grey door leaf fills the screen over 60 s, he is not seen (milk-door.jpg) | PC --part jobmilk --seed 11 --every 5 --from 44 --to 120; seeds 7 and 11 | not played |
| Farm, "Driving the mixer to the mill", (367,-162) to (349,-164) | the blue feed mixer is gone behind the tractor for about 12 s (456 to 468 s), a grey plate stands there, then it is back (mixer-gone.jpg). Cause not traced; the camera's fading is a guess | PC --part farmday1 --every 3 --from 441 --to 497 --game 720; twice | not played |
| Workshop, welding a stool on the floor pallet, (54.3,-21.1) | the plasma table's red beam stands before his head and hands for the whole 80 s of a seam (weld-gantry.jpg) | prepared, makerWeldRun({ make: "stool", product: "A welded steel stool", metal: "steel" }), --hour 9 --day 200, from 196 s | the same |
| DED robot cell | the card says "Helmet down. That arc is bright." from the way to the e-scooter on; no helmet is put on; at the cell he does about 3 s of work, his back to us (robot-cell.jpg) | prepared, runMachineJob("ded", {}), --hour 10 --day 200 | the same text and steps |
| "Practising driving the ... (run 1 of 2)" | gets in, hardly drives, "That was hard, but I did it!": grain truck 5 u in all, bulldozer 10, pickup 20. A run 2 never shows: the way home is the second | prepared 'farm', practiseSkill(...) of each | the same: 5, bulldozer 1 (gave up), 15 |
| Farm lane, (306,-25) through the gate into the yard | a smooth plain sheet, no gravel in it, with a hard edge against the real gravel (farm-lane-new-over-live.jpg, upper half new) | fresh-eyes/look.cjs | the same |

## Grade 2 (on a closer look)
- LA, swimming in the surf: the card shows empty quotes ("") under "Swimming out through the surf" and "Waiting for white water" (js/lasurfer.js sets speechBubble = '', line 671; also line 575 "Paddling out"). surf-card.jpg. "Standing up in the shallows" and "Here it comes, riding it in!" stay on the card all the way up the beach. Live not played.
- Lathe: "Face shield down", none on him. "Bevel rubbing, long curls of cherry flying off" stays while he rides the lift (live too).
- The card is ahead of him: "Unplugging the e-scooter" from 12 to 48 s while he runs 120 u to it; "Preflight walk-around" 130 u from the balloon; "MIG welding part 2 of 5, 1 min left" while he fetches part 3; "The first part off the stock and onto the table" when it goes on the floor pallet.
- To the Workshop he runs past it (51.7,-33) to the e-scooter 45 u on, and rides 35 u back. Live not compared.
- Yo-yo: he stands ankle-deep in the lake at (4.3,13.9) for about 165 s, card "Tricks", and does the same at 22:30 in the dark. Live the same place and time. PC --save .claude/handoffs/fix-new-game3/summer-27.0.json --hour 9
- Late December stays full night until after 8:20, first light about 8:40 (reckoned for Kelowna the sun is up about 8:00). Live the same.
- Town, by the Vehicle Yard sign (20,2): a smeared grey patch with a ragged edge between lawn, gravel and concrete. Live the same.
- "Rolling the grain": about 30 s in the tractor's seat, nothing seen to move.
- Parking the grain truck, 234 s of farmday1: one picture straight down on his head. Seen once.

## Grade 3, or not sure
- Packing eggs: a red-brown dot under the table's edge beside his knee for 12 s and more; an egg in the air or on the lower shelf, not settled. PC --part coopeggs --cam 2.4,1.6,-1.6 --from 120 --to 150
- The way to the packing shed: a dark wall fills the screen for under 3 s at (342,-138).
- The welding helmet waits on the bare floor by the wall.
- Lift from floor 3: one picture of only a white wall at 376 s; not there when played again.

## Cured here (tests/fresh-eyes.test.js)
- Old mine portal (js/nextgen-world.js, tools/blender/buildings/mine_portal.py): stood on the ground's formula, one leg in the air. Now a timbered, planked-up portal placed on the DRAWN ground, looked at again when the pit changes. portal-before.jpg, portal-after.jpg (after it only the stones' colour was changed, greyer: not looked at again).
- Dust over a running plant (js/realism.js): soft puffs over the feed bins. Looked at with 0.3 thickness; now 0.42, not looked at again.
- Tests: 76 affected files passed before that last change; after it only fresh-eyes and solid (37 of 37).
- Cost, by its own clock: dust 2 µs a frame, one draw; looking for the portal's place 0.35 ms once, 2.9 ms every 8 s while there is no place for it. Whole frames (the 2 % rule) were NOT compared; the portal is 2,968 triangles in 5 materials.

## Watched, and not
Watched: bench weld, a small star at the table, DED cell, lathe; about 10 clock minutes each from 8:00 and 13:00 (new game, winter), 9:00 summer save, 9:00 winter save, 7 minutes at 22:30; pickup, dump truck and e-scooter out and home; farm morning, breakfast, milk house, eggs; LA swim. No page error in any run. Not every sheet was opened.
NOT done: a whole day of either game; a third tool job; surfing on the BOARD (laGoSurfing swam: he had none); LA streets (the part ended with him standing at the station); the signs and section words from near (looked at only as they came by: nothing wrong seen; the numbers say 171 signs, none unlit, and the ones it calls hidden are machine plates behind their far stand-ins); a comparison with live where it says so.
fresh-eyes/look.cjs <site> <out.jpg> <setup.js|-> <views.js>: fixed views on one sheet. It leaves the game's own camera where it is, so buildings far from Kelo are not drawn: put him there first.
