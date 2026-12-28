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
