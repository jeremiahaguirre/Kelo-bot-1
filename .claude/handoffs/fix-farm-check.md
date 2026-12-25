# Handoff: Farm check #1 (2026-12-25), branch fix/farm-check (fix/farm-inside8 + fix/farm-houses6 + main 7646c03f, update 3)
Rules: the coordinator's order, CLAUDE.md. No AI lines in commits; no pull request; author jeremiahaguirre. N = .claude/handoffs/fix-farm-check
## Done
1. BUG-560, clearing the land: 3221 s on the game's clock in one go (was 8585, goal 3800): 170 trees limbed, nothing left lying, 0 jumps, 16 climbs (N/clear.cjs, WHOLE=1).
   - js/farmland.js farmClearStrip: the dozer out along one half of the strip and back along the other, whole trees and stones before the blade; stragglers after; farmLimbHeap: limbs off at the heap, two to four trees from one place, up one side, round the stones, down the other. Saved: land.deck, land.leafy, land.lie, so a reload goes on (unit test only, not played live).
   - A standing tree leans and falls where it stood, then is dragged. Measured over the whole land: its foot moves 0.8 u typically while it is less than half over, 4.1 u at worst (one tree, in a tight turn). At the heap nothing is upright and the load lies clear of the blade; at worst one crown reached 2 u into the machine for a moment (tree t45, felled earlier by the strip before).
   - No way round by the gate while there is no fence (farmByHeaps in findPath): he went 300 u round.
   - Bare torn earth where the dozer went, till the ground is graded (farmTorn), no grass on it; root plates on the trunks. NOT done: track marks. The sheet N/clear-sheet.jpg is on the checker's quick graphics, NOT on High. Lying and standing trees are the same mesh (cones and faceted crowns on every level).
   - The sand in the first sheet was the check's own doing: it laid the fields out before the land was cleared. The game does not. scripts/all-jobs-list.cjs: no fields and farmBusy set for all farmland jobs.
2. BUG-563: field after field with the same tool: farmFieldsInTurn, farmNextSame (js/farm.js), each field once in one go (fix/farm-join 6c9aebce: without that tests/audit-life never ended). Not at night, not without the stock. PLAYED in a summer day: three fields ploughed, three disced, three fertilized, each begun as the last one ended.
3. BUG-566: farmWayCard: a farm job has its own card from the first step. Unit test; in the played days no strange card was looked for one by one.
4. West haul: no save can have a west farm (farmSurveySite: "too steep a climb for the lane"; js/sitemigrate.js moves an old one as it loads). Left out.
5. Winter round, 27 stops on foot (solid-check farmwinter): all reached, 1 touch, 4.3 cm for one frame at the farmhouse's outside (355.2, -36.6): Farm houses' part. The barn's north door: 0.
6. 30 farm jobs beside live (update 3, 7646c03f), each alone: none lost, none new failing. 28 within 3 %, mow +4.9 % (428.7 / 449.9). Turning the herd out was +66 % (and failed outright on fix/farm-houses6): four of six cows turned about before the pen's gate for a minute and a half. Cured: cowQueue (js/farm2view.js), the nearest to the gate first; he is done when the last is through the pasture's gate. Now 145.5 s, live 178.8. Those 30 ran on the build before BUG-563 and 566; only the herd job was run again after.
7. Whole days by his own will (N3 = .claude/handoffs/fix-farm-houses3, days.play.js, seed 7, 100 ms steps): summer 16 farm jobs, winter 7, harvest season 7; nothing never-ending, 0 page errors. The "86 / 87 tries to plough" (BUG-551) were the script's own fault: it owned the tools without drawing them, so the mixer had no way back. The script draws them now; the game always did. These days ran before the last two changes (one field once in one go; the herd's queue).
8. Frame against live, % slower (+) or faster (-), yard / beside the big barn: High day +1.5 / +0.5, night -2.0 / -0.8; Balanced day -0.4 / -0.2, night +1.6 / +0.7; Low day -2.5 / -1.1, night -2.6 / -3.6. A first short run of the yard on High gave +3.7 (+/- 1.6), the longer one (300 frames, 3 copies) +1.5 (+/- 1.1).
9. A save made on live with a built farm loads the same (land, buildings, fields, vehicles, belongings, skills, diary), 0 page errors. Its herd and flock are EMPTY and the wallet read 0: animals and money in an old save were not checked.
## Gates, on the final code
Affected since the merge of main: 97 files, all passed (tests/audit-life with them). Smoke 168 models, 0 page errors, 0 local 4xx and build:web ready: run before 6c9aebce was taken in (js/farm.js, a few lines). Full npm test: not run.
## Open
1. The harvest day: the three fields stood ripe and he combined none all day (7 jobs, no field work). Not looked into: the season's step may simply not be at harvest in that script. The same count as in fix-farm-houses3.md.
2. Cattle by eye at night: the barn is lit right on Balanced and Low (N/night-barn.jpg), one cow looks right on Balanced; on Low none was in the picture; the pasture at night was not seen (the cows were still in the barn).
3. Touches of the field, hens, herd and barn jobs beside live: NOT measured here (only the winter round on foot). The herd's queue: cattle tests 59 of 59, no browser touch run after it.
4. The wagon behind the barn: read in the code only. The haul goes round by farmHayYard on both its ways (to the barn and to the hay shed); not played.
5. The clearing: a High sheet; track marks; a reload in the middle played live.
6. Farmhouse porch, 4.3 cm for one frame in winter (Farm houses).
## Commands
- node N/clear.cjs <_site> 0,1,2,3 : strips one by one, four pages; WHOLE=1 ... 0 : all in one go (15 min); HEAP=1 : the limbing only; SHOTS=30,100,190,saw PICS=<dir> : pictures.
- git fetch --unshallow first: in a shallow clone affected-tests finds no merge base and says "0 tests picked", which looks like a pass.
- node N/herd.cjs <_site> : turning the herd out, where every cow is each 10 s. S=<dir with farm.json> LEVEL=fast node N3/play.cjs <_site> N/night.play.js : the barn at night.
- Frames: SAVE=$S/farm.json [HOUR=23] node scripts/perf-same.cjs <live> <mine> high barnyard,barnside 300 3, nothing else running.
