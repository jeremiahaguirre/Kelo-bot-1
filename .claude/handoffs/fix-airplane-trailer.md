Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-trailer (Airplane #6), trial/seventyeighth 0c28960b and fix/shore-holes cc2d58ae merged. Job: PLANE-1 (.claude/tasks.md). Measures: fix-airplane-north-plan.md. Pictures: fix-airplane-trailer/.

## Done
- B2 trailer (52a0995): empty straps hang rolled up on pegs (planeTrailerStrap: true on, 'hand' he carries it, else rolled up), a real O, spare wheel 24 sides; 418 KB of 420. planetrailer-points.jpg.
- C wings (9b090a2): root.userData.wings.L / .R (js/buildmodels.js ultralightWings), ultralightFoldStruts(wing, 0..1), pins userData.controls.pin_L1..4 (1, 2 front and rear spar, 3, 4 struts). ultralight.py wing_roots(); file 415 KB
  (once.py writes doubles once). A finished airplane's fixed parts are joined (js/vehicleglb.js vglbJoinWhole, 100 draws, the file had 233). wings-off.jpg, wings-load.jpg.
- D, first part (1ea273c, js/planetrip.js, NOT CALLED by the game yet): stands (wingstand.glb), planeTripDress (where state.planeTrip.wings says, every frame), planeWingOff / planeWingFit(H, 'L'|'R'), H 'ws' or 'north'.

- E (Airplane #6): fix/shore-holes cc2d58ae (gravel sliver through the slab, bare strip at the threshold; 111 points to 0; affected 403 of 403 files).
- Step stool (stepstool.glb, tools/blender/vehicles/stepstool.py; planeStool, planeStoolUp / Down / Home): carried by its hand hole, he stands on it (keloFloorAt), back home after. Pull handle on the rear spar pin (ultralight.py, 419 of 420 KB): on the stool his head would be inside the wing there.
- Crane remote as a belly box on its strap (planeRemoteWear), hands on it while the crane runs. planeHandThere: no pin moves before his hand is on it. planeStepTo: no 1 u snap. Ducked under the wing (planeDuck).
- 'on: false' and the other activity: the old script only set isPracticing; after 45 s the watchdog takes that for stale, and a start-of-game tour was running. planeWingOff / Fit are in js/holds.js now, the scripts wait until he is free or say NOT FREE.
- wing-in-slings.png was no proof (a closed door).
- His floor in the Workshop's hangar: keloFloorAt was 0.05, the slab is 0.17 (he walked 7.5 cm in it): js/scene.js hallFloorAt has WORKSHOP_HANGAR now.
- Tail to the raised ramp: 10.9 cm at the same height, 17.6 cm corner to corner (from the two models, worked out).

- LIVE, he really free, 0 page errors (wings-live.js): Workshop left and north right: off true, on true, wings back on 'on'. Largest step of the wing 0.13 and 0.19 u between two looks (72.5 before). Hand to pin, metres, off / on: Workshop front spar 0.052 / 0.118,
  rear spar 0.188 / 0.181, struts 0.015 to 0.086; north 0.071 / 0.12, 0.238 / 0.18, 0.015 to 0.122; fuel line 1.13 / 0.29 (not good yet). Off and on takes 5 to 6 minutes. Pictures: wing-off-and-on.jpg, wing-off-north.jpg.
  After that run: planeStepTo for the walks to the remote and the tail too (he snapped 0.5 to 0.7 u there): tests pass, not run live.

## Next
C2. FIRST: the airplane stands at y 0.05 in both hangars, the slab is at 0.17: its wheels are 7.5 cm in the floor. Raise it there (planeTripDress, a ramp over the threshold; trailer and pickup need the same when they back in; the other vehicles: ask the coordinator, Driving's file).
  The root is js/vehicles.js wheelFloorAt, which does not know hallFloorAt (asked the coordinator who changes it).
  The pins go up by 7.5 cm with it: measure his hands again (spots.js, metres, before that): Workshop left: front spar 0.045, rear by its handle 0.189, struts 0.015 and 0.091, fuel line 0.626 (too far: other spot or hand);
  north right: 0.844 (hand not there), 0.24, 0.015, 0.126, line 1.197. In an earlier run his 3D printer was in his arms in the middle of the job: the scripts log CARRY with who gave it.
D. The rest (also open: Workshop right, north left; a sawhorse stands by the north wing stand), worked out, not tried. Everything is on ONE straight line, the bay's middle x (ws 30.4, north 48.5; the airplane stands at z -16.87 in the Workshop's bay, live), f = out of the door (ws +z, north -z), the airplane's nose out:
  1. ask for the trailer and a pickup (Post Office, TRAILER_KINDS ask; the ask should name the wing stands), a parking place for it (TRAILER_SLOTS are for short ones; the new gravel x 60 to 70, z 20 is a guess), smMakeWay/planeClearWay for the lane;
  2. both wings to the stands; 3. pickup hitched (tripHitchUp), towed (rigTow) to the line, heading out, trailer's middle about z 6 (ws: pickup's front then z 21.5, ground level to z 22 at x 30, measured);
  4. body pushed out (pushPlane) to the ramp's foot (8.96 u behind the trailer's middle), ramp down, hook to the nose, winch, hook off, chocks, straps, propeller upright, ramp up, posts in;
  5. backed in: trailer's middle z -16 (coupler -7.8, pickup outside the door); wings from the stands into the racks with planeWingCarry (turned the same way, only moved), straps; 6. rigTow to the north apron (north_apron, z -150, flat to z -190, measured), the same backwards.
  Backing a trailer: rigTow only goes forward. Give the trailer a smooth path to its last pose, tangent to its heading; the ball is 8.16 u ahead of its middle; the pickup hangs on the ball (its rear axle 1.96 u from it:
  heading rate = -(ball speed across the pickup) / 1.96, stable backwards); set tr.x, tr.z, tr.rotY and botPos together each frame, then js/trips.js tripFrame gives the same pose back. Check with vsClock.
  7. state.planeTrip.stage and .body saved after each step, taken up again after a reload; `delete vsShapes[id]` after racks or ramp; 8. flight from the north: flyBuiltAirplane with start about (48.5, -195), u = { x: 0, z: -1 }
  (the circuit goes 15 u behind the start: not over the hangar); choice of hangar with a reason, chat, card, siteFor of a parked airplane; every other call of flyBuiltAirplane (js/assembly.js 2446, 2470) through it.
