Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models14 (Items and hands #3, 2026-12-23), from fix/item-models13 e724466c, with trial/eightythird 1e7c61f3 joined
## Done, each played live before and after (scripts/pop-check.cjs)
- BUG-331. Train: up to the ticket reader (js/latrip.js laBoard; 65 cm before). Surfboard: the one he carries is laid on the water, lain on, paddled, ridden, picked up (js/lacoast.js laBoardOnWater; clips paddle, surf; indoorTrip.lean). Casting notice and tacos: his palms stay on a thing as he sits down (js/kelo-handoff.js H.seat); fish tacos were a whole 66 cm fish, now items/fish-tacos.glb.
- Indoors he stands as soon as his way is over (keloHandoffCan): a print, sheet, blade or board was in his hands at once.
- A thing on a table: round to the side he gets nearest to (js/garage.js garageStepTo; a bracket came over 1.1 m).
- What he set down is never tidied away beside him (KELO_HANDOFF.ghostNear): the board on the woodbench was gone after 3 min.
- Glass keeps its size as he takes it; the empty hanger is measured anew (keloHandoffForget); e-scooter off its dock by the hand on that side; an electric bike stays on its stand, he gets keys; the film slate in a crew member's hands.
## Checked
- Pop-check, all parts with other dice (SEED=31 NOCULL=1), back- and re- of every machine, day2, live1, live2: 0 page errors. Not on one build: the queue went on over five builds as cures came in; parts with finds were played again, the others not.
- Affected tests on the join: 3663 of 3663. Frame time against trial 1e7c61f3 (JS ms, GL not drawn, 20 turns): High town -4.5 %, north floors 0.0 %; Low town +1.9 %, north floors -4.1 %. A save made on main's build loads: wallet, belongings, vehicle there, 0 page errors. Full gates and build:web: not run.
## Open
1. Electronics floor's (js/electronics.js): front panel and lid of the weather station, hands 62 to 90 cm off, 12 frames 33 m from what he holds. fix/factory-line5 8f8e763f may cure it: not played.
2. Planer: right hand 23 cm off for 5 frames. Bike helmet 21 cm for 3 frames. Hanger 22 cm for 4 frames as it comes off its hook.
3. Coastal Beach Gear (js/lacoast.js laBeachGear) has only stand-in goods: what he buys there comes from nowhere. It needs real stock (js/lahollywood.js stock slots).
4. The maple board comes off the rack in place of a small bundle (js/woodshop.js woodRackTop): other size.
5. live3 to live6 were not played. Not seen in pictures: the slate on Sound Stage 2 (same code as the backlot's, which was seen).
## Commands
SITE=<site> NOCULL=1 SEED=31 JOBS=1 LOG=1 node scripts/pop-check.cjs <part> out.json. Pictures: SIDE=3.4 FAR=4 SITE=<site> node scripts/pop-film.cjs <part> '<card>' out.jpg.
node scripts/perf-two.cjs <trial _site> <branch _site> high|fast town,floors 20 (nothing else running).
