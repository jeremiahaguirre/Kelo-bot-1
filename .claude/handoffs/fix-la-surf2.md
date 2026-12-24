Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf2, from fix/la-surf 28a2e40 (main not merged in: it was 6 commits ahead). STEP 2, the riding, by Surf #2. No pull request.

Done (js/lasurfer.js, the 23rd LA module)
- laSurfSession(ride, most): from standing beside the board on the water (laBoardOnWater) to standing there again: lies down, paddles out, sits, picks a set wave (laSurferPick), paddles for it, stands up, rides ahead of the lip (laSurferRideStep: x before the crest, a ahead of the lip, on springs), kicks out or falls (laSurferFall: goes under, board on the leash's length, pulls it in, climbs on), again, paddles in. Skill 'surfing' (gainSkill): falls 88 % at level 0, about 5 % when good; turns grow with it.
- laSurferFrame, called at the end of finishKeloPose (js/animations.js): steps the water to this frame, lays the board on it, puts him on the board. js/lasurf.js laSurfFrame then draws by the same moment (laSurfer.t), and steps the waves when the camera is too far to draw them.
- View: laSurferView and laSurferLensFloor in js/followcam.js. js/explore.js exploreClampState: the view was held at LA's shore, so it could never have come out to him; let out while he is on the board.
- Test: tests/la-surfer.test.js (9 rides, day 1.8 to 2.7, skill 0 to 0.95; 0 failures), with la-surf.test.js 17 of 17.
- Measured, Low, one ride and one fall from the line-up, 30 frames a second: 0 page errors, deck -13 to +16 cm (u x 100) off the water at the board's middle, lens 8.5 to 10.2 u from him, never less than 1.05 u over the water. Looked at as small pictures.

NOT done, in this order
1. NOT JOINED TO THE GAME: laRentSurfboard (js/lacoast.js) still slides over flat water. Replace its part from "onto it from the side" to "indoorTrip.pose = null" by `await laSurfSession(ride)`; then he picks the board up as now. In its finally: laSurferOff() if laSurfer.on. Ask laSurferNo() before he pays. laGoSurfing (bodysurf) still flat too: ride the white water.
2. The way out through the shallows and the way in (START unset in the script) was never run. The whole outing neither.
3. Hands: at the change from one pose to the next they go up to 0.76 u in a frame (18.5 s climbing on to paddling, 3.8 s lying to paddling: the stroke's weight S.stroke starts too high; laSurferPaddle puts the lying pose back each frame). Must be smooth. Hands to what they hold: not measured. His far foot goes 0.5 u in a frame in the pop-up (tuck, feet IK comes in at once).
4. No leash is drawn, no wax, no wake or spray of the board, no splash at the fall. While he falls he is under water for about 1 s with only the board to see.
5. Board under his arm on the sand (now upright before him, js/longtools.js).
6. Only the default skin was seen. 29 others, capes and tails lying down: not looked at.
7. laSurferHomeward (called home, errand, battery, dark, storm) is written, never run; nor a reload, abort (laTripAbortHome must call laSurferOff), nor a slept tab (frames stop: he waits).
8. Session length against la.surf.session (30 game minutes), stamp, card texts, the skill's journal line: not checked. "At first he rides the white water" (the plan) is not built: he falls instead.
9. solid-check, frame times at the beach, old save, npm run test:affected -- --base 28a2e40, smoke: not run. CLAUDE.md and GEMINI.md say 22 LA modules: 23 now.

Commands
- npm run build:site && START=lineup FORCE=ride|fall SECS=24 PIC=1 FROM=4 node scripts/la-surf-ride.cjs _site <out> (about 1 min; two at once; log.json has every frame). SKIN=, DAY=, WAVES=, LEVEL=, HOUR= (10: sun on his face), CLIP=from,to for film frames (one run only: the waves differ from run to run).
