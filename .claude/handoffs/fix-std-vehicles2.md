Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 8, Driving #8), head 9d8475d3 (+ this handoff); main c3331cb5 merged (140ed663: station-roads 00d7adee + Storehouse 37724074); commit as jeremiahaguirre, no AI lines, never main/tags
## Done (pushed; each new test fails before its change; affected 124 files passed at 9d8475d3; full gates not run)
- 140ed663 merge main: GEMINI conflict only (main's status lines kept, ours added). Affected 121 passed.
- 77607838 (0b) driveVehicle waits for the 'drive' clip's out phase (keloClimbingOut, js/kelo-clips.js keloClip.cur) to end, max 6 s game, before he gets on again: flyBalloon's way home started 1.5 s after the way out, mid climb-out, and the wind crash came from there. tests/mount-after-climb-out (3). botRotY line untouched. Not live-checked (needs kelo-cab.js, fix/std-blender-kelo).
- e84ae33c (1) farmhaul west with LA on: Bridge Lane, rail_bridge, rail_bridge_east, helipad_link from SITE.roads (farmHaulWestLA), leaves the link 27 u before its end (it points at the pad), 15 m and 12.5 m bends into (182,-170), 14.1 u from the pad centre. Rig y = farmHaulGroundY (deck/ramps via railBridgeRawSurfaceAt; also for the view box). tests/farmhaul-west-la 7/7 (3/7 before). Live LA on: connector at least 28.97 u from every obstacle, deck y 13.6, 0 errors (probe: fix-std-vehicles2-haul-route-probe.cjs).
- 9d8475d3 (2) row-crop "turn-gave-up": the goal (54.2,1.4) is 1.0 u from the Workshop box (53.5,-7.1 hw 8 hd 7.5); the old "no obstacle within 8 u" was wrong. vehicleDestination(v,type,target,posed): an unposed land/snow goal with an obstacle within half width + 0.3 moves to openGroundNear(dest, len/2). flight.js wrapper passes posed. tests/drive-goal-room 3/3. Live: drive true, parked (54.4,5.4), manoeuvre-done, 0 errors.
- (3) Curb measured live on trial2 (pickup, yard to East Road (72,3.5), 37 riding frames, low fps): max step 5.9 cm/frame, max 0.09 m/s, body -6.1/+5.3 cm from groundDrawnAt. No change needed.
- (0) Soaks SEED 42 30 min, local trial with origin/fix/world-integrity (f3214231), not pushed. Before 0b: 0 errors, only 4 rowboat vehicle-set-jumps 4.6 u. After (trial2): 0 errors, 0 drawn/vehicle/stuck. 10 kelo-set-jump + 2 kelo-jump, all the mixer's mount/dismount at (172,-57.5) (botPos v.x <-> boardingSpot 5.2-5.8 u), drawn max 2.96 u.
## Next (coordinator's order)
1. Item 4 old items: excavator by low-loader, quarry plant setup (js/quarry.js:513), forkliftFetchPoCrate vs yard B.
2. Rowboat set-jump (soak 1 only): stored x set to (5.5,14.8) while riding by driveVehicleRun, then back to the dock (2.2,11.6) with riding null, within 0.01 h. The setter is not found yet (not skills.js:155, which snaps only within 1.5). Rerun the stack-capturing soak (Commands) until it shows.
3. Idle: in both soaks Kelo stood near the dock (-9.5,2.5)/(-8.9,4.9) for about 10 real min, not riding. Run soak-diag (Commands) to print isBusy/isPracticing/keloIsFree/targets every 2 min.
4. Mixer mount/dismount state jump 5.2-5.8 u (long cab, botPos = v.x): decide with Kelo #14 whether botPos should move along the climb path.
## Waits on
- 0b live proof and balloon boarding hold: keloCabBoarding/keloCab.out (fix/std-blender-kelo). Rowboat oar: Kelo #12's diff. DRV_WIDTH_M tandemroller until fix/std-blender-vehicles.
- Trial merge with world-integrity: conflicts js/vehicles.js updateVehicles (use groundDrawnAt, then vehRideGroundY; vehRideGroundY should sample groundDrawnAt too) and js/basements.js (keep both indoorRoofOpacity and indoorWaitWhileWalking). Resolved like that in the local trial 60055c6d.
## Open findings
- 0b's cause (mount mid climb-out) is inferred from flyBalloon's 1.5 s gap and the clip code, not seen live.
- Curb measure ran at low fps (37 frames for about 50 u); not repeated at 60 fps.
## Commands
- npm ci; npm run test:affected; npm run build:site.
- Trial: git worktree add <t> HEAD; merge origin/fix/world-integrity (resolve as above); build:site; patch -p1 < .claude/handoffs/fix-std-vehicles2-soak-sim.patch; in scripts/soak/world-page.js change both `> 4 && !st` to `> 2 && !st` (stack for 2-4 u per-axis vehicle sets); ROOT=<t>/_site PORT=8962 SEED=42 REAL_MIN=30 OUT=x.json node scripts/soak/soak-world.cjs.
- Soak-diag: in soak-world.cjs, before `if (i++ % 24 === 0)`, print page state (isBusy, isPracticing, keloIsFree(), moodTitle, targetPos, walkBlocked, vehDriveRunning).
- Probes (copy into <t>/scripts/soak next to boot.cjs; BOOT=<path to boot.cjs> ROOT=<site>): fix-std-vehicles2-curb-probe.cjs, fix-std-vehicles2-haul-route-probe.cjs, fix-std-vehicles2-first-try.cjs (NAMES='Row-Crop Tractor').
