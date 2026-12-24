Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/la-boards (LA and circuit boards #1, 2026-12-24), from trial/eightyfifth, joined with it again at 9200d603b. NOT live, for update 3.

## Done
- BUG-421: js/lamap.js laSolidPieces, the last step of LA's build: the 81 shapes wider than 160 u (la-ground and its two skirts left out) once more as 150 undrawn pieces of 48 u (visible false, solidKept, on no layer), 65,721 triangles. js/solid.js is not touched. 0.25 s of work, spread over frames behind the black.
- BUG-451: 164eee5 cherry-picked (822cfe51); a15a782 was already in the base (empty pick). New: he pushed a walker into the roller coaster's frame (5.8 s, 12.5 cm; now 0: js/lacrowd.js laPushPerson). A car saw people only 9 u before its front and drove into them on crossings: js/latraffic.js laDrivePerson looks as far as it needs to stop.
- BUG-358: js/electronics.js elAtWork, js/followcam.js fcamLineSide (1.25 rad, to the side with room). Fading rules unchanged. Picture: fix-la-boards/board-view-before-after.jpg (rows 1, 3 before, 2, 4 after).
- BUG-449: not the reload. The pose at the controls (wsWorkPose) played on while he took the board, and some of its clips threw his arms wide. js/electronics.js elTake ends it first, for every take at the line.
- scripts: LEVEL switch and the mist rule of fix/solid-world9 (33d10d08, b022f6e7) picked: without them LEVEL=high was silently ignored here.

## Measured (High)
- LA, all 48 parts of scripts/solid-parts-out.cjs (32 activities, desks, walks, train, Kuber, town) before the last join: 0 not done, 0 page errors, in things 7.5 -> 2.5 s. Shops' times differ with what he buys or tries on (Sunset Threads 73 or 120 s). After the last join only 6 parts: all end, 0 touches.
- Cars in people, simulated hours: trial 3 of 8 seeds (3.9 s), now 0 of 9; no jams, crossings 31.3 to 31.6 a minute as before.
- His back hides board or hands while he stands at the line: 69 -> 23 % of the time (whole job, long steps shortened); left is mostly the view swinging round. By his trunk and head only, arms and machines not counted.
- re-pcbline: hand finds 3 -> 0 (two seeds), the job ends.
- LA frame time, one browser a side: +0.1, +1.7, and -0.9 % the other way round; the trial against itself 1.3 %. Two browsers a side: noise of 12 %. So no difference seen, none smaller than about 2 % ruled out. solid.js 0.20 -> 0.20 ms.
- Tests: 81 of 81 affected files (base trial/eightyfifth), new tests/la-boards.test.js; smoke 168 models, 0 page errors.

## Not checked
Full npm test, build:web, an old save, Low and Balanced, frame time on floor 2 with the new view, LA at night, the office shift at full length.

## Open findings
- Not mine, in the trial too: Pacific Surf, he stands 0.5 u in the shop's floor for 0.4 s (11772.7,79.2), 6.9 cm; the beach cruiser at his thigh 0.8 s, 6.9 cm (11753.3,138.9); Casa Luz 4.2 cm for a moment. Bright Byte 3.5 cm for 1 s at (11997.5,-207.4): seen in 2 runs of 3 with this branch, not in the one of the trial.
- Beach Gear: what he carries went 18.4 cm into the stock for 0.4 s, seen once in four runs (an earlier build of this branch), not in the last two.
- pop-check: the laser's cut panel is "from nowhere" in his hands (it is made as he takes it), before and after.
- scripts/pop-check.cjs here still stops at once; fix/item-models15's scripts work, with state.workshop.line deleted at the start.

## Commands (npm run build:site first)
- LEVEL=high LOG=1 JOBS=3 node scripts/solid-check.cjs lado-coast-coaster,lawalk8 out.json ; node fix-la-boards/cmp.js old.txt new.txt (LOG output of two runs)
- node .claude/handoffs/fix-la-boards/mkview.cjs scripts/board-view.cjs; SECS=560 node scripts/board-view.cjs <out> job 13 high (PICS='AOI cameras,Milling')
- pieces.cjs (count, time), sides.cjs (which walks change their side): MYPARTS for fix-solid-world7/hooked.sh; trace.js: HOOK. Cars and people: fix-la-touches/stress.cjs on fix/la-touches.
- node scripts/affected-tests.mjs origin/trial/eightyfifth (a shallow clone finds no base with main: git fetch --deepen first)
