Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/solid-world6 (Solid world #8, 2026-12-23), from trial/eightythird

Done, each with affected tests, 0 failed: 01f5c4b stairs; 1ddbdbf BUG-334 (solar brush); 3328adb Valley Station's and LA's stairs, the charging dock; 0d07a64 BUG-322; 89dd795 glass studio, LA platform's bench. Last commit: out of the airplane, no helicopter for a short way (js/vehicles.js, tests/airplane-exit.test.js): 74fe1591 alone FAILS 35 tests (vehicleKindKey unguarded where js/trips.js is not loaded); cured in the commit after it, whose whole affected run was still going when this was pushed.
NOT run: full gates, frame time, a real old save (B was a new game with farm and quarry built), skin-play.cjs.

How the stairs work: js/kelo-ik.js keloFlight...: a flight is read off its drawn treads (js/solid.js triangles) once; a step is so many treads, the pace (js/basements.js indoorPace) and stride (js/kelo-mocap.js) follow, keloFlightFoot puts each foot on a tread. The Workshop's flights stand 0.3 u back (WS_STAIR_...). The checker has no "on stairs" exception any more.
Shared step: js/chores.js choreGo/choreStand move a spot its thing keeps him off (solidStandSpot, at most 0.6 u).

Left
1. flight 0.2 s (was 0.6): in the preflight walk-around he goes through two wing struts at (35.98,-4.32) and (36.53,-3.47). js/solid.js has no entry for the airplane there (solidNear gives 2 things, hit false). In a probe a new airplane had no entry after 9 s standing: standing still, the scan runs once in 30 frames. Tried and NOT the cure for the flight: once in 3 frames; solidStirFrame during a round. Next look: is its mesh made anew as pushPlane (js/assembly.js) ends? Airplane #10's branch fix/airplane-trailer2 changes the flight's places; play it there too.
2. boattrip 1.8 s, vehicles only: the trailer jackknifes backing down the beach. Driving #34 has it.
3. Whole count on 89dd795e: see the end of this note. LA=1 not run. E (an hour by himself) not begun.
4. drive2's 0.2 s (the bollard, C): not looked at.
5. The soft shadow under his house is drawn 0.67 above the ground beside it (js/scatter.js scatBuildContact).
6. Slower than main, looked at (scripts/all-jobs.cjs, one run each): fetch 36 / 35 s, equal. Filling from a can 27 / 8 s: the dump truck now parks in the north yard, 170 u off; he only walks. Throwing away 95 / 36 s: he fetched the helicopter 110 u off, because canDriveThere looks along a straight line and refuses the scooter from its dock; now 21 s, on foot. The straight line itself is not cured (js/trips.js).

Tools (.claude/handoffs/fix-solid-world6/, for ../fix-solid-world3/probe.cjs <site> <play>): solar.js, mow.js, snow.js, bay.js play a job and print every arrival that is off and his hands' distance; spots.js checks listed stand spots; trace-hook.js: evaluate it in the page after solid-page.js in a copy of solid-check.cjs, prints each limb in a thing with his place, foot and flight.
Traps: the checker's clock stands nearly still within a frame, so scan budgets are used up by count, not time. Several browsers at once cut parts short by MAX (real seconds).
