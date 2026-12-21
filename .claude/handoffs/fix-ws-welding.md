Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #3 next. js/welding.js, welding/sculpture parts of js/workshop.js, makerWeldRun (+makerWeldStore) in js/shopmaker.js, tests/welding-work.test.js, tests/welding-jobs.test.js, scripts/live-weld.cjs.

Branch fix/ws-welding, head: see git log (a509320 + this note). origin/fix/workshop-work merged at a1f650f (no main merge this round).

Done (#2)
- 6e66d96 makerWeldRun: product built by weldPieceOnTable (js/workshop.js) at lifeSize 1.4, parts laid on the stock before he goes in, work = { piece, parts } to weldTheJob, he lifts it off (setCarriedObject from: piece) and makerWeldStore runs putAwayItems keeping the piece in his arms (setCarriedObject wrapped for that call only). No 0.05 growing, no removal.
- 6e66d96 runWeldJob: a late AI design is waited for (up to 20 s) before weldGoToTable; kit laid then; no kit at the table = no weld (nothing made up in front of him).
- 6e66d96 creation.welded after a reload (no placedVerb): piece stands assembled on the table (showBenchWorkpieceDone), he goes and lifts it off. Grinding stance square to the welds (x = seams' mid + 0.04).
- 44ca7bb Over 25 kg (WELD_HAND_KG, kgEach sum): never lifted by hand; stays on the table, he says it waits for the forklift; job returns 'waiting'.
- (turn commit) weldTurnTo: he turns on the spot at 4 rad/s (was one-frame snap); a holding hand keeps its place in his frame while he turns.
- (drawn commit) weldArmsAsDrawn: finishKeloPose (js/animations.js spring + relaxed elbow) moved the arm after the welding solve. Live, drawn palm was up to 49 cm off; every part was grabbed 14-26 cm from the palm, the grinder 36 (so #1's and earlier numbers were the solver's, not the drawn hand). Now re-solved after the final pose, spring base synced. Gun rest moved to (0.08, 0.66).
- (scale commit) weldPieceScale: piece top max 0.62 u over the table (0.35 of world size when shorter).
- tests/welding-jobs.test.js 11 tests pass (each new one failed on the old code); npm run test:affected 82 files passed on a509320.

Live (scripts/live-weld.cjs, STOP_CARRY=1 BEAD_MS=12000, 6-part tower, AS DRAWN), at the scale commit: empty-hand reach median 1.0 max 15.8, 0 frames >20 (stock pickup verified under 20); gun tip median 3.1 max 12.3; grabs from >10 cm: 0; jumps 0; page errors 0. Still over 20: set-down of a part onto the piece ("reach holding") 10 frames, max 33.7 (targets x -0.25 z 0.46, y 1.7-2.04, about 0.6 u in front of his right shoulder); grinding left hand not re-measured as drawn yet.
- Tried and reverted (a509320): fit z 0.94 / piece z 0.50 made it worse (reach 15 frames >20, set-down 14, max 35).

Next
1. Set-down reach: he holds a part by its top centre (weldPieceParts weldReach +0.03 over its origin) and sets it at the piece's axis 0.6 u out. Try grabbing it by its near side (palm toward him) or leaning in for "reach holding" (poseKeloForWelding keloBody.rotation.x); measure with the AS DRAWN lines.
2. Task 6: `SETUP=0 STOP_CARRY=1 BEAD_MS=12000 node scripts/live-weld.cjs <dir>` (first-time gear) and a shop-job run (makerWeldRun: plates path is now only for weldTheJob without work; makerWeldRun always welds a product) - neither run yet.
3. Task 7: js/jobtimes.js not on main at this writing (WELD_BEAD_GAME_HOURS 0.75 still used; weld joint ~2 game min wanted).
4. Task 5 forklift: waiting on the coordinator (sent: A pallet + #7 plan helper, or B stop only; B done).
5. Full gates (npm test, build:site, build:web, smoke, old save from main) NOT run this round.

Open / unverified
- makerWeldRun live not run; makerWeldStore's wrap of setCarriedObject is unit-tested only; a heavy shop product stays on the table forever (piece = null).
- Heavy sculpture retries every 30 s and blocks the build queue (option B).
- The live run flakes when his own snow/bike activity is running at start (runs 4, 9, 12: never reached the table); rerun.
- Failed carry to the Museum (walk timeout) still drops it and the retry puts a new one in his hands (old code).

Commands
- node --test tests/welding-jobs.test.js tests/welding-work.test.js tests/workshop-fixes.test.js; npm run test:affected
- npm run build:site && STOP_CARRY=1 BEAD_MS=12000 node scripts/live-weld.cjs <shots dir>  (read the AS DRAWN lines, "grabs from", "frames over 20")
