# Handoff: Farm check #1 (2026-12-25), branch fix/farm-check (fix/farm-inside8 + fix/farm-houses6 + main 7646c03f, update 3)
Rules: the coordinator's order, CLAUDE.md. No AI lines in commits; no pull request; author jeremiahaguirre. N = .claude/handoffs/fix-farm-check
## Done
1. BUG-560, clearing the land: 3221 s on the game's clock in one go (was 8585, goal 3800): 170 trees limbed, nothing left lying, 0 jumps, 16 climbs (N/clear.cjs, WHOLE=1).
   - js/farmland.js farmClearStrip: the dozer out along one half of the strip and back along the other, whole trees and stones before the blade; stragglers after; farmLimbHeap: limbs off at the heap, two to four trees from one place, up one side, round the stones, down the other. Saved: land.deck, land.leafy, land.lie, so a reload goes on (unit test only, not played live).
   - A standing tree leans and falls where it stood, then is dragged. Measured over the whole land: its foot moves 0.8 u typically while it is less than half over, 4.1 u at worst (one tree, in a tight turn). At the heap nothing is upright and the load lies clear of the blade; at worst one crown reached 2 u into the machine for a moment (tree t45, felled earlier by the strip before).
   - No way round by the gate while there is no fence (farmByHeaps in findPath): he went 300 u round.
   - Bare torn earth where the dozer went, till the ground is graded (farmTorn), no grass on it; root plates on the trunks. NOT done: track marks. The sheet N/clear-sheet.jpg is on the checker's quick graphics, NOT on High. Lying and standing trees are the same mesh (cones and faceted crowns on every level).
   - The sand in the first sheet was the check's own doing: it laid the fields out before the land was cleared. The game does not. scripts/all-jobs-list.cjs: no fields and farmBusy set for all farmland jobs.
2. BUG-563: field after field with the same tool: farmFieldsInTurn, farmNextSame (js/farm.js). Not at night, not without the stock for it. Unit test; not played live.
3. BUG-566: farmWayCard: a farm job has its own card from the first step. Unit test; not played live.
4. West haul: no save can have a west farm (farmSurveySite: "too steep a climb for the lane"; js/sitemigrate.js moves an old one as it loads). Left out.
5. Winter round, 27 stops on foot (solid-check farmwinter): all reached, 1 touch, 4.3 cm for one frame at the farmhouse's outside (355.2, -36.6): Farm houses' part. The barn's north door: 0.
## Gates
Before main was merged in: affected against fix/farm-inside8, 349 of 541 files, all passed but tests/dock-way.test.js (by the real date, cured on main since); smoke 168 models, 0 page errors; build:web ready. AFTER the merge of main only the farm tests, all-jobs-list and jobtimes were run: affected, smoke, build:web are to be run again.
## Commands
- node N/clear.cjs <_site> 0,1,2,3 : strips one by one, four pages; WHOLE=1 ... 0 : all in one go (15 min); HEAP=1 : the limbing only; SHOTS=30,100,190,saw PICS=<dir> : pictures.
- git fetch --unshallow first: in a shallow clone affected-tests finds no merge base and says "0 tests picked", which looks like a pass.
