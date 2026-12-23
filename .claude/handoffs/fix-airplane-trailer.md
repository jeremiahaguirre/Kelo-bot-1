Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-trailer (Airplane #5), main a6d9b44 merged (not newer). Job: PLANE-1 (.claude/tasks.md). Measures: fix-airplane-north-plan.md. Pictures: fix-airplane-trailer/.

## Done
- B2 trailer (52a0995): empty straps hang rolled up on pegs (planeTrailerStrap: true on, 'hand' he carries it, else rolled up), a real O, spare wheel 24 sides; 418 KB of 420. planetrailer-points.jpg.
- C wings (9b090a2): root.userData.wings.L / .R (js/buildmodels.js ultralightWings), ultralightFoldStruts(wing, 0..1), pins userData.controls.pin_L1..4 (1, 2 front and rear spar, 3, 4 struts). ultralight.py wing_roots(); file 415 KB
  (once.py writes doubles once). A finished airplane's fixed parts are joined (js/vehicleglb.js vglbJoinWhole, 100 draws, the file had 233). wings-off.jpg, wings-load.jpg.
- D, first part (1ea273c, js/planetrip.js, NOT CALLED by the game yet): stands (wingstand.glb), planeTripDress (where state.planeTrip.wings says, every frame), planeWingOff / planeWingFit(H, 'L'|'R'), H 'ws' or 'north'.

- Seen live (wings-live.js): the left wing off its pins and onto its stand, wing-in-slings.png, wing-on-stand.png. NOT yet seen: back on again.
  That run says 'on: false' after the rear spar pin, and the wing's origin once moved 72.5 u between two looks (30 ms apart). Cause not found. In the same run he was not free at the start
  (another activity of his, NetNode and the bike, ran beside it), so repeat it with him really free before looking for a fault in planetrip.js.

## Next
C2. Hands on the pins, measured (metres from hand to pin; at most 0.20): strut pins 0.034 and 0.016 (new spot, set). The spar pins at 1.64 m are too high from the floor: rear 0.30 at best (spot -0.45, 0.60), front 0.29 (0.25, 0.75, but the
  wheel and the leg are there) or 0.35 in front. Proposal: a small step stool (0.25 m) he sets in front of and behind the wing, where his head is clear of it (wing's underside 1.575 m, the top of him 1.64 m).
D. The rest (first the wing on again, both sides, both hangars), worked out, not tried. Everything is on ONE straight line, the bay's middle x (ws 30.4, north 48.5; the airplane stands at z -16.87 in the Workshop's bay, live), f = out of the door (ws +z, north -z), the airplane's nose out:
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
Half-built saves in the running game; frame times; straps put on by hand; the whole affected test run since a6d9b44; solidity and walking round the stands; the crane in the north hangar.

## Commands
- export NODE_PATH=$(npm root -g); apt-get install -y python3-numpy; blender -b --python tools/blender/vehicles/<planetrailer|ultralight|wingstand>.py; node tests/machine-attach.js <glb>
- node --test tests/planetrip.test.js tests/plane-wings.test.js tests/planetrailer.test.js tests/vehicle-glb.test.js tests/airplane-bay.test.js
- npm run build:site; OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs .claude/handoffs/fix-airplane-trailer/wings-live.js 8961 (a wing off and on; about 6 minutes, in the background; spots.js there measures his hands from several places)
- POSE=<js run on the model g> TAG=x CELL=800x520 COLS=2 CAMS='roof:60:28:0.32:0.2:1.6:0.3' node scripts/planetrailer-sides.cjs _site <dir> ultralight (or planetrailer, HOW='{"racks":1}')
- LOG=1 JOBS=2 node scripts/solid-check.cjs planebay,planebayfull out.json
