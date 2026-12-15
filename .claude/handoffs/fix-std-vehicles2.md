Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 7), head 9f081e2 (+ this handoff); main 6ba21022/282ab52e merged (da61668); coordinator session_014qc4kKzQXFKHik55Z8pNjP; commit as jeremiahaguirre, no AI lines, never main/tags
## Done (pushed; each new test fails before the change; affected 116 files passed at 9f081e2)
- 5778893 parking stuck, real cause: manTurnNow re-ran the same timed-out manoeuvre search every 2.5 s with the machine held (147 timeouts). Failed plans are now remembered per start pose+goal (manFailedHere). The sim clock (keloSim) ran 0.94x the warped clock, so warp was not the cause. Soak SEED 42 30 min: vehicle-stuck 3 -> 0 on both the wall rule and the sim-clock rule (patch below), 0 errors; the run diverged, so the exact spot is covered by tests/man-failed-once only.
- 3588863 boarding from the open side; "at the door" by distance (the e-scooter's door side was inside the cafe box and counted as reached at its door 6.8 u away: soak kelo-drawn-jump 6.7). tests/board-open-side.
- 43662bd steering slew (1 rad/s, 6 rad/s^2) for reverse-leg flips. tests/steer-slew. Not re-measured live.
- 99fe098 balloon crash: comes down where the basket is, he steps out 1.9 u, drive returns false. Live (crash forced): getting-out root 604 -> 5.7/19.1 cm/frame, 0 errors. tests/balloon-crash-exit.
- 5e62115 balloon propane by world time aloft (1.7 h load); a 70 s drift of 160 u had emptied the tank ("Out of propane"). Live 97.9/99.3 % left. Held on the ground while keloCabBoarding() (Kelo branch only; unit test). flyBalloon keeps crash != refusal. tests/balloon-propane-time, balloon-wait-boarded.
- 7b6208b boats: a drive that ends afloat with no dock/shore within 3.2 u keeps him aboard (the next leg goes on; with none he rows ashore after 8 game s; opts.afloatOk for callers that row on themselves); at a dock he steps out. Live: canoe/kayak drives end with riding set. tests/boat-stay-afloat.
- 444761f keloIsFree false while vehDriveRunning: a free-time pick took the walk to the canoe 146 u away to the NetNode (first-try "I can't get over to..."). tests/free-not-walking-to-drive.
- 9f081e2 curb: land ride height = mean of ground under the axles, climb <= 1.6 u/s, drop <= 4.8 u/s (vehRideGroundY). tests/curb-climb-rate. Live bridge drive after: arrived 215.1,-183.1 in 417 s, deck 13.6, town 0, 0 errors. Curb itself NOT measured live.
- Balloon (b) "12-23 cm jumps mid-flight": measured as speed x frame time (22-31 cm on 83 ms frames vs 6.3-7.4 on 17 ms), not changed.
## Next (coordinator's order)
0. FIRST (coordinator 20:36/21:02, arrived after this handoff): soak SEED 42 30 min on a LOCAL trial of this branch + origin/fix/world-integrity (never push it). World-integrity soaks without this branch: kelo-set-jump 21-26, kelo-jump 8-10, kelo-drawn-jump 5 (max 14.1-15.1 u, all driveVehicle mount/dismount: practiseSkill, travelTo<runWorkshopVisit, returnVehicleHome); rowboat moved 13-15 u while riding (2.2,11.6)<->(-10.8,5); vehicle-stuck 1-3 (pickup home 36.8,-0.1 / 17.2,-8.5; dump truck 14.4,-25.8; bike 22.1,-0.6); e-scooter mesh (29.2,-7) vs state (21.4,5) once. Fix what remains with tests; mount/dismount and the rowboat jump first.
0b. Kelo #13: a wind crash while he climbs OUT of the basket moves him 41-58 cm in a frame. No crash/drift while keloCabGrabOut/boarding is active (guard with typeof). keloCabBoarding is already guarded in vehWaitBoarded (typeof); tests run without it defined.
0c. Do not change `state.botRotY = (v.rotY || 0) + Math.PI / 2;` in driveVehicleRun or its immediate context without telling the coordinator (Kelo #13 restores it byte-identical).
1. Farmhaul west (coordinator, station-roads): js/farmhaul.js FARM_HAUL_ROADS.west drives the LA-off Helipad Lane (106,-106)->(140,-120)->(182,-170) even with LA on, across the rail. With LA on: Bridge Lane, bridge, east ramp, Helipad link, then (213,-183) -> (182,-170) clear of the helipad pad (r 7.5 at 205,-182). Read fix/station-roads js/sitedata.js first (Bridge Lane/Helipad link 8 m, bends r 17.5/15, east ramp bend 40 m, helipad_lane_east removed with LA on). Failing-first test.
2. Row-crop "turn-gave-up" (open): driveVehicle(v, v+(30,6)) from bay (24.2,-4.6) gets to 2.7 u of (54.2,1.4) (off road, flat, no obstacle within 8 u), then manoeuvre-failed (45000 exp) and turn legs give up "stuck". Not shown whether the spot is really blocked for its width. Start: NAMES='Row-Crop Tractor' FULL=1 node fix-std-vehicles2-first-try.cjs (drvLog printed); check drvTerrain/manHardGrid cells around the goal.
3. Item 6 live: measure a curb crossing (y per frame) on a street curb; world-integrity #7 had 15-21 cm.
4. Old: excavator by low-loader, quarry plant setup (js/quarry.js:513), forkliftFetchPoCrate vs yard B.
## Waits on
- Balloon boarding hold live: needs keloCabBoarding (fix/std-blender-kelo). Rowboat oar/stroke: Kelo #12's diff. DRV_WIDTH_M tandemroller 2.0 until fix/std-blender-vehicles.
- World-integrity 3523442 changed js/vehicles.js buildVehicleYard3D only: don't touch those lines; expect a small merge.
## Open findings
- Soak with the fix still had kelo-jump 5.2-5.4 u at the mixer truck's mount/dismount (botPos = v.x / boardingSpot of a long cab); not a drawn jump; unchanged.
- In the soak, Kelo stood at (173.6,-61.1) not riding for ~15 real min (counts empty); not looked into.
## Commands
- npm ci; npm run test:affected; npm run build:site.
- Soak: git archive origin/fix/world-integrity scripts/soak | tar -x -C <s>; cd <s>; patch -p1 < .claude/handoffs/fix-std-vehicles2-soak-sim.patch (adds vehicle-stuck-sim by keloSim, drvLog per stuck); ROOT=<site> PORT=8960 SEED=42 REAL_MIN=30 OUT=x.json node scripts/soak/soak-world.cjs.
- Repros (copy into <s>/scripts/soak, they use boot.cjs): fix-std-vehicles2-park-repro.cjs (WARP, HS, AT), fix-std-vehicles2-first-try.cjs (NAMES, FULL).
- Bridge: qa-tools harness + .claude/handoffs/fix-std-vehicles2-harness.patch; KELO_ROOT=<site> node harness.js bridgedrive.
- Balloon: git show origin/fix/std-blender-kelo:scripts/live-balloon.cjs (needs balloon GLB marks; run here without marks: measure root only).
