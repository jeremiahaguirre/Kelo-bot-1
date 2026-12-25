# Handoff: Farm check #2 (2026-12-25), branch fix/farm-check2 (fix/farm-check + fix/farm-join 6b076a77 + fix/farm-join2 92487fe4), for update 4, NOT live
Rules: the coordinator's order, CLAUDE.md. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-check2, P = .claude/handoffs/fix-farm-houses3/play.cjs, live = main c869832b.
## Done
1. HARVEST. That he combined none was the day script: its fields had no crop in them, and such a field is never ripe (days.play.js cured). With a crop in it, live and the join both had a real fault: he cut the field and then stuck at the grain, 10 or 11 tries a day. Cured:
   - The combine stood as it came, its 9 m header in the tractor's way. Now along the field road, auger to the cart (farmCombineBeside, js/farm.js).
   - No curve led into the grain cart's place; it is 4 m farther in now.
   Played: three fields, ripe to dried grain in the bins (3.4 t wheat, 3.0 t canola, 4.4 t corn; the last two strips' worth and 3 t in the tank to start with). A day from 9 h for 6 h: wheat and corn cut and in the bins (2.4 and 6.3 t), canola waits, still too wet; feeding the cattle done at the first try (9 failed before).
2. TOUCHES beside live (scripts/solid-check.cjs, new parts field* and job*, limit 3 cm, he and what he carries and drives; each job seen done with LOG=1), final code:
   | job | live s / cm | join as it came s / cm | now s / cm |
   | plough, disc, fertilize, seed, spray | 0 / 0 | 0 / 0 | 0 / 0 |
   | harvest (last two strips, unloading, all put away) | 0.1 / 5.0 | 0.1 / 3.5 | 0 / 0 |
   | feed the hens | 0 / 0 | 3.8 / 21.1 | 0 / 0 |
   | eggs, feed the cattle, health check, bottle the milk, herd out | 0 / 0 | 0 / 0 | 0 / 0 |
   | bed the stalls | not on live | 0.7 / 29.6 (the bale in a cow) | 0 / 0 |
   | haul round bales | 0 / 0 | 2.7 / 138 (tractor through the hay wagon) | 0 / 0 |
   | haul small squares to the barn | 0 / 0 (to the shed) | 3.5 / 138 | 0 / 0 |
   Causes cured: what he carries now has room beside walls, everywhere outdoors where findPath leads him (pathLoadNeed, js/scene.js); the shed's spout feet shut a lane for machines (farmsheds.js .seen, .flush); a leftover turn after climbing in; with no way planned he goes to the spot before a tool, not onto it; the hitched hay wagon is in his way on foot.
   The cow and the bale: 0 in two runs since, nothing was changed for it; she may simply have stood elsewhere.
3. OLD SAVE made on live (N/save-make.play.js: 12 cattle with two calves and a sick one, 47 hens, money, bins, two crops half grown, a field ploughed 3 of 25 strips): loaded on the final code every fact is the same as loaded on live, 0 errors; he ploughs that field to its end on both (played on the join as it came, not again on the final code). RELOAD in the middle of a clearing: played after 230 s of the first strip: no jumps, 0 errors. The 38 trees and stones before the blade stood up again; now they lie where they were (land.push, js/farmland.js) and the strip is done 216 s later (389 before).
4. THE WAGON behind the barn, hitching to its place: 898 s, 16 bales in the loft, the wagon back to the centimetre (N/wagon.play.js). It had stayed on the tractor; from behind the barn there is no planned way back, live has that too.
5. CATTLE at night, 22 h, Balanced and Low (N/night.jpg): barn lit, cows in the stalls or on the floor; pasture dim, cows lit as the grass, lying or standing on the ground; no two in one another (measured by their boxes, 12 of 12).
6. SHEET N/clearing.jpg on High, for Jeremiah, not shown to him yet. The dozer's track prints are new (farmTrackFrame, one draw, gone once graded, not saved).
## Gates, on the final code
328 affected files beside fix/farm-join2 92487fe4: all passed. Syntax and duplicate names good. Smoke: 168 models, 0 page errors, 0 local 4xx. Frame on Low beside 92487fe4: yard +1.4 % (+/- 1.5), beside the barn +0.1 % (+/- 1.1). Not run: full npm test, build:web, the 418 files affected beside main, frames on High and Balanced.
## Open, not checked
- Touches of the herd coming IN: 0 here (farmwork4), live not measured. Forearms brushing things (solid-check's ARMS list) were not looked at.
- The small tractor's way from the row behind the shed to the front is mostly not found by the planner (js/farmshunt.js farmToolRoute: 16000 looks, about 20 s standing), then he drives it unplanned. The gap between the two parked tractors and the shed is too narrow; a ditch shuts the way by the west fence. Tried without use: parked machines in the guide's costs, the tractor's bay 1.4 m farther off. A wider place for the bays would cure it.
- What he carries keeps off walls everywhere outdoors now, not only on the farm: town and LA were not played for it.
- Track prints: on High only looked at; frame cost while clearing not measured.
- Wheat looks thin on a ripe field (clearing.jpg, 6): the game's crop as it is, not touched.
- /site-a on this machine: a stray copy of _site from a slip of mine; it goes with the container.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported; all with NODRAW=1 STEP=50 node $P <_site> ...)
- N/harvest.play.js '{"strips":1,"fields":3,"m":20,"dry":1}' : ripe field to bin. N/wagon.play.js. N/hitch.play.js '{"v":"compact","tool":"balewagon"}' : each planned way, or with "from":[x,z,h] the way back only. N/cartplace.play.js : from where a tool's place can be driven into. N/carry.play.js '{"job":"feedhens"}'.
- SAVE=<file> ... N/save-load.play.js '{"on":0}'. THEN=N/clear-b.play.js ... N/clear-a.play.js '{"at":230}'.
- Pictures: OUT=<dir> W=1280 HH=720 LEVEL=high STEP=50 node .claude/handoffs/fix-farm-sheds3/play.cjs <_site> N/sheet.play.js '{}' ; N/night.play.js '{"where":"barn"}'.
- LOG=1 JOBS=3 SITE=<_site> node scripts/solid-check.cjs fieldharvest,jobhaulsquare,... out.json. Never rebuild _site while a check plays from it: copy it first.
