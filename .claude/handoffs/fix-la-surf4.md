Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf4, from fix/la-surf3 1805cda (base for affected tests: 28a2e40; main not merged in). By Surf #4. No pull request. Not live.

Done (task numbers of the coordinator's message)
1. Frame time. The track is painted once a frame into a small picture (js/lasurfmark.js laSurfPaint*, LA_SURF_PAINT) and read from it by dot and by corner (LA_SURF_MARK_READ); the finer water is a small piece put in the place of the grid's squares round him, drawn first (js/lasurf.js laSurfPiece, laSurfCut); the turn's spray has fewer big puffs and more drops.
   scripts/la-surf-ride.cjs COST=.. : the same view and moment without any of it, with him alone, with everything. Software GL, 640x360, one moment (12.5 s), 60 rounds:
   what he does to the sea Low +4.9 % (give or take 3.1), Balanced +7.0 (3.5), High +4.6 (2.8); his own body in the sea on top: +7.8, +8.4, +0.3 (2 to 3). All together +13.7, +14.9, +5.4. On fix/la-surf3 (another way of measuring, six moments) all together +32, +24, +20.
   So the goal (under 5 %) is reached for the surf's own part on Low and High within the error, on Balanced not shown; with his body counted it is NOT reached on Low and Balanced. The host was noisy.
2. Foam's straight cut edge cured (the deepest and the whitest stretch count, not the nearest; test). Joints, cm a frame of 1/30 s past the board: standing up at most 9 (was 19; goal 8), sitting down 8 to 12, paddling hands 6 to 14, a hard turn 13 (right hand, the board turns), falls up to 19 in the first frame of the dive (before its speed was lowered; not measured again).
3. Session: no new wave after 165 s (LA_SURFER.long), at most 3. The calm between sets is two small waves while he is out (laSurfNow.keen, laSurfHeight). Waits seen: 1 to 5 s, one of 36 s (beginner). A whole session of three from the shore was NOT timed.
5. Skill under 0.2: white water at s 30 (laSurferWhiteWater), first on his belly, then standing; three falls (LA_SURF_FALLS side, back, nose); side by hand force not seen happen, back and nose run through to the board again. A slept tab: that wave counts as missed (code only, not run).
7. BUG-540: js/latrip.js laFade's wait no longer counts as uncaught when nobody waits for it. Code only: an abort in LA was NOT run.
Checks: affected 129 of 129 files, 1598 tests, 0 fail (before two new tests; tests/la-surf and la-surfer again after: 24 of 24). Smoke 0 page errors. Picture: fix-la-surf4/ride-dive-belly.jpg.

Next
a. 4: the board under his arm on the sand. js/longtools.js keloLongPose, kind 'bar', `board`: now upright before him, a palm on either face; its R (right grip), L, q, d and the fade between holds are what a new hold needs. Idea: along his right side on edge, nose ahead, right hand low on the outer face, left hand steadying its top rail in front; only on LA's sand, upright on the streets. tests/surfboard-carry.test.js holds the present way. No wax yet.
b. 5, not run: a reload in mid-ride (js/latrip.js, laState().resume), a slept tab, his own free will (js/lacoast.js line 2285's list), the end of bodysurfing and the walk back.
c. 6: scripts/solid-check.cjs has no surf part yet.
d. 8: whole trip at High and Low, old save, build:web, frame at the beach WITHOUT him against 28a2e40 (scripts/la-surf-perf.cjs): none run on this branch. The last matters: the water's shader and its grid were changed.
e. The clip filmed anew: only at the end, with a fall in it.
f. For the joints: LA_SURF_UP, LA_SURF_DOWN, laSurferStroke, the 'sit' keys; the turn's rate in laSurferRideStep (2.3).

Commands
- npm run build:site; the ride and COST lines are in GEMINI.md 4.3 (LA surf checks) and at the script's head. Under load (tests beside it) LA may not be ready in time and the script films the home world: look at the log.
- The base commit is not in a fresh clone's history if it is shallow: git fetch origin 28a2e40 first; read how many files ran (129).
