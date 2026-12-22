Follow GEMINI.md section 3 Blender rules and 4.5 owners.

# fix/ws-explore handoff (WS explore camera #5)
Files: js/followcam.js (the whole view), js/explore.js (exploreCameraUpdate hands Follow to fcamFrame), js/basements.js (basementCamClaims),
js/look.js (lookRoofKeep: Roofs Auto), js/interiors.js + js/lighting.js (room lamp), js/interiors.js (waitForArrival, interiorWaitBreath).
Tests: follow-camera, follow-camera-rays, follow-roof-auto, arrival-wait-yields.

## The hang (BUG-96): found and fixed
Not the camera. wnWaitWhileWalking (js/workshopnorth.js) asks waitForArrival in a loop; when another trip had seated him at NetNode the
answer came at once each time, with no timer between: the page stood still up to 15 s on a real clock, for good on the probe's clock (it
stands still while the page is busy). Each turn also left a 120 s timer behind, a likely (not proven) cause of the two tab crashes.
The code is the same on main. Caught by watch.cjs. After the fix no full walk hung or crashed; counts in GEMINI.md section 5.

## Also done
- Driving: the lens got stuck and cut 25 u across (1 walk); it now has his trail and the line to him to come in by.
- No way round to him (a door shut behind him, neither he nor his steps in sight): what stands between fades and the lens comes through (it cut 7 u).
- Getting into a vehicle that faces the other way the view goes round at 1.4 rad/s at most (it moved up to 1.7 u a frame).
- The rays look past the joined shapes (chunkProxies, pictureBatches, shadowBatches); a joined part drops out by itself when it fades.
- BUG-95: the north building's roof went off when he was near the Workshop (js/look.js lookRoofBox): fixed.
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
- LA: the tower street shot before the lift (js/ladowntown.js laTowerEstablishing) is a deliberate cut there and back; the probe counts it as a 144 u move.
- North building and Workshop fade a whole outer wall themselves while he is inside (wnUpdateFade, wsSetFrontFade): in Follow the outside shows through it (shots/day-stair.jpg).

## Commands (npm ci; npm run build:site; probes in .claude/handoffs/fix-ws-explore-probes/)
CDP=9701 KELO_ROOT=$PWD/_site LEGS=town,shop,north,home node walkprobe.cjs  (other legs: floor3 north3 orbit explore drive store la house rooms stairs;
  SHOTS=dir SHOT_MS=5000 SHOT_MAX=40 HOUR=13 W=800 H=450)  beside: SITE_JS=<_site>/js/ node watch.cjs 9701 (needs source-map-js)
JOB=woodshop MODE=follow KELO_ROOT=$PWD/_site MAX_MS=300000 node camprobe.cjs ; OLD_ROOT=<main _site> KELO_ROOT=<_site> node oldsave.cjs
