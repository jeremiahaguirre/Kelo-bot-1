Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). origin/main 173299c2 merged at 2892a563. Workshop work #2 head: see git log (dc366cf + this note).
Jeremiah: "his hands are empty ... you should be able to see his progress" + "same thing for all the machines in the workshop" (electronics, woodworking, glass blowing included).

Done (#1): wood-lathe.glb + bowl-gouge.glb, woodTurnBowl, saved lathe stage, Eyes view fixes (see GEMINI.md status line).
Done (#2)
- 661a1c4 js/workshopbuilding.js: a ride that stops short of the Workshop door, he walks the rest (live runs failed 4/6 with "couldn't get into the Workshop" before).
- 0b9946a js/kelo-ik.js: setKeloReach(fn, ms, { held: true }) keeps reach while walking and copies the target exactly once weight > 0.98.
- a843e11 js/woodshop.js lathe: blank carried from the set-down supplies and set in the chuck (bowl hidden until placed; st.mounted, old saves count as mounted); he walks to WOOD_GOUGE_PICK (0.10, 0.40 lathe m) to take the gouge off the bed (park x -0.20 front way, tip to the tailstock: facing the lathe his RIGHT shoulder is on the headstock side, measured live), waits for hands on grips before it moves (woodHandsOn), waits until he faces it steadily (woodTurnedRound), carries it across his body (woodGougeCarry, grips 0.34/0.39 m from his shoulders), lays it back on the bed at the end and when a hands-on cycle is left; a job cut short (throw) leaves it on the rest and the next job takes it from there. Bowl set down on the bed's back half.
- Live (CYCLE_MS=30000, PORT=8953): grip gap median 4.6/3.7 cm, max 53.8 (was 138), samples >20 cm 7 (was ~50), 0 page errors. Shots looked at: blank on the floor before pick-up, gouge on the rest cutting, gouge back on the bed while sanding.
- 8b7b790 assets/models/workshop/wood-board.glb (tools/blender/workshop/wood_board.py): rough 4/4x6x36 in maple, morphs jointed/planed/ripped/crosscut to 3/4x3-1/2x24 in, fence edge/left end/jointed face fixed; push_stick node (12 in, heel, grip_push). tests/woodshop-board.test.js 2/2. Not wired into the game yet.
- Tests: tests/woodshop-lathe.test.js 11/11 (new: empty chuck until mounted, hands before the gouge moves + faces first + laid back on the bed, cut short leaves it on the rest, carry pose in reach). test:affected 7 files passed. Full npm test not run.

Open findings
- Walking between bed and stand with the gouge: reach weight drops to ~0.5 (a walk clip's 'reach' share, keloClipValue) and the eased target trails up to 67 cm: the remaining >20 cm samples. Trace in js/kelo-ik.js `share` for held reach.
- At the pick spot some samples have target 19-24 cm off the grips with weight 1 (not traced).
- Body (kelo machine's area, reported): after an indoor walk + face(), the step-round clip (js/kelo-mocap.js keloMcTurnYaw) swings him ~1 rad away and back over ~3 s.
- Blank pick-up: shot showed it on the floor in front of him, no tote seen; check keloHand.ghosts finds the set-down supplies (woodMountBlank) or it pops in on the floor.
- Daylight shots: DAY_HOUR unverified (from #1).

Next (coordinator's order)
1. Wire wood-board.glb into js/woodshop.js woodshop plan (line ~770 `stops`): board from the lumber rack in his hands, fed through jointer/planer/table saw (push stick in right hand)/mitre saw with hands on it (setKeloReach held), stage saved in workshopState().woodshop, millProjectInWoodshop (~line 850) the same. Test + lit start/middle/end shots.
2. garage (js/garage.js), 3. 3D printing (js/additive.js), 4. laser/plasma/electronics (js/electronics.js), 5. glass (js/glassstudio.js)/furniture/gadgets, 6. welding (welding.js:196-198, 846; workshop.js:183/223) + Haas/CNC (cnc.js), 7. Explore camera never inside geometry (js/explore.js, 6-ray check as in the live script).
Doors/pillars: fix/ws-doors'. keloHandoffBusy / keloHoldInHands: LA interiors #5's.

Commands
- `npm ci` first (tailwind missing otherwise), `npm run build:site`
- `PORT=8953 CYCLE_MS=30000 MAX_MS=280000 timeout 590 node scripts/live-workshop-work.cjs woodturning [shotdir]` (one at a time; a run still holding the port fails with EADDRINUSE; GRIP GAP lines explain each bad frame)
- Blender: `pip install --target <scratch>/py312 --python-version 3.12 --only-binary=:all: numpy`, `PYTHONPATH=<that> blender -b -P tools/blender/workshop/wood_board.py`
- `node --test tests/woodshop-lathe.test.js tests/woodshop-board.test.js`; `npm run test:affected`
