Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/farm-work4 (Solid LA and farm #10, 2026-12-23), on trial/eightythird; its js is in the trial (0b8ab916). fix/farm-work3's rest is NOT in it.
## Done (all in the trial, for part 1)
- 65ab6a7c new farm past clearing: trees pushed over (js/farmland.js farmFell*), road machines by Farm Road (js/farm.js farmRoadWay).
- d3fc00a in the trial (216576e1 here): farmApproachStrip turns in the open field when the strip's end has no room. Seed 374 to 386 s, orchard spray 684, dig 807: true (11ab88b9 lost seed and orchard spray).
- e1ab5050 feed cattle: farm2MillWay round the back of the hay shed (658 and 734 s; main 465).
- b53f7510 the checker's clock goes on to 40 ms within a frame: with 12 no search ever stopped and ran whole in one frame, a page stood still for minutes. Real frames: COST=1.
- f4cdb3e6 the farm's gate: js/driving.js drvFarmGateWay. Since 53cc1863 the ways off the grid did not know a shut gate. Also: an old wish to cross is dropped (farmGateTick), 13 m clear of the gate is enough (farmGateCross), places only on the way are passed (farmGo `within`).
## Played (seconds)
- Gate, finished farm: tractor out 113 in 142, pickup 94 / 98, grain truck 86 / 82, tractor with cart 125 / 134: opened once each way, never through wire. Main drives the cart through the shut gate. The low-loader: only in tests/farm-gate-drive.test.js.
- New farm: clear with every pass at normal speed; clear, grade, drain, lane at 10x (not every pass driven); fence 26 to 100 % and lane in one run. Main edce313 gives up at grade (cause not known).
- Affected tests on f4cdb3e6: 75 files, all passed. Full gates are the coordinator's.
## Next (start here)
1. The new farm's first season to its first harvest (the plan ends at 'season', farmRunSeason): not played on a farm he built himself. Buildings are DONE: new-farm-buildings.play.js, 100 game minutes from the building list to the plan's end, all 8 up, nothing stuck, 0 page errors, 9 vehicles (each stage from 99.5 %, standing capped at 3 s, concrete's wait skipped, deliveries given at once, ways real; build of f4cdb3e6, before cbe1370c). Solid world #10 is in js/farmhaul.js farmGateHaul.
2. After part 1, by hand: fix/farm-work3's rest. Merged whole it LOSES seed (37 s, 'reaching the implement', (389,-39)), dig (685 s, 'returning the implement', (345.6,-140.4)) and feed cattle (15 s, 'reaching the feed mixer', (331,-91)); Play check #4 measured that. Take it in parts: hens and eggs (4a1332c4), hills (c5247755 js/sitedata.js, js/siteterrain.js; wins over Small bugs' windbreak bank, BUG-286), then tool places and bay ways with every farm job played after each.
3. farmAtCoupling in js/farm.js is Play check #4's (session_014qc4kGLeKWjtMbjKtV3Kp2) until it names a sha.
4. Then: combine at the hall's side 5.5 u up; farm touch count (scripts/solid-check.cjs); felled trees and stones that go at once; Medium's frame time; old saves with farm-moved.cjs; plough, disc, drill set down without a jump. Plough gives up at 'parking the field machine' (631 s, (340.9,-73.9)).
## Open, not cured
- A machine stands 12 to 24 s now and then while a turn's search finds nothing (its limit is 8 s of work, js/rigplan.js): (334,-22), (342,-22) after the gate; main does so in the north yard (116.8,-122).
- js/boarding.js boardFrame works out boardingSpot for every vehicle with a door each frame while he walks: about a third of the page's time in one profile (told the coordinator, for Driving).
- Frame time of this branch against the trial: not measured.
## Commands (.claude/handoffs/fix-farm-work4/, dbg.cjs in ../fix-solid-la/)
- One farm job, traced: node field-job.cjs <_site> seed,orchardspray,farm2:FeedCattle (QUIET=1: only the end; PLAY=fast-hitch.js: mixer hitched at once)
- COST=1 GAME=2500 MAX=900 node ../fix-solid-la/dbg.cjs <_site> gate-two.play.js east (gate-tow: with the cart). One vehicle a run: a second one sent to the same spot gives up.
- New farm: COST=1 GAME=100000 MAX=3400 SAVE=<none.json from farm-saves.cjs, on main> node ../fix-solid-la/dbg.cjs <_site> new-farm-lane.play.js
- A page that stands still: pause-hung.cjs in place of dbg.cjs prints the stack and variables. search-times.js and gate-trace.js go in front of a play.
