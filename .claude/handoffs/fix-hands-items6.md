# fix/hands-items6 (Hands and items #6), from fix/hands-items5 c1582a56

Measured with scripts/hands-check.cjs on High or without pictures, the game on the checker's clock. Affected tests against c1582a56: 101 files passed. No full gates.

Done
- BUG-458: the card names the vehicle he practises on (e-scooter, bike, tow truck, skateboard...); the skill itself stays shared between bike and e-scooter, old levels stay. "Ride your scooter" in chat finds it (it looked for a bike). js/skills.js. Seen on High.
- Grain truck (BUG-342's rest): its name "...with a 20 ft box and roll tarp" was read as two things, so he had a small truck beside a folded tarp and no side to put a filler on. js/farmmodels.js (rule marked whole). Now its real model, filled at the pump by nozzle 45 to 100 %.
- BUG-465: a climb in ran its first frame before its pace was set. js/kelo-cab.js. The combine's 39 cm frame is gone (under 20).
- BUG-463, the lake in the hull: js/boatwater.js (new). The rowboat's floor went up to 12 cm under the lake at the stern as it gathered way; the lake is not drawn inside the hull of the boat he rides. Seen before and after from above. The pale sheets were the morning mist: World looks #2 (fix/world-looks2). Their cure 1492b531 watched while he rows (7:00, High, eight pictures, without this branch): the hard edges are gone, but in two of the eight (44 s at 18,36 and 89 s at 5,26) a pale veil still lies over the whole boat. Told them.
- BUG-464: no grass on the depot's apron and in its bund (js/fueldepot.js). Seen before and after.
- Fuel trailer: the hose reaches 8 m (was 6, a metre too short for the crusher); a truck that does not get along its line goes to a stop beside the machine. Proven from their own bays: bulldozer and jaw crusher 45 to 100 %.
- BUG-331: fish tacos 31 to 4 cm, casting notice 25 to 17 cm, waiting for the train at most 9 cm (js/kelo-handoff.js: his palms stay on what he carries as he sits down and gets up; what is handed over a counter comes within his reach).
- New, cured: in the celebration his arms fell 78 cm in one frame and went up again (js/kelo-clips.js).
- BUG-359, hands: planer 4, helmet 5, hanger 8 cm at most for the hand that holds it, walking and turning (scripts/item-probes/grip.cjs); the other hand hangs free. Up to 11 cm (planer) while it is set down.
- hands-check.cjs also takes every part of solid-check.cjs and measures what he carries, as it moves ("carried ...").
- Frame time on High, software drawing, build before #5 (4587a8b5) against this one, same views in turns: depot from afar 1322 / 1227 ms, at the pump 1091 / 1171, shore 1082 / 1188. With and without the lake's new shader: shore 1067 / 1048, lake 1509 / 1302. Up and down alike: no cost seen beyond the noise. Fixed views, not a walk; the hose was not in use.

Not reproduced
- BUG-456 (0.84 u as he gets on): bicycle from 24 places, e-scooter off its dock with snow on the ground from 12 sides, old and new build: no frame over 20 cm as he gets on. The climb's first frame (BUG-465) may have been it: not proven.

Open
- BUG-342's rest, Driving #39 (told, looking at it): the empty low-loader sticks at (68.5,-109.3) on its way to the pump; the pickup with the trailer stops 19 u short of the paver (8,-161) and says it is there. Screening plant: it stood in the pickup's way at 60,-62; moved to 160,-115 on fix/solid-vehicles8: try again once joined.
- BUG-463's last part, Driving #39 (told): bow spray and wake rings start inside the hull (js/vehicles.js, 1.3 u ahead and 1.9 behind; the hull is 2.94 either way).
- BUG-331 surfboard (js/lacoast.js laSurf..., "put the board under Kelo"): the carried board is set down with setCarriedObject(null) while a second one (laSurfboardModel) is put under him in the same frame, and a third is in his hands afterwards. To do: lower the carried one itself with opts { to, parent, placed }, turn its long side forward under his feet over half a second, and take the same one up again. scripts part lado-coast-pacificSurf stops at its start ("something solid in the way at -239.4,77.2"): cause not looked for.
- BUG-359: the maple board's size, and Coastal Beach Gear's stand-in goods: not looked at.
- BUG-363's rest: snowmobile trip 186 s against 108, chop a tree 1391 s of game time, farm lane: not looked at.
- BUG-383: not looked at (fix/small-bugs5 is not in this base).
- When his near side is shut, he climbs into the combine from the side without the ladder, through the machine (seen at 20,-30 only).
