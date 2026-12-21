Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 + fix/fuel-real-2 (2026-12-21, Driving #18 -> #19)
fix/std-vehicles3 head = this note (code 00ceff1; main 7d576bf merged, bridge set already on main); reported "ready for trial 680c9b9".
fix/fuel-real-2 (draft PR #165) head b07ce61 (main 7d576bf merged as 59449aa); worktree /home/user/fuel2. Commit as jeremiahaguirre, no AI lines, never main/tags/un-draft. Coordinator: "@parent".
## Done (Driving #18)
- 00ceff1 low-loader reverse Math.exp(2*back/Lt); tests/lowloader-reverse (old: 0.15 rad stays 0.15 after 42 u; new < 0.02).
- std-vehicles3 gates on 680c9b9 code: npm test 1784/1792 0 fail 8 skipped; syntax; build:site; build:web; smoke 104 models 0 errors; old save main 7d576bf loads (bal 1234, vehicle kept).
- Live fresh screenplant setup: set, 0.57 u off, rig parked, 781 s, 0 page errors. Live fresh crusher: fails (open finding below).
- fuel-real-2 on top of 59449aa: b06c30c bund collider with r (walk to the pump ran into the bund wall, 'stuck' (-8.2,-131.0)); 08d3c5f Blender depot (tools/blender/buildings/fuel_depot.py, colliders from its footprint, long walls in 6 m pours so kb keeps them) and bowser (fuel_bowser.py, 3.215 x 1.76 x 1.568 m vs dealer listing 3,175 x 1,760 x 1,568 mm, approximate: tankservices.co.uk page could not be fetched here, figures from search results); hitch = posed back-up + roll on the jockey wheel (live hitch jump 0, bowser max 0.08 u/frame; was 9 u); bowser trails its hitch (tractrix); truck stops clear of the machine's boarding spot with hose reach check. b07ce61 bowser park by the diesel pump (-15.5,-149.5), filled in place (live 300 L).
- fuel-real-2 gates on b07ce61: npm test 1752/1760 0 fail 8 skipped; syntax; build:web; smoke 104 models 0 errors; old save main 7d576bf loads (bal 1234).
- Live jerry cans (bund fix build, snow on): ok, 14 trips, 280 L drawn = 280 L poured (excavator 30->100 %), 1293 s, 0 town frames, 0 errors. Not rerun on the model build.
## Next
1. fuel-real-2 tow: the truck's posed back-up to the coupling fails (js/fueldepot.js fuelHitchUp, driveVehicle(tow, goal, ..., { rotY: r }) returned false twice; live tow4 run 220-252 s, bowser at (-15.5,-149.5) heading 0, truck from the east). Log the drive's end pose/err, then try: an approach waypoint west of the bowser so it arrives heading east, or a wider apron goal. Then rerun MODE=tow SNOW=off and MODE=cans on the model build; then send "ready for trial <sha>".
2. fix/std-blender-vehicles2 (new from origin/main): rowboat beam 1.52 m (js/gearmodels.js rowboatModel 1.7->1.9 x0.8, oarlocks z ~0.9, tools/blender/vehicles/rowboat.py BEAM/LOCK_Z, rebuild glb, tests/vehicle-glb.test.js ranges, tests/kelo-cab.test.js rowboat grips). Then Cat D6 (js/roadworks.js:218 rwDozerModel) from a real spec sheet; label non-manufacturer figures approximate. Then std-no-snap leftovers.
## Open findings
- Fresh crusher setup (pre-existing): the empty rig follows the walker's A* paths to each RSL route point (drv 'route' entries), leaves the curve; at (83.4,-105.7) h 1.73 the next point (85.85,-97.44) is 8.6 u away 81 deg off, inside its 24 u turning circle; it creeps, scene.js walkWatch -> walkGiveUp('stuck') ~117 s (targetPos=botPos), articFollowPts waits 30 s, fails. One run recovered via articLeadIn, loaded/tied, then failed the haul out (artic-lead-in-none x7, tow-failed 469 s). Tried and reverted: skip points the rig can't reach forward (skipped all 6, failed at 133 s). Likely direction: no A* detour while articFollow (steer at the route point / give the route to the walker as its path).
- Snow turn-back (js/seasons.js getStuckInSnow: onTrip ignores isPracticing) broke the live tow run with snow on (Kelo turned back walking to the dump truck). Not my file; fuel runs set only isPracticing.
- Hitching: the bowser is not an obstacle, so a truck manoeuvring near it could drive through it (not seen measured).
- VEHICLE_FUEL helicopter/airplane rows: take fuel-real-2's on any overlap.
## Commands
- Plant setup live: KIND=crusher|screenplant node .claude/handoffs/fix-std-vehicles3-qsetup.cjs; with rig snapshots: .claude/handoffs/fix-std-vehicles3-qstall.cjs.
- Bowser live: MODE=tow|cans [SNOW=off] [ROOT=/home/user/fuel2/_site] node .claude/handoffs/fix-fuel-real-2-bowser-probe.cjs (needs the dump truck: probe sets its fuel 100).
- Old save: ROOT1=<main _site> ROOT2=<branch _site> node .claude/handoffs/fix-std-vehicles3-oldsave.cjs. Blender needs numpy (pip install --break-system-packages numpy).