4. The strip of 12 to 16 pictures (set SKY_STATE.envKey = '' and updateEnvironment() after the clock). 5. Shore in winter: dark edge gravel to snow; thin line from the gravel's west corner over the ice; ice on Low at most +3 %; foamA/foamB (js/realism.js) at old z 8.6.
E. Full gates, old saves (parked, half built, half taken apart). Ask the coordinator for the join; not trial/seventysixth.

## Unverified
js/scene.js hallFloorAt with WORKSHOP_HANGAR: other jobs in that hangar not run; half-built saves in the running game; frame times; straps put on by hand; the whole affected test run since a6d9b44; solidity and walking round the stands; the crane in the north hangar.

## Commands
- export NODE_PATH=$(npm root -g); apt-get install -y python3-numpy; blender -b --python tools/blender/vehicles/<planetrailer|ultralight|wingstand|stepstool>.py; node tests/machine-attach.js <glb>
- node --test tests/planetrip.test.js tests/plane-wings.test.js tests/planetrailer.test.js tests/vehicle-glb.test.js tests/airplane-bay.test.js
- npm run build:site; OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <wings-live.js or spots.js with 'HALL' replaced by 'ws' or 'north' and 'SIDE' by 'L' or 'R'> 8961 (wings-live: a wing off and on, 6 minutes, in the background, two at a time at most; spots: only the pins, 2 minutes)
- POSE=<js run on the model g> TAG=x CELL=800x520 COLS=2 CAMS='roof:60:28:0.32:0.2:1.6:0.3' node scripts/planetrailer-sides.cjs _site <dir> ultralight (or planetrailer, HOW='{"racks":1}')
- LOG=1 JOBS=2 node scripts/solid-check.cjs planebay,planebayfull out.json
