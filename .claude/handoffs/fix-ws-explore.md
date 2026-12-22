Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore handoff (WS explore camera #5)
Files: js/followcam.js (the whole view), js/explore.js (exploreCameraUpdate hands Follow to fcamFrame), js/basements.js (basementCamClaims),
js/look.js (lookRoofKeep: Roofs Auto), js/interiors.js + js/lighting.js (room lamp), js/interiors.js (waitForArrival: a pause in every answer).
Tests: follow-camera, follow-camera-rays, follow-roof-auto, arrival-wait-yields.

## MERGE ORDER: this branch still carries an older state of fix/workshop-work (merged by #2: woodshop.js, garage.js, projects.js, kelo-ik.js
held reach, forklift.js, kelo-mocap.js; 3e263a7 and before). fix/workshop-work should go to main first, or it comes in with this.

## The hang (BUG-91): found and fixed
Not the camera. wnWaitWhileWalking (js/workshopnorth.js) asks waitForArrival in a loop; when another trip had seated him at NetNode the
answer came at once each time, with no timer between: the page stood still up to 15 s on a real clock, for good on the probe's clock (it
stands still while the page is busy). Each turn also left a 120 s timer behind, a likely (not proven) cause of the two tab crashes.
The code is the same on main. Caught by watch.cjs. After the fix: 12 of 12 full walks on fafb05f and 8 of 8 on 771d9f2, no hang, no crash.

## Also done
- Driving: the lens got stuck and cut 25 u across (1 walk); it now has his trail and the line to him to come in by.
- Roofs Auto: in Follow the roof and the decks over him stay on while the lens is under them; Off, On, Explore and views from above as before.
- Cafe, NetNode, Post Office: one shared lamp on while he is in the room (0.5 s up, 0.35 s down). It takes a light stand-in's place
  (js/shaderwarm.js): light count and shaders unchanged (grown 1, at the start only). His house already had its lamp.
  #4's dark pictures were partly the probe: it never drew the sky's light map. Fixed in walkprobe.cjs (SHOTS).
- Woodshop (fafb05f): 1 clip frame of 10475 at work (0.24 u, on the elevator ride), largest move 0.50 u in a 67 ms frame; at the door 1.50 u
  in a 164 ms frame. Haas VS-1: 0 clips, largest 0.30 u. The 0.68 u in 17 ms did not come back; its size fits the lens being pushed off
  something that came against it (at most 0.40 u on each of three axes = 0.69), not proven.

## Open
- The front wall of the cafe, NetNode and Post Office is still taken off during a visit (js/interiors.js interiorShow): in Follow the sea shows there.
- The first fly-in measures the roofs: one exploreCameraUpdate of 0.35-1.9 s at the start of the probe (js/explore.js exploreRoofCatchUp, main's code).
- LA leg not rerun by #5.

## Commands (npm ci; npm run build:site; probes in .claude/handoffs/fix-ws-explore-probes/)
CDP=9701 KELO_ROOT=$PWD/_site LEGS=town,shop,north,home node walkprobe.cjs  (other legs: floor3 north3 orbit explore drive store la house rooms;
  SHOTS=dir SHOT_MS=5000 SHOT_MAX=40 HOUR=13 W=800 H=450)  beside: SITE_JS=<_site>/js/ node watch.cjs 9701 (needs source-map-js)
JOB=woodshop MODE=follow KELO_ROOT=$PWD/_site MAX_MS=300000 node camprobe.cjs ; OLD_ROOT=<main _site> KELO_ROOT=<_site> node oldsave.cjs
