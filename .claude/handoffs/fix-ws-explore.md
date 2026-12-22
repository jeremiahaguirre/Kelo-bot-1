Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore handoff (WS explore camera #4 -> #5)
Branch fix/ws-explore, code head 84d98fd (origin/main 472826c merged in). fix/roof-freeze is already on main (c525564).
Files: js/followcam.js (the whole view), js/explore.js (exploreCameraUpdate hands Follow to fcamFrame), js/basements.js
(basementCamClaims steps aside unless he is in a basement), tests/follow-camera.test.js, tests/follow-camera-rays.test.js.

## NOT READY FOR TRIAL: one open finding
Probe runs on this branch: 1 of 7 full walks on 84d98fd hung (page busy, no answer for 5 min, north leg); 2 of 4 on the build
before it (own rays, see-through copies not yet cached) crashed the tab (int3, no out-of-memory, heap about 150 MB). main: 4 of 4 fine.
Cause unknown. All three were in the north leg, game clock about 105-180 s. It may be the probe's virtual clock, but it was never seen on main.

## Done
- Follow = over his right shoulder, on foot indoors and out: 6.2 u outside, 3.7 under a roof (blended), 2.4 on a lift; the player's
  turn goes back after 3 s, zoom is kept; what is between fades (compileAsync first); turns to the open side with a wall behind him;
  a door that shut behind him fades and lets the lens through. Driving uses the same lens at the old chase distances.
- Basements (Storehouse/Museum below ground), LA rooms, trains and film shots keep their own cameras.
- BUG-24 done: the dead isPainting/isWelding check and its close-up are removed; the view is close enough without it.
- Same walk town -> Workshop -> north -> town at 30 fps, GL draws skipped, main 472826c / this (6 finished runs):
  largest one-frame move 10.39 / 0.88 u (0.88 on the e-scooter; 0.57 or less on foot in the first of them); distance reversals per min
  12.7 / 6.6-8.7; frames with him hidden 362 of 5390 / 30-53 of about 8500-9000; lens inside a mesh 0 / 0; within 0.3 of one 0 / 0.
- Other legs (build just before the last merge): Workshop floor 3, orbit, Explore and back, 0 inside, 0 clips. Before the ray change:
  driving 0 inside, 0 clips (main 4 and 62), Storehouse and LA 0 inside, 0 clips. Not rerun on the final build.
- Workshop jobs (camprobe): woodshop 0 clips (was 10+1), haasvs1 0 (was 2); largest jump woodshop 1.01 u in a 112 ms frame,
  and one of 0.68 u in 17 ms I did not trace. Run before the last two commits' changes.
- Camera cost 8.1 -> about 0.5-0.7 ms a frame (north building, this machine), worst 11 ms.
- npm test 1868/1876 pass, 0 fail, 8 skipped; syntax, no duplicate names, build:site, build:web, smoke 0 page errors, old save
  from main 472826c loads with 0 page errors (day, belongings same; wallet not compared). All on 84d98fd.

## Next
1. Find the hang: SITE_JS=<_site>/js/ node watch.cjs <port> beside CDP=<port> node walkprobe.cjs (LEGS=town,shop,north,home); it prints the
   mapped stack when the page stops answering. Look first for loops that a bad number never ends: fcamLensStep's room search
   (js/followcam.js, for r = dist), exploreFlyTo's yaw wrap (js/explore.js, while dy), fcamGeo. Then an ordinary-clock soak.
2. Rerun camprobe woodshop + haasvs1 and the drive, store, la legs on the fixed build; then full gates and "ready for trial".
3. Requests to the coordinator: look.js "Roofs: Auto" hides the roof while he is inside, so the low indoor view shows open sky; the town
   interiors are very dark at night in this view (shots/home-2.jpg). The Follow button's help text was left as it is.
4. Dead code to drop later: the Workshop branch of the trip camera (basements.js, tripCam.arm) is no longer reached in Follow.

## Commands (npm ci; npm run build:site; probes in .claude/handoffs/fix-ws-explore-probes/, shots/ from an earlier build, at night)
KELO_ROOT=_site LEGS=town,shop,north,home node walkprobe.cjs   (other legs: floor3 north3 orbit explore drive store la; SHOTS=dir W=960 H=540)
JOB=woodshop MODE=follow KELO_ROOT=_site MAX_MS=300000 node camprobe.cjs ; node --test tests/follow-camera*.test.js
