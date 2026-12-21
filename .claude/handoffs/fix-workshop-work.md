Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). main b92cf8d merged at 286576f (no new main merge by #9). Head: this handoff (#9 -> #10). NOT yet "ready for trial": coordinator wants items 1-3 below proven first.
Jeremiah: hands on what he works with (<20 cm), heavy by forklift, real sizes 1.6 u/m, nothing pops in, old saves load.

Done (#9)
- f1fcbb5 wsCollectCycle returns false for a stale rec (not in workshopState().cycles). Test in workshop-fixes, fails on old code.
- 449f142 plan.before(ctx) in runMachineJob, awaited before the busy state; false/throw -> job false, plan.cleanup once (all paths).
- 408e0e3 plan.afterLift(ctx) after `sup.fetched = lift.light`, before the visit (for #5's router sheet-to-bed); false/throw -> supplies set down, false, cleanup once. workshop-fixes 38/38.
- 44905eb, 2b529a7, b09638d real-size sheet: forkliftSheetToBed opts.sheet {w,d,t,material,across}; default plywood 2440x1220x18 mm ACROSS the forks (coordinator's option A: fits the 20 t car, 5.72 u with margin). flSheetSpec/flSheetMesh (one mesh, pallet child 8, same one to onBed), flPalletSheet, FL_LOAD_EXTRA/flUseSheet (loaded footprint takes in the overhang), flSheetLeft (set-down sheet avoided). WORKSHOP_SUPPLIES plywood/mdf .sheet -> forkliftSupplyDelivery opts.sheet; record keeps .sheet; flRestoreSheetPallets redraws P/D sheet pallets at load (wraps northRestoreSkids; old plywood/MDF records get the default sheet).
- e4cbbfe forklift-sheet-bed bed-push test layout-agnostic (across at long-side P/Ds, lengthwise at end-facing; pd.floor). On this branch R1-R5 pass (0.41 u to truck); merged with #5's 202ca04, R1-R5 pass across, 0 hits, pallet 0.08 u off bed, hands 0.19-0.33 m, 1.38 u to truck.
- a3e3214 garage: garageBendTo squat/lean for low takes/set-downs. LIVE (tires, dirt bike, result true, 0 page errors): bead-breaker pad grip 25.6 -> 4.5 cm; hub 14.6, turntable 4.3, balancer 2.4; held worst 13.2. Trace showed no step was needed (0.30 u to the face).
- 90fbb3f, 8cd1d0d, 66a2dc9 picnic far side (js/projects.js bay stepTo): end approach (left end, in line with the part) only when the part's near end is within 0.75 u of endX; hands on the near end from there; finishing passes use stepTo.frontZ; placeZ/placeBox read before the box follows onto the stack. Live run 3 (on 8cd1d0d): placing median 3.4, max 128 cm (a far part starting 2.3 u in). 66a2dc9 NOT run live.
- b22fdb3 north building hooks amSiteExtras(floor) (walk) / amFloorExtras(floor) (forklift) for electronics' MJF unit; tests/north-floor-extras.
- 0530d73 live-workshop-work.cjs prints page "[trace]" console lines.

Next
1. Picnic live on 66a2dc9: `npm run build:site && PORT=8958 MAX_S=2000 node scripts/live-bench-build.cjs picnic` -> placing max < 20 cm. If the far part is still out of reach from the front, consider placing it before the parts that block the front reach, or a lean (projects.js squatFor/LEAN) for the place step.
2. Trace the forklift carry-out refusal (run 3: "Carrying the picnic table on the forklift" r false, 0 s, after "Backing out"; run 2 passed). Start at projects.js projectForkliftCarryTo / driveVehicle.
3. R1-R5 delivery re-run once #5 sends the P/D +0.25 u sha: merge it in a scratch worktree, run /tmp-style script calling forkliftNorthBuildingPlan(null, v, key, 'plywood sheet stock') inside flUseSheet({across:true}) for R1-R5 (0.5 u rule stays). At 696bbee all fail only at the drop: sheet front 0.26 u off the router (pallet 0.57).
4. Full gates (npm ci; npm test; build:site; build:web; smoke) + old save from main; then send "ready for trial <sha>".
5. Then NEW branch fix/garage-yard from this head (coordinator 2026-12-21): move lift2, lift4, tirechanger, balancer, brakelathe, hoist, press, partswasher, compressor, airtools to the north-yard hall (GARAGE_HALL, js/workshopnorth.js; #5 owns NORTH_ROWS); remove floor-2 'garage' layout (workshopbuilding.js:195) and GARAGE signs; migtig + plasma STAY on floor 2 (re-tag kind if needed); car elevator WS_LIFT stays (list its other users first); old-save migration at load + test; Blender real-size checks; live tire + brake jobs in the hall.

Waits on: #5's P/D +0.25 u sha (item 3); #5 is raising NORTH_BUILDING floor heights (read from NORTH_BUILDING, never hard-code).

Open findings
- flRestoreSheetPallets is hooked by wrapping northRestoreSkids at bundle load (works in the concatenated bundle; unbundled dev index.html would not wrap).
- forkliftSheetToBed never run live (needs #5's cnc.js wiring).
- Snow status "Wading through snow again" still replaces forklift/walk titles (from #7).

Commands
- `npm run test:affected`; `node --test tests/workshop-fixes.test.js tests/garage-let-go.test.js tests/north-floor-extras.test.js tests/project-bench-work.test.js`
- `node --test --test-name-pattern='real size|delivery carries|router plywood|after a reload' tests/forklift-sheet-bed.test.js` (fast); full file ~4 min
- `CYCLE_MS=20000 MAX_MS=900000 JOB_OPTS='{"service":"tires","vehicle":"A dirt bike"}' node scripts/live-workshop-work.cjs garage` (GRIP lines)
- Live runs: start with run_in_background (a `( ... &)` subshell got killed mid-run).
